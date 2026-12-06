// Players choose colors, roll for the first player, place their first reinforcements
// in turn order, and then take turns until someone completes their mission.
export const DEFEND_THE_ATTACK_MATCH_PHASE = Object.freeze({
    colors: 'colors',
    openingRoll: 'opening-roll',
    initialPlacement: 'initial-placement',
    turns: 'turns',
    finished: 'finished',
});

// Turns from the second round on start with reinforcements. The first round starts with attacks.
export const DEFEND_THE_ATTACK_TURN_STEP = Object.freeze({
    reinforcements: 'reinforcements',
    attack: 'attack',
    movement: 'movement',
});

export const DEFEND_THE_ATTACK_COLORS = Object.freeze({
    teal: '#0f5961',
    raspberry: '#b53662',
    gold: '#eebc35',
    violet: '#753ea4',
    green: '#319546',
    blue: '#61a7f4',
});

export const DEFEND_THE_ATTACK_ERROR_CODES = Object.freeze({
    attackInvalid: 'DEFEND_THE_ATTACK_ATTACK_INVALID',
    attackStepRequired: 'DEFEND_THE_ATTACK_ATTACK_STEP_REQUIRED',
    cardExchangeInvalid: 'DEFEND_THE_ATTACK_CARD_EXCHANGE_INVALID',
    cardExchangeUsed: 'DEFEND_THE_ATTACK_CARD_EXCHANGE_USED',
    colorLocked: 'DEFEND_THE_ATTACK_COLOR_LOCKED',
    colorTaken: 'DEFEND_THE_ATTACK_COLOR_TAKEN',
    movementInvalid: 'DEFEND_THE_ATTACK_MOVEMENT_INVALID',
    movementStepRequired: 'DEFEND_THE_ATTACK_MOVEMENT_STEP_REQUIRED',
    reinforcementInvalid: 'DEFEND_THE_ATTACK_REINFORCEMENT_INVALID',
    reinforcementStepRequired: 'DEFEND_THE_ATTACK_REINFORCEMENT_STEP_REQUIRED',
    reinforcementsRequired: 'DEFEND_THE_ATTACK_REINFORCEMENTS_REQUIRED',
    stateChanged: 'DEFEND_THE_ATTACK_STATE_CHANGED',
    turnRequired: 'DEFEND_THE_ATTACK_TURN_REQUIRED',
});

/** Move paths under the game's match route, `rooms/:roomId/match/defend-the-attack`. */
export const DEFEND_THE_ATTACK_MOVE_PATH = Object.freeze({
    chooseColor: 'color',
    rollOpeningDie: 'roll',
    placeReinforcements: 'placement',
    exchangeCards: 'cards/exchange',
    attack: 'attack',
    endTurn: 'turn/end',
    startArmyMovement: 'turn/movement',
});
