import EntersWithCountersEffect from '../../effects/EntersWithCountersEffect.js';
import conditionGateFor from '../value/ConditionGate.js';

function entersOnSelf(effect) {
    return !effect.subject || Boolean(effect.subject.refersToSelf);
}

function counterSign(effect) {
    if (effect.isPlusCounters) return 1;
    return effect.isMinusCounters ? -1 : 0;
}

function statShift(effect, condition) {
    const sign = entersOnSelf(effect) ? counterSign(effect) : 0;
    if (!sign) return 0;
    if (effect.counterCount === null) return null;
    return sign * effect.counterCount * conditionGateFor(condition).chance;
}

function enteringCounters(parsed) {
    let total = 0;
    for (const [node, context] of parsed.walked) {
        if (!(node instanceof EntersWithCountersEffect)) continue;
        const shift = statShift(node, context.condition);
        if (shift === null) return null;
        total += shift;
    }
    return total;
}

function shifted(value, shift) {
    return value === null || shift === null ? null : value + shift;
}

export default function enteringStats(parsed) {
    const { manaValue, powerValue, toughnessValue } = parsed.card.printed;
    const shift = enteringCounters(parsed);
    return {
        manaValue,
        powerValue: shifted(powerValue, shift),
        toughnessValue: shifted(toughnessValue, shift)
    };
}
