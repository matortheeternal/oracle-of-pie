import { NotImplementedError } from '../../core/customErrors.js';

export default class EstimateModel {
    static get type() {
        throw new NotImplementedError('type');
    }

    static matches(json) {
        return json.type === this.type;
    }

    get baseline() {
        throw new NotImplementedError('baseline');
    }

    contributionsOf() {
        throw new NotImplementedError('contributionsOf');
    }

    valueOf(features) {
        let total = this.baseline;
        const contributions = this.contributionsOf(features);
        for (const contribution of contributions.values()) total += contribution;
        return total;
    }
}
