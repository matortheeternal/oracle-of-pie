import Effect from './Effect.js';
import { NUMBER_PATTERN } from '../values/numberWords.js';

const EXTRA_TURN = new RegExp(
    `^takes? (?:an|${NUMBER_PATTERN}) extra turns?\\b(?: after this one\\b)?`, 'i'
);

export default class ExtraTurnEffect extends Effect {
    static get pattern() {
        return EXTRA_TURN;
    }
}
