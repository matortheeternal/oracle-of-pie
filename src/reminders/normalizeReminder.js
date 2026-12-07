const CURLY_APOSTROPHE = /[\u2018\u2019]/g;
const CURLY_QUOTES = /[\u201C\u201D]/g;
const EXTRA_SPACES = /[ \t]{2,}/g;

export function normalizeReminderText(text) {
    return (text ?? '')
        .replace(CURLY_APOSTROPHE, '\'')
        .replace(CURLY_QUOTES, '"')
        .replace(EXTRA_SPACES, ' ')
        .trim();
}
