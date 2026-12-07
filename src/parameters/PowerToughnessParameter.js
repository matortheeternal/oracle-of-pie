import KeywordParameter from './KeywordParameter.js';

const PT_PATTERN = /^(\d+|X)\/(\d+|X)/;

export default class PowerToughnessParameter extends KeywordParameter {
    static key = 'pt';

    static match(text) {
        const match = text.match(PT_PATTERN);
        if (!match) return null;
        return { parameter: new this(match[0]), length: match[0].length };
    }

    detections() {
        return [{ form: this.raw }];
    }
}
