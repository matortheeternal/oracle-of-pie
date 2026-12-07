import KeywordParameter from './KeywordParameter.js';
import { NUMBER_WORDS, MULTIPLIERS } from './words.js';

const NUMBER_PATTERN = /^(\d+|X|N)(?![\w'/])/;

export default class NumberParameter extends KeywordParameter {
    static key = 'number';

    static match(text) {
        const match = text.match(NUMBER_PATTERN);
        if (!match) return null;
        return { parameter: new this(match[1]), length: match[0].length };
    }

    constructor(raw) {
        super(raw);
        this.isX = raw === 'X' || raw === 'N';
        this.value = this.isX ? null : Number(raw);
    }

    get word() {
        return this.isX ? this.raw : NUMBER_WORDS[this.value] ?? this.raw;
    }

    get multiplier() {
        if (this.isX) return null;
        return MULTIPLIERS[this.value] ?? `${this.word} times`;
    }

    get repeatedSymbol() {
        if (this.isX || this.value < 2) return null;
        return new RegExp(
            `(?<![}\\w])(\\{[WUBRGC]\\})\\1{${this.value - 1}}(?!\\{)`, 'g'
        );
    }

    detections() {
        if (this.value === 1) return [];
        const forms = [
            { form: `${this.multiplier} that many`, replace: m => `${m} that many` },
            { form: `+${this.raw}/+${this.raw}`, replace: m => `+${m}/+${m}` },
            { regex: this.repeatedSymbol, replace: (m, symbol) => `${m}${symbol}` },
            { form: this.word, skip: this.isX },
            { form: this.raw }
        ];
        return forms.filter(form => !form.skip && (form.form || form.regex));
    }
}
