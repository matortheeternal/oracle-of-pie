import ActivatedAbility from '../../abilities/ActivatedAbility.js';

const REPEATED_USES = 3;
const MIN_TOTAL_COST = 0.5;

class SingleUse {
    static matches() {
        return true;
    }

    constructor(ability, upfrontCost) {
        this.ability = ability;
        this.upfrontCost = upfrontCost;
    }

    get uses() {
        return 1;
    }

    get costPerUse() {
        return 0;
    }

    get totalCost() {
        return Math.max(this.upfrontCost + this.uses * this.costPerUse, MIN_TOTAL_COST);
    }

    get valuePerMana() {
        return this.uses / this.totalCost;
    }
}

class RepeatedTrigger extends SingleUse {
    static matches(ability) {
        return Boolean(ability?.isRepeatable);
    }

    get uses() {
        return REPEATED_USES;
    }
}

class Activation extends SingleUse {
    static matches(ability) {
        return ability instanceof ActivatedAbility;
    }

    get costPerUse() {
        const { cost } = this.ability;
        const burdens = [cost.sacrificesOther, cost.discards, cost.removesCounters];
        return cost.manaValue + burdens.filter(Boolean).length;
    }
}

class RepeatedActivation extends Activation {
    static matches(ability) {
        return ability instanceof ActivatedAbility && ability.isRepeatable;
    }

    get uses() {
        return REPEATED_USES;
    }
}

class LoyaltySpend extends Activation {
    static matches(ability) {
        return ability instanceof ActivatedAbility && ability.cost.loyaltyLoss > 0;
    }
}

const ABILITY_ECONOMIES = [
    LoyaltySpend, RepeatedActivation, Activation, RepeatedTrigger, SingleUse
];

export default function abilityEconomyFor(ability, upfrontCost) {
    const Economy = ABILITY_ECONOMIES.find(economy => economy.matches(ability));
    return new Economy(ability, upfrontCost);
}
