import ClauseReader from '../../../src/clauses/ClauseReader.js';
import { PHRASE_PARSERS } from '../../../src/phrases/index.js';

const QUOTED = /^"[^"]*"/;
const MANA = /^(?:\{[^}]+\})+/;
const STATS = /^[+-]?[\dX]+\/[+-]?[\dX]+/;
const NUMBER = /^(?:\d+|X)\b/;
const WORD = /^\p{L}[\p{L}'’]*(?:-\p{L}[\p{L}'’]*)*/u;
const PUNCTUATION = /^[,.;:—•()~]/;
const OTHER = /^\S+/;

function piece(type, text, label) {
    return { type, text, label };
}

function consumedText(str, node) {
    return str.slice(0, str.length - node.remainingStr.length).trimEnd();
}

function readEffect(scribe, str) {
    const effect = new ClauseReader(scribe, null, str).readClause();
    if (!effect?.isRecognized || effect.isOpaque) return null;
    const text = consumedText(str, effect);
    return text ? piece('effect', text, `<${effect.constructor.name}>`) : null;
}

function readStatement(scribe, str) {
    const parser = scribe.statementParsers.find(candidate =>
        candidate.matchStatement(scribe, str));
    return parser ? piece('statement', str, `<${parser.name}>`) : null;
}

function readPhrase(scribe, str) {
    for (const parser of PHRASE_PARSERS) {
        const match = parser.match(scribe, str);
        if (!match) continue;
        const text = consumedText(str, parser.parse(scribe, match, str));
        if (text) return piece('phrase', text, `{${parser.name}}`);
    }
    return null;
}

function literalReader(type, pattern, label) {
    return (scribe, str) => {
        const match = str.match(pattern);
        return match ? piece(type, match[0], label ?? match[0]) : null;
    };
}

function readWord(scribe, str, lexicon) {
    const match = str.match(WORD);
    if (!match) return null;
    const lower = match[0].toLowerCase();
    const known = lexicon.knows(lower);
    return piece(known ? 'word' : 'unknown', match[0], known ? lower : '?');
}

export const PIECE_READERS = [
    readEffect, readStatement, readPhrase,
    literalReader('quoted', QUOTED, '"…"'),
    literalReader('mana', MANA, '{M}'),
    literalReader('stats', STATS, 'P/T'),
    literalReader('number', NUMBER, 'N'),
    readWord,
    literalReader('punctuation', PUNCTUATION),
    literalReader('other', OTHER)
];
