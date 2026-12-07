import {
    renderReminderSegments,
    renderReminderTemplate,
    templateContextFor
} from '../reminders/index.js';

const PLACEHOLDER = /\{(\w+)\}/g;

export default class Definition {
    constructor({ name, reminder }) {
        this.name = name;
        this.reminder = reminder;
        Object.defineProperty(this, 'parsedTexts', { value: new Map() });
    }

    get hasReminder() {
        return Boolean(this.reminder);
    }

    get isToken() {
        return false;
    }

    get key() {
        return this.name.toLowerCase();
    }

    valuesFor(node) {
        return {};
    }

    templateContextFor(node, cardContext) {
        return templateContextFor(node, cardContext, this.valuesFor(node));
    }

    renderReminder(template, node, cardContext) {
        const context = this.templateContextFor(node, cardContext);
        return renderReminderTemplate(template, context);
    }

    renderReminderSegments(template, node, cardContext) {
        const context = this.templateContextFor(node, cardContext);
        return renderReminderSegments(template, context);
    }

    textFor(node, cardContext) {
        const rendered = this.renderReminder(this.reminder, node, cardContext);
        if (rendered !== null) return rendered;
        const values = this.valuesFor(node);
        const fill = (placeholder, key) => values[key] ?? placeholder;
        return this.reminder.replace(PLACEHOLDER, fill);
    }

    parse(scribe, node) {
        const text = this.textFor(node);
        if (!this.parsedTexts.has(text))
            this.parsedTexts.set(text, scribe.parseText(text));
        return this.parsedTexts.get(text);
    }
}
