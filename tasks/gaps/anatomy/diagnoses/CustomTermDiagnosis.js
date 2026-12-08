import Diagnosis from './Diagnosis.js';

export default class CustomTermDiagnosis extends Diagnosis {
    static match(span) {
        const words = span.unknownWords.map(word => word.lower);
        return words.length ? [...new Set(words)] : null;
    }

    get id() {
        return 'custom-term';
    }

    get evidence() {
        return this.state.join(' ');
    }
}
