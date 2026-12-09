export default function* kindFeatures(parsed) {
    for (const [node] of parsed.walked) yield [`kind:${node.constructor.name}`, 1];
}
