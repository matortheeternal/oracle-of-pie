import Effect from './Effect.js';
import { NUMBER_PATTERN } from '../values/numberWords.js';

const SKIP = new RegExp(
    '^skips? (?:your|their|that player\'s|his or her) (?<next>next )?'
    + `(?:${NUMBER_PATTERN} )?`
    + '(?<part>untap step|upkeep step|upkeep|draw step|combat phase|'
    + 'main phase|end step|turns?)\\b', 'i'
);
const REFERENCED = /^skips? that (?<part>draw|turn|upkeep|combat)(?: instead)?\b/i;

export default class SkipEffect extends Effect {
    static get pattern() {
        return SKIP;
    }

    static match(scribe, str) {
        return super.match(scribe, str) ?? str.match(REFERENCED);
    }

    parseArguments(match) {
        const part = match.groups.part.toLowerCase();
        this.skipped = part === 'turns' ? 'turn' : part;
        this.isNextOnly = Boolean(match.groups.next);
    }

    get skipsTurn() {
        return this.skipped === 'turn';
    }
}
