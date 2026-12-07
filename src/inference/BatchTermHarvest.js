import { CANON_BATCH_REMINDERS } from '../reminders/canonCatalog.js';

const BATCH_REMINDER = /\(([A-Z][^()]{8,140} are ([a-z]{3,20})s?\.)\)/g;
const CANON_BATCH_KEYS = new Set([
    ...Object.keys(CANON_BATCH_REMINDERS),
    'modification', 'modifications'
]);

function singularize(word) {
    if (word.endsWith('ies')) return `${word.slice(0, -3)}y`;
    if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
    return word;
}

function capitalize(word) {
    return word[0].toUpperCase() + word.slice(1);
}

function addFaceBatches(entries, cardName, text) {
    for (const match of text.matchAll(BATCH_REMINDER)) {
        const reminder = match[1].trim();
        const key = singularize(match[2].toLowerCase());
        if (CANON_BATCH_KEYS.has(key)) continue;
        const entry = entries.get(key) ?? {
            name: capitalize(key),
            reminders: new Map(),
            cards: new Set()
        };
        entry.reminders.set(reminder, (entry.reminders.get(reminder) ?? 0) + 1);
        entry.cards.add(cardName);
        entries.set(key, entry);
    }
}

export default class BatchTermHarvest {
    #entries = new Map();

    addCard(card) {
        for (const face of card.faces ?? []) {
            addFaceBatches(
                this.#entries, card.name ?? '', face.oracle_text ?? face.rulesText ?? ''
            );
        }
    }

    get definitions() {
        const results = [];
        for (const entry of this.#entries.values()) {
            const reminders = [...entry.reminders.entries()]
                .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
                .map(([text]) => text);
            results.push({
                name: entry.name,
                reminder: reminders[0],
                ...(reminders.length > 1 && { reminders }),
                cards: entry.cards.size,
                examples: [...entry.cards].slice(0, 5)
            });
        }
        return results.sort((a, b) => b.cards - a.cards || a.name.localeCompare(b.name));
    }
}
