import PayManaEffect from './PayManaEffect.js';

const ENERGY_AMOUNT = '(?:any amount of |\\w+ or more |\\w+ (?=\\{))?';
const PAY_ENERGY = new RegExp(`^pays? ${ENERGY_AMOUNT}(?:\\{E\\})+(?![\\w{])`, 'i');

export default class PayEnergyEffect extends PayManaEffect {
    static match(scribe, str) {
        if (!PAY_ENERGY.test(str)) return null;
        return super.match(scribe, str);
    }
}
