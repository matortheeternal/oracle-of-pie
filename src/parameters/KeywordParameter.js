export default class KeywordParameter {
    constructor(raw) {
        this.raw = raw;
    }

    get key() {
        return this.constructor.key;
    }

    get isMana() {
        return false;
    }

    detections() {
        return [];
    }
}
