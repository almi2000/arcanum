// Spielregeln und Rätselparameter. ACHTUNG: enthält Lösungen.
export const ROOMS = [null, 'Das Gewölbe', 'Die Alchemistenküche', 'Die Bibliothek', 'Der Nachtgarten', 'Das Sanktum'];

export const PUZZLES = {
  p1: { room: 1, name: 'Streiflicht' }, p2: { room: 1, name: 'Drei Tiere' }, p3: { room: 1, name: 'Die Gruft' }, p4: { room: 1, name: 'Das Räderschloss' },
  p5: { room: 2, name: 'Flammenproben' }, p6: { room: 2, name: 'Das Große Werk' }, p7: { room: 2, name: 'Der Homunkulus' }, p8: { room: 2, name: 'Der Kreis der Metalle' },
  p9: { room: 3, name: 'Die Turmschrift' }, p10: { room: 3, name: 'Das Modell' }, p11: { room: 3, name: 'Drei Gläser' }, p12: { room: 3, name: 'Der Brunnen' },
  p13: { room: 4, name: 'Der Bestimmungsschlüssel' }, p14: { room: 4, name: 'Vier Jahreszeiten' }, p15: { room: 4, name: 'Der Teich' }, p16: { room: 4, name: 'Traumwasser' },
  p17: { room: 5, name: 'Das Reliquiar' }, p18: { room: 5, name: 'Was fehlt' }, p19: { room: 5, name: 'Der Bannkreis' }, p20: { room: 5, name: 'Der Name' },
};

// P1/P2
export const BASINS = { names: ['Hirsch', 'Krähe', 'Fisch'], cap: [12, 7, 5], start: [12, 0, 0], goal: [6, 1, 5] };
// P3: Nischen von links nach rechts
export const MASTERS = [
  { name: 'Aldric', emblem: 'turm' }, { name: 'Lioba', emblem: 'stern' }, { name: 'Merten', emblem: 'auge' },
  { name: 'Ursin', emblem: 'hand' }, { name: 'Tilda', emblem: 'schlange' },
]; // Reihenfolge = Todesfolge
export const EMBLEMS = ['turm', 'stern', 'auge', 'hand', 'schlange'];
export const EMBLEM_NAMES = { turm: 'Turm', stern: 'Stern', auge: 'Auge', hand: 'Hand', schlange: 'Schlange' };
export const TOMBS = ['auge', 'schlange', 'turm', 'hand', 'stern'];
// P4: Zahnräder im Kreis, Nachbarn drehen gegenläufig. Rad i soll Emblem i zeigen.
export const GEARS_START = [4, 2, 1, 0, 0];
// P5
export const SALTS = ['kupfer', 'rotspat', 'steinsalz', 'pottasche', 'blei', 'borax'];
export const SALT_NAMES = { kupfer: 'Kupfervitriol', rotspat: 'Rotspat', steinsalz: 'Steinsalz', pottasche: 'Pottasche', blei: 'Bleizucker', borax: 'Borax' };
export const JARS = ['rotspat', 'pottasche', 'kupfer', 'steinsalz', 'blei', 'borax'];
export const FLAME = {
  kupfer: { plain: ['smaragdgrün', 0x18e06a], glass: ['blaugrün', 0x18a0c8] },
  rotspat: { plain: ['karminrot', 0xff2038], glass: ['purpurn', 0xb020c0] },
  steinsalz: { plain: ['sonnengelb', 0xffc020], glass: ['erloschen, nur tiefes Blau', 0x10205a] },
  pottasche: { plain: ['sonnengelb', 0xffc020], glass: ['fliederviolett', 0xb478ff] },
  blei: { plain: ['fahlblau', 0x90b8e8], glass: ['kaltblau', 0x5080ff] },
  borax: { plain: ['sonnengelb', 0xffc020], glass: ['apfelgrün', 0x90f060] },
};
// P6: Stufen des Werks: Stoff + Feuer (0 aus, 1 Glut, 2 Flamme, 3 Lohe)
export const FIRE_NAMES = ['aus', 'Glut', 'Flamme', 'Lohe'];
export const WORK = [['blei', 1], ['steinsalz', 1], ['pottasche', 2], ['kupfer', 3]];
export const WORK_COLORS = [['klar', 0x9fb8b0], ['schwarz', 0x0c0a10], ['weiß', 0xe8e6dc], ['gelb', 0xe8b020], ['rot', 0xc01018]];
// P7
export const OILS = ['Myrrhe', 'Zeder', 'Rose', 'Galbanum', 'Wermut', 'Nelke'];
// P8
export const METALS = ['Blei', 'Zinn', 'Eisen', 'Gold', 'Kupfer', 'Quecksilber', 'Silber'];
export const ARTS = [
  { id: 'calcinatio', name: 'Calcinatio', f: x => x + 1 }, { id: 'solutio', name: 'Solutio', f: x => x - 2 },
  { id: 'conversio', name: 'Conversio', f: x => -x }, { id: 'multiplicatio', name: 'Multiplicatio', f: x => 2 * x }, { id: 'exaltatio', name: 'Exaltatio', f: x => x + 4 },
];
// P9: Turmschrift. Reihenfolge = Felder im Lexikon
export const GLYPHS = ['mond', 'wasser', 'stein', 'tor', 'oeffnen', 'nicht', 'bluete', 'feuer', 'licht', 'meister', 'schlaf', 'name'];
export const WORDS = { mond: 'Mond', wasser: 'Wasser', stein: 'Stein', tor: 'Tor', oeffnen: 'öffnen', nicht: 'nicht', bluete: 'Blüte', feuer: 'Feuer', licht: 'Licht', meister: 'Meister', schlaf: 'Schlaf', name: 'Name', blut: 'Blut', stern: 'Stern' };
export const LEXICON_ORDER = ['tor', 'schlaf', 'wasser', 'licht', 'name', 'mond', 'nicht', 'feuer', 'stein', 'meister', 'bluete', 'oeffnen'];
// P10: Regale im Modell (x, y, Länge, waagrecht). Regal 0 muss nach rechts (x = 4).
export const SHELVES = [[0, 2, 2, 1], [2, 4, 2, 1], [1, 3, 2, 1], [4, 2, 3, 0], [3, 5, 2, 1], [3, 1, 3, 0], [1, 4, 2, 0], [2, 0, 3, 0], [5, 1, 3, 0], [0, 0, 2, 0]];
// P11: Startlage der Glasplatten [Vierteldrehungen, gewendet]
export const PLATES_START = [[1, 0], [3, 1], [2, 1]];
// P12: Steine im Brunnenrand, im Uhrzeigersinn
export const WELL_ORDER = ['feuer', 'tor', 'mond', 'nicht', 'stein', 'schlaf', 'bluete', 'wasser', 'meister', 'oeffnen', 'name', 'licht'];
export const WELL_GOAL = ['mond', 'wasser', 'stein', 'oeffnen'];
// P13: Merkmale: Blütenblätter, Blattstellung gegenständig?, Dornen?
export const PLANTS = [
  { name: 'Feuerdorn', petals: 5, opposite: 0, thorns: 1, color: 0x7fd8ff }, { name: 'Steinbrech', petals: 5, opposite: 1, thorns: 0, color: 0xff8a5c },
  { name: 'Wasserstern', petals: 6, opposite: 0, thorns: 0, color: 0xffd86b }, { name: 'Schlafmohn', petals: 6, opposite: 1, thorns: 1, color: 0x9dff9a },
  { name: 'Nachtkerze', petals: 5, opposite: 0, thorns: 0, color: 0xc9a0ff }, { name: 'Mondkelch', petals: 6, opposite: 1, thorns: 0, color: 0xff6f91 },
  { name: 'Irrlicht', petals: 6, opposite: 0, thorns: 1, color: 0xf2f2ff }, { name: 'Totenglocke', petals: 5, opposite: 1, thorns: 1, color: 0x5cf0d0 },
];
export const RECIPE = ['Mondkelch', 'Steinbrech', 'Schlafmohn'];
// P14
export const SEASONS = ['Winter', 'Frühling', 'Sommer', 'Herbst'];
// P15: 9 Seerosen (3x3), Stängel verbinden waagrechte und senkrechte Nachbarn. Sternbild am Himmel, im Teich gespiegelt.
export const SKY = [1, 0, 0, 0, 1, 1, 0, 1, 1];
export const POND_GOAL = [0, 1, 2].flatMap(r => [2, 1, 0].map(c => SKY[r * 3 + c]));
export const POND_NEIGHBOURS = Array.from({ length: 9 }, (_, i) => { const x = i % 3, y = i / 3 | 0; return [[x, y], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < 3 && b < 3).map(([a, b]) => b * 3 + a); });
// P17: 6x6-Labyrinth, offene Verbindungen. Wände verteilen sich auf Vorder- und Rückseite.
export const MAZE = { n: 6, open: new Set('0-6 6-7 7-8 8-14 14-20 19-20 19-25 24-25 18-24 12-18 12-13 24-30 30-31 31-32 26-32 26-27 21-27 21-22 16-22 16-17 11-17 10-11 9-10 9-15 3-9 2-3 1-2 3-4 4-5 17-23 23-29 28-29 28-34 33-34 34-35'.split(' ')) };
export function mazeWalls() {
  const walls = [], { n, open } = MAZE;
  for (let c = 0; c < n * n; c++) for (const d of [1, n]) {
    if (d === 1 && c % n === n - 1 || c + d >= n * n) continue;
    if (!open.has(`${c}-${c + d}`)) walls.push({ a: c, b: c + d, side: (c * 7 + d * 3 + (c / n | 0)) % 2 ? 'back' : 'front' });
  }
  return walls;
}
// P18
export const RELICS = ['Büste', 'Pferd', 'Löwe', 'Kelch', 'Schach', 'Katze', 'Spiegel', 'Dolch'];
export const MISSING = ['Büste', 'Spiegel', 'Pferd', 'Katze'];
// In der Vergangenheit sichtbar; zwei davon stehen noch heute dort.
export const PAST = [['Büste', 'Kelch', 'Löwe'], ['Spiegel', 'Büste', 'Kelch'], ['Pferd', 'Schach', 'Büste'], ['Katze', 'Pferd', 'Dolch']];
// P19: vier Sätze mit je einer Lücke (null)
export const SEAL = [
  { text: ['meister', 'schlaf', null, 'nicht', 'oeffnen'], gap: 'tor' }, { text: [null, 'mond', 'oeffnen'], gap: 'bluete' },
  { text: ['stein', null], gap: 'name' }, { text: ['feuer', 'nicht', 'mond', null], gap: 'licht' },
];
// P20
export const NAME = 'ALMUT';

export const ITEMS = {
  siegel_turm: 'Siegel mit Turm', siegel_stern: 'Siegel mit Stern', siegel_auge: 'Siegel mit Auge', siegel_hand: 'Siegel mit Hand', siegel_schlange: 'Siegel mit Schlange',
  kobaltglas: 'Blaues Glas', scheidewasser: 'Scheidewasser', silberplatte: 'Angelaufene Silberplatte', silber_blank: 'Blanke Silberplatte', goldschluessel: 'Goldener Schlüssel',
  glas0: 'Erste Glasplatte', glas1: 'Zweite Glasplatte', glas2: 'Dritte Glasplatte', mondschluessel: 'Mondschlüssel',
  samen: 'Samenkapsel', kanne_leer: 'Leere Gießkanne', kanne_voll: 'Volle Gießkanne', gartenschluessel: 'Gärtnerschlüssel', schere: 'Gartenschere',
  phiole: 'Kristallphiole', traumwasser: 'Traumwasser', echolinse: 'Echolinse',
  ...Object.fromEntries(PLANTS.map((p, i) => [`blume${i}`, `Blüte aus Topf ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][i]}`])),
};
