import { normalizeReminderText } from '../reminders/index.js';

const NEWLINE = /\n+/;
const SINGULAR_QTY = /^(?:a|an|one)$/i;
const QUANTITY = 'an?|one|two|three|four|five|six|seven|eight|nine|ten|'
    + '\\d+|X|a number of';
const CREATE_TOKEN_REMINDER = new RegExp(
    `\\bcreates? (?<qty>${QUANTITY}) (?<name>[A-Za-z][A-Za-z-]+) tokens?`
        + '(?:[^.()]*)\\.\\s*\\((?<reminder>[^()]+)\\)', 'gi'
);
const ARTIFACT_REMINDER = /\b(?:artifact|artifacts)\b/i;
const ENCHANTMENT_REMINDER = /\b(?:enchantment|enchantments)\b/i;
const CREATURE_REMINDER = /\b(?:creature|creatures)\b/i;
const SINGULAR_SUBJECT = /^(?:it's|it is)\b/i;
const PLURAL_SUBJECT = /^(?:they are|they're|[A-Z][a-z]+ tokens are)\b/;
const MINIMUM_CARDS = 2;

function titleCase(word) {
    return word[0].toUpperCase() + word.slice(1).toLowerCase();
}

function inferTypeLine(name, reminder) {
    const types = [];
    if (ARTIFACT_REMINDER.test(reminder)) types.push('Artifact');
    if (ENCHANTMENT_REMINDER.test(reminder)) types.push('Enchantment');
    if (CREATURE_REMINDER.test(reminder)) types.push('Creature');
    const prefix = types.length ? `Token ${types.join(' ')}` : 'Token';
    return `${prefix} — ${name}`;
}

function rankReminders(occurrences) {
    const counts = new Map();
    for (const { reminder } of occurrences)
        counts.set(reminder, (counts.get(reminder) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).map(([reminder]) => reminder);
}

function tokenFormFor(reminder, singular) {
    if (SINGULAR_SUBJECT.test(reminder)) return 'singular';
    if (PLURAL_SUBJECT.test(reminder)) return 'general';
    return singular ? 'singular' : 'general';
}

function inferTokenForms(occurrences) {
    const seen = new Map();
    for (const { reminder, singular } of occurrences) {
        const forms = seen.get(reminder) ?? new Set();
        forms.add(tokenFormFor(reminder, singular));
        seen.set(reminder, forms);
    }
    const result = {};
    for (const [reminder, forms] of seen) {
        if (forms.size === 1 && forms.has('singular'))
            result[reminder] = 'singular';
    }
    return result;
}

export default class TokenReminderHarvest {
    constructor(scribe) {
        this.scribe = scribe;
        this.tokens = new Map();
    }

    isKnownToken(name) {
        return this.scribe.definitions.tokens.definitionsNamedIn(name).length > 0;
    }

    addCard(card) {
        for (const face of card.faces) {
            const text = face.oracle_text ?? face.rulesText ?? '';
            for (const line of text.split(NEWLINE))
                this.addLine(line.trim(), card.name);
        }
    }

    addLine(line, cardName) {
        for (const { groups } of line.matchAll(CREATE_TOKEN_REMINDER)) {
            const name = titleCase(groups.name);
            if (this.isKnownToken(name)) continue;
            const key = name.toLowerCase();
            if (!this.tokens.has(key)) this.tokens.set(key, { name, occurrences: [] });
            this.tokens.get(key).occurrences.push({
                reminder: normalizeReminderText(groups.reminder),
                singular: SINGULAR_QTY.test(groups.qty),
                cardName
            });
        }
    }

    definitionFor({ name, occurrences }) {
        const cards = new Set(occurrences.map(({ cardName }) => cardName));
        if (cards.size < MINIMUM_CARDS) return null;
        const reminders = rankReminders(occurrences);
        const reminderForms = inferTokenForms(occurrences);
        return {
            name,
            typeLine: inferTypeLine(name, reminders[0]),
            reminder: reminders[0],
            ...(reminders.length > 1 && { reminders }),
            ...(Object.keys(reminderForms).length && { reminderForms }),
            cards: cards.size,
            examples: [...cards].slice(0, 5)
        };
    }

    get definitions() {
        return [...this.tokens.values()]
            .map(entry => this.definitionFor(entry))
            .filter(Boolean);
    }
}
