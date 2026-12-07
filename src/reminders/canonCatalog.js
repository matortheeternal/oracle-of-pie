import CANON_CATALOG from './canonCatalog.json' with { type: 'json' };

export const CANON_ABILITY_WORDS = CANON_CATALOG.abilityWords;
export const CANON_TOKEN_REMINDERS = CANON_CATALOG.tokens;
export const CANON_BATCH_REMINDERS = CANON_CATALOG.batchTerms;
export const CANON_CONCEPT_REMINDERS = CANON_CATALOG.concepts;

export function canonTokenRemindersFor(name) {
    const key = (name ?? '').toLowerCase();
    return Object.hasOwn(CANON_TOKEN_REMINDERS, key) ? CANON_TOKEN_REMINDERS[key] : null;
}

export function canonBatchRemindersFor(name) {
    const key = (name ?? '').toLowerCase();
    return Object.hasOwn(CANON_BATCH_REMINDERS, key) ? CANON_BATCH_REMINDERS[key] : null;
}

export { CANON_CATALOG };
