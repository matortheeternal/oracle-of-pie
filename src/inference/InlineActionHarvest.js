import SpellAbility from '../abilities/SpellAbility.js';
import { TYPE_WORDS } from '../phrases/vocabulary.js';
import {
    detectReminderTemplate,
    normalizeReminderText,
    parseKeywordLineContext
} from '../reminders/index.js';

const CLAUSE_START = '(?:^(?:[-•] )?|[,:;.]+ | (?:and|or|then|may) )';
const OBJECT_PHRASE = '(?: (?:a|an|the|up to [a-z0-9]+|target) [^().]+)?';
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
const NAMED_WITH_ACTION = new RegExp(
    `${CLAUSE_START}(?<name>[a-z][a-z-]+ with) (?<param>[A-Z][^().]+?)`
        + '\\.? \\((?<reminder>[^()]+)\\)', 'gi'
);
const NON_NAME_WORD = /\b(?:target|it|each|that|yourself|twice|times|again|instead)\b/i;
const TOKEN_SHORTHAND = /\b(create (?:a|an) (?:Treasure|Clue|Food|Blood))(?=[.,;]|$)/gi;
const NEWLINE = /\n+/;
const INLINE_PREFIX = /^to ([^,]+), /i;
const SINGULAR_PREFIX = /^(?:it's|it is)\b/i;
const PLURAL_PREFIX = /^(?:they are|they're)\b/i;
const MINIMUM_CARDS = 2;
const MAXIMUM_DISSENT = 0.2;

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

function inlinePrefix(name, reminder) {
    const lower = reminder.toLowerCase();
    return [`to ${name}`, 'to {keyword}'].find(prefix => lower.startsWith(prefix));
}

function coreReminder(name, reminder) {
    const prefix = inlinePrefix(name, reminder);
    const lower = reminder.toLowerCase();
    if (!prefix) return lower;
    return lower.slice(prefix.length + 2);
}

function namesShorterAction(name, reminder) {
    const named = reminder.match(INLINE_PREFIX)?.[1].toLowerCase();
    return Boolean(named) && name.startsWith(`${named} `);
}

function modeledText(reminder) {
    const core = reminder.replace(INLINE_PREFIX, '');
    return core[0].toUpperCase() + core.slice(1);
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
    return Object.fromEntries(reminders.map(reminder => [
        reminder,
        inlinePrefix(name, reminder) ? 'inline' : 'standalone'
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

function allCards(variants, reminders = [...variants.keys()]) {
    const cards = new Set();
    for (const reminder of reminders)
        for (const name of variants.get(reminder)) cards.add(name);
    return cards;
}

function consistentReminders(name, variants) {
    const ranked = rankVariants(variants);
    const primaryCore = coreReminder(name, ranked[0]);
    const matching = [];
    const conflicting = [];
    for (const reminder of ranked) {
        const core = coreReminder(name, reminder);
        if (core === primaryCore || isSingularPluralPair(primaryCore, core)) {
            matching.push(reminder);
            continue;
        }
        if (!core.includes(primaryCore)) conflicting.push(reminder);
    }
    const dissent = allCards(variants, conflicting).size;
    if (dissent > allCards(variants).size * MAXIMUM_DISSENT) return null;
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
        this.addNumberedActions(line, cardName);
        this.addMultiWordActions(line, cardName);
        this.addNamedWithActions(line, cardName);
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

    record(name, reminder, cardName, occurrence) {
        if (!this.actions.has(name)) this.actions.set(name, new Map());
        const variants = this.actions.get(name);
        if (!variants.has(reminder)) variants.set(reminder, new Set());
        variants.get(reminder).add(cardName);
        this.recordSample(name, reminder, occurrence);
    }

    recordSample(name, reminder, { object = '', amount = '', printed, allowPartial }) {
        if (!this.samples.has(name)) {
            this.samples.set(name, {
                object, amount, printed: new Map(), takesObject: Boolean(object),
                allowPartial: Boolean(allowPartial)
            });
        }
        const sample = this.samples.get(name);
        if (printed && !sample.printed.has(reminder))
            sample.printed.set(reminder, printed);
        if (object) sample.takesObject = true;
        if (allowPartial) sample.allowPartial = true;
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
        if (!this.isModeledSample(sample, reminders[0])) return null;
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
