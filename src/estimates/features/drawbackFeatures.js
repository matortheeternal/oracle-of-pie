import EntersWithCountersEffect from '../../effects/EntersWithCountersEffect.js';
import EntersTappedEffect from '../../effects/EntersTappedEffect.js';
import ModifyPTEffect from '../../effects/ModifyPTEffect.js';
import ChooseObjectsEffect from '../../effects/ChooseObjectsEffect.js';
import CausativeEffect from '../../effects/CausativeEffect.js';
import DrawEffect from '../../effects/DrawEffect.js';
import CreateTokenEffect from '../../effects/CreateTokenEffect.js';
import GainLifeEffect from '../../effects/GainLifeEffect.js';
import KeywordActionEffect from '../../effects/KeywordActionEffect.js';
import nodesOf from './nodesOf.js';
import { actsForOpponent, actsForOpponentOnly } from './effectSide.js';

const DISABLING_COUNTERS = new Set(['stun', 'slumber']);
const ENTERS_TAPPED = /^enters tapped\b/i;

function disablingCounters(effect) {
    const disables = effect.kinds.some(kind => DISABLING_COUNTERS.has(kind));
    return disables ? effect.counterCount ?? 1 : 0;
}

function entersDisabled(effect) {
    const counters = disablingCounters(effect);
    if (!counters && !ENTERS_TAPPED.test(effect.raw ?? '')) return 0;
    return 1 + Math.log1p(counters);
}

function shrinksOwnCreatures(effect) {
    const { modifier } = effect;
    const lowers = modifier?.power.sign === '-' || modifier?.lowersToughness;
    return Number(Boolean(lowers && effect.subject?.controlledByYou));
}

function opponentActs(effect) {
    return Number(actsForOpponent(effect));
}

function opponentAloneGains(effect) {
    return Number(actsForOpponentOnly(effect));
}

function always() {
    return 1;
}

function onYourSide(detect) {
    return effect => (effect.subject?.controlledByOpponent ? 0 : detect(effect));
}

function detector(feature, of, detect) {
    return { feature, of, detect };
}

const OPPONENT_CHOICES = [ChooseObjectsEffect, CausativeEffect];
const BENEFITS = [DrawEffect, CreateTokenEffect, GainLifeEffect, KeywordActionEffect];

const DETECTORS = [
    detector('drawback:entersDisabled', [EntersTappedEffect], onYourSide(always)),
    detector(
        'drawback:entersDisabled', [EntersWithCountersEffect], onYourSide(entersDisabled)
    ),
    detector('drawback:shrinksOwn', [ModifyPTEffect], shrinksOwnCreatures),
    detector('drawback:opponentDecides', OPPONENT_CHOICES, opponentActs),
    detector('drawback:opponentBenefits', BENEFITS, opponentAloneGains)
];

function strongestOfClass(parsed, NodeClass, detect) {
    let strongestValue = 0;
    for (const node of nodesOf(parsed, NodeClass))
        strongestValue = Math.max(strongestValue, detect(node));
    return strongestValue;
}

function strongest(parsed, { of, detect }) {
    return Math.max(...of.map(NodeClass => strongestOfClass(parsed, NodeClass, detect)));
}

export default function* drawbackFeatures(parsed) {
    for (const detector of DETECTORS) {
        const value = strongest(parsed, detector);
        if (value) yield [detector.feature, value];
    }
}
