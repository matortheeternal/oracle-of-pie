import { DEFAULT_KEYWORDS } from '../defaultKeywords.js';
import straightenQuotes from './straightenQuotes.js';

const NAME_MACRO = /\bCARDNAME\b|\bLEGENDNAME\b|@/g;
const DASH_BULLET = /^- /gm;
const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;
const TRAILING_COMMA = /,$/;
const ROMAN_SUFFIX = / [IVXLC]+$/;
const FIRST_NAME = /^(\p{Lu}[\p{L}'’-]+) \p{Lu}/u;
const TITLE_SURNAME = /^(Dr\.|Mr\.|Mrs\.|Ms\.) .+ (\p{Lu}[\p{L}'’-]+)$/u;
const KEYWORDS = new Set(DEFAULT_KEYWORDS.map(keyword => keyword.toLowerCase()));
const SELF_ACTION = 'attacks?|blocks?|enters?|dies?|leaves?|deals?|fights?|connives?';
const ALIAS_CONTEXT = `(?='s (?:power|toughness|controller|owner|counters?)\\b`
    + `| (?:${SELF_ACTION})\\b)`;
const TYPAL_CONTEXT = /^(?: (?:artifact )?creature| tokens?)\b/i;
const AFTER_ANOTHER = /\banother $/i;
const TYPAL_CONTROL = /^ you control\b/i;

function escapeRegExp(str) {
    return str.replace(REGEX_SPECIAL, '\\$&');
}

export function nameVariants(name) {
    const titled = name.match(TITLE_SURNAME);
    const variants = [
        name,
        name.split(',')[0],
        name.split(' of ')[0],
        name.split(' the ')[0].replace(TRAILING_COMMA, ''),
        name.replace(ROMAN_SUFFIX, ''),
        titled ? `${titled[1]} ${titled[2]}` : null
    ];
    return [...new Set(variants.filter(Boolean))].sort((a, b) => b.length - a.length);
}

export function firstNameAlias(name) {
    return name.match(FIRST_NAME)?.[1] ?? null;
}

function replaceFirstName(text, name) {
    const first = firstNameAlias(name);
    if (!first) return text;
    const alias = new RegExp(
        `(?<![\\p{L}\\p{N}'"’-])${escapeRegExp(first)}${ALIAS_CONTEXT}`, 'gu'
    );
    return text.replace(alias, '~');
}

function replaceName(text, name) {
    if (!name) return text;
    const fullNames = nameVariants(name).reduce(
        (result, variant) => replaceVariant(result, variant, name), text
    );
    return replaceFirstName(fullNames, name);
}

function replaceVariant(text, variant, name) {
    const literal = escapeRegExp(variant);
    const pattern = new RegExp(`(?<![\\w])${literal}(?![\\w])`, 'g');
    if (variant === name) return text.replace(pattern, '~');
    const keyword = KEYWORDS.has(variant.toLowerCase());
    return text.replace(pattern, (match, index) => {
        const following = text.slice(index + match.length);
        if (TYPAL_CONTROL.test(following) && AFTER_ANOTHER.test(text.slice(0, index)))
            return match;
        if (TYPAL_CONTEXT.test(following)) return match;
        if (keyword && (index === 0 || text[index - 1] === '\n')) return match;
        return '~';
    });
}

export default function normalizeCardText(text, name) {
    const straightName = name ? straightenQuotes(name) : name;
    return replaceName(straightenQuotes(text), straightName)
        .replace(NAME_MACRO, '~')
        .replace(DASH_BULLET, '• ')
        .replace(/\r/g, '');
}
