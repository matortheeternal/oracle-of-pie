const INTERACTION_TAGS = [
    'spot-removal', 'removal-creature', 'lockdown', 'removal-planeswalker'
];

function interacts(parsed) {
    return INTERACTION_TAGS.some(tag => parsed.tags.has(tag));
}

export default function* rateFeatures(parsed) {
    const { manaValue } = parsed.card.printed;
    if (manaValue === null || !interacts(parsed)) return;
    yield ['rate:interactionPerMana', 1 / Math.max(manaValue, 1)];
}
