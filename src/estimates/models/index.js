import estimateModelFor from '../predictors/index.js';
import SPEED from './speed.json' with { type: 'json' };
import WIN_RATE from './winRate.json' with { type: 'json' };

export const ESTIMATE_MODELS = {
    speed: estimateModelFor(SPEED),
    winRate: estimateModelFor(WIN_RATE)
};
