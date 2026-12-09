import FaceLayout from './FaceLayout.js';

const TWO_SPELL_LAYOUTS = new Set(['adventure', 'split', 'prepare']);
const MAIN_FACE_FEATURES = /^(stat|type|color|rarity):/;

export const TWO_SPELLS = 'layout:twoSpells';

function mergeSpell(features, spell) {
    for (const [feature, value] of spell) {
        if (MAIN_FACE_FEATURES.test(feature)) continue;
        features.set(feature, Math.max(features.get(feature) ?? 0, value ?? 0));
    }
}

export default class TwoSpellLayout extends FaceLayout {
    static matches(layout, faces) {
        return TWO_SPELL_LAYOUTS.has(layout) && faces.length > 1;
    }

    get estimateFeatures() {
        const features = new Map(this.main.estimateFeatures);
        const spells = this.faces.slice(1);
        for (const spell of spells) mergeSpell(features, spell.estimateFeatures);
        features.set(TWO_SPELLS, 1);
        return features;
    }
}
