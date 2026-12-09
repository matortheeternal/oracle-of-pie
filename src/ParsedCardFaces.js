import CardEstimate from './estimates/CardEstimate.js';
import CanonFit from './estimates/canon/CanonFit.js';
import estimateLayoutFor from './estimates/layouts/index.js';
import { ESTIMATE_MODELS } from './estimates/models/index.js';

export default class ParsedCardFaces {
    constructor(faces, layout) {
        this.faces = faces;
        this.layout = layout;
    }

    get main() {
        return this.faces[0];
    }

    get card() {
        return this.main.card;
    }

    get estimateLayout() {
        return estimateLayoutFor(this.layout, this.faces);
    }

    get estimateFeatures() {
        this.cachedEstimateFeatures ??= this.estimateLayout.estimateFeatures;
        return this.cachedEstimateFeatures;
    }

    get speed() {
        this.cachedSpeed ??= CardEstimate.of(this, ESTIMATE_MODELS.speed);
        return this.cachedSpeed;
    }

    get canonFit() {
        this.cachedCanonFit ??= CanonFit.of(this, CardEstimate.rates(this.card));
        return this.cachedCanonFit;
    }

    get winRate() {
        this.cachedWinRate ??= CardEstimate.of(this, ESTIMATE_MODELS.winRate);
        return this.cachedWinRate;
    }
}
