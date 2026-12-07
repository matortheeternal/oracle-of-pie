import Effect from './Effect.js';

const SHUFFLE = /^shuffles?(?: (?!and |then )[^,.]*)?/i;

export default class ShuffleLibraryEffect extends Effect {
    static get pattern() {
        return SHUFFLE;
    }

    get isPlayerAction() {
        return true;
    }
}
