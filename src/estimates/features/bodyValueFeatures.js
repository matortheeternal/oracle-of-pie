import Keyword from '../../values/Keyword.js';
import PayManaEffect from '../../effects/PayManaEffect.js';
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
