export const DEFEND_THE_ATTACK_CONTINENTS: Readonly<{
    'north-america': readonly [
        'alaska', 'california', 'greenland', 'mexico', 'new-york',
        'northwest', 'ottawa', 'quebec', 'vancouver',
    ];
    'south-america': readonly [
        'argentina', 'brazil-paraguay', 'chile-bolivia', 'peru-colombia-venezuela',
    ];
    europe: readonly [
        'germany', 'iceland', 'moscow', 'norway',
        'southwestern-europe', 'ukraine', 'united-kingdom',
    ];
    africa: readonly [
        'algeria-nigeria', 'congo', 'egypt', 'madagascar', 'south-africa', 'sudan',
    ];
    asia: readonly [
        'aral', 'china', 'chita', 'chukotka', 'dudinka', 'india',
        'japan', 'korea', 'middle-east', 'omsk', 'siberia', 'vietnam',
    ];
    oceania: readonly [
        'australia', 'new-zealand', 'papua', 'solomon-islands',
    ];
}>;

export type DefendTheAttackContinentId = keyof typeof DEFEND_THE_ATTACK_CONTINENTS;
export type DefendTheAttackTerritoryId =
    (typeof DEFEND_THE_ATTACK_CONTINENTS)[DefendTheAttackContinentId][number];

export const DEFEND_THE_ATTACK_TERRITORY_IDS: readonly DefendTheAttackTerritoryId[];

export type DefendTheAttackConnection = readonly [
    DefendTheAttackTerritoryId,
    DefendTheAttackTerritoryId,
];

export const DEFEND_THE_ATTACK_LAND_CONNECTIONS: readonly DefendTheAttackConnection[];
export const DEFEND_THE_ATTACK_SEA_CONNECTIONS: readonly DefendTheAttackConnection[];
export function getTerritoryNeighbors(territory: DefendTheAttackTerritoryId | null): ReadonlySet<DefendTheAttackTerritoryId>;
