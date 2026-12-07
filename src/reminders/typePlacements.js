import Placement from './Placement.js';

const SINGULAR_DETERMINER = /\b(?:a|an|each|another|that|this|one)\s$/i;
const NOUN_FOLLOWS = /^\s+(?:[A-Z]\w*|card|cards|spell|creature|token)\b|^'s/;

export class SingularTypePlacement extends Placement {
    static matches({ prev, next }) {
        return SINGULAR_DETERMINER.test(prev) || NOUN_FOLLOWS.test(next);
    }

    get text() {
        return this.parameter.singular;
    }
}

export class PluralTypePlacement extends Placement {
    get text() {
        return this.parameter.plural;
    }
}

export const TYPE_PLACEMENTS = [
    SingularTypePlacement,
    PluralTypePlacement
];
