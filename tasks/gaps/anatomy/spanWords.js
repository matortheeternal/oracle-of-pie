const WORD = /\p{L}[\p{L}'’]*(?:-\p{L}[\p{L}'’]*)*/gu;
const CURLY_APOSTROPHE = /’/g;
const CAPITALIZED = /^\p{Lu}/u;

function wordOf(match) {
    const text = match[0].replace(CURLY_APOSTROPHE, '\'');
    return {
        text,
        lower: text.toLowerCase(),
        offset: match.index,
        isCapitalized: CAPITALIZED.test(text)
    };
}

export function spanWords(span) {
    return [...span.matchAll(WORD)].map(wordOf);
}
