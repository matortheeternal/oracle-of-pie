import Diagnosis from './Diagnosis.js';

export default class CanonWordingDiagnosis extends Diagnosis {
    static match(span) {
        return span.unattestedBigrams.length ? null : true;
    }

    get id() {
        return 'canon-wording';
    }

    get isLikelyFalsePositive() {
        return true;
    }
}
