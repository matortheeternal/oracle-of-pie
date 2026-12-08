import KeywordParameter from './KeywordParameter.js';
import { pluralize, singularize } from './words.js';

const TYPE_PHRASE = new RegExp(
    '^(?:(?:for|onto|from|with) )?(?:(?:a|an) )?([A-Za-z][A-Za-z -]*?)'
    + '(?=\\s+(?:\\d|X\\b|\\{)|$)'
);
const ALTERNATIVE = /( or | and\/or )/;
const COST_LOOKAHEAD = '(?= \\{[^}]+\\})';
const EQUIP_TYPE = '[\\w-]+(?:, [\\w-]+)*(?:,? or [\\w-]+)?';
const EQUIP_TARGET = new RegExp(
    `^(legendary creature|creature token|${EQUIP_TYPE})${COST_LOOKAHEAD}`
);
const EMERGE_TARGET = new RegExp(
    `^(from [A-Za-z]+(?: or [A-Za-z]+| creature)?)${COST_LOOKAHEAD}`
);
const ENCHANT_TARGETS = [
    'artifact creature', 'artifact or creature',
    'creature or Vehicle', 'creature or land',
    'creature or planeswalker', 'player or planeswalker', 'creature you control',
    'land you control', 'permanent you control', 'opponent', 'creature', 'land',
    'player', 'artifact', 'enchantment', 'permanent', 'planeswalker', 'Vehicle',
    'Room', '[A-Z][a-z]+ you control'
];
const ENCHANT_TARGET = new RegExp(
    `^(${ENCHANT_TARGETS.join('|')})\\b(?= and ["a-z]|[.]?$)`
);
const SPLICE_TARGET = new RegExp(
    `^(onto (?:instant or sorcery|arcane))${COST_LOOKAHEAD}`
);
const SPECIAL_EQUIP_TARGET = new RegExp(
    `^(legendary creature|commander|citizen|hero|planeswalker|wizard)${COST_LOOKAHEAD}`
);
const COUNTED_TYPE_TARGET = new RegExp(
    '^(artifact|creature|enchantment|Food|land)(?= \\d+(?![\\w\'-]))'
);
const WITH_TARGET = /^(with [^.]+)(?![\w'-])/;
const PHRASE_TARGET = /^([a-z]+ [A-Z][a-z]+)(?![\w'-])/;
const STRICT_TYPE_PATTERNS = [
    SPLICE_TARGET,
    SPECIAL_EQUIP_TARGET,
    COUNTED_TYPE_TARGET,
    WITH_TARGET,
    PHRASE_TARGET
];
const LEADING_PREPOSITION = /^(?:(?:for|onto|from|with) )?(?:(?:a|an) )?/;

function matchStrict(text, keywordName) {
    if (keywordName === 'enchant') return text.match(ENCHANT_TARGET);
    if (keywordName === 'equip') return text.match(EQUIP_TARGET);
    if (keywordName === 'emerge') return text.match(EMERGE_TARGET);
    for (const pattern of STRICT_TYPE_PATTERNS) {
        const match = text.match(pattern);
        if (match) return match;
    }
    return null;
}

export default class TypeParameter extends KeywordParameter {
    static key = 'type';

    static match(text, context = {}) {
        const match = context.strict
            ? matchStrict(text, context.keywordName)
            : text.match(TYPE_PHRASE);
        if (!match) return null;
        return { parameter: new this(match[1]), length: match[0].length };
    }

    constructor(raw) {
        super(raw);
        this.value = raw.replace(LEADING_PREPOSITION, '');
        this.singular = this.inflect(singularize);
    }

    inflect(inflection) {
        return this.value.split(ALTERNATIVE).map(part => {
            if (ALTERNATIVE.test(part)) return part;
            const words = part.split(' ');
            words[words.length - 1] = inflection(singularize(words.at(-1)));
            return words.join(' ');
        }).join('');
    }

    get plural() {
        return this.inflect(pluralize);
    }

    detections() {
        return [{ form: this.plural }, { form: this.singular }];
    }
}
