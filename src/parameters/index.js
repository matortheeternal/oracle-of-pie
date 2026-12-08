import CostParameter from './CostParameter.js';
import PowerToughnessParameter from './PowerToughnessParameter.js';
import NumberParameter from './NumberParameter.js';
import QualityParameter from './QualityParameter.js';
import NameParameter from './NameParameter.js';
import TypeParameter from './TypeParameter.js';

const SEPARATOR = /^(?:\s*—\s*|\s+)/;
const DASH_SEPARATOR = /^\s*—\s*/;

export const PARAMETER_TYPES = [
    CostParameter,
    PowerToughnessParameter,
    NumberParameter,
    QualityParameter,
    NameParameter,
    TypeParameter
];

function matchParameter(text, context) {
    for (const Candidate of PARAMETER_TYPES) {
        const matched = Candidate.match(text, context);
        if (matched) return { Candidate, ...matched };
    }
    return null;
}

function keyFor(parameters, Candidate) {
    const count = parameters.filter(entry => entry.parameter instanceof Candidate).length;
    return count ? `${Candidate.key}${count + 1}` : Candidate.key;
}

export function parseParameters(input, context = {}) {
    const parameters = [];
    let remaining = input;
    while (remaining) {
        const separator = remaining.match(SEPARATOR);
        const afterDash = Boolean(separator && DASH_SEPARATOR.test(separator[0]));
        const stripped = separator ? remaining.slice(separator[0].length) : remaining;
        const matched = matchParameter(stripped, {
            ...context, afterDash, matchedCount: parameters.length
        });
        if (!matched) return { parameters, remaining };
        const key = keyFor(parameters, matched.Candidate);
        parameters.push({ key, parameter: matched.parameter });
        remaining = stripped.slice(matched.length);
    }
    return { parameters, remaining: '' };
}

export {
    CostParameter,
    PowerToughnessParameter,
    NumberParameter,
    QualityParameter,
    NameParameter,
    TypeParameter
};
export { default as KeywordParameter } from './KeywordParameter.js';
