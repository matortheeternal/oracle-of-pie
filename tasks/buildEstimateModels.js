import path from 'node:path';
import { writeJson, writeReadableJson } from './shared/files.js';
import { PATHS } from './shared/paths.js';
import { formatRow } from './shared/table.js';
import EstimateDataset from './estimates/EstimateDataset.js';
import EstimateDistribution from './estimates/EstimateDistribution.js';
import holdoutReport, { HOLDOUT_SCORES } from './estimates/holdoutReport.js';
import reliabilityReport, { RELIABILITY_SCORES } from './estimates/reliabilityReport.js';
import { ESTIMATE_METRICS, metricFor } from './estimates/metrics/index.js';
import TrainingSet from './estimates/training/TrainingSet.js';
import { trainerFor } from './estimates/training/index.js';
import estimateModelFor from '../src/estimates/predictors/index.js';

const WIDTHS = [-6, 6, 8, 8, 8, 8, 8, 8];
const OPTION = /^--(\w+)(?:=(.*))?$/;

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

function seconds(start) {
    return `${((Date.now() - start) / 1000).toFixed(1)}s`;
}

function evaluate(dataset, metric, trainingSet, trainer) {
    const bodiless = dataset.examples(metric, { withBody: false });
    const holdout = holdoutReport(trainingSet, bodiless, trainer);
    const reliability = reliabilityReport(trainingSet.examples);
    console.log('held-out rank correlation');
    printTable(holdout, HOLDOUT_SCORES);
    console.log('split-half label reliability and the ceilings it implies');
    printTable(reliability, RELIABILITY_SCORES);
    const report = { trainer: trainer.constructor.key, holdout, reliability };
    report.missing = dataset.missingFor(metric);
    writeReadableJson(path.join(PATHS.estimates, `${metric.key}-report.json`), report);
}

function writeDistribution(metric, model, examples) {
    const values = examples.map(example => model.valueOf(example.features));
    const file = path.join(PATHS.estimates, `${metric.key}-distribution.json`);
    writeReadableJson(file, EstimateDistribution.of(values));
}

function buildModel(dataset, metric, options) {
    const start = Date.now();
    const examples = dataset.examples(metric);
    const usesFeature = feature => metric.usesFeature(feature);
    const trainingSet = new TrainingSet(examples, { usesFeature });
    const trainer = trainerFor(options.trainer ?? metric.trainer);
    const { key } = trainer.constructor;
    const { width } = trainingSet.matrix;
    const { length } = examples;
    console.log(`\n== ${metric.key}: ${length} cards, ${width} features, ${key}`);
    if (!options.quick) evaluate(dataset, metric, trainingSet, trainer);
    const model = trainer.train(trainingSet.fold());
    writeJson(path.join(PATHS.estimateModels, `${metric.key}.json`), model);
    writeDistribution(metric, estimateModelFor(model), examples);
    console.log(`built in ${seconds(start)}`);
}

function parseArguments(args) {
    const options = {};
    const keys = [];
    for (const arg of args) {
        const match = OPTION.exec(arg);
        if (!match) {
            keys.push(arg);
            continue;
        }
        options[match[1]] = match[2] ?? true;
    }
    return { options, keys };
}

const { options, keys } = parseArguments(process.argv.slice(2));
const allMetrics = () => ESTIMATE_METRICS.map(Metric => new Metric());
const metrics = keys.length ? keys.map(metricFor) : allMetrics();
const dataset = EstimateDataset.load(PATHS);
for (const metric of metrics) buildModel(dataset, metric, options);
