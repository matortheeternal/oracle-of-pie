import { specificTags } from '../../tags/tagRelationships.js';
import { BROAD_REMOVAL_TAGS, hasCreatureRemoval } from './removalScope.js';

function isNarrowRemovalTag(tag, tags) {
    return BROAD_REMOVAL_TAGS.has(tag) && !hasCreatureRemoval(tags);
}

export default function* tagFeatures(parsed) {
    for (const tag of specificTags([...parsed.tags.keys()])) {
        if (isNarrowRemovalTag(tag, parsed.tags)) continue;
        yield [`tag:${tag}`, 1];
    }
}
