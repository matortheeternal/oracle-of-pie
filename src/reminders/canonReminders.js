import RAW_REMINDERS from './canonReminders.json' with { type: 'json' };

const TYPECYCLING = /^.+cycling$/i;
const LANDWALK = /^.+walk$/i;

function inflateMap(reminders, indexed) {
    if (!indexed) return null;
    const entries = Object.entries(indexed)
        .map(([index, value]) => [reminders[Number(index)], value]);
    return Object.fromEntries(entries);
}

function inflateEntry({ reminders, reminderForms, reminderTypes }) {
    const forms = inflateMap(reminders, reminderForms);
    const types = inflateMap(reminders, reminderTypes);
    return {
        reminders,
        ...(forms && { reminderForms: forms }),
        ...(types && { reminderTypes: types })
    };
}

export const CANON_REMINDERS = Object.fromEntries(
    Object.entries(RAW_REMINDERS).map(([key, entry]) => [key, inflateEntry(entry)])
);

function familyKey(key) {
    if (key !== 'cycling' && TYPECYCLING.test(key)) return 'typecycling';
    if (key !== 'landwalk' && LANDWALK.test(key)) return 'landwalk';
    return null;
}

export function canonRemindersFor(name) {
    const key = (name ?? '').toLowerCase();
    if (Object.hasOwn(CANON_REMINDERS, key)) return CANON_REMINDERS[key];
    const family = familyKey(key);
    if (family && Object.hasOwn(CANON_REMINDERS, family))
        return CANON_REMINDERS[family];
    return null;
}
