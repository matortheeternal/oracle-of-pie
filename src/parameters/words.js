export const NUMBER_WORDS = [
    'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
    'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
    'seventeen', 'eighteen', 'nineteen', 'twenty'
];

export const MULTIPLIERS = ['', '', 'twice', 'three times', 'four times', 'five times'];

const UNCHANGING = new Set([
    'equipment', 'fish', 'sheep', 'kithkin', 'merfolk', 'phyrexian', 'mana',
    'life', 'damage', 'treefolk', 'plains'
]);

const IRREGULAR_PLURALS = {
    elf: 'elves',
    dwarf: 'dwarves',
    wolf: 'wolves',
    zombie: 'zombies',
    faerie: 'faeries',
    pixie: 'pixies'
};

const IRREGULAR_SINGULARS = Object.fromEntries(
    Object.entries(IRREGULAR_PLURALS).map(([one, many]) => [many, one])
);

const CONSONANT_Y = /[^aeiou]y$/;
const SIBILANT_END = /(?:s|sh|ch|x)$/;
const PLURAL_SIBILANT = /(?:sses|shes|ches|xes)$/;
const VOWEL_START = /^[aeiou8]/i;
const HARD_VOWEL_START = /^(?:one|uni|eu)/i;

export function upperFirst(text) {
    return text ? text[0].toUpperCase() + text.slice(1) : text;
}

export function lowerFirst(text) {
    return text ? text[0].toLowerCase() + text.slice(1) : text;
}

function keepCase(source, word) {
    return source[0] === source[0].toUpperCase() ? upperFirst(word) : word;
}

export function pluralize(word) {
    const lower = word.toLowerCase();
    if (UNCHANGING.has(lower)) return word;
    if (IRREGULAR_PLURALS[lower]) return keepCase(word, IRREGULAR_PLURALS[lower]);
    if (CONSONANT_Y.test(lower)) return `${word.slice(0, -1)}ies`;
    if (SIBILANT_END.test(lower)) return `${word}es`;
    return `${word}s`;
}

export function singularize(word) {
    const lower = word.toLowerCase();
    if (UNCHANGING.has(lower)) return word;
    if (IRREGULAR_SINGULARS[lower]) return keepCase(word, IRREGULAR_SINGULARS[lower]);
    if (lower.endsWith('ies')) return `${word.slice(0, -3)}y`;
    if (PLURAL_SIBILANT.test(lower)) return word.slice(0, -2);
    if (lower.endsWith('s') && !lower.endsWith('ss')) return word.slice(0, -1);
    return word;
}

export function isPlural(word) {
    return singularize(word) !== word;
}

export function article(word) {
    return VOWEL_START.test(word) && !HARD_VOWEL_START.test(word) ? 'an' : 'a';
}
