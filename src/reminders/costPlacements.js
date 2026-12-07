import Placement from './Placement.js';

const THIRD_PERSON_SUBJECT = /(?:player|opponent|they) $/i;
const VERB_POSITION = /(?:\b(?:may|you|to|must|and|or)|,) $/i;

export class ThirdPersonCostPlacement extends Placement {
    static matches({ prev }) {
        return THIRD_PERSON_SUBJECT.test(prev);
    }

    get text() {
        return this.parameter.thirdPerson;
    }
}

export class SecondPersonCostPlacement extends Placement {
    static matches({ prev }) {
        return VERB_POSITION.test(prev);
    }

    get text() {
        return this.parameter.secondPerson;
    }
}

export class NounCostPlacement extends Placement {
    get text() {
        if (this.parameter.isMana) return this.parameter.raw;
        return this.isAtSentenceStart ? this.parameter.raw : null;
    }
}

export const COST_PLACEMENTS = [
    ThirdPersonCostPlacement,
    SecondPersonCostPlacement,
    NounCostPlacement
];
