import Diagnosis from './Diagnosis.js';

export default class UnusualWordingDiagnosis extends Diagnosis {
    static match(span) {
        return span.unattestedBigrams.map(([first, second]) =>
            `${first.lower} ${second.lower}`);
    }

    get id() {
        return 'unusual-wording';
    }

    get evidence() {
        return this.state.join(', ');
    }
}
