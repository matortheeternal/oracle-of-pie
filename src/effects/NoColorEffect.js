import Effect from './Effect.js';

const HAS_NO_COLOR = /^(?:has|have) no color\b/i;

export default class NoColorEffect extends Effect {
    static get pattern() {
        return HAS_NO_COLOR;
    }
}
