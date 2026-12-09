import Keyword from '../../values/Keyword.js';
import nodesOf from './nodesOf.js';
import { totalOf, TOKEN_STATS } from './magnitudeFeatures.js';

const DOUBLE_STRIKE = 'double strike';

function hasDoubleStrike(parsed) {
    for (const keyword of nodesOf(parsed, Keyword))
        if (keyword.name === DOUBLE_STRIKE) return true;
    return false;
}

function bodyStats({ card }) {
    const { powerValue, toughnessValue } = card.printed;
    if (!card.isCreature) return 0;
    if (powerValue === null || toughnessValue === null) return null;
    return powerValue + toughnessValue;
}

function effectivePower(parsed) {
    const { powerValue } = parsed.card.printed;
    if (powerValue === null) return null;
    return hasDoubleStrike(parsed) ? 2 * powerValue : powerValue;
}

function statsPerMana(parsed) {
    const body = bodyStats(parsed);
    const { manaValue } = parsed.card.printed;
    if (body === null || manaValue === null) return null;
    return (body + totalOf(parsed, TOKEN_STATS)) / Math.max(manaValue, 1);
}

export default function* bodyValueFeatures(parsed) {
    yield ['stat:statsPerMana', statsPerMana(parsed)];
    if (parsed.card.isCreature) yield ['stat:effectivePower', effectivePower(parsed)];
}
