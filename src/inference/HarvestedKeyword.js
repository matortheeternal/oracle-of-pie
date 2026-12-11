import inferReminderForms from './inferReminderForms.js';
import inferReminderTypes from './inferReminderTypes.js';
import {
    detectReminderTemplate,
    hasTemplateMarkers,
    renderReminderTemplate
} from '../reminders/index.js';

function rankReminders(occurrences) {
    const counts = new Map();
    for (const { reminder } of occurrences)
        counts.set(reminder, (counts.get(reminder) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).map(([reminder]) => reminder);
}

function reproducesAll(template, entries) {
    if (!entries.length) return false;
    return entries.every(({ rawText, context }) =>
        context && renderReminderTemplate(template, context) === rawText);
}

function absorbInto(target, candidates, byReminder) {
    const entries = byReminder.get(target) ?? [];
    for (const candidate of candidates) {
        if (candidate === target) continue;
        if (reproducesAll(candidate, entries)) return candidate;
    }
    return target;
}

function selfGeneralized(entry) {
    if (!entry.self || entry.type !== 'static') return entry.reminder;
    return detectReminderTemplate(entry.reminder, { self: entry.self });
}

function mergeSelfVariants(occurrences) {
    const groups = new Map();
    for (const entry of occurrences) {
        const generalized = selfGeneralized(entry);
        if (generalized === entry.reminder) continue;
        const types = groups.get(generalized) ?? new Set();
        types.add(entry.self);
        groups.set(generalized, types);
    }
    return occurrences.map(entry => {
        const generalized = selfGeneralized(entry);
        if ((groups.get(generalized)?.size ?? 0) < 2) return entry;
        return { ...entry, reminder: generalized };
    });
}

function standaloneReminder(reminder, shorter) {
    return shorter.find(candidate =>
        candidate.length < reminder.length
        && (reminder.endsWith(` ${candidate}`) || reminder.startsWith(`${candidate} `))
    ) ?? reminder;
}

function collapseCombinedReminders(occurrences) {
    const unique = [...new Set(occurrences.map(entry => entry.reminder))]
        .sort((a, b) => a.length - b.length);
    if (unique.length < 2) return occurrences;
    return occurrences.map(entry => ({
        ...entry,
        reminder: standaloneReminder(entry.reminder, unique)
    }));
}

function mergeOccurrences(occurrences) {
    const withSelf = collapseCombinedReminders(mergeSelfVariants(occurrences));
    const byReminder = new Map();
    for (const entry of withSelf) {
        const list = byReminder.get(entry.reminder) ?? [];
        list.push(entry);
        byReminder.set(entry.reminder, list);
    }
    const templates = [...byReminder.keys()].filter(hasTemplateMarkers);
    if (!templates.length) return withSelf;
    const mapping = new Map();
    for (const reminder of byReminder.keys())
        mapping.set(reminder, absorbInto(reminder, templates, byReminder));
    return withSelf.map(entry => ({
        ...entry,
        reminder: mapping.get(entry.reminder) ?? entry.reminder
    }));
}

export default class HarvestedKeyword {
    constructor(name) {
        this.name = name;
        this.occurrences = [];
    }

    add(reminder, cardName, type, details = {}) {
        this.occurrences.push({ reminder, cardName, type, ...details });
    }

    toJSON(grants = []) {
        const merged = mergeOccurrences([...this.occurrences, ...grants]);
        const sharedOnly = merged.every(entry => entry.requiresSharedReminder);
        const cards = new Set(merged.map(({ cardName }) => cardName));
        const uniqueReminders = new Set(merged.map(entry => entry.reminder));
        if (sharedOnly && (cards.size < 2 || uniqueReminders.size > 1))
            return null;
        const reminders = rankReminders(merged);
        const reminderTypes = inferReminderTypes(merged);
        const reminderForms = inferReminderForms(merged);
        return {
            name: this.name, reminder: reminders[0], reminders, cards: cards.size,
            examples: [...cards].slice(0, 5),
            reminderVariants: reminders.length,
            ...(Object.keys(reminderTypes).length && { reminderTypes }),
            ...(Object.keys(reminderForms).length && { reminderForms })
        };
    }
}
