import normalizeCardText from '../../../src/core/normalizeCardText.js';
import { spanWords } from './spanWords.js';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz\'';
const MIN_WORD_COUNT = 5;
const MIN_BIGRAM_COUNT = 20;

function increment(counts, key) {
    counts.set(key, (counts.get(key) ?? 0) + 1);
}

function addLetterEdits(edits, head, tail) {
    for (const letter of ALPHABET) {
        edits.add(head + letter + tail);
        if (tail) edits.add(head + letter + tail.slice(1));
    }
}

function editsOf(word) {
    const edits = new Set();
    for (let i = 0; i <= word.length; i++) {
        const head = word.slice(0, i);
        const tail = word.slice(i);
        if (tail) edits.add(head + tail.slice(1));
        if (tail.length > 1) edits.add(head + tail[1] + tail[0] + tail.slice(2));
        addLetterEdits(edits, head, tail);
    }
    edits.delete(word);
    return edits;
}

export default class CanonLexicon {
    static fromCorpus(cards) {
        const lexicon = new CanonLexicon();
        for (const card of cards) lexicon.addCard(card);
        return lexicon;
    }

    constructor() {
        this.words = new Map();
        this.bigrams = new Map();
    }

    addCard(card) {
        for (const face of card.faces) {
            const name = face.name ?? card.name;
            const text = normalizeCardText(face.oracle_text ?? '', name);
            this.addText(`${face.type_line ?? ''}\n${text}`);
        }
    }

    addText(text) {
        for (const line of text.split('\n')) this.addWords(spanWords(line));
    }

    addWords(words) {
        words.forEach((word, index) => {
            increment(this.words, word.lower);
            if (index) increment(this.bigrams, `${words[index - 1].lower} ${word.lower}`);
        });
    }

    countOf(word) {
        return this.words.get(word) ?? 0;
    }

    knows(word) {
        return this.countOf(word) > 0;
    }

    bigramCount(first, second) {
        return this.bigrams.get(`${first} ${second}`) ?? 0;
    }

    isAttested(first, second) {
        return this.bigramCount(first, second) > 0;
    }

    isCommonBigram(first, second) {
        return this.bigramCount(first, second) >= MIN_BIGRAM_COUNT;
    }

    neighbors(word) {
        return [...editsOf(word)].filter(edit => this.countOf(edit) >= MIN_WORD_COUNT);
    }

    correctionFor(word) {
        const candidates = this.neighbors(word);
        candidates.sort((a, b) => this.countOf(b) - this.countOf(a));
        return candidates[0] ?? null;
    }
}
