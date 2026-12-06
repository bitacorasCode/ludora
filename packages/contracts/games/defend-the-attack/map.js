// Continent and territory IDs match the corresponding SVG elements.
export const DEFEND_THE_ATTACK_CONTINENTS = Object.freeze({
    'north-america': Object.freeze([
        'alaska', 'california', 'greenland', 'mexico', 'new-york',
        'northwest', 'ottawa', 'quebec', 'vancouver',
    ]),
    'south-america': Object.freeze([
        'argentina', 'brazil-paraguay', 'chile-bolivia', 'peru-colombia-venezuela',
    ]),
    europe: Object.freeze([
        'germany', 'iceland', 'moscow', 'norway',
        'southwestern-europe', 'ukraine', 'united-kingdom',
    ]),
    africa: Object.freeze([
        'algeria-nigeria', 'congo', 'egypt', 'madagascar', 'south-africa', 'sudan',
    ]),
    asia: Object.freeze([
        'aral', 'china', 'chita', 'chukotka', 'dudinka', 'india',
        'japan', 'korea', 'middle-east', 'omsk', 'siberia', 'vietnam',
    ]),
    oceania: Object.freeze([
        'australia', 'new-zealand', 'papua', 'solomon-islands',
    ]),
});

export const DEFEND_THE_ATTACK_TERRITORY_IDS = Object.freeze(Object.values(DEFEND_THE_ATTACK_CONTINENTS).flat());

// Each pair represents a bidirectional connection between two territories.
export const DEFEND_THE_ATTACK_LAND_CONNECTIONS = Object.freeze([
    ['alaska', 'northwest'],
    ['alaska', 'vancouver'],
    ['algeria-nigeria', 'congo'],
    ['algeria-nigeria', 'egypt'],
    ['algeria-nigeria', 'sudan'],
    ['aral', 'china'],
    ['aral', 'india'],
    ['aral', 'middle-east'],
    ['aral', 'moscow'],
    ['aral', 'omsk'],
    ['argentina', 'brazil-paraguay'],
    ['argentina', 'chile-bolivia'],
    ['brazil-paraguay', 'chile-bolivia'],
    ['brazil-paraguay', 'peru-colombia-venezuela'],
    ['california', 'mexico'],
    ['california', 'new-york'],
    ['california', 'ottawa'],
    ['california', 'vancouver'],
    ['chile-bolivia', 'peru-colombia-venezuela'],
    ['china', 'chita'],
    ['china', 'chukotka'],
    ['china', 'dudinka'],
    ['china', 'india'],
    ['china', 'korea'],
    ['china', 'omsk'],
    ['china', 'vietnam'],
    ['chita', 'chukotka'],
    ['chita', 'dudinka'],
    ['chita', 'siberia'],
    ['chukotka', 'korea'],
    ['chukotka', 'siberia'],
    ['congo', 'south-africa'],
    ['congo', 'sudan'],
    ['dudinka', 'omsk'],
    ['dudinka', 'siberia'],
    ['egypt', 'middle-east'],
    ['egypt', 'sudan'],
    ['germany', 'moscow'],
    ['germany', 'southwestern-europe'],
    ['germany', 'ukraine'],
    ['india', 'middle-east'],
    ['india', 'vietnam'],
    ['mexico', 'new-york'],
    ['mexico', 'peru-colombia-venezuela'],
    ['middle-east', 'moscow'],
    ['middle-east', 'ukraine'],
    ['moscow', 'norway'],
    ['moscow', 'omsk'],
    ['moscow', 'ukraine'],
    ['new-york', 'ottawa'],
    ['new-york', 'quebec'],
    ['northwest', 'ottawa'],
    ['northwest', 'vancouver'],
    ['ottawa', 'quebec'],
    ['ottawa', 'vancouver'],
    ['south-africa', 'sudan'],
    ['southwestern-europe', 'ukraine'],
].map((connection) => Object.freeze(connection)));

// Keep the SVG endpoint order for route IDs while treating each pair as bidirectional.
export const DEFEND_THE_ATTACK_SEA_CONNECTIONS = Object.freeze([
    ['greenland', 'iceland'],
    ['greenland', 'quebec'],
    ['greenland', 'northwest'],
    ['iceland', 'norway'],
    ['iceland', 'united-kingdom'],
    ['united-kingdom', 'norway'],
    ['united-kingdom', 'germany'],
    ['united-kingdom', 'southwestern-europe'],
    ['southwestern-europe', 'algeria-nigeria'],
    ['southwestern-europe', 'egypt'],
    ['ukraine', 'egypt'],
    ['brazil-paraguay', 'algeria-nigeria'],
    ['japan', 'china'],
    ['korea', 'japan'],
    ['japan', 'chukotka'],
    ['solomon-islands', 'vietnam'],
    ['solomon-islands', 'australia'],
    ['solomon-islands', 'new-zealand'],
    ['papua', 'india'],
    ['new-zealand', 'australia'],
    ['papua', 'australia'],
    ['madagascar', 'sudan'],
    ['madagascar', 'south-africa'],
    ['alaska', 'chukotka'],
    ['chile-bolivia', 'new-zealand'],
].map((connection) => Object.freeze(connection)));

const neighborsByTerritory = new Map(DEFEND_THE_ATTACK_TERRITORY_IDS.map((territory) => [territory, new Set()]));

for (const [from, to] of [...DEFEND_THE_ATTACK_LAND_CONNECTIONS, ...DEFEND_THE_ATTACK_SEA_CONNECTIONS]) {
    neighborsByTerritory.get(from).add(to);
    neighborsByTerritory.get(to).add(from);
}

const NO_NEIGHBORS = new Set();

/** The territories connected to `territory` by land or sea. The returned set is shared; do not modify it. */
export function getTerritoryNeighbors(territory) {
    return territory === null ? NO_NEIGHBORS : neighborsByTerritory.get(territory);
}
