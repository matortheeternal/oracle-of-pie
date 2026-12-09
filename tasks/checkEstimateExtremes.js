import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { Oracle } from '../src/index.js';
import { readJson } from './shared/files.js';
import { PATHS } from './shared/paths.js';
import EstimateBand from './estimates/EstimateBand.js';
import EstimateDistribution from './estimates/EstimateDistribution.js';

const CARDS_FILE = path.join(import.meta.dirname, 'estimates', 'extremeCards.yaml');
const METRIC = process.argv[2] ?? 'winRate';
const FACTORS_SHOWN = 4;
const BAND_DIRECTIONS = { top: 'above', weak: 'below', bottom: 'below' };

function distribution() {
    const file = path.join(PATHS.estimates, `${METRIC}-distribution.json`);
    return new EstimateDistribution(readJson(file));
}

function factorText({ feature, contribution }) {
    return `${feature} ${contribution >= 0 ? '+' : ''}${contribution.toFixed(2)}`;
}

function flagText({ kind, feature, value }) {
    return `${kind} ${feature} ${value.toFixed(2)}`;
}

function checkCard(oracle, quantiles, { band, ...face }) {
    const expected = new EstimateBand(band);
    const parsed = oracle.parseFace({ rarity: 'Uncommon', ...face });
    const estimate = parsed[METRIC];
    const percentile = quantiles.percentileOf(estimate.value);
    const factors = estimate.factors.slice(0, FACTORS_SHOWN).map(factorText);
    const inBand = expected.contains(percentile);
    const { canonFit } = parsed;
    const flagged = canonFit.directions.includes(BAND_DIRECTIONS[band]);
    const flags = canonFit.flags.map(flagText);
    return { name: face.name, band, percentile, inBand, flagged, factors, flags };
}

function statusOf({ inBand, flagged }) {
    if (inBand) return 'ok  ';
    return flagged ? 'flag' : 'MISS';
}

function printResult(result) {
    const { name, band, percentile, factors, flags } = result;
    const rank = `${Math.round(percentile * 100)}%`.padStart(4);
    console.log(`${statusOf(result)} ${band.padEnd(6)} ${rank}  ${name}`);
    console.log(`            ${factors.join(', ')}`);
    if (flags.length) console.log(`            canon: ${flags.join(', ')}`);
}

const cards = YAML.parse(fs.readFileSync(CARDS_FILE, 'utf8'));
const oracle = new Oracle();
const quantiles = distribution();
const results = cards.map(card => checkCard(oracle, quantiles, card));
for (const result of results) printResult(result);
const inBand = results.filter(result => result.inBand).length;
const isRecognized = result => result.inBand || result.flagged;
const recognized = results.filter(isRecognized).length;
const total = results.length;
console.log(`\n${inBand} of ${total} synthetic cards in their ${METRIC} band`);
const outside = 'in band or flagged as outside canon in that direction';
console.log(`${recognized} of ${total} ${outside}`);
