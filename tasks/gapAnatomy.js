import fs from 'node:fs';
import path from 'node:path';
import { Oracle } from '../src/index.js';
import { DATA, PATHS } from './shared/paths.js';
import { readJson, writeReadableJson } from './shared/files.js';
import CanonLexicon from './gaps/anatomy/CanonLexicon.js';
import GapSpan from './gaps/anatomy/GapSpan.js';
import SpanWalk from './gaps/anatomy/SpanWalk.js';
import AnatomyReport from './gaps/anatomy/AnatomyReport.js';
import { diagnose } from './gaps/anatomy/diagnoses/index.js';

const UNRECOGNIZED = 'unrecognized';
const DEFAULT_INPUT = path.join(DATA, 'egghub-gap-entries.jsonl');
const input = path.resolve(process.argv[2] ?? DEFAULT_INPUT);
const output = path.join(DATA, `${path.basename(input, '.jsonl')}-anatomy.json`);

function entrySpans(line, lexicon) {
    const [cardId, cardName, gaps] = JSON.parse(line);
    return gaps
        .filter(([, , kind]) => kind === UNRECOGNIZED)
        .map(([raw, context, kind]) =>
            new GapSpan({ raw, context, kind, cardId, cardName }, lexicon));
}

function* gapSpans(lexicon) {
    const lines = fs.readFileSync(input, 'utf8').split('\n').filter(Boolean);
    for (const line of lines) yield* entrySpans(line, lexicon);
}

const lexicon = CanonLexicon.fromCorpus(readJson(PATHS.corpus));
const scribe = new Oracle();
const report = new AnatomyReport();
for (const span of gapSpans(lexicon)) {
    report.add(span, diagnose(span), new SpanWalk(scribe, lexicon, span.raw));
    if (report.spans % 10000 === 0) console.log(`Read ${report.spans} spans`);
}

const result = report.toJSON();
writeReadableJson(output, result);
console.log({
    spans: result.spans,
    cards: result.cards,
    diagnoses: result.diagnoses.map(({ key, spans, cards, projects }) =>
        ({ key, spans, cards, projects })),
    cumulativeFixes: result.cumulativeFixes,
    modeled: {
        embedded: result.modeled.spansWithEmbeddedEffect,
        recoverable: result.modeled.spansWithRecoverableEffect
    },
    grouping: result.grouping
});
console.log(`Wrote ${output}`);
