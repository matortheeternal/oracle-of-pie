import statFeatures from './statFeatures.js';
import keywordFeatures from './keywordFeatures.js';
import keywordActionFeatures from './keywordActionFeatures.js';
import kindFeatures from './kindFeatures.js';
import tagFeatures from './tagFeatures.js';
import colorFeatures from './colorFeatures.js';
import rarityFeatures from './rarityFeatures.js';
import magnitudeFeatures from './magnitudeFeatures.js';
import bodyValueFeatures from './bodyValueFeatures.js';
import drawbackFeatures from './drawbackFeatures.js';
import conditionFeatures from './conditionFeatures.js';
import manaFeatures from './manaFeatures.js';
import costFeatures from './costFeatures.js';
import rateFeatures from './rateFeatures.js';
import requirementFeatures from './requirementFeatures.js';
import valueFeatures from './valueFeatures.js';

export const ESTIMATE_FEATURE_SOURCES = [
    statFeatures, colorFeatures, rarityFeatures, keywordFeatures, keywordActionFeatures,
    kindFeatures, tagFeatures, magnitudeFeatures, bodyValueFeatures, drawbackFeatures,
    conditionFeatures, manaFeatures, costFeatures, rateFeatures, requirementFeatures,
    valueFeatures
];

export default function estimateFeatures(parsed) {
    const features = new Map();
    for (const source of ESTIMATE_FEATURE_SOURCES)
        for (const [feature, value] of source(parsed)) features.set(feature, value);
    return features;
}
