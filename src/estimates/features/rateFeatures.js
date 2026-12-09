import { CREATURE_REMOVAL_TAGS } from './removalScope.js';

const INTERACTION_TAGS = [
    ...CREATURE_REMOVAL_TAGS, 'lockdown', 'removal-planeswalker'
];

function interacts(parsed) {
    return INTERACTION_TAGS.some(tag => parsed.tags.has(tag));
}

export default function* rateFeatures(parsed) {
    const { manaValue } = parsed.card.printed;
    if (manaValue === null || !interacts(parsed)) return;
    yield ['rate:interactionPerMana', 1 / Math.max(manaValue, 1)];
}
