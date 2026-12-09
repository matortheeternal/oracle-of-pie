import ActionEvent from './ActionEvent.js';
import FirstTime from './qualifiers/FirstTime.js';
import TurnWindow from './qualifiers/TurnWindow.js';

const CREWS = new RegExp(
    '^(?<subject>.+?) crews?(?: or saddles?)?'
        + '(?= an? vehicle\\b| for the first time\\b|$)', 'i'
);

export default class CrewsEvent extends ActionEvent {
    static get pattern() {
        return CREWS;
    }

    static get qualifierParsers() {
        return [FirstTime, TurnWindow];
    }
}
