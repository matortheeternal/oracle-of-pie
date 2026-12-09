function faces(card) {
    return card.card_faces ?? [card];
}

function describeFace(face) {
    return {
        name: face.name,
        type_line: face.type_line,
        mana_cost: face.mana_cost,
        power: face.power,
        toughness: face.toughness,
        colors: face.colors,
        image: face.image_uris?.normal,
        oracle_text: face.oracle_text ?? ''
    };
}

function cardColors(card) {
    return card.colors ?? [...new Set(faces(card).flatMap(face => face.colors ?? []))];
}

export default function describeCard(card, tags = []) {
    return {
        oracle_id: card.oracle_id,
        name: card.name,
        released_at: card.released_at,
        set: card.set,
        rarity: card.rarity,
        colors: cardColors(card),
        color_identity: card.color_identity,
        mana_cost: faces(card).map(face => face.mana_cost ?? '').join(' // '),
        type_line: card.type_line,
        layout: card.layout,
        keywords: card.keywords,
        scryfall_uri: card.scryfall_uri,
        image: card.image_uris?.normal ?? card.card_faces?.[0]?.image_uris?.normal,
        faces: faces(card).map(describeFace),
        tags
    };
}
