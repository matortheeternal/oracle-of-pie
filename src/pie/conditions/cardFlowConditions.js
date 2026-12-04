import PieCondition from './PieCondition.js';

const OPPONENT_DRAWS = { kind: 'DrawEffect', subject: { canBeOpponent: true } };

export const WHEEL = new PieCondition({
    id: 'wheel',
    title: 'Wheel effects',
    match: { context: { cardText: { effects: { any: [OPPONENT_DRAWS] } } } },
    groups: ['Card flow']
});
