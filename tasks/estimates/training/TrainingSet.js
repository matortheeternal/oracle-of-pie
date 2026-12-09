import FeatureBins from './FeatureBins.js';
import FeatureMatrix from './FeatureMatrix.js';
import FeatureOccurrences from './FeatureOccurrences.js';
import GroupSums from './GroupSums.js';
import TrainingFold from './TrainingFold.js';

function usesEveryFeature() {
    return true;
}

export default class TrainingSet {
    constructor(examples, { usesFeature = usesEveryFeature } = {}) {
        this.examples = examples;
        this.occurrences = new FeatureOccurrences(examples);
        const features = this.occurrences.features.filter(feature =>
            usesFeature(feature) && this.occurrences.isGeneral(feature));
        this.matrix = new FeatureMatrix(examples, features.sort());
    }

    get setNames() {
        return [...new Set(this.matrix.sets)].sort();
    }

    get sums() {
        this.cachedSums ??= this.groupSums();
        return this.cachedSums;
    }

    groupSums() {
        const { matrix } = this;
        const total = new GroupSums(matrix.width);
        const emptySums = set => [set, new GroupSums(matrix.width)];
        const bySet = new Map(this.setNames.map(emptySums));
        for (let index = 0; index < matrix.height; index++) {
            const row = matrix.row(index);
            total.add(row, matrix.targets[index]);
            bySet.get(matrix.sets[index]).add(row, matrix.targets[index]);
        }
        return { total, bySet };
    }

    get bins() {
        this.cachedBins ??= new FeatureBins(this.matrix);
        return this.cachedBins;
    }

    fold(excludedSet = null) {
        return new TrainingFold(this, excludedSet);
    }
}
