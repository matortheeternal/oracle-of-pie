import { PIECE_READERS } from './pieceReaders.js';

const SYNC_WORDS = new Set([',', ';', '.', 'then', 'and', 'or', '—']);
const MODELED = new Set(['effect', 'statement']);

function isSync(piece) {
    return SYNC_WORDS.has(piece.label);
}

export default class SpanWalk {
    constructor(scribe, lexicon, raw) {
        this.scribe = scribe;
        this.lexicon = lexicon;
        this.pieces = this.walk(raw.trim());
    }

    walk(str) {
        const pieces = [];
        let rest = str;
        while (rest) {
            const piece = this.readPiece(rest);
            pieces.push(piece);
            rest = rest.slice(piece.text.length).trimStart();
        }
        return pieces;
    }

    readPiece(str) {
        for (const reader of PIECE_READERS) {
            const piece = reader(this.scribe, str, this.lexicon);
            if (piece) return piece;
        }
        return null;
    }

    get template() {
        return this.pieces.map(piece => piece.label).join(' ');
    }

    get modeledPieces() {
        return this.pieces.filter(piece => MODELED.has(piece.type));
    }

    get startsModeled() {
        return MODELED.has(this.pieces[0]?.type);
    }

    get recoverablePieces() {
        return this.pieces.filter((piece, index) =>
            index > 0 && MODELED.has(piece.type) && isSync(this.pieces[index - 1]));
    }

    get unknownWords() {
        return this.pieces.filter(piece => piece.type === 'unknown')
            .map(piece => piece.text.toLowerCase());
    }

    get isAllModeledOrGlue() {
        return this.pieces.every(piece =>
            piece.type !== 'unknown' && piece.type !== 'other');
    }
}
