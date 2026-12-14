import {
  type BoardTerritory,
  DEFEND_THE_ATTACK_TURN_STEP,
  type DefendTheAttackTerritoryId,
  getMovableArmyCount,
  MIN_ARMIES_TO_ATTACK,
} from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { type SubmitEvent, useEffect, useId, useRef } from 'react';

import { Form } from '@/components/forms';
import { Button, NativeSelect } from '@/components/ui';

type TerritoryAction = (id: DefendTheAttackTerritoryId) => void;
type AdjustArmies = (id: DefendTheAttackTerritoryId, delta: 1 | -1) => void;

export type TerritoryTurn =
  | {
      phase: typeof DEFEND_THE_ATTACK_TURN_STEP.reinforcements;
      adjustArmies: AdjustArmies;
      canAdjust: (id: DefendTheAttackTerritoryId, delta: 1 | -1) => boolean;
    }
  | {
      phase: typeof DEFEND_THE_ATTACK_TURN_STEP.attack | typeof DEFEND_THE_ATTACK_TURN_STEP.movement;
      origin: DefendTheAttackTerritoryId | null;
      targets: ReadonlySet<DefendTheAttackTerritoryId>;
      selectOrigin: TerritoryAction;
      selectDestination: TerritoryAction;
    };

type TerritoryTurnActionsProps = {
  turn: TerritoryTurn;
  territory: BoardTerritory | undefined;
  memberId: string;
  name: (id: DefendTheAttackTerritoryId) => string;
  describeTerritory: (id: DefendTheAttackTerritoryId) => string;
};

export function TerritoryTurnActions({ turn, territory, memberId, name, describeTerritory }: TerritoryTurnActionsProps) {
  const t = useTranslations('DefendTheAttack.territoryView');
  const destinationId = useId();
  const destination = useRef<HTMLSelectElement>(null);
  const requestedOrigin = useRef<DefendTheAttackTerritoryId | null>(null);
  const origin = turn.phase === DEFEND_THE_ATTACK_TURN_STEP.reinforcements ? null : turn.origin;
  const owned = territory?.memberId === memberId ? territory : undefined;

  useEffect(() => {
    if (!origin || origin !== requestedOrigin.current) return;

    requestedOrigin.current = null;
    destination.current?.focus();
  }, [origin]);

  if (turn.phase === DEFEND_THE_ATTACK_TURN_STEP.reinforcements) {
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

  const isAttacking = turn.phase === DEFEND_THE_ATTACK_TURN_STEP.attack;
  const canChooseOrigin = owned && (isAttacking ? owned.armies >= MIN_ARMIES_TO_ATTACK : getMovableArmyCount(owned) > 0)
    && turn.origin !== owned.territoryId;
  const destinations = [...turn.targets].sort((first, second) => name(first).localeCompare(name(second)));

  function chooseOrigin() {
    if (!canChooseOrigin || turn.phase === DEFEND_THE_ATTACK_TURN_STEP.reinforcements) return;

    requestedOrigin.current = owned.territoryId;
    turn.selectOrigin(owned.territoryId);
  }

  function submitDestination(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (turn.phase === DEFEND_THE_ATTACK_TURN_STEP.reinforcements) return;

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
        <Form className='flex flex-wrap items-end gap-2' onSubmit={submitDestination}>
          <div className='grid min-w-0 flex-1 gap-1 text-sm font-medium'>
            <label htmlFor={destinationId}>{t('destination')}</label>
            <NativeSelect ref={destination} key={turn.origin} id={destinationId} name='destination' defaultValue='' required>
              <option value='' disabled>{t('chooseDestination')}</option>
              {destinations.map((id) => <option key={id} value={id}>{describeTerritory(id)}</option>)}
            </NativeSelect>
          </div>
          <Button type='submit'>{t(isAttacking ? 'reviewAttack' : 'moveArmy')}</Button>
        </Form>
      )}
    </div>
  );
}
