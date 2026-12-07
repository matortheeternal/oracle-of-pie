import { article, upperFirst } from '../parameters/words.js';

export const SENTENCE_START = /(?:[.:]\s+|")$/;
const ARTICLE_BEFORE = /\b([Aa])n? $/;

function isSentenceStart(prev, atStart) {
    return (atStart && !prev) || SENTENCE_START.test(prev);
}

function fixArticle(prev, text) {
    return prev.replace(ARTICLE_BEFORE, (_, letter) => {
        const chosen = article(text);
        return `${letter === 'A' ? upperFirst(chosen) : chosen} `;
    });
}

function capitalize(prev, text, atStart) {
    return isSentenceStart(prev, atStart) && text ? upperFirst(text) : text;
}

export default class Placement {
    static matches() {
        return true;
    }

    constructor(parameter, prev, next, atStart = true) {
        this.parameter = parameter;
        this.prev = prev;
        this.next = next;
        this.atStart = atStart;
    }

    get isAtSentenceStart() {
        return isSentenceStart(this.prev, this.atStart);
    }

    get text() {
        return this.parameter.raw;
    }

    apply() {
        const { text } = this;
        if (text === null) return null;
        return {
            prev: fixArticle(this.prev, text),
            text: capitalize(this.prev, text, this.atStart),
            next: this.next
        };
    }
}
