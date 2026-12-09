const RARITIES = ['common', 'uncommon', 'rare', 'mythic'];

function* knownRarity(rarity) {
    for (const name of RARITIES) yield [`rarity:${name}`, Number(rarity === name)];
}

function* unknownRarity() {
    for (const name of RARITIES) yield [`rarity:${name}`, null];
}

export default function rarityFeatures({ card }) {
    const rarity = card.printed.rarity;
    return rarity === null ? unknownRarity() : knownRarity(rarity);
}
