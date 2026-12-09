import KeywordActionEffect from '../../effects/KeywordActionEffect.js';

export default function* keywordActionFeatures(parsed) {
    for (const [node] of parsed.walked)
        if (node instanceof KeywordActionEffect) yield [`keyword:${node.action}`, 1];
}
