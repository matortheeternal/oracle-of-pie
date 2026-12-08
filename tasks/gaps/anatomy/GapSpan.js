import { spanWords } from './spanWords.js';

const PROJECT_SEPARATOR = '/';
const PROJECT_SEGMENTS = 2;

export default class GapSpan {
    constructor({ raw, context, kind, cardId, cardName }, lexicon) {
        this.raw = raw;
        this.context = context;
        this.kind = kind;
        this.cardId = cardId;
        this.cardName = cardName;
        this.lexicon = lexicon;
    }

    get cardKey() {
        return `${this.cardName} [${this.cardId}]`;
    }

    get project() {
        return this.cardId.split(PROJECT_SEPARATOR).slice(0, PROJECT_SEGMENTS)
            .join(PROJECT_SEPARATOR);
    }

    get words() {
        this.cachedWords ??= spanWords(this.raw);
        return this.cachedWords;
    }

    get nameWords() {
        this.cachedNameWords ??= spanWords(this.cardName);
        return this.cachedNameWords;
    }

    get unknownWords() {
        this.cachedUnknownWords ??= this.words.filter(word =>
            !this.lexicon.knows(word.lower));
        return this.cachedUnknownWords;
    }

    get bigrams() {
        return this.words.slice(1).map((word, index) => [this.words[index], word]);
    }

    get unattestedBigrams() {
        this.cachedUnattested ??= this.bigrams.filter(([first, second]) =>
            this.lexicon.knows(first.lower) && this.lexicon.knows(second.lower)
            && !this.lexicon.isAttested(first.lower, second.lower));
        return this.cachedUnattested;
    }
}
