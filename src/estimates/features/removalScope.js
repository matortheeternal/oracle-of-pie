import { REMOVAL } from '../../tags/derivedTags.js';

export const BROAD_REMOVAL_TAGS = new Set([
    ...REMOVAL,
    'spot-removal', 'repeatable-removal', 'multi-removal',
    'sweeper', 'sweeper-one-sided'
]);

export const CREATURE_REMOVAL_TAGS = new Set([
    'removal-creature', 'removal-nonland', 'burn-creature',
    'removal-fight', 'one-sided-fight', 'removal-toughness'
]);

export function hasCreatureRemoval(tags) {
    for (const tag of CREATURE_REMOVAL_TAGS) if (tags.has(tag)) return true;
    return false;
}
