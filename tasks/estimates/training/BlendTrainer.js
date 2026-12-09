import LinearTrainer from './LinearTrainer.js';
import TreeTrainer from './TreeTrainer.js';

const PARTS = [LinearTrainer, TreeTrainer];

export default class BlendTrainer {
    static get key() {
        return 'blend';
    }

    constructor() {
        this.trainers = PARTS.map(Trainer => new Trainer());
    }

    train(fold) {
        const weight = 1 / this.trainers.length;
        const parts = this.trainers.map(trainer =>
            ({ weight, model: trainer.train(fold) }));
        return { type: BlendTrainer.key, parts };
    }
}
