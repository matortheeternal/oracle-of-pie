export default function featureValue(features, feature) {
    return features.has(feature) ? features.get(feature) : 0;
}
