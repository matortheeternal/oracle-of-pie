import Effect from './Effect.js';

const USAGE_ALTERNATIVES = [
    '(?<damage>assigns? (?:combat )?damage) equal to',
    '(?<cost>(?:crews|saddles|stations)[^,.]*?) using'
];
const USES_TOUGHNESS = new RegExp(
    `^(?:${USAGE_ALTERNATIVES.join('|')}) (?:its|their) toughness `
    + 'rather than (?:its|their) power', 'i'
);
const LETHAL_POWER = new RegExp(
    '^lethal damage dealt to creatures you control is determined by '
    + 'their power rather than their toughness\\b', 'i'
);

export default class UsesToughnessEffect extends Effect {
    static get pattern() {
        return USES_TOUGHNESS;
    }

    static match(scribe, str) {
        return super.match(scribe, str) ?? str.match(LETHAL_POWER);
    }

    parseArguments(match) {
        this.assignsDamage = Boolean(match.groups?.damage);
        this.costAction = match.groups?.cost?.toLowerCase() ?? null;
        this.usesPowerForLethal = LETHAL_POWER.test(match[0]);
    }
}
