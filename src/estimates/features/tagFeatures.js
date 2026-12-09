import { specificTags } from '../../tags/tagRelationships.js';

export default function* tagFeatures(parsed) {
    for (const tag of specificTags([...parsed.tags.keys()])) yield [`tag:${tag}`, 1];
}
