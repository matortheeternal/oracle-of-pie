import path from 'node:path';
import { writeReadableJson } from './shared/files.js';
import { PATHS } from './shared/paths.js';
import { formatRow } from './shared/table.js';
import EstimateDataset from './estimates/EstimateDataset.js';
import EstimateTrainer from './estimates/EstimateTrainer.js';
import holdoutReport, { HOLDOUT_SCORES } from './estimates/holdoutReport.js';
import reliabilityReport, { RELIABILITY_SCORES } from './estimates/reliabilityReport.js';
import { ESTIMATE_METRICS, metricFor } from './estimates/metrics/index.js';

const WIDTHS = [-6, 6, 8, 8, 8, 8, 8, 8];

function fixed(value) {
    return value.toFixed(3);
}

function printRow(label, cards, values) {
    console.log(formatRow([label, cards, ...values.map(fixed)], WIDTHS));
}

function printTable(report, keys) {
    console.log(`${''.padEnd(13)}${keys.join(', ')}`);
    for (const row of report.sets)
        printRow(row.set, row.cards, keys.map(key => row[key]));
    printRow('mean', '', keys.map(key => report.mean[key]));
}

function buildModel(metric) {
    const dataset = EstimateDataset.load(PATHS, metric);
    const examples = dataset.examples();
    const bodiless = dataset.examples({ withBody: false });
    const holdout = holdoutReport(examples, bodiless, metric);
    const reliability = reliabilityReport(examples);
    const usesFeature = feature => metric.usesFeature(feature);
    const model = new EstimateTrainer(examples, { usesFeature }).train();
    const missing = dataset.missing.length;
    const count = examples.length;
    console.log(`\n== ${metric.key}: ${count} cards; ${missing} without card data`);
    console.log('held-out rank correlation');
    printTable(holdout, HOLDOUT_SCORES);
    console.log('split-half label reliability and the ceilings it implies');
    printTable(reliability, RELIABILITY_SCORES);
    const report = { holdout, reliability, missing: dataset.missing };
    const { estimates, estimateModels } = PATHS;
    writeReadableJson(path.join(estimates, `${metric.key}-report.json`), report);
    writeReadableJson(path.join(estimateModels, `${metric.key}.json`), model);
}

const keys = process.argv.slice(2);
const allMetrics = () => ESTIMATE_METRICS.map(Metric => new Metric());
const metrics = keys.length ? keys.map(metricFor) : allMetrics();
for (const metric of metrics) buildModel(metric);
