import AddManaEffect from '../../effects/AddManaEffect.js';
import nodesOf from './nodesOf.js';

const ANY_COLOR = /\bany (?:one )?color\b/i;

function fixesColors(effect) {
    return ANY_COLOR.test(effect.mana ?? '') || effect.recipientChoosesColor;
}

export default function* manaFeatures(parsed) {
    for (const effect of nodesOf(parsed, AddManaEffect)) {
        if (!fixesColors(effect)) continue;
        yield ['mana:anyColor', 1];
        return;
    }
}
