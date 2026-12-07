import KeywordDefinition from './KeywordDefinition.js';

export default class KeywordActionDefinition extends KeywordDefinition {
    constructor({
        findsRandomCard = false,
        takesObject = false,
        special = false,
        ...spec
    }) {
        super(spec);
        this.findsRandomCard = findsRandomCard;
        this.takesObject = takesObject;
        this.special = Boolean(special);
    }

    valuesFor(effect) {
        return { parameter: effect.amountText ?? '' };
    }
}
