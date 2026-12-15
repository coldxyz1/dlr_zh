/* tasks.js – a diák (1–66.) gyakorlati mintapéldái, ZH-szerű feladatként */
window.TASKS = [
  {
    id: 'alap3', slides: '11–25., 31. dia', tag: 'Alapfeladat',
    title: 'Igazságtáblából egyszerűsített NAND-hálózat',
    statement: 'Adott egy teljesen specifikált, háromváltozós (A, B, C) egykimenetű kombinációs hálózat igazságtáblája: F = 1 a 2, 3, 4, 6 sorokban. Írd fel a mintermes kanonikus alakot, egyszerűsítsd, és valósítsd meg NAND kapukkal!',
    vars: ['A', 'B', 'C'], outputs: [{ name: 'F', ones: [2, 3, 4, 6], dc: [] }], style: 'nand',
    notes: [
      'Ez a diák „mintapéldája”: ugyanezt a függvényt egyszerűsítik algebrailag (21. dia), Quine-módszerrel (22–25.) és Karnaugh-táblán (31.). Mindhárom ugyanarra jut: F = A̅B + AC̅.',
      'A BC̅ is prímimplikáns, de redundáns: a 2-es és 6-os mintermet az A̅B és az AC̅ már lefedi.'
    ],
    showMinterm: true, showQuine: true
  },
  {
    id: 'ts4', slides: '34–38. dia', tag: 'Teljesen specifikált',
    title: 'Négybemenetű hálózat NAND kapukkal',
    statement: 'Tervezzük meg NAND kapukkal a következő specifikációval megadott négybemenetű (A, B, C, D) és egykimenetű (F), teljesen specifikált kombinációs hálózatot: F(1) = (2, 4, 5, 6, 9, 10, 11, 12, 13, 14, 15). A bemenetek sorrendje: ABCD (A az MSB!)',
    vars: ['A', 'B', 'C', 'D'], outputs: [{ name: 'F', ones: [2, 4, 5, 6, 9, 10, 11, 12, 13, 14, 15], dc: [] }], style: 'nand',
    notes: [
      'Hat prímimplikáns van (BD̅, BC̅, AD, AC, CD̅, AB), de a minimális, irredundáns lefedéshez három elég: BC̅, AD, CD̅.',
      'A ZH-n ez a tipikus „4 lépés” feladat: (1) K-tábla kitöltése, (2) kiolvasás/egyszerűsítés, (3) átalakítás NAND-ra, (4) kapuszintű rajz.'
    ]
  },
  {
    id: 'nts1', slides: '39–43. dia', tag: 'Közömbös bejegyzésekkel',
    title: 'Nem teljesen specifikált hálózat (1. mintapélda)',
    statement: 'Tervezzük meg NAND kapukkal a négybemenetű, egykimenetű, nem teljesen specifikált hálózatot: F(1) = (2, 4, 5, 9, 10, 11, 12, 14, 15), F(–) = (0, 6, 13). A bemenetek sorrendje: ABCD (MSB!)',
    vars: ['A', 'B', 'C', 'D'], outputs: [{ name: 'F', ones: [2, 4, 5, 9, 10, 11, 12, 14, 15], dc: [0, 6, 13] }], style: 'nand',
    notes: [
      'A közömbös („–”) cellákat ott vesszük 1-nek, ahol ez nagyobb hurkot ad: a 6-ost és a 13-ast felhasználjuk, a 0-t nem.',
      'Az eredmény ugyanaz, mint az előző feladatban: F = BC̅ + AD + CD̅. A közömbösöket NEM kell lefedni!'
    ]
  },
  {
    id: 'nts2', slides: '44. dia', tag: 'Közömbös bejegyzésekkel',
    title: 'Nem teljesen specifikált hálózat (2. mintapélda)',
    statement: 'Az alábbi Karnaugh-táblával adott hálózatot minimalizáld, és valósítsd meg NAND kapukkal: F(1) = (0, 1, 2, 4, 10), F(–) = (8, 9). A bemenetek sorrendje: ABCD (MSB!)',
    vars: ['A', 'B', 'C', 'D'], outputs: [{ name: 'F', ones: [0, 1, 2, 4, 10], dc: [8, 9] }], style: 'nand',
    notes: [
      'Figyeld a „körbefordulást”: a tábla szélei szomszédosak. A B̅D̅ hurok a négy sarokból áll (0, 2, 8, 10).',
      'A diákon a három szükséges prímimplikáns: C̅B̅, A̅C̅D̅, B̅D̅.'
    ]
  },
  {
    id: 'multi1', slides: '46–48. dia', tag: 'Többkimenetű',
    title: 'Kétkimenetű hálózat közös prímimplikánssal',
    statement: 'Adott egy három (A, B, C) bemenetű és két (F1, F2) kimenetű kombinációs hálózat: F1(1) = (2, 3, 7), F2(1) = (3, 5, 7). Tervezzük meg a hálózatot a legegyszerűbb változatban, NAND kapukkal!',
    vars: ['A', 'B', 'C'], outputs: [{ name: 'F1', ones: [2, 3, 7], dc: [] }, { name: 'F2', ones: [3, 5, 7], dc: [] }], style: 'nand',
    notes: [
      'F1 = A̅B + BC és F2 = AC + BC. A BC mindkét kimenetben szerepel: a BC kaput csak EGYSZER kell megépíteni, és a kimenetét mindkét kimeneti kapuhoz be kell kötni („BC csak egyszer!!!”).',
      'Így 3 + 2 = 5 kapu kell 6 helyett.'
    ]
  },
  {
    id: 'multi2', slides: '49–52. dia', tag: 'Többkimenetű',
    title: 'Kétkimenetű hálózat közös implikánssal',
    statement: 'Adott egy három (A, B, C) bemenetű és két (F1, F2) kimenetű hálózat: F1(1) = (2, 3, 4, 7), F2(1) = (3, 4, 6, 7). Tervezzük meg a legegyszerűbb változatban!',
    vars: ['A', 'B', 'C'], outputs: [{ name: 'F1', ones: [2, 3, 4, 7], dc: [] }, { name: 'F2', ones: [3, 4, 6, 7], dc: [] }], style: 'nand',
    cover: [['01-', '-11', '100'], ['-11', '11-', '100']],
    notes: [
      'Külön-külön minimalizálva F2 = AC̅ + BC lenne. De az F1·F2 szorzatfüggvény prímimplikánsai (BC és AB̅C̅) mindkét kimenetben felhasználhatók.',
      'Ezért F2-ben az AC̅ helyett az AB̅C̅-t használjuk (52. dia: „AC̅ helyett AB̅C̅!!”), mert az F1-ben úgyis meg kell építeni, és a 6-os mintermet az AB fedi. Közös kapuk: BC és AB̅C̅.'
    ]
  },
  {
    id: 'hazard', slides: '53–59. dia', tag: 'Hazárd',
    title: 'Statikus hazárd felismerése és kiküszöbölése',
    statement: 'Vizsgáljuk meg az F(A,B,C) = A̅C̅ + AB hálózat viselkedését az ABC = 110 → 010 bemeneti változásnál, és szüntessük meg a statikus hazárdot!',
    vars: ['A', 'B', 'C'], outputs: [{ name: 'F', ones: [0, 2, 6, 7], dc: [] }], style: 'andor',
    cover: [['0-0', '11-', '-10']], hazard: { from: [1, 1, 0], to: [0, 1, 0], base: [['0-0', '11-']] },
    notes: [
      '110 → 010 esetén csak A változik, és F-nek 1-ben kellene maradnia. Az A̅ jel azonban egy inverternyi késéssel később áll be, ezért egy rövid ideig mindkét ÉS kapu 0-t ad: a kimeneten egy rövid 0 impulzus jelenik meg. Ez az „1-es típusú statikus hazárd”.',
      'Megoldás: a kritikus átmenetet (a 6-os és 2-es szomszédos cellát) lefedő redundáns, „átfedő” prímimplikáns, a BC̅ hozzáadása. Logikailag felesleges, de megszünteti a hazárdot.'
    ]
  },
  {
    id: 'mux', slides: '60–66. dia', tag: 'Multiplexer',
    title: 'EXOR függvény multiplexerrel',
    statement: 'Valósítsuk meg multiplexer segítségével (programozásával) az EXOR függvény kapuszintű realizációját: F = A̅B + AB̅.',
    vars: ['A', 'B'], outputs: [{ name: 'F', ones: [1, 2], dc: [] }], style: 'mux',
    mux: { sel: ['A', 'B'], data: ['0', '1', '1', '0'] },
    notes: [
      'A címző (select) bemenetekre a változókat kötjük (S1 = A, S0 = B), az adatbemenetekre pedig az igazságtábla adott sorának értékét: D0 = 0, D1 = 1, D2 = 1, D3 = 0. Ezt hívják a multiplexer „programozásának”.',
      'DSCH-ban a konstans 1 a VDD, a konstans 0 a VSS szimbólum.'
    ]
  }
];
