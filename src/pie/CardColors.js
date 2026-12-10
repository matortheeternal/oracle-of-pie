import { COLORS } from './ColorProfile.js';
import hybridPayments from './hybridPayments.js';

const COLOR_ORDER = 'WUBRG';
const SYMBOL = /\{([^}]+)\}/g;
const COLOR_LETTER = /[WUBRG]/g;

function colorRank(color) {
    const index = COLOR_ORDER.indexOf(color);
    return index === -1 ? COLOR_ORDER.length : index;
}

function sortColors(colors) {
    return [...new Set(colors)].sort((a, b) => colorRank(a) - colorRank(b));
}

function knownColorSet(colors) {
    return new Set([...COLORS, ...colors]);
}

function isHybridCost(manaCost, colors = []) {
    const known = knownColorSet(colors);
    let hasHybrid = false;
    for (const [, symbol] of manaCost.matchAll(SYMBOL)) {
        if (!symbol.includes('/') && known.has(symbol)) return false;
        const parts = symbol.split('/').filter(part => known.has(part));
        if (parts.length > 1) hasHybrid = true;
    }
    return hasHybrid;
}

export default class CardColors {
    static fromManaCost(manaCost) {
        return new CardColors({ colors: manaCost.match(COLOR_LETTER) ?? [], manaCost });
    }

    constructor({ colors = [], manaCost = '', hybrid } = {}) {
        this.colors = sortColors(colors);
        this.hybridCost = hybrid ?? isHybridCost(manaCost, this.colors);
        this.manaCost = manaCost;
    }

    get paymentOptions() {
        const payments = hybridPayments(this.manaCost, knownColorSet(this.colors));
        return payments.map(colors => new CardColors({ colors, hybrid: false }));
    }

    withAbilityColors(abilityColors) {
        const colors = sortColors([...this.colors, ...abilityColors]);
        if (colors.length === this.colors.length) return this;
        return new CardColors({ colors, hybrid: false });
    }

    get isMonocolored() {
        return this.colors.length === 1;
    }

    get isHybrid() {
        return this.colors.length > 1 && this.hybridCost;
    }

    get isGold() {
        return this.colors.length > 1 && !this.hybridCost;
    }

    get soleColor() {
        return this.isMonocolored ? this.colors[0] : null;
    }

    toString() {
        return this.colors.join('') || 'C';
    }
}
