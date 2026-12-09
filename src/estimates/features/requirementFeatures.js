import { largestRequirement, requiresExactly } from '../value/requirements.js';

const MIN_REQUIREMENT = 2;

export default function* requirementFeatures(parsed) {
    const text = parsed.lowercaseText;
    const largest = largestRequirement(text);
    if (largest >= MIN_REQUIREMENT) yield ['requirement:count', largest];
    if (requiresExactly(text)) yield ['requirement:exact', 1];
}
