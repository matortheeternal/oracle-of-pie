const STRICT_PIP = 'coloredMana';
const COMFORTABLE_PIPS = 2;

function pipsByColor(cost) {
    const counts = new Map();
    for (const symbol of cost.symbols) {
        if (symbol.type !== STRICT_PIP) continue;
        const [color] = symbol.colors;
        counts.set(color, (counts.get(color) ?? 0) + 1);
    }
    return counts;
}

export default function* costFeatures({ card }) {
    const { cost } = card.printed;
    if (!cost) return;
    const counts = [...pipsByColor(cost).values()];
    yield ['cost:coloredPips', counts.reduce((sum, count) => sum + count, 0)];
    const heaviest = Math.max(0, ...counts);
    yield ['cost:heaviestColor', Math.min(heaviest, COMFORTABLE_PIPS)];
    yield ['cost:excessPips', Math.max(heaviest - COMFORTABLE_PIPS, 0)];
}
