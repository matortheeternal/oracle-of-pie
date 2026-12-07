const TITLE_SPLIT = /\s*[+/]\s*/;
const NORMAL_RARITIES = new Set(['common', 'uncommon', 'rare', 'mythic']);
const HELPER_TEMPLATE = /mechanic|emblem|token|dungeon|helper/i;
const HELPER_TYPE = /^(?:|emblem|dungeon|token|helper|reminder)$/i;
const PHRASE_WORDS = /^[A-Za-z]+(?: [A-Za-z]+){1,4}$/;
const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;
const MINIMUM_CARDS = 2;

function escapeRegex(text) {
    return text.replace(REGEX_SPECIAL, '\\$&');
}

function isHelperRarity(rarity) {
    return Boolean(rarity && !NORMAL_RARITIES.has(rarity));
}

function faceTypeLine(face) {
    return (face.typeLine ?? face.type_line ?? face.superType ?? '').trim();
}

function isHelperFace(face) {
    const rarity = face.rarity?.trim().toLowerCase();
    if (isHelperRarity(rarity) || HELPER_TEMPLATE.test(face.template ?? '')) return true;
    if (rarity || face.template) return false;
    return HELPER_TYPE.test(faceTypeLine(face));
}

function isHelperCard(card) {
    return card.faces.some(isHelperFace);
}

function addCardPhrases(phrases, card) {
    if (!isHelperCard(card)) return;
    for (const part of (card.name ?? '').split(TITLE_SPLIT)) {
        const trimmed = part.trim();
        const key = trimmed.toLowerCase();
        if (PHRASE_WORDS.test(trimmed) && !phrases.has(key))
            phrases.set(key, card.name ?? '');
    }
}

function candidatePhrases(cards) {
    const phrases = new Map();
    for (const card of cards) addCardPhrases(phrases, card);
    return [...phrases.entries()];
}

function cardUsesPhrase(card, pattern) {
    return card.faces.some(face => {
        const text = face.oracle_text ?? face.rulesText ?? '';
        return pattern.test(text);
    });
}

export default class CompanionActionHarvest {
    constructor(scribe) {
        this.scribe = scribe;
    }

    harvest(cards) {
        const results = [];
        for (const [phrase, linkedCard] of candidatePhrases(cards)) {
            if (this.scribe.parseText(`${phrase}.`).isRecognized) continue;
            const pattern = new RegExp(
                `(?:^|[,:;.]+ | (?:and|or|then|may) )${escapeRegex(phrase)}[.,;]`, 'im'
            );
            const matched = cards.filter(card => cardUsesPhrase(card, pattern));
            if (matched.length < MINIMUM_CARDS) continue;
            results.push({
                name: phrase[0].toUpperCase() + phrase.slice(1),
                special: true,
                linkedCard,
                reminder: '',
                cards: matched.length,
                examples: matched.slice(0, 5).map(card => card.name)
            });
        }
        return results;
    }
}
