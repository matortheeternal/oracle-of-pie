import FaceLayout from './FaceLayout.js';
import TwoSpellLayout from './TwoSpellLayout.js';

export const ESTIMATE_LAYOUTS = [TwoSpellLayout, FaceLayout];

export default function estimateLayoutFor(layout, faces) {
    const Layout = ESTIMATE_LAYOUTS.find(candidate => candidate.matches(layout, faces));
    return new Layout(faces);
}
