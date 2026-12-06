/** Moves the viewer can send, used to show progress on the button that started one. */
export const DEFEND_THE_ATTACK_MOVE = {
  attack: 'attack',
  chooseColor: 'choose-color',
  endTurn: 'end-turn',
  exchangeCards: 'exchange-cards',
  placeReinforcements: 'place-reinforcements',
  rollOpeningDie: 'roll-opening-die',
  startMovement: 'start-movement',
} as const;

export type DefendTheAttackMove = (typeof DEFEND_THE_ATTACK_MOVE)[keyof typeof DEFEND_THE_ATTACK_MOVE];

export type DefendTheAttackPendingState = ReturnType<typeof getDefendTheAttackPendingState>;

/** Which button shows progress. Every move button stays disabled while `isSubmitting`. */
export function getDefendTheAttackPendingState(move: DefendTheAttackMove | null) {
  return {
    isSubmitting: move !== null,
    isAttacking: move === DEFEND_THE_ATTACK_MOVE.attack,
    isEndingTurn: move === DEFEND_THE_ATTACK_MOVE.endTurn,
    isExchangingCards: move === DEFEND_THE_ATTACK_MOVE.exchangeCards,
    isPlacingReinforcements: move === DEFEND_THE_ATTACK_MOVE.placeReinforcements,
    isRollingOpeningDie: move === DEFEND_THE_ATTACK_MOVE.rollOpeningDie,
  };
}
