import { NUMBER_PATTERN, numberValue } from './numberWords.js';

const LEADING_COUNT = new RegExp(`^(${NUMBER_PATTERN})\\b`, 'i');
const TOKEN_PT = /\b(\d+)\/(\d+)\b/;

function fixedNumber(value) {
    return Number.isFinite(value) ? value : null;
}

export default class TokenQuantity {
    constructor(description) {
        this.description = description ?? '';
    }

    get count() {
        const match = this.description.match(LEADING_COUNT);
        return match ? fixedNumber(numberValue(match[1])) : null;
    }

    get stats() {
        const match = this.description.match(TOKEN_PT);
        return match ? { power: Number(match[1]), toughness: Number(match[2]) } : null;
    }

    get totalStats() {
        const { count, stats } = this;
        if (count === null || !stats) return null;
        return count * (stats.power + stats.toughness);
    }
}
