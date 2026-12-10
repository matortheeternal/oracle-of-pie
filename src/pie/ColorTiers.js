import { COLORS } from './ColorProfile.js';
import { TIERS_BY_NAME, NONE } from './ColorTier.js';

function eachColor(colors, valueOf) {
    return Object.fromEntries(colors.map(color => [color, valueOf(color)]));
}

export default class ColorTiers {
    static of(W, U, B, R, G) {
        return new ColorTiers({ W, U, B, R, G });
    }

    static fromNames(names, source = null) {
        const keys = [...new Set([...COLORS, ...Object.keys(names)])];
        const byColor = eachColor(keys, color => TIERS_BY_NAME[names[color]] ?? NONE);
        return new ColorTiers(byColor, eachColor(keys, () => source));
    }

    constructor(byColor, sources = {}) {
        this.byColor = byColor;
        this.sources = sources;
    }

    get colors() {
        return Object.keys(this.byColor);
    }

    has(color) {
        return Object.hasOwn(this.byColor, color);
    }

    withOverrides(overrides, source = null) {
        const overridden = Object.keys(overrides);
        const sources = Object.fromEntries(overridden.map(color => [color, source]));
        return new ColorTiers(
            { ...this.byColor, ...overrides },
            { ...this.sources, ...sources }
        );
    }

    loosenedBy(other) {
        const keys = [...new Set([...this.colors, ...other.colors])];
        const winners = eachColor(keys, color => this.milderSide(color, other));
        return new ColorTiers(
            eachColor(keys, color => winners[color].tierOf(color)),
            eachColor(keys, color => winners[color].sourceOf(color))
        );
    }

    milderSide(color, other) {
        const mine = this.tierOf(color);
        const theirs = other.tierOf(color);
        if (!mine) return other;
        if (!theirs) return this;
        return mine.isWorseThan(theirs) ? other : this;
    }

    get listed() {
        const listed = this.colors.filter(color => this.tierOf(color) !== NONE);
        return Object.fromEntries(listed.map(color => [color, this.tierOf(color)]));
    }

    tierOf(color) {
        return this.byColor[color] ?? null;
    }

    sourceOf(color) {
        return this.sources[color] ?? null;
    }

    flaggedColors(colors) {
        return colors.filter(color => this.tierOf(color)?.isFlagged);
    }

    worstOf(colors) {
        const tiers = colors.map(color => this.tierOf(color)).filter(Boolean);
        if (!tiers.length) return null;
        return tiers.reduce((worst, tier) => (tier.isWorseThan(worst) ? tier : worst));
    }

    mildestOf(colors) {
        const tiers = colors.map(color => this.tierOf(color)).filter(Boolean);
        if (!tiers.length) return null;
        return tiers.reduce((mildest, tier) =>
            (mildest.isWorseThan(tier) ? tier : mildest));
    }

    reasonOf(color) {
        const tier = this.tierOf(color);
        return { tier: tier?.name ?? null, source: this.sourceOf(color) };
    }

    reasonsFor(colors) {
        return Object.fromEntries(colors.map(color => [color, this.reasonOf(color)]));
    }

    toJSON() {
        return eachColor(this.colors, color => this.tierOf(color).name);
    }
}
