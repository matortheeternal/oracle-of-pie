import SpeedMetric from './SpeedMetric.js';
import WinRateMetric from './WinRateMetric.js';

export const ESTIMATE_METRICS = [SpeedMetric, WinRateMetric];

export function metricFor(key) {
    const Metric = ESTIMATE_METRICS.find(metric => metric.key === key);
    if (!Metric) throw new Error(`Unknown estimate metric "${key}"`);
    return new Metric();
}
