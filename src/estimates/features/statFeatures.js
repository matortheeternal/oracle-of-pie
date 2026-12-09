import enteringStats from './enteringStats.js';

const CHEAP_MANA_VALUE = 2;
const EXPENSIVE_MANA_VALUE = 5;
const TYPE_WORD_SEPARATOR = /[\s—]+/;
const TYPE_WORDS = [
    'Creature', 'Instant', 'Sorcery', 'Enchantment', 'Artifact', 'Planeswalker',
    'Aura', 'Equipment', 'Vehicle', 'Saga'
];

function difference(left, right) {
    return left === null || right === null ? null : left - right;
}

function* typeFeatures(card) {
    const words = new Set(card.typeLine.split(TYPE_WORD_SEPARATOR));
    for (const word of TYPE_WORDS)
        yield [`type:${word.toLowerCase()}`, Number(words.has(word))];
}

function* manaValueFeatures({ manaValue }) {
    if (manaValue === null) return;
    yield ['stat:manaValue', manaValue];
    yield ['stat:cheap', Number(manaValue <= CHEAP_MANA_VALUE)];
    yield ['stat:expensive', Number(manaValue >= EXPENSIVE_MANA_VALUE)];
}

function* bodyFeatures({ manaValue, powerValue, toughnessValue }) {
    yield ['stat:power', powerValue];
    yield ['stat:toughness', toughnessValue];
    yield ['stat:powerOverManaValue', difference(powerValue, manaValue)];
    yield ['stat:toughnessOverPower', difference(toughnessValue, powerValue)];
}

export default function* statFeatures(parsed) {
    const { card } = parsed;
    yield* typeFeatures(card);
    yield* manaValueFeatures(card.printed);
    if (card.isCreature) yield* bodyFeatures(enteringStats(parsed));
}
