import { COLORS } from './ColorProfile.js';
import RAW_KEYWORD_CANON from './keywordCanon.json' with { type: 'json' };

const TIER_NAMES = { p: 'primary', s: 'secondary', t: 'tertiary', n: 'none' };
const TIER_CODES = { primary: 'p', secondary: 's', tertiary: 't', none: 'n' };

function inflateTiers(code) {
    const entries = COLORS.map((color, index) => [color, TIER_NAMES[code[index]]]);
    return Object.fromEntries(entries);
}

function inflateEntry([canonCards, sets, tierCode, typeLine, text]) {
    return {
        canonCards,
        sets,
        tiers: inflateTiers(tierCode),
        example: { typeLine, text }
    };
}

export function encodeKeywordCanonEntry({ canonCards, sets, tiers, example }) {
    const tierCode = COLORS.map(color => TIER_CODES[tiers[color]]).join('');
    return [canonCards, sets, tierCode, example.typeLine, example.text];
}

const KEYWORD_CANON = Object.fromEntries(
    Object.entries(RAW_KEYWORD_CANON).map(([key, entry]) => [key, inflateEntry(entry)])
);

export default KEYWORD_CANON;
