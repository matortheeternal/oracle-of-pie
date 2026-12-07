import { TypeParameter, parseParameters } from '../parameters/index.js';
import { upperFirst } from '../parameters/words.js';

const SELF_TYPES = [
    'creature', 'planeswalker', 'battle', 'land', 'artifact', 'enchantment'
];
const FAMILY_KEYWORD = /^(.+?)(cycling|walk)$/i;
const LOWERCASE_TYPE = /^(?:basic|nonbasic|legendary|snow|land|artifact|creature)\b/i;

export const SUBTYPE_JOINS = [' and/or ', ' or ', ' ', ', '];

function extractSelf(typeLine) {
    const lower = (typeLine ?? '').toLowerCase();
    return SELF_TYPES.find(type => lower.includes(type)) ?? null;
}

function extractSubtypes(typeLine) {
    const part = (typeLine ?? '').split('—')[1] ?? '';
    return part.trim().split(' ').filter(Boolean);
}

function familyTypeParameter(keywordName) {
    const match = keywordName.match(FAMILY_KEYWORD);
    if (!match) return null;
    const raw = LOWERCASE_TYPE.test(match[1])
        ? match[1].toLowerCase()
        : upperFirst(match[1]);
    return { key: 'type', parameter: new TypeParameter(raw) };
}

function withFamilyType(parameters, keywordName) {
    const family = keywordName ? familyTypeParameter(keywordName) : null;
    if (!family || parameters.some(entry => entry.key === 'type')) return parameters;
    return [...parameters, family];
}

function parametersForKeyword(node) {
    const typed = withFamilyType([...(node.typedParameters ?? [])], node.name);
    if (typed.length) return typed;
    if (node.parameter) return parseParameters(node.parameter).parameters;
    if (node.amountText) return parseParameters(node.amountText).parameters;
    return [];
}

function cardFields(cardContext) {
    const typeLine = cardContext?.typeLine ?? '';
    return {
        self: cardContext?.self ?? extractSelf(typeLine),
        subtypes: cardContext?.subtypes ?? extractSubtypes(typeLine)
    };
}

export function templateContextFor(node, cardContext = {}, rawValues = {}) {
    return {
        parameters: parametersForKeyword(node),
        ...cardFields(cardContext),
        instanceText: node.raw ?? '',
        rawValues
    };
}

export function parseKeywordLineContext(keywordName, parameterText, cardContext = {}) {
    const trimmed = (parameterText ?? '').trim();
    const parsed = parseParameters(trimmed, cardContext);
    const parameters = withFamilyType([...parsed.parameters], keywordName);
    const suffix = trimmed ? ` ${trimmed}` : '';
    return {
        parameters,
        unparsed: parsed.remaining,
        ...cardFields(cardContext),
        instanceText: `${keywordName}${suffix}`.trim()
    };
}
