import WordingRule from './WordingRule.js';

const ABILITY_WORD_DASH = new RegExp(
    '^([A-Z][a-z]+(?: [A-Z][a-z]+){0,2})—'
        + '(?=(?:When|Whenever|At|If|As|Each|Target|You|This|Spells|Creatures|'
        + 'Artifacts|Enchantments|Lands|Permanents)\\b)',
    'gm'
);
const CHOOSE_MODE_DELIMITER = new RegExp(
    '\\b(Choose (?:one|two|three|one or both|one or more))\\s*[-:](?=\\s*\\n)', 'gi'
);
const UNTIL_THE_END_OF_TURN = /\buntil the end of turn\b/gi;
const TO_MANA_POOL = new RegExp(
    '(\\bAdds? [^.\\n]+?) to (?:your|their|its controller\'s) mana pool\\b', 'gi'
);
const GAINS_PT = /\b(gains?|has|have)( [+-][\dX]+\/[+-][\dX]+)(?! counters?\b)/gi;
const TOP_OR_BOTTOM = /\bon the top or bottom of (their|your|its owner's) library\b/gi;
const AT_ANY_TIME = /\b(of (?:your|their) library) at any time\b/gi;
const ONLY_TRIGGERS_ONCE = /\b(This ability) only triggers once (?:each|per) turn\b/gi;
const TRIGGERS_ONCE_PER = /\b(This ability triggers only once) per turn\b/gi;
const SEARCH_SHUFFLE = new RegExp(
    '(\\bSearch your library [^.\\n]+?, then shuffle) your library\\b', 'gi'
);

const SINGULAR_VERBS = new Set(['gains', 'has']);

function matchCase(source, target) {
    if (source[0] === source[0].toUpperCase())
        return target[0].toUpperCase() + target.slice(1);
    return target;
}

function replaceVerbWithGet(verb) {
    const base = SINGULAR_VERBS.has(verb.toLowerCase()) ? 'gets' : 'get';
    return matchCase(verb, base);
}

function isNotKeywordPrefix(match, { oracle }) {
    if (!oracle) return true;
    return !oracle.isKeyword(match[1]);
}

export const WORDING_RULES = [
    new WordingRule({
        id: 'wording-unspaced-ability-word-dash',
        title: 'Unspaced em dash after ability word',
        preferred: 'Ability word — ...',
        description: 'Ability words use spaces around the em dash (e.g., “Landfall —”).'
            + ' Non-mana keyword costs like “Ward—Pay 2 life” stay unspaced.',
        pattern: ABILITY_WORD_DASH,
        accept: isNotKeywordPrefix,
        fix: match => `${match[1]} — `
    }),
    new WordingRule({
        id: 'wording-choose-mode-delimiter',
        title: 'Hyphen or colon after modal “Choose”',
        preferred: 'Choose one —',
        description: 'Modal spells and abilities end their “Choose” line with an em dash'
            + ' rather than a hyphen or colon.',
        pattern: CHOOSE_MODE_DELIMITER,
        fix: match => `${match[1]} —`
    }),
    new WordingRule({
        id: 'wording-until-the-end-of-turn',
        title: '“Until the end of turn”',
        preferred: 'until end of turn',
        description: 'Standard duration wording omits “the” in “until end of turn”.',
        pattern: UNTIL_THE_END_OF_TURN,
        fix: match => matchCase(match[0], 'until end of turn')
    }),
    new WordingRule({
        id: 'wording-to-mana-pool',
        title: '“To your mana pool”',
        preferred: 'Add {M}',
        description: 'Since Dominaria (2018), mana abilities omit “to your mana pool”.',
        pattern: TO_MANA_POOL,
        fix: match => match[1]
    }),
    new WordingRule({
        id: 'wording-gains-pt',
        title: '“Gains/has +N/+N”',
        preferred: 'gets +N/+N',
        description: 'Power and toughness bonuses use “gets/get”, while abilities use'
            + ' “gains/has”.',
        pattern: GAINS_PT,
        fix: match => `${replaceVerbWithGet(match[1])}${match[2]}`
    }),
    new WordingRule({
        id: 'wording-top-or-bottom',
        title: '“On the top or bottom of their library”',
        preferred: 'on their choice of the top or bottom of their library',
        description: 'Standard tuck wording specifies “on their choice of the top or'
            + ' bottom of their library”.',
        pattern: TOP_OR_BOTTOM,
        fix: match => `on ${match[1]} choice of the top or bottom of ${match[1]} library`
    }),
    new WordingRule({
        id: 'wording-at-any-time',
        title: '“At any time” for library look permission',
        preferred: 'any time',
        description: 'Static permissions to look at the top card of a library use'
            + ' “any time” rather than “at any time”.',
        pattern: AT_ANY_TIME,
        fix: match => `${match[1]} any time`
    }),
    new WordingRule({
        id: 'wording-only-triggers-once',
        title: '“Only triggers once each/per turn”',
        preferred: 'This ability triggers only once each turn',
        description: 'Standard once-per-turn wording is “This ability triggers only once'
            + ' each turn”.',
        pattern: ONLY_TRIGGERS_ONCE,
        fix: match => `${match[1]} triggers only once each turn`
    }),
    new WordingRule({
        id: 'wording-triggers-once-per-turn',
        title: '“Triggers only once per turn”',
        preferred: 'This ability triggers only once each turn',
        description: 'Standard once-per-turn wording uses “each turn” rather than'
            + ' “per turn”.',
        pattern: TRIGGERS_ONCE_PER,
        fix: match => `${match[1]} each turn`
    }),
    new WordingRule({
        id: 'wording-shuffle-your-library',
        title: '“Then shuffle your library”',
        preferred: 'then shuffle',
        description: 'Since Strixhaven (2021), “shuffle your library” was shortened to'
            + ' “shuffle”.',
        pattern: SEARCH_SHUFFLE,
        fix: match => match[1]
    })
];
