import Effect from './Effect.js';
import QuotedAbility from '../values/QuotedAbility.js';

const EMBLEM = /^gets? an emblem with (?=["'])/i;
const AND_QUOTED = /^and (?=["'])/i;

export default class EmblemEffect extends Effect {
    static get pattern() {
        return EMBLEM;
    }

    parseArguments() {
        this.abilities = [];
        const first = this.consume([QuotedAbility]);
        if (!first) return;
        this.abilities.push(first);
        while (this.consumeText(AND_QUOTED)) {
            const next = this.consume([QuotedAbility]);
            if (!next) break;
            this.abilities.push(next);
        }
    }

    get ability() {
        return this.abilities[0] ?? null;
    }

    get parts() {
        return this.abilities;
    }

    get isComplete() {
        return this.abilities.length > 0;
    }
}
