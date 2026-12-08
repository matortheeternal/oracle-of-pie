import KeywordParameter from './KeywordParameter.js';

const COLOR = '(?:white|blue|black|red|green|colorless)';
const COLORS = `${COLOR}(?:, (?:from )?${COLOR})*(?:,? (?:or|and)(?: from)? ${COLOR})?`;
const SIMPLE_QUALITY = new RegExp(
    '^(?:from )?((?:white|blue|black|red|green|colorless|monocolored|multicolored|'
    + 'everything)(?:,? (?:and )?from (?:white|blue|black|red|green|colorless|'
    + 'monocolored|multicolored|everything))*)(?![\\w])'
);
const FROM_QUALIFIERS = [
    'the (?:chosen )?player',
    'multicolored', 'monocolored',
    'the colors? of (?:your choice|that creature)',
    'the chosen (?:color|player|card type|card name)',
    'the last chosen color',
    'last chosen color',
    'the player of your choice',
    'the card type of your choice',
    'the colors? among [^,.]+',
    'the mana value of the chosen quality',
    'each of (?:its|that creature\'s) colors',
    'each of your opponents',
    'mana value (?:of the chosen quality|among artifacts you control'
        + '|other than the chosen number)',
    'each mana value (?:of the chosen quality|among artifacts you control'
        + '|other than the chosen number)',
    'that player',
    'Ring-bearers',
    'mana value \\d+ or (?:less|greater)',
    '(?:activated and triggered abilities|spells and from permanents)'
        + ' that were cast this turn',
    'activated and triggered abilities',
    'artifacts, creatures, and enchantments',
    'each color(?: that\'s not in your commander\'s color identity)?',
    'the chosen quality',
    'that color',
    `${COLORS}(?: or from the color of your choice)?`,
    '(?!player and |creature and |land and )[A-Za-z]+ creatures?',
    '(?:[a-z]+ and from )*[a-z]+'
];
const FROM_DETAIL = FROM_QUALIFIERS.join('|');
const FROM_FULL = new RegExp(`^(from (?:${FROM_DETAIL}))\\b`, 'i');
const FROM_AFTER_KEYWORD = new RegExp(`^(${FROM_DETAIL})\\b`, 'i');
const GENERIC_FROM = new RegExp(
    '^(from (?:the (?:color of your choice|chosen colou?r)|everything'
    + '|(?:spells|[a-z]+) and from (?:permanents|[a-z]+)'
    + '|[a-z]+(?: and from [a-z]+)*))(?![\\w\'-])'
);
const ITEM_SPLIT = /,? (?:and )?from /;
const LEADING_FROM = /^from /i;
const FROM_KEYWORDS = new Set(['protection', 'hexproof']);

function matchStrict(text, keywordName, matchedCount) {
    if (keywordName === 'hexproof from')
        return matchedCount ? null : text.match(FROM_AFTER_KEYWORD);
    if (FROM_KEYWORDS.has(keywordName)) return text.match(FROM_FULL);
    return text.match(GENERIC_FROM);
}

export default class QualityParameter extends KeywordParameter {
    static key = 'quality';

    static match(text, context = {}) {
        const match = context.strict
            ? matchStrict(text, context.keywordName, context.matchedCount)
            : text.match(SIMPLE_QUALITY);
        if (!match) return null;
        return { parameter: new this(match[1]), length: match[0].length };
    }

    constructor(raw) {
        super(raw);
        this.items = raw.replace(LEADING_FROM, '').split(ITEM_SPLIT);
    }

    get disjunction() {
        if (this.items.length < 3) return this.items.join(' or ');
        return `${this.items.slice(0, -1).join(', ')}, or ${this.items.at(-1)}`;
    }

    detections() {
        return [{ form: this.disjunction }];
    }
}
