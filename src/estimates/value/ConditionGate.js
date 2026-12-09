import { largestRequirement, requiresExactly } from './requirements.js';

const OPEN_CHANCE = 0.7;
const EASY_REQUIREMENT = 3;
const REQUIREMENT_DECAY = 0.85;
const EXACT_CHANCE = 0.25;

class Unconditional {
    static matches(condition) {
        return !condition;
    }

    constructor(condition) {
        this.condition = condition;
    }

    get chance() {
        return 1;
    }
}

class PaidOrScheduled extends Unconditional {
    static matches(condition) {
        return condition.isDuration || condition.isForEach || condition.isIfYouDo
            || condition.isAdditionalCost || condition.requiresKicker;
    }
}

class GameStateCondition extends Unconditional {
    static matches() {
        return true;
    }

    get text() {
        return this.condition.condition ?? '';
    }


    get exactChance() {
        return requiresExactly(this.text) ? EXACT_CHANCE : 1;
    }

    get chance() {
        return OPEN_CHANCE * requirementChance(this.text) * this.exactChance;
    }
}

export function requirementChance(text) {
    const excess = Math.max(largestRequirement(text) - EASY_REQUIREMENT, 0);
    return REQUIREMENT_DECAY ** excess;
}

const CONDITION_GATES = [Unconditional, PaidOrScheduled, GameStateCondition];

export default function conditionGateFor(condition) {
    const Gate = CONDITION_GATES.find(gate => gate.matches(condition));
    return new Gate(condition);
}
