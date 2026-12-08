import TriggerEvent from './TriggerEvent.js';
import FirstTime from './qualifiers/FirstTime.js';
import TurnWindow from './qualifiers/TurnWindow.js';

const GAINS_LIFE = new RegExp(
    '^(?<subject>.+?) (?:causes? (?<recipient>you|an opponent|a player) to )?'
        + 'gains? life\\b',
    'i'
);

export default class GainsLifeEvent extends TriggerEvent {
    static get pattern() {
        return GAINS_LIFE;
    }

    static get qualifierParsers() {
        return [FirstTime, TurnWindow];
    }

    constructor(scribe, match, str) {
        super(scribe, match, str);
        this.recipient = match.groups.recipient?.toLowerCase() ?? null;
    }

    get isYou() {
        return this.recipient === 'you' || super.isYou;
    }
}
