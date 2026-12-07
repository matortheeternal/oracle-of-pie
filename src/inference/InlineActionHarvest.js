import SpellAbility from '../abilities/SpellAbility.js';
import { TYPE_WORDS } from '../phrases/vocabulary.js';
import { normalizeReminderText } from '../reminders/index.js';

const OBJECT_PHRASE = '(?: (?:a|an|up to [a-z0-9]+|target) [^().]+)?';
const ACTION_WITH_REMINDER = new RegExp(
    '(?:^|[,:;.]+ | (?:and|or|then|may) )(?<name>[a-z][a-z-]+)'
        + `(?<object>${OBJECT_PHRASE})\\. \\((?<reminder>[^()]+)\\)`, 'gi'
);
const TOKEN_SHORTHAND = /\b(create (?:a|an) (?:Treasure|Clue|Food|Blood))(?=[.,;]|$)/gi;
const NEWLINE = /\n+/;
const MINIMUM_CARDS = 2;

function isActionBody(ability) {
    return ability instanceof SpellAbility && ability.body.effects.length > 0;
}

function coreReminder(name, reminder) {
    const prefix = `to ${name}, `;
    const lower = reminder.toLowerCase();
    if (!lower.startsWith(prefix)) return lower;
    return lower.slice(prefix.length);
}

function rankVariants(variants) {
    return [...variants]
        .sort((a, b) => b[1].size - a[1].size)
        .map(([reminder]) => reminder);
}

function inferActionTypes(name, reminders) {
    const prefix = `to ${name}`;
    return Object.fromEntries(reminders.map(reminder => [
        reminder,
        reminder.toLowerCase().startsWith(prefix) ? 'inline' : 'standalone'
    ]));
}

function allCards(variants) {
    const cards = new Set();
    for (const set of variants.values())
        for (const name of set) cards.add(name);
    return cards;
}

function consistentReminders(name, variants) {
    const ranked = rankVariants(variants);
    const primaryCore = coreReminder(name, ranked[0]);
    const matching = [];
    for (const reminder of ranked) {
        const core = coreReminder(name, reminder);
        if (core === primaryCore) {
            matching.push(reminder);
            continue;
        }
        if (!core.includes(primaryCore)) return null;
    }
    return matching;
}

export default class InlineActionHarvest {
    constructor(scribe) {
        this.scribe = scribe;
        this.actions = new Map();
        this.samples = new Map();
    }

    addCard(card) {
        for (const face of card.faces) {
            for (const line of (face.oracle_text ?? face.rulesText ?? '').split(NEWLINE))
                this.addLine(line.trim(), card.name);
        }
    }

    addLine(line, cardName) {
        for (const { groups } of line.matchAll(ACTION_WITH_REMINDER)) {
            const name = groups.name.toLowerCase();
            const reminder = normalizeReminderText(
                groups.reminder.replace(TOKEN_SHORTHAND, '$1 token')
            );
            const object = groups.object?.trim() ?? '';
            this.record(name, object, reminder, cardName);
        }
    }

    record(name, object, reminder, cardName) {
        if (!this.actions.has(name)) this.actions.set(name, new Map());
        const variants = this.actions.get(name);
        if (!variants.has(reminder)) variants.set(reminder, new Set());
        variants.get(reminder).add(cardName);
        if (!this.samples.has(name))
            this.samples.set(name, { object, takesObject: Boolean(object) });
        if (object) this.samples.get(name).takesObject = true;
    }

    isRecognizedWithoutDefinition(name, sample) {
        const clause = sample.object ? `${name} ${sample.object}.` : `${name}.`;
        return this.scribe.parseText(clause).isRecognized;
    }

    definitionFor(name, variants) {
        const reminders = consistentReminders(name, variants);
        const cards = allCards(variants);
        if (!reminders || cards.size < MINIMUM_CARDS || this.isReserved(name))
            return null;
        const sample = this.samples.get(name) ?? {};
        if (this.isRecognizedWithoutDefinition(name, sample)) return null;
        if (!this.isModeledReminder(reminders[0], sample.takesObject)) return null;
        return this.buildDefinition(name, reminders, sample, cards);
    }

    buildDefinition(name, reminders, sample, cards) {
        const reminderTypes = reminders.length > 1
            ? inferActionTypes(name, reminders) : null;
        return {
            name,
            reminder: reminders[0],
            ...(reminders.length > 1 && { reminders }),
            ...(reminderTypes && { reminderTypes }),
            ...(sample.takesObject && { takesObject: true }),
            cards: cards.size,
            examples: [...cards].slice(0, 5)
        };
    }

    isModeledReminder(reminder, allowPartial = false) {
        const parsed = this.scribe.parseText(reminder);
        if (!parsed.abilities.length) return false;
        if (!parsed.abilities.every(isActionBody)) return false;
        if (allowPartial) return true;
        if (!parsed.isRecognized) return false;
        return ![...parsed.walk()].some(([node]) => node.isOpaque);
    }

    isReserved(name) {
        const title = name[0].toUpperCase() + name.slice(1);
        return Object.hasOwn(TYPE_WORDS, name) || this.scribe.isKeyword(name)
            || this.scribe.definitions.isNoncreatureSubtype(title);
    }

    get definitions() {
        return [...this.actions].map(([name, variants]) =>
            this.definitionFor(name, variants)).filter(Boolean);
    }
}
