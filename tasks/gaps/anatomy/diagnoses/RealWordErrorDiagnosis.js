import Diagnosis from './Diagnosis.js';

function firstWordFix(lexicon, first, second) {
    const fix = lexicon.neighbors(first.lower)
        .find(candidate => lexicon.isCommonBigram(candidate, second.lower));
    return fix ? `${first.lower} ${second.lower} → ${fix} ${second.lower}` : null;
}

function secondWordFix(lexicon, first, second) {
    const fix = lexicon.neighbors(second.lower)
        .find(candidate => lexicon.isCommonBigram(first.lower, candidate));
    return fix ? `${first.lower} ${second.lower} → ${first.lower} ${fix}` : null;
}

function bigramFix(lexicon, [first, second]) {
    return firstWordFix(lexicon, first, second) ?? secondWordFix(lexicon, first, second);
}

export default class RealWordErrorDiagnosis extends Diagnosis {
    static match(span) {
        const fixes = span.unattestedBigrams.map(pair => bigramFix(span.lexicon, pair));
        const found = fixes.filter(Boolean);
        return found.length ? found : null;
    }

    get id() {
        return 'real-word-error';
    }

    get isLikelyFalsePositive() {
        return true;
    }

    get evidence() {
        return this.state.join(', ');
    }
}
