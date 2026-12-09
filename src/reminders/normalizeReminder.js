import straightenQuotes from '../core/straightenQuotes.js';

const EXTRA_SPACES = /[ \t]{2,}/g;

export function normalizeReminderText(text) {
    return straightenQuotes(text ?? '')
        .replace(EXTRA_SPACES, ' ')
        .trim();
}
