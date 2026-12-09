import { ManaCost } from 'mana-scribe';

const PRINTED_NUMBER = /^[+-]?\d+$/;

function printedNumber(value) {
    const text = String(value ?? '').trim();
    return PRINTED_NUMBER.test(text) ? Number.parseInt(text, 10) : null;
}

export default class PrintedStats {
    constructor({ manaCost = null, power = null, toughness = null, rarity = null } = {}) {
        this.manaCost = manaCost;
        this.rarity = rarity?.toLowerCase() ?? null;
        this.power = power;
        this.toughness = toughness;
    }

    get cost() {
        if (this.manaCost === null) return null;
        this.cachedCost ??= ManaCost.parse(this.manaCost);
        return this.cachedCost;
    }

    get manaValue() {
        return this.cost?.cmc ?? null;
    }

    get colors() {
        return this.cost?.colors ?? null;
    }

    get powerValue() {
        return printedNumber(this.power);
    }

    get toughnessValue() {
        return printedNumber(this.toughness);
    }
}
