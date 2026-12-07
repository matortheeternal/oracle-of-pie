import { hasTemplateMarkers } from '../reminders/index.js';

function occurrenceForm(context) {
    const parameters = context?.parameters ?? [];
    if (parameters.some(entry => entry.parameter?.value === 1)) return 'singular';
    if (parameters.some(entry => entry.parameter?.isX)) return 'variable';
    return 'general';
}

function tallyForms(occurrences) {
    const byReminder = new Map();
    for (const { reminder, context } of occurrences) {
        const entry = byReminder.get(reminder) ?? new Set();
        entry.add(occurrenceForm(context));
        byReminder.set(reminder, entry);
    }
    return byReminder;
}

export default function inferReminderForms(occurrences) {
    const forms = {};
    for (const [reminder, seen] of tallyForms(occurrences)) {
        if (hasTemplateMarkers(reminder) || seen.size !== 1) continue;
        const [only] = seen;
        if (only !== 'general') forms[reminder] = only;
    }
    return forms;
}
