import {
  type DefendTheAttackTerritoryId,
  getMovableArmyCount,
  MATCH_TURN_PHASE,
  type MatchTerritory,
  MIN_ARMIES_TO_ATTACK,
} from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { type SubmitEvent, useEffect, useId, useRef } from 'react';

import { Button } from '@/components/ui';

type TerritoryAction = (id: DefendTheAttackTerritoryId) => void;
type AdjustArmies = (id: DefendTheAttackTerritoryId, delta: 1 | -1) => void;

export type TerritoryTurn =
  | {
      phase: typeof MATCH_TURN_PHASE.reinforcements;
      adjustArmies: AdjustArmies;
      canAdjust: (id: DefendTheAttackTerritoryId, delta: 1 | -1) => boolean;
    }
  | {
      phase: typeof MATCH_TURN_PHASE.attack | typeof MATCH_TURN_PHASE.movement;
      origin: DefendTheAttackTerritoryId | null;
      targets: ReadonlySet<DefendTheAttackTerritoryId>;
      selectOrigin: TerritoryAction;
      selectDestination: TerritoryAction;
    };

export const TERRITORY_SELECT_CLASS = 'min-h-9 w-full rounded-md border border-field-border bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

type TerritoryTurnActionsProps = {
  turn: TerritoryTurn;
  territory: MatchTerritory | undefined;
  memberId: string;
  name: (id: DefendTheAttackTerritoryId) => string;
  describeTerritory: (id: DefendTheAttackTerritoryId) => string;
};

export function TerritoryTurnActions({ turn, territory, memberId, name, describeTerritory }: TerritoryTurnActionsProps) {
  const t = useTranslations('DefendTheAttack.territoryView');
  const destinationId = useId();
  const destination = useRef<HTMLSelectElement>(null);
  const requestedOrigin = useRef<DefendTheAttackTerritoryId | null>(null);
  const origin = turn.phase === MATCH_TURN_PHASE.reinforcements ? null : turn.origin;
  const owned = territory?.memberId === memberId ? territory : undefined;

  useEffect(() => {
    if (!origin || origin !== requestedOrigin.current) return;

    requestedOrigin.current = null;
    destination.current?.focus();
  }, [origin]);

  if (turn.phase === MATCH_TURN_PHASE.reinforcements) {
    if (!owned) return null;

    return (
      <div className='flex flex-wrap gap-2'>
        <Button type='button' disabled={!turn.canAdjust(owned.territoryId, 1)} onClick={() => turn.adjustArmies(owned.territoryId, 1)}>
          {t('addArmy')}
        </Button>
        <Button type='button' variant='outline' disabled={!turn.canAdjust(owned.territoryId, -1)}
          onClick={() => turn.adjustArmies(owned.territoryId, -1)}>{t('removeArmy')}</Button>
      </div>
    );
  }

  const isAttacking = turn.phase === MATCH_TURN_PHASE.attack;
  const canChooseOrigin = owned && (isAttacking ? owned.armies >= MIN_ARMIES_TO_ATTACK : getMovableArmyCount(owned) > 0)
    && turn.origin !== owned.territoryId;
  const destinations = [...turn.targets].sort((first, second) => name(first).localeCompare(name(second)));

  function chooseOrigin() {
    if (!canChooseOrigin || turn.phase === MATCH_TURN_PHASE.reinforcements) return;

    requestedOrigin.current = owned.territoryId;
    turn.selectOrigin(owned.territoryId);
  }

  function submitDestination(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (turn.phase === MATCH_TURN_PHASE.reinforcements) return;

    const value = new FormData(event.currentTarget).get('destination');
    const target = destinations.find((id) => id === value);
    if (target) turn.selectDestination(target);
  }

  return (
    <div className='grid gap-3'>
      {canChooseOrigin && (
        <Button type='button' variant='outline' className='justify-self-start'
          onClick={chooseOrigin}>{t('useOrigin', { name: name(owned.territoryId) })}</Button>
      )}
      {turn.origin && (
        <p className='text-sm font-medium' role='status'>{t('origin', { name: name(turn.origin) })}</p>
      )}
      {turn.origin && destinations.length > 0 && (
        <form className='flex flex-wrap items-end gap-2' onSubmit={submitDestination}>
          <div className='grid min-w-0 flex-1 gap-1 text-sm font-medium'>
            <label htmlFor={destinationId}>{t('destination')}</label>
            <select ref={destination} key={turn.origin} id={destinationId} name='destination'
              className={TERRITORY_SELECT_CLASS} defaultValue='' required>
              <option value='' disabled>{t('chooseDestination')}</option>
              {destinations.map((id) => <option key={id} value={id}>{describeTerritory(id)}</option>)}
            </select>
          </div>
          <Button type='submit'>{t(isAttacking ? 'reviewAttack' : 'moveArmy')}</Button>
        </form>
      )}
    </div>
  );
}
