import BlendModel from './BlendModel.js';
import LinearModel from './LinearModel.js';
import TreeModel from './TreeModel.js';

export const ESTIMATE_MODEL_TYPES = [LinearModel, TreeModel, BlendModel];

export default function estimateModelFor(json) {
    const Model = ESTIMATE_MODEL_TYPES.find(type => type.matches(json));
    if (!Model) throw new Error(`Unknown estimate model type "${json.type}"`);
    return new Model(json, estimateModelFor);
}
