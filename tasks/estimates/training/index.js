import BlendTrainer from './BlendTrainer.js';
import LinearTrainer from './LinearTrainer.js';
import ResidualTreeTrainer from './ResidualTreeTrainer.js';
import TreeTrainer from './TreeTrainer.js';

export const ESTIMATE_TRAINERS = [
    LinearTrainer, TreeTrainer, BlendTrainer, ResidualTreeTrainer
];

export function trainerFor(key) {
    const Trainer = ESTIMATE_TRAINERS.find(trainer => trainer.key === key);
    if (!Trainer) throw new Error(`Unknown estimate trainer "${key}"`);
    return new Trainer();
}
