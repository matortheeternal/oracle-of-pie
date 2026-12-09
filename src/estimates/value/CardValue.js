import Effect from '../../effects/Effect.js';
import abilityEconomyFor from './AbilityEconomy.js';
import conditionGateFor, { requirementChance } from './ConditionGate.js';
import ValueLedger from './ValueLedger.js';
import exclusiveGroupOf, { economicAbility } from './exclusiveGroup.js';
import { VALUE_FAMILIES } from './valueFamilies.js';

const TYPICAL_MANA_VALUE = 3;

function isOwnEffect(node, context) {
    return node instanceof Effect && !context.forOpponent && !context.alreadyCreated;
}

function sumOf(totals) {
    let total = 0;
    for (const value of totals.values()) total += value;
    return total;
}

export default class CardValue {
    constructor(parsed) {
        this.parsed = parsed;
        this.upfrontCost = parsed.card.printed.manaValue ?? TYPICAL_MANA_VALUE;
        this.gated = new ValueLedger();
        this.ungated = new ValueLedger();
        for (const [node, context] of parsed.walked)
            if (isOwnEffect(node, context)) this.add(node, context);
    }

    tagsOf(node, context) {
        const { evaluators } = this.parsed.tagLibrary;
        return evaluators.flatMap(evaluator => [...evaluator.tagsFor(node, context)]);
    }

    add(node, context) {
        const ability = economicAbility(context.abilities);
        const perMana = abilityEconomyFor(ability, this.upfrontCost).valuePerMana;
        const reach = requirementChance(node.raw.toLowerCase());
        const chance = conditionGateFor(context.condition).chance * reach;
        const group = exclusiveGroupOf(context.abilities);
        const tagsOf = effect => this.tagsOf(effect, context);
        for (const { feature, unitsOf } of VALUE_FAMILIES) {
            const value = unitsOf(node, tagsOf) * perMana;
            this.gated.add(group, context.ability, feature, value * chance);
            this.ungated.add(group, context.ability, feature, value);
        }
    }

    get totals() {
        this.cachedTotals ??= this.gated.totals;
        return this.cachedTotals;
    }

    get conditionLoss() {
        const ungated = sumOf(this.ungated.totals);
        return ungated ? 1 - sumOf(this.totals) / ungated : 0;
    }
}
