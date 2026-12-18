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
  },
  {
    id: 'muxexnor', slides: 'Pót ZH 2026', tag: 'Multiplexer – ZH',
    title: 'EXNOR függvény multiplexerrel',
    statement: 'Tervezzen meg, majd valósítson meg (programozzon fel) 2 változóra (X1, X2) a változók EXNOR függvényének eredményét realizáló áramköri egységet egyetlen multiplexerrel!',
    vars: ['X1', 'X2'], outputs: [{ name: 'F', ones: [0, 3], dc: [] }], style: 'mux', showMinterm: true,
    mux: { sel: ['X1', 'X2'], data: ['1', '0', '0', '1'] },
    notes: [
      'Az EXNOR (ekvivalencia) akkor 1, ha a két bemenet egyforma: F = X̅1X̅2 + X1X2, vagyis F(1) = (0, 3). Ez az EXOR tagadása.',
      'Egyetlen MPX 4-1 kell: S1 = X1, S0 = X2 (X1 az MSB), az adatbemenetekre az igazságtábla oszlopa kerül: D0 = 1 (VDD), D1 = 0 (VSS), D2 = 0 (VSS), D3 = 1 (VDD).',
      'Ellenőrzés: X1X2 = 00 → D0 = 1, 01 → D1 = 0, 10 → D2 = 0, 11 → D3 = 1 – pont az EXNOR. (Az EXOR-os feladathoz képest csak az adatbemenetek fordulnak meg.)'
    ]
  }
];

/* ZH-típusú feladatok: algebrai alakból igazságtábla → K-tábla → legegyszerűbb alak → kapuszintű realizáció
   (a ZH-n kapott feladatlap mintájára). Az 1-esek a képletből számolódnak. */
(function () {
  const L = window.Logic;
  const STMT = 'Adott a következő logikai függvény: {expr}. Írja fel az igazságtáblázatát, majd határozza meg a logikai függvény legegyszerűbb alakját Karnaugh-tábla segítségével, és valósítsa meg logikai kapuszintű áramköri realizációval! A mintermek kódértékeit a bemenetek {order} sorrendjében kell értelmezni (MSB!)';
  const zh = (id, title, expr, notes, extra = {}) => {
    const r = L.fromExpr(expr);
    return Object.assign({
      id, zh: true, slides: 'ZH-minta', tag: 'ZH-típus: képletből', title, expr,
      statement: STMT.replace('{order}', r.vars.join(',')),
      vars: r.vars, outputs: [{ name: 'Q', ones: r.ones, dc: [] }], style: 'andor', showMinterm: true, notes
    }, extra);
  };
  window.TASKS.push(
    zh('zh1', 'Q = AB̅ + A̅C̅ + AB̅C̅ (a ZH-feladatlap)', "AB' + A'C' + AB'C'", [
      'Ez a ZH-n kiadott feladat. Az AB̅C̅ tag felesleges: minden mintermje (4) benne van az AB̅ tagban (elnyelés: AB̅ + AB̅C̅ = AB̅). Ezért elég Q = AB̅ + A̅C̅, ami két ÉS és egy VAGY kapu (+ inverterek).',
      'Gyakori hiba: a 6-os cella (ABC = 110) NEM 1-es! A = 1, B = 1 mellett AB̅ = 0, A̅C̅ = 0 és AB̅C̅ = 0. Mindig soronként helyettesíts be, ha bizonytalan vagy.',
      'A B̅C̅ (0, 4) is prímimplikáns, de redundáns: a 0-t az A̅C̅, a 4-et az AB̅ már lefedi.',
      "Figyelj a felülvonásra! Ha a vonal az egész AC fölött egyben fut (az AC szorzat tagadása, NAND), akkor az más függvény: AB' + (AC)' + AB'C' csak a 7-es sorban 0, vagyis Q = A̅ + B̅ + C̅ (egyetlen 3 bemenetű NAND). Itt két külön vonal van: A̅·C̅. (A Saját feladat oldalon mindkettőt beírhatod.)"
    ]),
    zh('zh2', 'Q = A̅B + ABC̅ + A̅BC', "A'B + ABC' + A'BC", [
      'Az A̅BC tagot az A̅B elnyeli (3-as minterm mindkettőben benne van), az ABC̅ (6) pedig a 2-essel összevonható: BC̅.',
      'Eredmény: Q = A̅B + BC̅.'
    ]),
    zh('zh3', 'Q = A̅B̅C + BC̅ + AB̅C + ABC̅', "A'B'C + BC' + AB'C + ABC'", [
      'A̅B̅C + AB̅C = B̅C (az A kiesik, mert mindkét értékével szerepel), BC̅ + ABC̅ = BC̅ (elnyelés).',
      'Az eredmény Q = BC̅ + B̅C, ami a B és C KIZÁRÓ VAGY (EXOR) kapcsolata – az A-tól nem függ!'
    ]),
    zh('zh4', "Tagadott összeggel: Q = (A + B)' + AB̅C", "(A+B)' + AB'C", [
      'Ha a felülvonás egy egész összeg fölött van, előbb bontsd ki De Morgannal: (A + B)\' = A̅·B̅. Így Q = A̅B̅ + AB̅C.',
      'A K-táblán: A̅B̅ = 0, 1 mintermek, AB̅C = 5. Az 1-es és 5-ös összevonható: B̅C. Eredmény: Q = A̅B̅ + B̅C.'
    ]),
    zh('zh5', 'Négyváltozós: Q = AB̅D + A̅BC̅ + ABD + A̅B̅C̅D̅ + BC̅D', "AB'D + A'BC' + ABD + A'B'C'D' + BC'D", [
      'Négy változónál ugyanígy: minden tag annyi mintermet fed le, ahány változó hiányzik belőle (1 hiányzik → 2, 2 hiányzik → 4 minterm).',
      'AB̅D + ABD = AD (9, 11, 13, 15). A BC̅D (5, 13) felesleges. Eredmény: Q = AD + A̅BC̅ + A̅C̅D̅.'
    ]),
    zh('zh6', 'Négyváltozós: Q = A̅BD̅ + ABD̅ + AB̅C + A̅B̅C + B̅CD̅', "A'BD' + ABD' + AB'C + A'B'C + B'CD'", [
      'A̅BD̅ + ABD̅ = BD̅ (4, 6, 12, 14), AB̅C + A̅B̅C = B̅C (2, 3, 10, 11). A B̅CD̅ (2, 10) mindkettő benne van a B̅C-ben.',
      'Eredmény: Q = BD̅ + B̅C – öt tagból kettő maradt.'
    ])
  );
})();

/* ZH-típusú hazárd-feladatok: statikus hazárd keresése K-táblán és kiküszöbölése redundáns taggal */
(function () {
  const L = window.Logic;
  const STMT = 'Adott a következő logikai függvény: {expr}. Határozza meg a legegyszerűbb alakját Karnaugh-tábla segítségével! Vizsgálja meg, van-e a kétszintű (ÉS–VAGY) megvalósításban statikus hazárd; ha igen, adja meg, melyik bemenetváltozásnál lép fel, és valósítsa meg a hálózatot hazárdmentesen! A bemenetek sorrendje: {order} (MSB!)';
  const hz = (id, title, expr, notes) => {
    const r = L.fromExpr(expr);
    return { id, zh: true, hzTask: true, hazardCheck: true, slides: '53–59. dia', tag: 'ZH-típus: hazárd', title, expr,
      statement: STMT.replace('{order}', r.vars.join(',')), vars: r.vars, outputs: [{ name: 'Q', ones: r.ones, dc: [] }], style: 'andor', notes };
  };
  window.TASKS.push(
    hz('hz1', 'Hazárd a ZH-feladatban: Q = AB̅ + A̅C̅', "AB' + A'C'", [
      'Ez a ZH-feladat (Z1) eredménye. A 0-s (000) és 4-es (100) cella szomszédos (csak A-ban térnek el – a tábla két szélén vannak!), de az egyik az A̅C̅, a másik az AB̅ hurokban van.',
      'ABC = 100 → 000 váltásnál Q-nak 1-ben kellene maradnia, de rövid 0 tüske jelenik meg. Megoldás: a B̅C̅ hurok (0, 4) hozzáadása. Hazárdmentesen: Q = AB̅ + A̅C̅ + B̅C̅.',
      'Érdekes: a Z1-ben a B̅C̅ „redundáns prímimplikáns” volt – hazárdmentes tervezésnél pont erre van szükség.'
    ]),
    hz('hz2', 'Q = A̅C + BC̅ – C változásánál', "A'C + BC'", [
      'A 2-es (010) és 3-as (011) cella szomszédos, csak C-ben térnek el, de külön hurokban vannak (BC̅, illetve A̅C).',
      'Kritikus átmenet: ABC = 011 ↔ 010. A plusz tag: A̅B (2, 3). Hazárdmentesen: Q = A̅C + BC̅ + A̅B.'
    ]),
    hz('hz3', 'Q = AB + A̅C (konszenzus-tétel)', "AB + A'C", [
      'Klasszikus eset: a 3-as (011) és 7-es (111) cella csak A-ban tér el. A javító tag a két tag „konszenzusa”: AB + A̅C → BC.',
      'Konszenzus-tétel: AB + A̅C + BC = AB + A̅C. A BC tehát logikailag felesleges, de pont ez tünteti el a hazárdot.'
    ]),
    hz('hz4', 'Négyváltozós: Q = A̅C̅ + AB + BD', "A'C' + AB + BD", [
      'Négy változónál ugyanígy: keresd a szomszédos, de külön hurokban lévő 1-eseket. A 4-es (0100) és a 12-es (1100) cella csak A-ban tér el: az egyik az A̅C̅, a másik az AB hurokban van, közös hurok nincs.',
      'Plusz tag: BC̅ (4, 5, 12, 13). A többi szomszédos pár (pl. 5–13, 13–15) már közös hurokban van.'
    ]),
    { id: 'hz6', zh: true, hzTask: true, hazardCheck: true, slides: 'ZH-minta', tag: 'ZH-típus: hazárd + közömbös',
      title: 'Hazárdmentes, minimális NAND-hálózat közömbösökkel',
      statement: 'Tervezze meg minimális számú NAND kapuval és kapu-bemenettel azt a nem teljesen specifikált, Y kimenetű hazárdmentes kombinációs hálózatot, amelynek kimenete a következő mintermek esetén 1: (1, 6, 11). Ugyanakkor a következő mintermek esetén közömbös a kimenet: (3, 5, 7, 9, 14), valamint a bemenetek EXNOR relációjának teljesülése esetében is. A mintermeket a bemenetek A,B,C,D sorrendjében kell értelmezni (MSB!).',
      vars: ['A', 'B', 'C', 'D'], outputs: [{ name: 'Y', ones: [1, 6, 11], dc: [0, 3, 5, 7, 9, 14, 15] }], style: 'nand',
      notes: [
        '„A bemenetek EXNOR relációja teljesül” = mind a négy bemenet egyforma: vagy mind 1 (ABCD → 15-ös minterm), vagy mind 0 (A̅B̅C̅D̅ = (A+B+C+D)̅ → 0-s minterm). Ezért a közömbösök: 0, 3, 5, 7, 9, 14, 15. Ezt ne felejtsd ki!',
        'Minimális lefedés a közömbösökkel: B̅D (1, 3, 9, 11 – a tábla két szélén, körbefordulva) és BC (6, 7, 14, 15). Y = B̅D + BC.',
        'Hazárd: a hurokba bevont közömbösök (3, 7, 11, 15 …) a kész hálózatban 1-et adnak, ezért a 3–7 és a 11–15 szomszédos párok két különböző hurok határán vannak → statikus hazárd. Egyetlen plusz hurok mindkettőt lefedi: CD (3, 7, 11, 15). A hivatalos megoldás is így rajzolja: Y = B̅D + BC + CD.',
        'NAND-dal: Y = ((B̅D)̅ · (BC)̅ · (CD)̅)̅ → három 2 bemenetű NAND + egy 3 bemenetű NAND a kimeneten, a B̅-hoz egy inverter. Az A nem szerepel a függvényben, ezért nincs rá gomb – a hivatalos megoldás is csak B, C, D bemenetet rajzol: Y = CD + BC + B̅D = ((CD)̅ · (BC)̅ · (B̅D)̅)̅.'
      ] },
    hz('hz5', 'Van-e hazárd? Q = BC̅ + B̅C', "BC' + B'C", [
      'Nem minden hálózat hazárdos! Itt a két hurok (B̅C: 1, 5 és BC̅: 2, 6) között nincs szomszédos 1-es pár, így egyetlen bemenet változásakor sem lesz tüske.',
      'Ha viszont B és C egyszerre változik (pl. 01 → 10), az funkcionális hazárd: azt redundáns tag nem szünteti meg.'
    ])
  );
})();
