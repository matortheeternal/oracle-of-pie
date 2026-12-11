import SpellAbility from '../abilities/SpellAbility.js';
import { TYPE_WORDS } from '../phrases/vocabulary.js';
import {
    detectReminderTemplate,
    parseKeywordLineContext
} from '../reminders/index.js';
import {
    allCards,
    cleanReminder,
    consistentReminders,
    inferActionForms,
    inferActionTypes,
    modeledText,
    namesShorterAction
} from './inlineActionReminders.js';

const CLAUSE_START = '(?:^(?:[-•] )?|[,:;.]+ | (?:and|or|then|may|you|they) )';
const OBJECT_PHRASE = '(?: (?:a|an|the|up to [a-z0-9]+|target) [^(),.]+)?';
const VERB_ACTION = new RegExp(
    `${CLAUSE_START}(?<name>[a-z][a-z-]+)`
        + `(?<object>${OBJECT_PHRASE})\\. \\((?<reminder>[^()]+)\\)`, 'gi'
);
const MULTI_WORD_ACTION = new RegExp(
    `${CLAUSE_START}(?<name>[a-z][a-z-]+(?: [a-z][a-z-]+){1,3})`
        + '\\. \\((?<reminder>[^()]+)\\)', 'gi'
);
const NUMBERED_ACTION = new RegExp(
    `${CLAUSE_START}(?<name>[a-z][a-z-]+) (?<amount>\\d+|X)(?:, where X is [^().]+)?`
        + '\\. \\((?<reminder>[^()]+)\\)', 'gi'
);
const TYPED_NUMBERED_ACTION = new RegExp(
    `${CLAUSE_START}(?<name>[a-z][a-z-]+) (?<type>[A-Za-z]+)`
        + ' (?<amount>\\d+|X)(?:, where X is [^().]+)?'
        + '(?:\\.[^()]*)?\\s*\\((?<reminder>[^()]+)\\)', 'gi'
);
const NAMED_WITH_ACTION = new RegExp(
    `${CLAUSE_START}(?<name>[a-z][a-z-]+ with) (?<param>[A-Z][^().]+?)`
        + '\\.? \\((?<reminder>[^()]+)\\)', 'gi'
);
const TO_REMINDER_ACTION = /\((?<reminder>To (?<name>[a-z][a-z-]+), [^()]+)\)/gi;
const EVENT_ACTION = new RegExp(
    '\\bwhenever (?:you|a player|an opponent) (?<name>[a-z][a-z-]+(?: \\d+)?)'
        + '[^()]*\\((?<reminder>You \\k<name> as [^()]+)\\)', 'gi'
);
const CAPITALIZED_WORD = /^[A-Z][a-z]+$/;
const NON_NAME_WORD = /\b(?:target|it|each|that|yourself|twice|times|again|instead)\b/i;
const NEWLINE = /\n+/;
const MINIMUM_CARDS = 2;

const EXCLUDED_STARTERS = new Set([
    'when', 'whenever', 'at', 'if', 'you', 'each', 'target', 'create', 'draw',
    'destroy', 'exile', 'return', 'put', 'sacrifice', 'discard', 'tap', 'untap',
    'add', 'gain', 'lose', 'pay', 'search', 'shuffle', 'mill', 'deal', 'counter',
    'activate', 'equip', 'enchant', 'this', 'that', 'it', 'they', 'then', 'all',
    'any', 'choose', 'look', 'reveal', 'cast', 'play', 'copy', 'remove', 'move',
    'spend', 'turn', 'prevent', 'double', 'end', 'take', 'until', 'as', 'for',
    'where', 'with', 'without', 'a', 'an', 'the', 'or', 'and', 'but', 'only',
    'cannot', 'can', 'may', 'must', 'otherwise', 'instead', 'another', 'other',
    'equipped', 'enchanted', 'creatures', 'permanents', 'artifacts', 'lands',
    'players', 'opponents', 'spells', 'cards', 'tokens', 'mana', 'life', 'damage',
    'combat', 'upkeep', 'block', 'attack', 'enters', 'dies', 'leaves', 'becomes',
    'gets', 'has', 'have', 'gains', 'loses', 'costs', 'is', 'are', 'was', 'were',
    'be', 'do', 'does', 'did', 'not', 'no', 'up', 'to', 'into', 'from', 'on', 'in'
]);

function isActionBody(ability) {
    return ability instanceof SpellAbility && ability.body.effects.length > 0;
}

const AN_TYPE = /\ban \{type\}/gi;

function replaceTypeParameter(reminder, type) {
    const pattern = new RegExp(`\\b${type}\\b`, 'g');
    if (!pattern.test(reminder)) return null;
    return reminder.replace(pattern, '{type}').replace(AN_TYPE, 'a {type}');
}

function createSample({ object = '', amount = '', allowPartial, isEventAction }) {
    return {
        object, amount, printed: new Map(), takesObject: Boolean(object),
        allowPartial: Boolean(allowPartial),
        isEventAction: Boolean(isEventAction)
    };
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
        this.addVerbActions(line, cardName);
        this.addNumberedActions(line, cardName);
        this.addTypedNumberedActions(line, cardName);
        this.addMultiWordActions(line, cardName);
        this.addNamedWithActions(line, cardName);
        this.addToReminderActions(line, cardName);
        this.addEventActions(line, cardName);
    }

    addVerbActions(line, cardName) {
        for (const { groups } of line.matchAll(VERB_ACTION)) {
            const name = groups.name.toLowerCase();
            if (EXCLUDED_STARTERS.has(name)) continue;
            const object = groups.object?.trim() ?? '';
            const reminder = cleanReminder(groups.reminder);
            this.record(name, reminder, cardName, { object });
        }
    }

    addNumberedActions(line, cardName) {
        for (const { groups } of line.matchAll(NUMBERED_ACTION)) {
            const name = groups.name.toLowerCase();
            if (EXCLUDED_STARTERS.has(name)) continue;
            const printed = cleanReminder(groups.reminder);
            const context = parseKeywordLineContext(name, groups.amount);
            const reminder = detectReminderTemplate(printed, context);
            this.record(name, reminder, cardName, { amount: groups.amount, printed });
        }
    }

    addTypedNumberedActions(line, cardName) {
        for (const { groups } of line.matchAll(TYPED_NUMBERED_ACTION)) {
            const name = groups.name.toLowerCase();
            if (EXCLUDED_STARTERS.has(name)) continue;
            if (!CAPITALIZED_WORD.test(groups.type)) continue;
            const printed = cleanReminder(groups.reminder);
            const withType = replaceTypeParameter(printed, groups.type);
            if (!withType) continue;
            const context = parseKeywordLineContext(name, groups.amount);
            const reminder = detectReminderTemplate(withType, context);
            this.record(name, reminder, cardName, {
                amount: groups.amount, printed, allowPartial: true
            });
        }
    }

    addMultiWordActions(line, cardName) {
        if (NAMED_WITH_ACTION.test(line)) return;
        for (const { groups } of line.matchAll(MULTI_WORD_ACTION)) {
            const name = groups.name.toLowerCase();
            const first = name.split(' ')[0];
            if (EXCLUDED_STARTERS.has(first) || NON_NAME_WORD.test(name)) continue;
            const reminder = cleanReminder(groups.reminder);
            if (namesShorterAction(name, reminder)) continue;
            this.record(name, reminder, cardName, { allowPartial: true });
        }
    }

    addNamedWithActions(line, cardName) {
        for (const { groups } of line.matchAll(NAMED_WITH_ACTION)) {
            const name = groups.name.toLowerCase();
            const first = name.split(' ')[0];
            if (EXCLUDED_STARTERS.has(first)) continue;
            const param = groups.param.trim();
            const raw = cleanReminder(groups.reminder);
            const reminder = raw.includes(param) ? raw.replaceAll(param, '{name}') : raw;
            this.record(name, reminder, cardName, { object: param, allowPartial: true });
        }
    }

    addToReminderActions(line, cardName) {
        for (const { groups } of line.matchAll(TO_REMINDER_ACTION)) {
            const name = groups.name.toLowerCase();
            if (EXCLUDED_STARTERS.has(name)) continue;
            const reminder = cleanReminder(groups.reminder);
            this.record(name, reminder, cardName, {});
        }
    }

    addEventActions(line, cardName) {
        for (const { groups } of line.matchAll(EVENT_ACTION)) {
            const name = groups.name.toLowerCase();
            const first = name.split(' ')[0];
            if (EXCLUDED_STARTERS.has(first)) continue;
            const reminder = cleanReminder(groups.reminder);
            this.record(name, reminder, cardName, { isEventAction: true });
        }
    }

    record(name, reminder, cardName, occurrence) {
        if (!this.actions.has(name)) this.actions.set(name, new Map());
        const variants = this.actions.get(name);
        if (!variants.has(reminder)) variants.set(reminder, new Set());
        variants.get(reminder).add(cardName);
        this.recordSample(name, reminder, occurrence);
    }

    recordSample(name, reminder, occurrence) {
        if (!this.samples.has(name)) this.samples.set(name, createSample(occurrence));
        const sample = this.samples.get(name);
        if (occurrence.printed && !sample.printed.has(reminder))
            sample.printed.set(reminder, occurrence.printed);
        sample.takesObject ||= Boolean(occurrence.object);
        sample.allowPartial ||= Boolean(occurrence.allowPartial);
        sample.isEventAction ||= Boolean(occurrence.isEventAction);
    }

    isRecognizedWithoutDefinition(name, sample) {
        const clause = [name, sample.amount, sample.object].filter(Boolean).join(' ');
        return this.scribe.parseText(`${clause}.`).isRecognized;
    }

    definitionFor(name, variants) {
        const reminders = consistentReminders(name, variants);
        const cards = allCards(variants);
        if (!reminders || cards.size < MINIMUM_CARDS || this.isReserved(name))
            return null;
        const sample = this.samples.get(name);
        if (this.isRecognizedWithoutDefinition(name, sample)) return null;
        if (!sample.isEventAction && !this.isModeledSample(sample, reminders[0]))
            return null;
        return this.buildDefinition(name, reminders, sample, cards);
    }

    isModeledSample(sample, reminder) {
        const allowPartial = sample.takesObject || sample.allowPartial;
        const printed = sample.printed.get(reminder) ?? reminder;
        return this.isModeledReminder(printed, allowPartial);
    }

    buildDefinition(name, reminders, sample, cards) {
        const reminderTypes = reminders.length > 1
            ? inferActionTypes(name, reminders) : null;
        const reminderForms = inferActionForms(reminders);
        return {
            name: name[0].toUpperCase() + name.slice(1),
            reminder: reminders[0],
            ...(reminders.length > 1 && { reminders }),
            ...(reminderTypes && { reminderTypes }),
            ...(reminderForms && { reminderForms }),
            ...(sample.takesObject && { takesObject: true }),
            cards: cards.size,
            examples: [...cards].slice(0, 5)
        };
    }

    isModeledReminder(reminder, allowPartial = false) {
        const parsed = this.scribe.parseText(modeledText(reminder));
        if (!parsed.abilities.length) return false;
        if (!parsed.abilities.every(isActionBody)) return false;
        if (allowPartial) return true;
        if (!parsed.isRecognized) return false;
        return ![...parsed.walk()].some(([node]) => node.isOpaque);
    }

    isReserved(name) {
        const first = name.split(' ')[0];
        const title = first[0].toUpperCase() + first.slice(1);
        return Object.hasOwn(TYPE_WORDS, name) || this.scribe.isKeyword(name)
            || this.scribe.definitions.isNoncreatureSubtype(title);
    }

    get definitions() {
        return [...this.actions].map(([name, variants]) =>
            this.definitionFor(name, variants)).filter(Boolean);
    }
}
