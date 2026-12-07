import Placement from './Placement.js';
import { NUMBER_PLACEMENTS } from './numberPlacements.js';
import { COST_PLACEMENTS } from './costPlacements.js';
import { TYPE_PLACEMENTS } from './typePlacements.js';

export class DisjunctionPlacement extends Placement {
    get text() {
        return this.parameter.disjunction;
    }
}

export class ShortNamePlacement extends Placement {
    get text() {
        return this.parameter.short;
    }
}

export class VerbatimPlacement extends Placement {
    get text() {
        return this.parameter.raw;
    }
}

export const PLACEMENTS = {
    number: NUMBER_PLACEMENTS,
    cost: COST_PLACEMENTS,
    type: TYPE_PLACEMENTS,
    quality: [DisjunctionPlacement],
    name: [ShortNamePlacement],
    pt: [VerbatimPlacement]
};
