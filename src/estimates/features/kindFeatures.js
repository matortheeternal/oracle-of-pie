const REMINDER_SCAFFOLDING = new Set([
    'CardText', 'SpellAbility', 'EffectSequence', 'EffectSentence', 'SelfReference'
]);

function describesCard(node, context) {
    if (node.isUnrecognizedSpan || node.isOpaque) return false;
    return !context.expansion || !REMINDER_SCAFFOLDING.has(node.constructor.name);
}

export default function* kindFeatures(parsed) {
    for (const [node, context] of parsed.walked)
        if (describesCard(node, context)) yield [`kind:${node.constructor.name}`, 1];
}
