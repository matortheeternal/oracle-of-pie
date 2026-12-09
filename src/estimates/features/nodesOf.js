export default function* nodesOf(parsed, NodeClass) {
    for (const [node] of parsed.walked)
        if (node instanceof NodeClass) yield node;
}
