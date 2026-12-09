import AddManaEffect from '../../effects/AddManaEffect.js';
import DamageEffect from '../../effects/DamageEffect.js';
import DrawEffect from '../../effects/DrawEffect.js';
import DiscardEffect from '../../effects/DiscardEffect.js';
import GainControlEffect from '../../effects/GainControlEffect.js';
import { REMOVAL } from '../../tags/derivedTags.js';
import { actsForYou } from '../features/effectSide.js';
import { CREATURE_REMOVAL_TAGS } from '../features/removalScope.js';

const REMOVAL_TAGS = new Set(REMOVAL);
const INTERACTION_TARGETS = new Set([...CREATURE_REMOVAL_TAGS, 'removal-planeswalker']);
const ONE_SIDED_SWEEPER = 'sweeper-one-sided';
const LETHAL_DAMAGE = 4;
const UNKNOWN_DAMAGE_SHARE = 0.5;
const ONE_SIDED_SWEEP_UNITS = 3;
const STOLEN_CREATURE_UNITS = 1.5;
const UNKNOWN_MANA = 1;

function damageShare(effect) {
    const amount = effect.guaranteedAmount;
    if (!Number.isFinite(amount)) return UNKNOWN_DAMAGE_SHARE;
    return Math.min(amount / LETHAL_DAMAGE, 1);
}

function removalUnits(effect, tags) {
    const share = effect instanceof DamageEffect ? damageShare(effect) : 1;
    const targets = tags.includes(ONE_SIDED_SWEEPER) ? ONE_SIDED_SWEEP_UNITS : 1;
    return share * targets;
}

function isLastingTheft(effect) {
    return effect instanceof GainControlEffect && !effect.duration;
}

const INTERACTION = {
    feature: 'value:interaction',
    unitsOf(effect, tagsOf) {
        if (isLastingTheft(effect)) return STOLEN_CREATURE_UNITS;
        const tags = tagsOf(effect);
        if (!tags.some(tag => REMOVAL_TAGS.has(tag))) return 0;
        if (!tags.some(tag => INTERACTION_TARGETS.has(tag))) return 0;
        return removalUnits(effect, tags);
    }
};

const CARD_EFFECTS = [DrawEffect, DiscardEffect];

function changesYourHand(effect) {
    return CARD_EFFECTS.some(Effect => effect instanceof Effect) && actsForYou(effect);
}

const CARDS = {
    feature: 'value:cards',
    unitsOf(effect) {
        if (!changesYourHand(effect)) return 0;
        const gained = effect.cardsGained;
        return Number.isFinite(gained) ? gained : 0;
    }
};

const MANA = {
    feature: 'value:mana',
    unitsOf(effect) {
        if (!(effect instanceof AddManaEffect)) return 0;
        return Number.isFinite(effect.amount) ? effect.amount : UNKNOWN_MANA;
    }
};

export const VALUE_FAMILIES = [INTERACTION, CARDS, MANA];
