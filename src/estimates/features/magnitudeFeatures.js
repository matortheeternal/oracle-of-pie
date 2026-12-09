import CreateTokenEffect from '../../effects/CreateTokenEffect.js';
import DrawEffect from '../../effects/DrawEffect.js';
import DiscardEffect from '../../effects/DiscardEffect.js';
import DamageEffect from '../../effects/DamageEffect.js';
import GainLifeEffect from '../../effects/GainLifeEffect.js';
import LoseLifeEffect from '../../effects/LoseLifeEffect.js';
import PutCountersEffect from '../../effects/PutCountersEffect.js';
import ModifyPTEffect from '../../effects/ModifyPTEffect.js';
import KeywordActionEffect from '../../effects/KeywordActionEffect.js';
import LookAtTopEffect from '../../effects/LookAtTopEffect.js';
import { numberValue } from '../../values/numberWords.js';
import nodesOf from './nodesOf.js';
import { actsForOpponent, actsForYou } from './effectSide.js';

function plusCounterCount(effect) {
    return effect.isPlusCounters ? effect.amount?.value : null;
}

function cardsGained(effect) {
    return effect.cardsGained;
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

const SELECTION_ACTIONS = new Set(['scry', 'surveil']);
const MAX_SIZE = 20;

function selectionSize(effect) {
    if (!SELECTION_ACTIONS.has(effect.action) || !effect.amountText) return null;
    return numberValue(effect.amountText);
}

function lookSize(effect) {
    if (!effect.looksInYourLibrary || !effect.cardCount) return null;
    return numberValue(effect.cardCount);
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
    measure('amount:cardsDrawn', DrawEffect, mine(cardsGained)),
    measure('amount:cardsDrawn', DiscardEffect, mine(cardsGained)),
    measure('amount:damage', DamageEffect, effect => effect.guaranteedAmount),
    measure('amount:lifeGained', GainLifeEffect, mine(fixedAmount)),
    measure('amount:lifeLost', LoseLifeEffect, mine(fixedAmount)),
    measure('amount:opponentLifeLost', LoseLifeEffect, theirs(fixedAmount)),
    measure('amount:plusCounters', PutCountersEffect, plusCounterCount),
    measure('amount:lastingBoost', ModifyPTEffect, lastingBoost),
    measure('amount:temporaryBoost', ModifyPTEffect, temporaryBoost),
    measure('amount:cardsSeen', KeywordActionEffect, mine(selectionSize)),
    measure('amount:cardsSeen', LookAtTopEffect, mine(lookSize))
];

function numeric(value) {
    return Number.isFinite(value) ? value : 0;
}

export function totalOf(parsed, entry) {
    let total = 0;
    for (const node of nodesOf(parsed, entry.of)) total += numeric(entry.measure(node));
    return total;
}

function magnitudeTotals(parsed) {
    const totals = new Map();
    for (const entry of MEASURES) {
        const previous = totals.get(entry.feature) ?? 0;
        totals.set(entry.feature, previous + totalOf(parsed, entry));
    }
    return totals;
}

function sizeFeature(feature) {
    return feature.replace('amount:', 'size:');
}

export default function* magnitudeFeatures(parsed) {
    for (const [feature, total] of magnitudeTotals(parsed)) {
        if (total <= 0) continue;
        yield [feature, Math.log1p(total)];
        yield [sizeFeature(feature), Math.min(total, MAX_SIZE)];
    }
}
