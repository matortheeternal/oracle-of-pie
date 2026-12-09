export const ABOVE_CANON = 'above';
export const BELOW_CANON = 'below';

export default class CanonFlag {
    constructor(kind, direction, details) {
        this.kind = kind;
        this.direction = direction;
        Object.assign(this, details);
    }
}
