import Effect from './Effect.js';

const HELPER_PAYMENT = new RegExp(
    '^each (?<helper>[^,.]+?) you (?<action>exile|sacrifice|tap)'
        + '(?: from your graveyard)?'
        + ' (?:while casting this spell|after you\'re done activating mana abilities)'
        + ' pays for \\{1\\}(?<colored> or one mana of that [a-z]+\'s color)?', 'i'
);
const HELPERS_CAN_HELP = /^your (?<helper>[a-z ]+?) can help cast this spell\b/i;

export default class CastingHelpEffect extends Effect {
    static get pattern() {
        return HELPER_PAYMENT;
    }

    static match(scribe, str) {
        return super.match(scribe, str) ?? str.match(HELPERS_CAN_HELP);
    }

    parseArguments(match) {
        this.helper = match.groups.helper.toLowerCase();
        this.action = match.groups.action?.toLowerCase() ?? null;
        this.paysColoredMana = Boolean(match.groups.colored);
    }
}
