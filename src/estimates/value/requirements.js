import { NUMBER_PATTERN, numberValue } from '../../values/numberWords.js';

const AT_LEAST = new RegExp(`\\b(${NUMBER_PATTERN}) or (?:more|greater)\\b`, 'gi');
const EXACTLY = new RegExp(`\\bexactly (${NUMBER_PATTERN})\\b`, 'i');
const MAX_REQUIREMENT = 20;

export function largestRequirement(text) {
    let largest = 0;
    for (const [, word] of text.matchAll(AT_LEAST)) {
        const value = numberValue(word);
        if (Number.isFinite(value)) largest = Math.max(largest, value);
    }
    return Math.min(largest, MAX_REQUIREMENT);
}

export function requiresExactly(text) {
    return EXACTLY.test(text);
}
