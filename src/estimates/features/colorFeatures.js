const COLORS = ['W', 'U', 'B', 'R', 'G'];

function colorsOf(card) {
    return card.colors ?? card.printed.colors;
}

function* unknownColors() {
    for (const color of COLORS) yield [`color:${color}`, null];
    yield ['color:count', null];
}

function* knownColors(colors) {
    for (const color of COLORS) yield [`color:${color}`, Number(colors.includes(color))];
    yield ['color:count', COLORS.filter(color => colors.includes(color)).length];
}

export default function colorFeatures({ card }) {
    const colors = colorsOf(card);
    return colors === null ? unknownColors() : knownColors(colors);
}
