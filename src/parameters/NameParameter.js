import KeywordParameter from './KeywordParameter.js';

const NAME_SPLIT = /[ ,]/;

export default class NameParameter extends KeywordParameter {
    static key = 'name';

    static match(text, context = {}) {
        if (!context.cardNames?.has(text)) return null;
        const legendary = Boolean(context.legendary?.has(text));
        return { parameter: new this(text, legendary), length: text.length };
    }

    constructor(raw, legendary = false) {
        super(raw);
        this.legendary = legendary;
    }

    get short() {
        return this.legendary ? this.raw.split(NAME_SPLIT)[0] : this.raw;
    }

    detections() {
        return [{ form: this.raw }, { form: this.short }];
    }
}
