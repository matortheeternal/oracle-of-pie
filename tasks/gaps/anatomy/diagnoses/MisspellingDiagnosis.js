import Diagnosis from './Diagnosis.js';

const MIN_LENGTH = 4;

function isCandidate(word, index) {
    return word.text.length >= MIN_LENGTH && (index === 0 || !word.isCapitalized);
}

export default class MisspellingDiagnosis extends Diagnosis {
    static match(span) {
        const corrections = [];
        for (const word of span.unknownWords) {
            if (!isCandidate(word, span.words.indexOf(word))) continue;
            const correction = span.lexicon.correctionFor(word.lower);
            if (correction) corrections.push(`${word.lower} → ${correction}`);
        }
        return corrections.length ? corrections : null;
    }

    get id() {
        return 'misspelling';
    }

    get isLikelyFalsePositive() {
        return true;
    }

    get evidence() {
        return this.state.join(', ');
    }
}
