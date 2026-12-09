function printedStats(card, face) {
    return {
        manaCost: face.mana_cost ?? null,
        power: face.power ?? null,
        toughness: face.toughness ?? null,
        rarity: card.rarity ?? null
    };
}

export default function parsePrintedFace(scribe, card, face) {
    return scribe.parseFace({
        name: face.name,
        typeLine: face.type_line ?? card.type_line ?? '',
        ...printedStats(card, face),
        text: face.oracle_text ?? '',
        loyalty: face.loyalty ?? null,
        faceCount: card.faces.length,
        colors: face.colors ?? null
    });
}
