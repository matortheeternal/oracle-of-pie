import Diagnosis from './Diagnosis.js';

const NOT_RULES = /[!?]/;

export default class NonRulesDiagnosis extends Diagnosis {
    static match(span) {
        return NOT_RULES.test(span.raw) ? true : null;
    }

    get id() {
        return 'non-rules';
    }
}
