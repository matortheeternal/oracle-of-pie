import SpellAbility from '../abilities/SpellAbility.js';
import { TYPE_WORDS } from '../phrases/vocabulary.js';
import { normalizeReminderText } from '../reminders/index.js';

const CLAUSE_START = '(?:^|[,:;.]+ | (?:and|or|then|may) )';
const OBJECT_PHRASE = '(?: (?:a|an|the|up to [a-z0-9]+|target) [^().]+)?';
const VERB_ACTION = new RegExp(
    `${CLAUSE_START}(?<name>[a-z][a-z-]+)`
        + `(?<object>${OBJECT_PHRASE})\\. \\((?<reminder>[^()]+)\\)`, 'gi'
);
const MULTI_WORD_ACTION = new RegExp(
    `${CLAUSE_START}(?<name>[a-z][a-z-]+(?: [a-z][a-z-]+){1,3})`
        + '\\. \\((?<reminder>[^()]+)\\)', 'gi'
);
const NAMED_WITH_ACTION = new RegExp(
    `${CLAUSE_START}(?<name>[a-z][a-z-]+ with) (?<param>[A-Z][^().]+?)`
        + '\\.? \\((?<reminder>[^()]+)\\)', 'gi'
);
const TOKEN_SHORTHAND = /\b(create (?:a|an) (?:Treasure|Clue|Food|Blood))(?=[.,;]|$)/gi;
const NEWLINE = /\n+/;
const SINGULAR_PREFIX = /^(?:it's|it is)\b/i;
const PLURAL_PREFIX = /^(?:they are|they're)\b/i;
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

function coreReminder(name, reminder) {
    const prefix = `to ${name}, `;
    const lower = reminder.toLowerCase();
    if (!lower.startsWith(prefix)) return lower;
    return lower.slice(prefix.length);
}

function isSingularPluralPair(left, right) {
    const leftSing = SINGULAR_PREFIX.test(left);
    const rightSing = SINGULAR_PREFIX.test(right);
    const leftPlur = PLURAL_PREFIX.test(left);
    const rightPlur = PLURAL_PREFIX.test(right);
    if (!((leftSing && rightPlur) || (leftPlur && rightSing))) return false;
    const strip = text => text.replace(SINGULAR_PREFIX, '').replace(PLURAL_PREFIX, '');
    const words = text => new Set(strip(text).split(/\W+/).filter(Boolean));
    const a = words(left);
    const b = words(right);
    const shared = [...a].filter(word => b.has(word)).length;
    return shared / Math.max(a.size, b.size, 1) >= 0.5;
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

function inferActionForms(reminders) {
    const hasPlural = reminders.some(text => PLURAL_PREFIX.test(text));
    if (!hasPlural) return null;
    const forms = {};
    for (const text of reminders)
        if (SINGULAR_PREFIX.test(text)) forms[text] = 'singular';
    return Object.keys(forms).length ? forms : null;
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
        if (core === primaryCore || isSingularPluralPair(primaryCore, core)) {
            matching.push(reminder);
            continue;
        }
        if (!core.includes(primaryCore)) return null;
    }
    return matching;
}

function cleanReminder(text) {
    return normalizeReminderText(text.replace(TOKEN_SHORTHAND, '$1 token'));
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
        this.addMultiWordActions(line, cardName);
        this.addNamedWithActions(line, cardName);
    }

    addVerbActions(line, cardName) {
        for (const { groups } of line.matchAll(VERB_ACTION)) {
            const name = groups.name.toLowerCase();
            if (EXCLUDED_STARTERS.has(name)) continue;
            const object = groups.object?.trim() ?? '';
            this.record(name, object, cleanReminder(groups.reminder), cardName, false);
        }
    }

    addMultiWordActions(line, cardName) {
        if (NAMED_WITH_ACTION.test(line)) return;
        for (const { groups } of line.matchAll(MULTI_WORD_ACTION)) {
            const name = groups.name.toLowerCase();
            const first = name.split(' ')[0];
            if (EXCLUDED_STARTERS.has(first)) continue;
            this.record(name, '', cleanReminder(groups.reminder), cardName, true);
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
            this.record(name, param, reminder, cardName, true);
        }
    }

    record(name, object, reminder, cardName, allowPartial) {
        if (!this.actions.has(name)) this.actions.set(name, new Map());
        const variants = this.actions.get(name);
        if (!variants.has(reminder)) variants.set(reminder, new Set());
        variants.get(reminder).add(cardName);
        if (!this.samples.has(name)) {
            this.samples.set(name, {
                object, takesObject: Boolean(object), allowPartial: Boolean(allowPartial)
            });
        }
        if (object) this.samples.get(name).takesObject = true;
        if (allowPartial) this.samples.get(name).allowPartial = true;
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
        const allowPartial = sample.takesObject || sample.allowPartial;
        if (!this.isModeledReminder(reminders[0], allowPartial)) return null;
        return this.buildDefinition(name, reminders, sample, cards);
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
        const parsed = this.scribe.parseText(reminder);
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
