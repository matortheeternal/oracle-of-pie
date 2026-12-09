import path from 'node:path';
import { readJson, writeReadableJson } from './shared/files.js';
import { PATHS } from './shared/paths.js';
import { createCorpusScribe } from './corpus/corpusScribe.js';
import parsePrintedCard from './corpus/parsePrintedCard.js';
import CanonValueRanges from './estimates/CanonValueRanges.js';
import CardEstimate from '../src/estimates/CardEstimate.js';

const CANON_DIRECTORY = path.join(PATHS.estimateModels, '..', 'canon');
const RANGES_FILE = path.join(CANON_DIRECTORY, 'canonValueRanges.json');
const FEATURES = ['value:interaction', 'value:cards', 'value:mana', 'stat:statsPerMana'];

const corpus = readJson(PATHS.corpus);
const scribe = createCorpusScribe(corpus);
const ranges = new CanonValueRanges(FEATURES);
for (const card of corpus) {
    const parsed = parsePrintedCard(scribe, card);
    if (CardEstimate.rates(parsed.card)) ranges.add(card.name, parsed.estimateFeatures);
}
writeReadableJson(RANGES_FILE, ranges);
console.log(`Wrote canon value ranges for ${corpus.length} cards to ${RANGES_FILE}`);
