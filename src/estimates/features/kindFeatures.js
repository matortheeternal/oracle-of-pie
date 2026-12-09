function describesCard(node) {
    return !node.isUnrecognizedSpan && !node.isOpaque;
}

export default function* kindFeatures(parsed) {
    for (const [node] of parsed.walked)
        if (describesCard(node)) yield [`kind:${node.constructor.name}`, 1];
}
