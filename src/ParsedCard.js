import evaluateCard from './evaluators/evaluateCard.js';
import evidenceOf from './evaluators/evidenceOf.js';
import CardEstimate from './estimates/CardEstimate.js';
import CanonFit from './estimates/canon/CanonFit.js';
import CardValue from './estimates/value/CardValue.js';
import estimateFeatures from './estimates/features/index.js';
import { ESTIMATE_MODELS } from './estimates/models/index.js';

function evidenceEntry([tag, { node, context }]) {
    return [tag, evidenceOf(node, context)];
}

export default class ParsedCard {
    constructor(card, text, tagLibrary, locator = null) {
        this.card = card;
        this.text = text;
        this.tagLibrary = tagLibrary;
        this.locator = locator;
    }

    locate(fragment) {
        return this.locator?.locate(fragment) ?? null;
    }

    walk() {
        return this.text.walk({ card: this.card, tagLibrary: this.tagLibrary });
    }

    get walked() {
        this.cachedWalk ??= [...this.walk()];
        return this.cachedWalk;
    }

    get lowercaseText() {
        this.cachedLowercaseText ??= this.text.raw.toLowerCase();
        return this.cachedLowercaseText;
    }

    mentions(phrase) {
        return this.lowercaseText.includes(phrase);
    }

    get tagMatches() {
        this.cachedTagMatches ??= evaluateCard(this);
        return this.cachedTagMatches;
    }

    get tags() {
        this.cachedTags ??= new Map([...this.tagMatches].map(evidenceEntry));
        return this.cachedTags;
    }

    get estimateFeatures() {
        this.cachedEstimateFeatures ??= estimateFeatures(this);
        return this.cachedEstimateFeatures;
    }

    get cardValue() {
        this.cachedCardValue ??= new CardValue(this);
        return this.cachedCardValue;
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

    get unrecognized() {
        const nodes = [...this.text.walk()].map(([node]) => node);
        return nodes.filter(node => node.isUnrecognizedSpan).map(node => node.raw);
    }

    get opaque() {
        const nodes = [...this.text.walk()].map(([node]) => node);
        return nodes.filter(node => node.isOpaque).map(node => node.raw);
    }

    get isFullyRecognized() {
        return this.text.isRecognized;
    }

    get isFullyModeled() {
        return this.isFullyRecognized && !this.opaque.length;
    }
}
