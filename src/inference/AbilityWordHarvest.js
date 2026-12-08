import { DEFAULT_KEYWORDS } from '../defaultKeywords.js';
import { CANON_ABILITY_WORDS } from '../reminders/canonCatalog.js';
import { CANON_REMINDERS } from '../reminders/canonReminders.js';
import { TYPE_WORDS } from '../phrases/vocabulary.js';

const ABILITY_WORD_LINE = /^([A-Z][A-Za-z0-9 '!]{1,28}?) [—–-] /gm;
const EXCLUDED_PREFIXES = new Set([
    ...CANON_ABILITY_WORDS.map(name => name.toLowerCase()),
    ...DEFAULT_KEYWORDS.map(name => name.toLowerCase()),
    ...Object.keys(CANON_REMINDERS),
    'choose one', 'choose two', 'choose three', 'choose up to two',
    'tier 1', 'tier 2', 'tier 3'
]);
const CHAPTER_LABEL = /^[IVX]+$/;
const MINIMUM_CARDS = 2;

function isCandidate(name) {
    const key = name.toLowerCase();
    if (EXCLUDED_PREFIXES.has(key) || Object.hasOwn(TYPE_WORDS, key)) return false;
    return !CHAPTER_LABEL.test(name);
}

function addFacePrefixes(found, text) {
    for (const match of text.matchAll(ABILITY_WORD_LINE)) {
        const name = match[1].trim();
        const key = name.toLowerCase();
        if (isCandidate(name) && !found.has(key)) found.set(key, name);
    }
}

function cardPrefixes(card) {
    const found = new Map();
    for (const face of card.faces ?? [])
        addFacePrefixes(found, face.oracle_text ?? face.rulesText ?? '');
    return found;
}

export default class AbilityWordHarvest {
    #entries = new Map();

    addCard(card) {
        for (const [key, name] of cardPrefixes(card)) {
            const entry = this.#entries.get(key) ?? { name, cards: [] };
            entry.cards.push(card.name ?? '');
            this.#entries.set(key, entry);
        }
    }

    definitions(excludedKeys = new Set()) {
        const results = [];
        for (const [key, entry] of this.#entries) {
            if (excludedKeys.has(key) || entry.cards.length < MINIMUM_CARDS) continue;
            results.push({
                name: entry.name,
                cards: entry.cards.length,
                examples: entry.cards.slice(0, 5)
            });
        }
        return results.sort((a, b) => b.cards - a.cards || a.name.localeCompare(b.name));
    }
}
