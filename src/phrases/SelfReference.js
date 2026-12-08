import Phrase from './Phrase.js';
import ZoneModifier from './modifiers/ZoneModifier.js';

const SELF_NOUNS = [
    'creature', 'artifact', 'enchantment', 'land', 'permanent', 'card', 'spell',
    'Equipment', 'Aura', 'Vehicle', 'token', 'Saga', 'planeswalker', 'battle',
    'Class', 'Case', 'Room', 'Siege', 'Spacecraft', 'conspiracy', 'emblem', '~'
];
const SELF_NOUN = `this (?:${SELF_NOUNS.join('|')})(?![a-z])`;
const POSSESSIVE = '(?!\\x27s (?:controller|owner))';
const THIS = 'this(?= (?:to|into|onto|or another) )';
const SELF = new RegExp(`^(?:~|(?:he|she)\\b|${SELF_NOUN}|${THIS})${POSSESSIVE}`, 'i');
const SELF_CUSTOM_TYPE = new RegExp(
    `^(?:this|This) [A-Z][a-z]{2,}(?![a-z])${POSSESSIVE}`
);

export default class SelfReference extends Phrase {
    static match(scribe, str) {
        return str.match(SELF) ?? str.match(SELF_CUSTOM_TYPE);
    }

    constructor(scribe, match, str) {
        super(scribe, match, str);
        this.zoneModifier = this.consume([ZoneModifier]);
    }

    get children() {
        return [this.zoneModifier].filter(Boolean);
    }

    get zone() {
        return this.zoneModifier?.zone ?? null;
    }

    get zoneOwnedByYou() {
        return Boolean(this.zoneModifier?.ownedByYou);
    }

    get isCardInZone() {
        return Boolean(this.zone && this.zone !== 'battlefield');
    }

    get refersToSelf() {
        return true;
    }

    get controlledByYou() {
        return true;
    }
}
