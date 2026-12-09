import NounPhrase from '../../phrases/NounPhrase.js';
import CastEvent from '../../triggers/CastEvent.js';
import ConditionalSentence from '../../sentences/ConditionalSentence.js';
import nodesOf from './nodesOf.js';

const LEGENDARY = 'legendary';
const THRESHOLD = /\b(?:three|four|five|six|seven|eight|\d+) or more\b/i;

function namesOwnSubtype(phrase) {
    return phrase.controlledByYou && phrase.namesCreatureSubtype;
}

function namesOwnLegendary(phrase) {
    return phrase.controlledByYou && phrase.qualifiers.includes(LEGENDARY);
}

function castsFilteredSpell(event) {
    return !event.castsSelf && event.subject === 'you';
}

function requiresThreshold(sentence) {
    return THRESHOLD.test(sentence.condition ?? '');
}

function condition(feature, of, applies) {
    return { feature, of, applies };
}

const CONDITIONS = [
    condition('condition:ownSubtype', NounPhrase, namesOwnSubtype),
    condition('condition:ownLegendary', NounPhrase, namesOwnLegendary),
    condition('condition:castFilter', CastEvent, castsFilteredSpell),
    condition('condition:threshold', ConditionalSentence, requiresThreshold)
];

function appliesAnywhere(parsed, { of, applies }) {
    for (const node of nodesOf(parsed, of))
        if (applies(node)) return true;
    return false;
}

export default function* conditionFeatures(parsed) {
    for (const condition of CONDITIONS)
        if (appliesAnywhere(parsed, condition)) yield [condition.feature, 1];
}
