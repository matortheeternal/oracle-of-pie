import { normalizeReminderText } from '../reminders/index.js';

const TOKEN_SHORTHAND = /\b(create (?:a|an) (?:Treasure|Clue|Food|Blood))(?=[.,;]|$)/gi;
const INLINE_PREFIX = /^to ([^,]+), /i;
const SINGULAR_PREFIX = /^(?:it's|it is)\b/i;
const PLURAL_PREFIX = /^(?:they are|they're)\b/i;
const VARIABLE_TOKEN = /\bX\b/;
const NUMBER_MARKER = /\{number\}/;
const SINGULAR_ARTICLE = /\b(?:a|an|one)\b/gi;
const PLURAL_NOUN_ENDING = /s\b/gi;
const MAXIMUM_DISSENT = 0.2;

export function inlinePrefix(name, reminder) {
    const lower = reminder.toLowerCase();
    return [`to ${name}`, 'to {keyword}'].find(prefix => lower.startsWith(prefix));
}

export function coreReminder(name, reminder) {
    const prefix = inlinePrefix(name, reminder);
    const lower = reminder.toLowerCase();
    if (!prefix) return lower;
    return lower.slice(prefix.length + 2);
}

export function namesShorterAction(name, reminder) {
    const named = reminder.match(INLINE_PREFIX)?.[1].toLowerCase();
    return Boolean(named) && name.startsWith(`${named} `);
}

export function modeledText(reminder) {
    const core = reminder.replace(INLINE_PREFIX, '');
    return core[0].toUpperCase() + core.slice(1);
}

function isSingularPluralPair(left, right) {
    const leftSing = SINGULAR_PREFIX.test(left);
    const rightSing = SINGULAR_PREFIX.test(right);
    const leftPlur = PLURAL_PREFIX.test(left);
    const rightPlur = PLURAL_PREFIX.test(right);
    if (!((leftSing && rightPlur) || (leftPlur && rightSing))) return false;
    const strip = text => text.replace(SINGULAR_PREFIX, '').replace(PLURAL_PREFIX, '');
    const words = text => new Set(strip(text).split(/\W+/).filter(Boolean));
    const a = words(left);
    const b = words(right);
    const shared = [...a].filter(word => b.has(word)).length;
    return shared / Math.max(a.size, b.size, 1) >= 0.5;
}

function normalizeCountedForm(text) {
    return text
        .replace(NUMBER_MARKER, '#')
        .replace(VARIABLE_TOKEN, '#')
        .replace(SINGULAR_ARTICLE, '#')
        .replace(PLURAL_NOUN_ENDING, '');
}

function isCountedFormPair(left, right) {
    const hasMarker = text => NUMBER_MARKER.test(text) || VARIABLE_TOKEN.test(text);
    if (!hasMarker(left) && !hasMarker(right)) return false;
    return normalizeCountedForm(left) === normalizeCountedForm(right);
}

export function rankVariants(variants) {
    return [...variants]
        .sort((a, b) => b[1].size - a[1].size)
        .map(([reminder]) => reminder);
}

export function inferActionTypes(name, reminders) {
    return Object.fromEntries(reminders.map(reminder => [
        reminder,
        inlinePrefix(name, reminder) ? 'inline' : 'standalone'
    ]));
}

function actionFormFor(text, hasPlural, hasNumber) {
    if (hasPlural && SINGULAR_PREFIX.test(text)) return 'singular';
    if (!hasNumber) return null;
    if (VARIABLE_TOKEN.test(text)) return 'variable';
    return NUMBER_MARKER.test(text) ? null : 'singular';
}

export function inferActionForms(reminders) {
    const forms = {};
    const hasPlural = reminders.some(text => PLURAL_PREFIX.test(text));
    const hasNumber = reminders.some(text => NUMBER_MARKER.test(text));
    for (const text of reminders) {
        const form = actionFormFor(text, hasPlural, hasNumber);
        if (form) forms[text] = form;
    }
    return Object.keys(forms).length ? forms : null;
}

export function allCards(variants, reminders = [...variants.keys()]) {
    const cards = new Set();
    for (const reminder of reminders)
        for (const name of variants.get(reminder)) cards.add(name);
    return cards;
}

function isConsistentVariant(primaryCore, core) {
    return core === primaryCore
        || isSingularPluralPair(primaryCore, core)
        || isCountedFormPair(primaryCore, core)
        || primaryCore.startsWith(`${core} `);
}

export function consistentReminders(name, variants) {
    const ranked = rankVariants(variants);
    const primaryCore = coreReminder(name, ranked[0]);
    const matching = [];
    const conflicting = [];
    for (const reminder of ranked) {
        const core = coreReminder(name, reminder);
        if (isConsistentVariant(primaryCore, core)) {
            matching.push(reminder);
            continue;
        }
        if (!core.includes(primaryCore)) conflicting.push(reminder);
    }
    const dissent = allCards(variants, conflicting).size;
    if (dissent > allCards(variants).size * MAXIMUM_DISSENT) return null;
    return matching;
}

export function cleanReminder(text) {
    return normalizeReminderText(text.replace(TOKEN_SHORTHAND, '$1 token'));
}
