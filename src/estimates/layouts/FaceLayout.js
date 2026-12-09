export default class FaceLayout {
    static matches() {
        return true;
    }

    constructor(faces) {
        this.faces = faces;
    }

    get main() {
        return this.faces[0];
    }

    get estimateFeatures() {
        return this.main.estimateFeatures;
    }
}
