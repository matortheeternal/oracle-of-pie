import { printedFaceInput } from './parsePrintedFace.js';

export default function parsePrintedCard(scribe, card, faces = card.faces) {
    const inputs = faces.map(face => printedFaceInput(card, face));
    return scribe.parseCard({ layout: card.layout, faces: inputs });
}
