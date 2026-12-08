import Diagnosis from './Diagnosis.js';

const CURLY_QUOTE = /[‘’“”]/;
const UNSPACED_EM_DASH = /\S—|—\S/;
const EN_DASH_OR_MINUS = /[–−]/;
const EXTRA_SPACE = /\u00a0| {2}/;

const QUIRKS = [
    { name: 'curly quote or apostrophe', pattern: CURLY_QUOTE },
    { name: 'unspaced em dash', pattern: UNSPACED_EM_DASH },
    { name: 'en dash or minus sign', pattern: EN_DASH_OR_MINUS },
    { name: 'non-breaking or doubled space', pattern: EXTRA_SPACE }
];

export default class FormattingDiagnosis extends Diagnosis {
    static match(span) {
        return QUIRKS.find(quirk => quirk.pattern.test(span.raw)) ?? null;
    }

    get id() {
        return 'formatting';
    }

    get isLikelyFalsePositive() {
        return true;
    }

    get evidence() {
        return this.state.name;
    }
}
