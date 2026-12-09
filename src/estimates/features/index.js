import statFeatures from './statFeatures.js';
import keywordFeatures from './keywordFeatures.js';
import keywordActionFeatures from './keywordActionFeatures.js';
import kindFeatures from './kindFeatures.js';
import tagFeatures from './tagFeatures.js';
import colorFeatures from './colorFeatures.js';
import rarityFeatures from './rarityFeatures.js';

export const ESTIMATE_FEATURE_SOURCES = [
    statFeatures, colorFeatures, rarityFeatures, keywordFeatures, keywordActionFeatures,
    kindFeatures, tagFeatures
];

export default function estimateFeatures(parsed) {
    const features = new Map();
    for (const source of ESTIMATE_FEATURE_SOURCES)
        for (const [feature, value] of source(parsed)) features.set(feature, value);
    return features;
}
