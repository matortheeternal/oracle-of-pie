import CreateTokenEffect from '../../effects/CreateTokenEffect.js';
import DrawEffect from '../../effects/DrawEffect.js';
import DamageEffect from '../../effects/DamageEffect.js';
import GainLifeEffect from '../../effects/GainLifeEffect.js';
import LoseLifeEffect from '../../effects/LoseLifeEffect.js';
import PutCountersEffect from '../../effects/PutCountersEffect.js';
import ModifyPTEffect from '../../effects/ModifyPTEffect.js';
import nodesOf from './nodesOf.js';
import { actsForOpponent, actsForYou } from './effectSide.js';

function plusCounterCount(effect) {
    return effect.isPlusCounters ? effect.amount?.value : null;
}

function fixedAmount(effect) {
    return effect.fixedAmount;
}

function boostSize({ modifier }) {
    const { power, toughness } = modifier ?? {};
    if (power?.sign === '-' || toughness?.sign === '-') return null;
    return (power?.magnitude ?? 0) + (toughness?.magnitude ?? 0);
}

function lastingBoost(effect) {
    return effect.duration ? null : boostSize(effect);
}

function temporaryBoost(effect) {
    return effect.duration ? boostSize(effect) : null;
}

function mine(measureOf) {
    return effect => (actsForYou(effect) ? measureOf(effect) : null);
}

function theirs(measureOf) {
    return effect => (actsForOpponent(effect) ? measureOf(effect) : null);
}

function measure(feature, of, measureOf) {
    return { feature, of, measure: measureOf };
}

export const TOKEN_STATS = measure(
    'amount:tokenStats', CreateTokenEffect, mine(effect => effect.quantity.totalStats)
);

const MEASURES = [
    measure('amount:tokens', CreateTokenEffect, mine(effect => effect.quantity.count)),
    TOKEN_STATS,
    measure('amount:cardsDrawn', DrawEffect, mine(effect => effect.count)),
    measure('amount:damage', DamageEffect, fixedAmount),
    measure('amount:lifeGained', GainLifeEffect, mine(fixedAmount)),
    measure('amount:lifeLost', LoseLifeEffect, mine(fixedAmount)),
    measure('amount:opponentLifeLost', LoseLifeEffect, theirs(fixedAmount)),
    measure('amount:plusCounters', PutCountersEffect, plusCounterCount),
    measure('amount:lastingBoost', ModifyPTEffect, lastingBoost),
    measure('amount:temporaryBoost', ModifyPTEffect, temporaryBoost)
];

function numeric(value) {
    return Number.isFinite(value) ? value : 0;
}

export function totalOf(parsed, entry) {
    let total = 0;
    for (const node of nodesOf(parsed, entry.of)) total += numeric(entry.measure(node));
    return total;
}

export default function* magnitudeFeatures(parsed) {
    for (const entry of MEASURES) {
        const total = totalOf(parsed, entry);
        if (total > 0) yield [entry.feature, Math.log1p(total)];
    }
}
