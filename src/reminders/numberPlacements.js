import Placement from './Placement.js';

const MANA_SYMBOL_START = /^\{[WUBRGC]\}/;
const STAT_PREFIX = /(?:[+-]|\/[+-]?)$/;
const DIGIT_PREFIX = new RegExp(
    '\\b(?:mana value|total power|power|toughness|loyalty|life total|charge|add) $', 'i'
);
const DIGIT_SUFFIX = new RegExp(
    '^\\s*(?:life|damage|or more|or less|or greater|or fewer|/|\\{)', 'i'
);

export class MultiplierPlacement extends Placement {
    static matches({ next }) {
        return next.startsWith(' that many');
    }

    get text() {
        return this.parameter.multiplier;
    }

    apply() {
        const result = super.apply();
        if (result && !result.text) result.next = result.next.slice(1);
        return result;
    }
}

export class RepeatedSymbolPlacement extends Placement {
    static matches({ next }) {
        return MANA_SYMBOL_START.test(next);
    }

    get text() {
        if (this.parameter.isX) return `${this.parameter.raw} `;
        const symbol = this.next.slice(0, 3);
        return symbol.repeat(Math.max(0, this.parameter.value - 1));
    }
}

export class DigitPlacement extends Placement {
    static matches({ prev, next }) {
        return STAT_PREFIX.test(prev)
            || DIGIT_PREFIX.test(prev)
            || DIGIT_SUFFIX.test(next);
    }

    get text() {
        return this.parameter.raw;
    }
}

export class WordNumberPlacement extends Placement {
    get text() {
        return this.parameter.word;
    }
}

export const NUMBER_PLACEMENTS = [
    MultiplierPlacement,
    RepeatedSymbolPlacement,
    DigitPlacement,
    WordNumberPlacement
];
