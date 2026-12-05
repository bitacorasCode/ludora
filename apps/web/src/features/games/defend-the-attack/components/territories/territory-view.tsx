import {
  DEFEND_THE_ATTACK_CONTINENTS,
  type DefendTheAttackContinentId,
  type DefendTheAttackTerritoryId,
  getTerritoryNeighbors,
  type MatchTerritory,
} from '@ludora/contracts/games/defend-the-attack';
import { useFormatter, useTranslations } from 'next-intl';
import { type ReactNode, type RefObject, useEffect, useId, useState } from 'react';

import { Input } from '@/components/ui';

import { BoardHeading } from '../board-heading';
import type { MatchSeatPlayer } from '../match/match-seat';
import { TERRITORY_SELECT_CLASS, type TerritoryTurn, TerritoryTurnActions } from './territory-turn-actions';

const continents = Object.keys(DEFEND_THE_ATTACK_CONTINENTS) as DefendTheAttackContinentId[];

type TerritoryViewProps = {
  territories: readonly MatchTerritory[];
  players: readonly MatchSeatPlayer[];
  memberId: string;
  turn: TerritoryTurn | null;
  territorySelect: RefObject<HTMLSelectElement | null>;
  onShowMap: () => void;
  bonuses: ReactNode;
};

export function TerritoryView({ territories, players, memberId, turn, territorySelect, onShowMap, bonuses }: TerritoryViewProps) {
  const t = useTranslations('DefendTheAttack.territoryView');
  const continentsText = useTranslations('DefendTheAttack.continents');
  const territoriesText = useTranslations('DefendTheAttack.territories');
  const combatText = useTranslations('DefendTheAttack.combat');
  const format = useFormatter();
  const id = useId();
  const [query, setQuery] = useState('');
  const [continent, setContinent] = useState('');
  const [selected, setSelected] = useState('');
  const queryText = normalizeSearch(query.trim());
  const ordered = territories.filter(({ territoryId }) => {
    const inContinent = !continent || DEFEND_THE_ATTACK_CONTINENTS[continent as DefendTheAttackContinentId]
      .some((candidate) => candidate === territoryId);
    return inContinent && normalizeSearch(name(territoryId)).includes(queryText);
  }).sort((first, second) => name(first.territoryId).localeCompare(name(second.territoryId)));
  const territory = ordered.find(({ territoryId }) => territoryId === selected) ?? ordered[0];

  useEffect(() => {
    territorySelect.current?.focus();
  }, [territorySelect]);

  function name(territoryId: DefendTheAttackTerritoryId) {
    return territoriesText(territoryId).replaceAll('\n', ' ');
  }

  function describeTerritory(territoryId: DefendTheAttackTerritoryId) {
    const entry = territories.find((item) => item.territoryId === territoryId);
    if (!entry) return name(territoryId);

    const owner = players.find((player) => player.memberId === entry.memberId)?.name ?? t('unknownOwner');
    return t('territoryDetails', {
      name: name(territoryId), owner, armies: combatText('armyCount', { count: entry.armies }),
    });
  }

  const description = territory ? describeTerritory(territory.territoryId) : t(territories.length ? 'noResults' : 'waiting');
  const neighbors = territory
    ? format.list([...getTerritoryNeighbors(territory.territoryId)].map(name))
    : '';

  return (
    <div className='grid min-w-0 gap-3'>
      <BoardHeading showTerritories onToggleView={onShowMap} />
      <section aria-label={t('showList')} className='grid min-w-0 gap-4 rounded-xl border bg-card p-4'>
        <div className='grid gap-3 sm:grid-cols-2'>
          <label className='grid gap-1 text-sm font-medium' htmlFor={`${id}-search`}>
            {t('search')}
            <Input id={`${id}-search`} value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <label className='grid gap-1 text-sm font-medium' htmlFor={`${id}-continent`}>
            {t('filterContinent')}
            <select id={`${id}-continent`} className={TERRITORY_SELECT_CLASS} value={continent}
              onChange={(event) => setContinent(event.target.value)}>
              <option value=''>{t('allContinents')}</option>
              {continents.map((value) => <option key={value} value={value}>{continentsText(value)}</option>)}
            </select>
          </label>
        </div>
        <label className='grid gap-1 text-sm font-medium' htmlFor={`${id}-territory`}>
          {t('title')}
          <select ref={territorySelect} id={`${id}-territory`} className={TERRITORY_SELECT_CLASS}
            value={territory?.territoryId ?? ''} onChange={(event) => setSelected(event.target.value)}>
            {!ordered.length && <option value=''>{description}</option>}
            {ordered.map(({ territoryId }) => <option key={territoryId} value={territoryId}>{describeTerritory(territoryId)}</option>)}
          </select>
        </label>
        <p className='text-sm' role='status'>
          {description}
          {neighbors && <span className='block text-muted-foreground'>{t('neighbors', { names: neighbors })}</span>}
        </p>
        {turn && <TerritoryTurnActions turn={turn} territory={territory} memberId={memberId} name={name}
          describeTerritory={describeTerritory} />}
      </section>
      {bonuses}
    </div>
  );
}

function normalizeSearch(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase();
}
