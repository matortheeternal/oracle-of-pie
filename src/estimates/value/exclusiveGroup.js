import ActivatedAbility from '../../abilities/ActivatedAbility.js';
import ModeLine from '../../abilities/ModeLine.js';

const TAP_GROUP = 'tap';
const LOYALTY_GROUP = 'loyalty';

function modalParent(abilities) {
    const index = abilities.findLastIndex(ability => ability instanceof ModeLine);
    return index > 0 ? abilities[index - 1] : null;
}

function sharedResource(ability) {
    if (!(ability instanceof ActivatedAbility)) return null;
    if (ability.cost.usesLoyalty) return LOYALTY_GROUP;
    return ability.cost.includesTap ? TAP_GROUP : null;
}

export function economicAbility(abilities = []) {
    return abilities.findLast(ability => !(ability instanceof ModeLine)) ?? null;
}

export default function exclusiveGroupOf(abilities = []) {
    const ability = economicAbility(abilities);
    return modalParent(abilities) ?? sharedResource(ability) ?? ability;
}
