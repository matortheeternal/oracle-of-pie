const CURLY_APOSTROPHE = /[‘’]/g;
const CURLY_QUOTES = /[“”]/g;

export default function straightenQuotes(text) {
    return text.replace(CURLY_APOSTROPHE, '\'').replace(CURLY_QUOTES, '"');
}
