import { NotImplementedError } from '../../../../src/core/customErrors.js';

export default class Diagnosis {
    static match(span) {
        throw new NotImplementedError('match');
    }

    constructor(span, state) {
        this.span = span;
        this.state = state;
    }

    get id() {
        throw new NotImplementedError('id');
    }

    get isLikelyFalsePositive() {
        return false;
    }

    get evidence() {
        return null;
    }
}
