import {
    detectReminderTemplate,
    normalizeReminderText,
    parseKeywordLineContext
} from '../../reminders/index.js';

const NAME = '[A-Z][a-z]+(?:[ -][a-z]+)?';
const ATOM = '(?:\\{[^}]+\\})+|\\d+|X';
const PARAMETER = `(?:(?:\\s*—\\s*| )(?:${ATOM})(?:\\s*—\\s*[^()]+)?|\\s*—\\s*[^()]+)`;
const REMINDER_LINE = new RegExp(`^(${NAME})(${PARAMETER})? \\(([^)]+)\\)$`);
const LEADING_SEPARATOR = /^(?:\s*—\s*| )/;

export default class ReminderLineHarvester {
    static match(line) {
        const match = line.match(REMINDER_LINE);
        if (!match || match[2]?.includes(':')) return null;
        return match;
    }

    constructor(match) {
        [, this.name, this.rawParameter, this.text] = match;
        this.text = normalizeReminderText(this.text);
        this.parameter = this.rawParameter?.replace(LEADING_SEPARATOR, '') ?? '';
        this.context = this.parameter
            ? parseKeywordLineContext(this.name, this.parameter)
            : null;
    }

    get reminderType() {
        return 'static';
    }

    get reminder() {
        if (!this.context) return this.text;
        return detectReminderTemplate(this.text, this.context);
    }
}
