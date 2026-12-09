function valueOf(row, feature) {
    return row.has(feature) ? row.get(feature) : 0;
}

function meanOfKnown(rows, feature) {
    let sum = 0;
    let count = 0;
    for (const row of rows) {
        const value = valueOf(row, feature);
        if (value === null) continue;
        sum += value;
        count++;
    }
    return count ? sum / count : 0;
}

export default class FeatureMatrix {
    constructor(examples, features) {
        this.features = features;
        this.width = features.length;
        this.height = examples.length;
        this.sets = examples.map(example => example.set);
        this.targets = Float64Array.from(examples, example => example.target);
        const rows = examples.map(example => example.features);
        this.fills = features.map(feature => meanOfKnown(rows, feature));
        this.values = new Float64Array(this.height * this.width);
        for (const [index, row] of rows.entries()) this.writeRow(index, row);
    }

    writeRow(index, row) {
        const offset = index * this.width;
        for (const [column, feature] of this.features.entries())
            this.values[offset + column] = valueOf(row, feature) ?? this.fills[column];
    }

    row(index) {
        return this.values.subarray(index * this.width, (index + 1) * this.width);
    }

    rowsOutside(set) {
        const rows = [];
        for (let index = 0; index < this.height; index++)
            if (this.sets[index] !== set) rows.push(index);
        return rows;
    }
}
