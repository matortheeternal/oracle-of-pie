import CANON_REMINDERS from './canonReminders.json' with { type: 'json' };

const TYPECYCLING = /^.+cycling$/i;
const LANDWALK = /^.+walk$/i;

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

export { CANON_REMINDERS };
