import Diagnosis from './Diagnosis.js';

const APOSTROPHE = /'/g;
const MIN_NAME_WORD = 3;

function bare(word) {
    return word.lower.replace(APOSTROPHE, '').replace(/s$/, '');
}

function nameWordSet(span) {
    const words = span.nameWords.filter(word => word.text.length >= MIN_NAME_WORD);
    return new Set(words.filter(word => word.isCapitalized).map(bare));
}

function isNameWord(word, names) {
    return word.isCapitalized && names.has(bare(word));
}

function startsNameRun(words, index, names) {
    if (index > 0) return true;
    return Boolean(words[1] && isNameWord(words[1], names));
}

export default class NameReferenceDiagnosis extends Diagnosis {
    static match(span) {
        const names = nameWordSet(span);
        const { words } = span;
        const found = words.filter((word, index) =>
            isNameWord(word, names) && startsNameRun(words, index, names));
        return found.length ? found.map(word => word.text) : null;
    }

    get id() {
        return 'own-name';
    }

    get isLikelyFalsePositive() {
        return true;
    }

    get evidence() {
        return this.state.join(' ');
    }
}
