export default function* tagFeatures(parsed) {
    for (const tag of parsed.tags.keys()) yield [`tag:${tag}`, 1];
}
