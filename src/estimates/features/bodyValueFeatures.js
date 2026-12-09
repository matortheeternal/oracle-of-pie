import Keyword from '../../values/Keyword.js';
import PayManaEffect from '../../effects/PayManaEffect.js';
import nodesOf from './nodesOf.js';
import { totalOf, TOKEN_STATS } from './magnitudeFeatures.js';
import enteringStats from './enteringStats.js';

const DOUBLE_STRIKE = 'double strike';

function hasDoubleStrike(parsed) {
    for (const keyword of nodesOf(parsed, Keyword))
        if (keyword.name === DOUBLE_STRIKE) return true;
    return false;
}

function bodyStats(parsed) {
    if (!parsed.card.isCreature) return 0;
    const { powerValue, toughnessValue } = enteringStats(parsed);
    if (powerValue === null || toughnessValue === null) return null;
    return powerValue + toughnessValue;
}

function effectivePower(parsed) {
    const { powerValue } = enteringStats(parsed);
    if (powerValue === null) return null;
    return hasDoubleStrike(parsed) ? 2 * powerValue : powerValue;
}

function additionalMana(parsed) {
    let total = 0;
    for (const payment of nodesOf(parsed, PayManaEffect))
        if (payment.isAdditional) total += payment.manaValue;
    return total;
}

function statsPerMana(parsed) {
    const body = bodyStats(parsed);
    const { manaValue } = parsed.card.printed;
    if (body === null || manaValue === null) return null;
    const castCost = Math.max(manaValue, 1);
    const tokens = totalOf(parsed, TOKEN_STATS) / (castCost + additionalMana(parsed));
    return body / castCost + tokens;
}

export default function* bodyValueFeatures(parsed) {
    yield ['stat:statsPerMana', statsPerMana(parsed)];
    if (parsed.card.isCreature) yield ['stat:effectivePower', effectivePower(parsed)];
}
