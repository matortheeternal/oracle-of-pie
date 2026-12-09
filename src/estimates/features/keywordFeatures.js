import Keyword from '../../values/Keyword.js';

export default function* keywordFeatures(parsed) {
    for (const [node] of parsed.walked)
        if (node instanceof Keyword) yield [`keyword:${node.name}`, 1];
}
