import { TYPE_WORDS, QUALIFIER_WORDS } from '../../src/phrases/vocabulary.js';

const OBJECT_NOUN = '(?:creature|artifact|enchantment|land|planeswalker|battle'
    + '|permanent|spell|card|token)s?';
const QUALIFIER_SLOT = new RegExp(
    '(?:^|[^a-z-])(?:a|an|target|each|another|other|any|all|nonland|nontoken) '
        + `([a-z]{4,}) ${OBJECT_NOUN}\\b`, 'gi'
);
const ZONE_OWNER = '(?:your|their|an opponent\'s|its owner\'s|each player\'s'
    + '|target player\'s)';
const ZONE_SLOT = new RegExp(
    `\\b(?:in|from|into|to) ${ZONE_OWNER} ([a-z]{4,})\\b(?![a-z'-])`, 'gi'
);
const MINIMUM_CARDS = 2;

function recordMatches(counts, text, pattern, cardName, isAllowed) {
    for (const match of text.matchAll(pattern)) {
        const word = match[1].toLowerCase();
        if (!isAllowed(word)) continue;
        if (!counts.has(word)) counts.set(word, new Set());
        counts.get(word).add(cardName);
    }
}

function repeatedWords(counts) {
    return [...counts.entries()]
        .filter(([, cards]) => cards.size >= MINIMUM_CARDS)
        .sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]))
        .map(([word]) => word);
}

export default class CustomVocabularyHarvest {
    constructor(lexicon) {
        this.lexicon = lexicon;
        this.qualifierCards = new Map();
        this.zoneCards = new Map();
    }

    isCustomWord(word) {
        if (Object.hasOwn(TYPE_WORDS, word) || QUALIFIER_WORDS.has(word)) return false;
        return !this.lexicon.knows(word);
    }

    addCard(card) {
        const allow = word => this.isCustomWord(word);
        for (const face of card.faces ?? []) {
            const text = face.oracle_text ?? face.rulesText ?? '';
            recordMatches(this.qualifierCards, text, QUALIFIER_SLOT, card.name, allow);
            recordMatches(this.zoneCards, text, ZONE_SLOT, card.name, allow);
        }
    }

    get qualifiers() {
        return repeatedWords(this.qualifierCards);
    }

    get zones() {
        return repeatedWords(this.zoneCards);
    }
}
