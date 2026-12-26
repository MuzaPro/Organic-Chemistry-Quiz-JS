/**
 * Mechanisms
 * The drawings in the lab notebook, one entry per question id, and the code that draws them.
 *
 * A step is drawn on a 340 x 200 sheet:
 *   title  what happens, in a few words
 *   atoms  { name: [x, y, label, options] }. No label = a carbon corner.
 *          options: s / e  the bonded letter is the first / last one in the label
 *                   lp     lone pairs, as angles (0 = right, 90 = up)
 *                   q, qa  charge and its angle
 *   bonds  'a-b' single, 'a=b' double, 'a#b' triple, 'a.b' forming or breaking, '!' at the end = new bond
 *   arrows 'from>to@bend'. An end is an atom 'a', a lone pair 'a:90' or a bond 'a-b'.
 *          A positive bend bulges to the left of the direction of travel.
 *          A '~' at the end draws half a head: one electron instead of two.
 *   words  [x, y, text]
 */
const Mechanisms = (() => {
    const step = (title, atoms, bonds, arrows = [], words = []) => ({ title, atoms, bonds, arrows, words });
    
    /* ---------- Steps shared by several reactions ---------- */
    
    const sn2 = (nucleophile, group, pairs = [0, 90, 270]) => [
        step('Attack from behind, in one move', {
            nu: [80, 105, nucleophile, { e: 1, lp: pairs, q: '−', qa: 45 }], c: [190, 105, 'C'],
            r: [190, 50, group, { s: 1 }], h1: [165, 152, 'H'], h2: [215, 152, 'H'],
            br: [262, 105, 'Br', { lp: [0, 90, 270] }]
        }, ['c-r', 'c-h1', 'c-h2', 'c-br'], ['nu:0>c@36', 'c-br>br@-34']),
        step('Halfway: one bond forms as the other breaks', {
            nu: [95, 105, nucleophile, { e: 1, q: 'δ−', qa: 90 }], c: [175, 105, 'C'],
            r: [175, 50, group, { s: 1 }], h1: [150, 152, 'H'], h2: [200, 152, 'H'], br: [255, 105, 'Br', { q: 'δ−', qa: 90 }]
        }, ['nu.c!', 'c-r', 'c-h1', 'c-h2', 'c.br'])
    ];
    
    const makeEnolate = (base, group) => step('Base takes the α-hydrogen', {
        b: [55, 50, base, { e: 1, lp: [0, 90, 270], q: '−', qa: 45 }], h: [130, 50, 'H'], ca: [150, 102, 'H2C', { e: 1 }],
        c: [203, 128], o: [203, 180, 'O', { lp: [180, 270] }], r: [252, 102, group, { s: 1 }]
    }, ['ca-h', 'ca-c', 'c=o', 'c-r'], ['b:0>h@24', 'ca-h>ca-c@26', 'c-o>o@24']);
    
    const enolateAttack = (title, group, side, x, hidden) => step(title, {
        o: [70, 45, 'O', { lp: [0, 90, 180], q: '−', qa: 135 }], c: [70, 100], r: [36, 126, group, { e: 1 }], ca: [118, 126, 'CH2', { s: 1 }],
        ec: [225, 100], eo: [225, 45, 'O', { lp: [180, 90] }], x: [268, 126, x, { s: 1 }], y: [190, 130, hidden, { e: 1 }]
    }, ['o-c', 'c-r', 'c=ca', 'ec=eo', 'ec-x', 'ec-y'], ['o:0>o-c@16', 'c-ca>ec@50', 'ec-eo>eo@-26'], side);
    
    const protonate = (title, atoms, bonds, from, acid = 'OH2', charge = '+') => step(title, {
        ...atoms, h: [235, 95, 'H'], a: [278, 95, acid, { s: 1, ...(charge ? { q: charge, qa: 90 } : {}) }]
    }, [...bonds, 'h-a'], [`${from}>h@26`, 'h-a>a@-30']);
    
    // Something attacks a C=O (group and other sit on its carbon)
    const attack = (title, nucleophile, bonds, group, other, words = [], oxygenEnd = ['O', { lp: [180, 90] }]) => step(title, {
        ...nucleophile, c: [200, 105], o: [200, 50, ...oxygenEnd], m: [178, 158, group, { s: 1 }], g: [252, 125, other, { s: 1 }]
    }, [...bonds, 'c=o', 'c-m', 'c-g'], ['n:0>c@34', `c-o>o@${oxygenEnd[1].s ? 26 : -28}`], words);
    
    // A neutral N, O or S nucleophile with its groups: [atoms, bonds]
    const nucleophile = (atom, group, second = 'H') => [
        { n: [90, 105, atom, { lp: atom === 'N' ? [0] : [0, 90] }], ng: [48, 78, group, { e: 1 }], nh: [90, 155, 'H'], ...(atom === 'N' ? { nx: [90, 50, second] } : {}) },
        ['n-ng', 'n-nh', ...(atom === 'N' ? ['n-nx'] : [])]
    ];
    
    // The C=O comes back and pushes a group out
    const collapse = (title, [joined, joinedOptions], group, [leaving, leavingOptions], words = []) => step(title, {
        o: [160, 45, 'O', { lp: [0, 90, 180], q: '−', qa: 135 }], c: [160, 105], n: [112, 132, joined, { e: 1, ...joinedOptions }],
        m: [160, 162, group, { s: 1 }], l: [220, 105, leaving, leavingOptions || { s: 1 }]
    }, ['o-c', 'c-n', 'c-m', 'c-l'], ['o:0>o-c@16', 'c-l>l@-34'], words);
    
    // Imines and enamines: nitrogen pushes water out
    const nitrogenPushes = (a, b, group, other) => step('H⁺ hops across, then N pushes water out', {
        n: [160, 55, 'N', { lp: [0] }], a: [115, 30, a, { e: 1 }], b: [195, 22, b, { s: 1 }], c: [160, 108], g: [112, 135, group, { e: 1 }],
        m: [160, 164, other, { s: 1 }], w: [220, 108, 'OH2', { s: 1, q: '+', qa: 90 }]
    }, ['n-a', 'n-b', 'n-c', 'c-g', 'c-m', 'c-w'], ['n:0>n-c@16', 'c-w>w@-34']);
    
    // Aluminum hydride hands H⁻ to a C=O
    const hydride = (title, group, other, words = []) => step(title, {
        b: [95, 50, 'AlH3', { s: 1, q: '−', qa: 90 }], h: [95, 112, 'H'], c: [225, 112], o: [225, 56, 'O', { lp: [0, 90] }], m: [203, 164, group, { s: 1 }], g: [272, 134, other, { s: 1 }]
    }, ['b-h', 'c=o', 'c-m', 'c-g'], ['b-h>c@28', 'c-o>o@-26'], words);
    
    /* SN1 and its relatives, all on a tertiary carbon */
    
    const TERTIARY = { a: [210, 50, 'CH3', { s: 1 }], b: [180, 155, 'H3C', { e: 1 }], d: [245, 155, 'CH3', { s: 1 }] };
    
    const oxygen = (group) => [
        { e: [55, 75, group, { e: 1 }], o: [95, 105, 'O', { lp: [0, 90] }], h: [95, 155, 'H'] }, ['e-o', 'o-h']
    ];
    const tertiaryLeaves = (title, leaving, options) => step(title, {
        c: [165, 105, 'C'], a: [165, 50, 'CH3', { s: 1 }], b: [110, 105, 'H3C', { e: 1 }], d: [165, 160, 'CH3', { s: 1 }], l: [230, 105, leaving, options]
    }, ['c-a', 'c-b', 'c-d', 'c-l'], ['c-l>l@-34']);
    const attackCation = (title, atoms, bonds) => step(title, {
        ...atoms, c: [210, 105, 'C', { q: '+', qa: 0 }], ...TERTIARY
    }, [...bonds, 'c-a', 'c-b', 'c-d'], ['o:0>c@34']);
    const loseProton = (group) => step('Lose H⁺', {
        t: [60, 135, 'tBu', { e: 1 }], o: [105, 105, 'O', { q: '+', qa: 90, lp: [90] }], e: [60, 75, group, { e: 1 }], h: [160, 105, 'H'],
        b: [240, 105, 'O', { lp: [180, 90] }], be: [285, 80, group, { s: 1 }], bh: [240, 155, 'H']
    }, ['t-o', 'o-e', 'o-h', 'b-be', 'b-bh'], ['b:180>h@-28', 'o-h>o@32']);
    
    // Alcohol to chromate ester to carbonyl
    const chromium = (r1, r2, leaving, charge) => [
        step('The alcohol bonds to chromium', {
            r: [68, 80, r1 === 'ring' ? 'R2CH' : 'CH3CH2', { e: 1 }], o: [112, 105, 'O', { lp: [0, 90] }], h: [112, 155, 'H'],
            cr: [205, 105, 'Cr'], o1: [205, 50, 'O'], o2: [205, 160, 'O'], l: [265, 105, leaving, { s: 1, ...(charge ? { q: charge, qa: 90 } : { lp: [0, 270] }) }],
            x: [248, 150, charge ? 'OH' : 'O', { s: 1, ...(charge ? {} : { q: '−', qa: 0 }) }]
        }, ['r-o', 'o-h', 'cr=o1', 'cr=o2', 'cr-l', 'cr-x'], ['o:0>cr@30', 'cr-l>l@32']),
        step('C-H electrons become C=O. Cr(VI) drops to Cr(IV)', {
            b: [40, 45, 'B', { lp: [0] }], h: [108, 45, 'H'], c: [135, 100, 'C'], r1: [92, 128, r1 === 'ring' ? 'R' : 'H3C', { e: 1 }],
            r2: [135, 155, r2], o: [192, 100, 'O'], cr: [262, 100, 'Cr'], o1: [262, 45, 'O'], o2: [262, 155, 'O'], oh: [309, 100, 'OH', { s: 1 }]
        }, ['c-h', 'c-r1', 'c-r2', 'c-o', 'o-cr', 'cr=o1', 'cr=o2', 'cr-oh'], ['b:0>h@22', 'c-h>c-o@30', 'o-cr>cr@34'], [[20, 192, 'after H⁺ leaves']])
    ];
    
    // Six-membered ring with atoms r0..r5 at 30, 90, 150, 210, 270 and 330 degrees
    const ring = (cx, cy, size = 38) => Object.fromEntries(Array.from({ length: 6 }, (_, i) => {
        const angle = (30 + i * 60) * Math.PI / 180;
        return [`r${i}`, [cx + size * Math.cos(angle), cy - size * Math.sin(angle)]];
    }));
    const RING = ['r0-r1', 'r1-r2', 'r2-r3', 'r3-r4', 'r4-r5', 'r5-r0'];
    const KEKULE = ['r5=r0', 'r1=r2', 'r3=r4', 'r0-r1', 'r2-r3', 'r4-r5'];
    const AROMATIC = ['r0=r1', 'r2=r3', 'r4=r5', 'r1-r2', 'r3-r4', 'r5-r0'];
    
    // Last step of an aromatic substitution: a base (b) takes H⁺ from the ring
    const rearomatize = (group, base, bonds) => step('H⁺ leaves: aromatic again', {
        ...ring(80, 105), h: [170, 74, 'H'], e: [150, 162, group, { s: 1 }], q: [122, 68, '+'], ...base
    }, ['r0-r1', 'r1=r2', 'r2-r3', 'r3=r4', 'r4-r5', 'r5-r0', 'r5-h', 'r5-e!', ...bonds], ['b:180>h@-26', 'r5-h>r5-r0@-22']);
    
    /* ---------- One page per question ---------- */
    
    const pages = {
        q1: { name: 'Williamson ether synthesis', type: 'SN2', steps: sn2('CH3O', 'CH3'),
            gives: 'CH3-O-CH2CH3 + Br⁻', tip: 'Crowded carbons block the back door: use CH3 or primary halides.' },
        q2: { name: 'SN1 substitution', type: 'SN1', steps: [
            tertiaryLeaves('Slow: chloride leaves by itself', 'Cl', { lp: [0, 90, 270] }),
            attackCation('Fast: ethanol attacks the flat cation', ...oxygen('Et')),
            loseProton('Et')],
            gives: '(CH3)3C-O-Et + HCl', tip: 'The cation forms first, so tertiary carbons win.' },
        q3: { name: 'E2 elimination', type: 'E2', steps: [
            step('Three arrows, one move', {
                b: [70, 50, 'tBuO', { e: 1, lp: [0, 90, 270], q: '−', qa: 45 }], h: [148, 50, 'H'], c1: [165, 108, 'C'], h1: [120, 128, 'H'], h2: [150, 162, 'H'],
                c2: [230, 108, 'C'], a: [245, 52, 'CH3', { s: 1 }], d: [280, 108, 'CH3', { s: 1 }], l: [247, 166, 'Br', { lp: [0, 270] }]
            }, ['c1-h', 'c1-h1', 'c1-h2', 'c1-c2', 'c2-a', 'c2-d', 'c2-l'], ['b:0>h@24', 'c1-h>c1-c2@30', 'c2-l>l@-32']),
            step('The new C=C', {
                c1: [135, 105, 'H2C', { e: 1 }], c2: [200, 105, 'C'], a: [240, 65, 'CH3', { s: 1 }], d: [240, 145, 'CH3', { s: 1 }]
            }, ['c1=c2!', 'c2-a', 'c2-d'])],
            gives: '(CH3)2C=CH2 + tBuOH + Br⁻', tip: 'H and Br must point opposite ways (anti).' },
        q4: { name: 'Fischer esterification', type: 'acid catalyzed', steps: [
            step('Acid switches on the C=O', {
                c: [100, 115], o: [100, 60, 'O', { lp: [0, 90] }], m: [55, 141, 'H3C', { e: 1 }], g: [148, 141, 'OH', { s: 1 }], h: [200, 60, 'H', { q: '+', qa: 45 }]
            }, ['c=o', 'c-m', 'c-g'], ['o:0>h@26']),
            step('Ethanol attacks the carbon', {
                e: [45, 75, 'Et', { e: 1 }], n: [85, 105, 'O', { lp: [0, 90] }], nh: [85, 155, 'H'], c: [200, 105], o: [200, 50, 'OH', { s: 1, q: '+', qa: 90 }], m: [180, 158, 'CH3', { s: 1 }], g: [252, 125, 'OH', { s: 1 }]
            }, ['e-n', 'n-nh', 'c=o', 'c-m', 'c-g'], ['n:0>c@34', 'c-o>o@26']),
            step('H⁺ hops across, then OH pushes water out', {
                o: [160, 45, 'O', { lp: [0, 180] }], ho: [160, 10, 'H'], c: [160, 105], g: [112, 132, 'EtO', { e: 1 }],
                me: [160, 162, 'CH3', { s: 1 }], w: [220, 105, 'OH2', { s: 1, q: '+', qa: 90 }]
            }, ['ho-o', 'o-c', 'c-g', 'c-me', 'c-w'], ['o:0>o-c@16', 'c-w>w@-34']),
            step('Lose H⁺', {
                c: [90, 125], o: [90, 70, 'O', { q: '+', qa: 180, lp: [90] }], h: [140, 45, 'H'], b: [215, 45, 'OH2', { s: 1, lp: [180] }],
                me: [45, 150, 'H3C', { e: 1 }], g: [138, 150, 'OEt', { s: 1 }]
            }, ['c=o', 'o-h', 'c-me', 'c-g'], ['b:180>h@-26', 'o-h>o@24'])],
            gives: 'CH3CO2Et + H2O', tip: 'Every step is reversible: remove water to win.' },
        q5: { name: 'Grignard + epoxide', type: 'ring opening', steps: [
            step('The C-Mg bond attacks, the ring springs open', {
                p: [60, 80, 'Ph', { e: 1 }], m: [112, 80, 'MgBr', { s: 1 }], c1: [205, 130], c2: [270, 130], o: [237, 78, 'O', { lp: [45, 135] }]
            }, ['p-m', 'c1-c2', 'c1-o', 'c2-o'], ['p-m>c1@-70', 'c1-o>o@28'], [[196, 154, 'CH2'], [262, 154, 'CH2']]),
            protonate('Then acid: H⁺ on oxygen', {
                p: [45, 120, 'Ph', { e: 1 }], c1: [85, 95], c2: [125, 120], o: [165, 95, 'O', { lp: [0, 90], q: '−', qa: 270 }]
            }, ['p-c1!', 'c1-c2', 'c2-o'], 'o:0')],
            gives: 'Ph-CH2CH2-OH', tip: 'Ethylene oxide adds two carbons at once.' },
        q6: { name: 'Aldol condensation', type: 'base catalyzed', steps: [
            makeEnolate('HO', 'CH3'),
            enolateAttack('The enolate attacks the aldehyde', 'H3C', [], 'Ph', 'H'),
            step('Lose water: the C=C appears', {
                o: [70, 45, 'O', { lp: [0, 90, 180], q: '−', qa: 135 }], c: [70, 100], r: [36, 126, 'H3C', { e: 1 }], ca: [120, 126], cb: [172, 100], oh: [172, 45, 'OH', { s: 1 }], p: [222, 126, 'Ph', { s: 1 }]
            }, ['o-c', 'c-r', 'c=ca', 'ca-cb', 'cb-oh', 'cb-p'], ['o:0>o-c@16', 'c-ca>ca-cb@-62', 'cb-oh>oh@28'], [[190, 172, 'after H⁺ swaps']])],
            gives: 'PhCH=CH-CO-CH3 + H2O', tip: 'Benzaldehyde has no α-H, so it can only be attacked.' },
        q7: { name: 'Diels-Alder', type: '[4+2]', steps: [
            step('Six electrons move in a ring', {
                c1: [140, 48], c2: [85, 68], c3: [85, 134], c4: [140, 154], c5: [122, 101], e2: [225, 66], e1: [225, 136]
            }, ['c1=c2', 'c2-c3', 'c3=c4', 'c4-c5', 'c5-c1', 'e1=e2'], ['c1-c2>c2-c3@34', 'c3-c4>c4-e1@44', 'e1-e2>e2-c1@44'], [[40, 188, 'diene, 4 e⁻'], [205, 188, 'dienophile, 2 e⁻']]),
            step('Two new σ bonds, one new C=C', {
                c1: [160, 45], c2: [105, 68], c3: [105, 134], c4: [160, 157], c5: [150, 101], e2: [222, 68], e1: [222, 134]
            }, ['c1-c2', 'c2=c3', 'c3-c4', 'c4-c5', 'c5-c1', 'e1-e2', 'c4-e1!', 'c1-e2!'])],
            gives: 'norbornene', tip: 'One step, no intermediate: stereochemistry is kept.' },
        q8: { name: 'Friedel-Crafts alkylation', type: 'aromatic substitution', steps: [
            step('AlCl3 grabs chlorine', {
                e: [85, 105, 'CH3CH2', { e: 1 }], l: [135, 105, 'Cl', { lp: [0, 90, 270] }], al: [225, 105, 'AlCl3', { s: 1 }]
            }, ['e-l'], ['l:0>al@32']),
            step('The ring attacks the CH2', {
                ...ring(75, 105), c: [190, 105, 'CH2', { s: 1 }], m: [190, 52, 'CH3', { s: 1 }], l: [250, 105, 'Cl', { q: '+', qa: 90 }], al: [292, 105, 'AlCl3', { s: 1, q: '−', qa: 90 }]
            }, [...KEKULE, 'c-m', 'c-l', 'l-al'], ['r5-r0>c@34', 'c-l>l@-42']),
            rearomatize('CH2CH3', { b: [238, 74, 'Cl', { lp: [180, 90, 270] }], al: [280, 74, 'AlCl3', { s: 1, q: '−', qa: 90 }] }, ['b-al'])],
            gives: 'Ph-CH2CH3 + HCl', tip: 'AlCl3 comes back at the end: it is a catalyst.' },
        q9: { name: 'Wittig reaction', type: 'C=O to C=C', steps: [
            step('The ylide carbon attacks, O grabs P', {
                y: [110, 60, 'H2C', { e: 1, lp: [0], q: '−', qa: 90 }], p: [110, 145, 'Ph3P', { e: 1, q: '+', qa: 270 }], c: [215, 60, 'C'], o: [215, 145, 'O', { lp: [0, 270] }], ph: [262, 40, 'Ph', { s: 1 }], h: [215, 15, 'H']
            }, ['y-p', 'c=o', 'c-ph', 'c-h'], ['y:0>c@26', 'c-o>p@-30']),
            step('The four-ring snaps into two pieces', {
                y: [130, 60, 'H2C', { e: 1 }], p: [130, 140, 'Ph3P', { e: 1 }], c: [210, 60, 'C'], o: [210, 140, 'O'], ph: [255, 40, 'Ph', { s: 1 }], h: [210, 15, 'H']
            }, ['y-p', 'y-c!', 'c-o', 'o-p!', 'c-ph', 'c-h'], ['y-p>y-c@-30', 'c-o>o-p@-30'])],
            gives: 'Ph-CH=CH2 + Ph3P=O', tip: 'The strong P=O bond drives it. C=C lands exactly where C=O was.' },
        q10: { name: 'Hydroboration-oxidation', type: 'anti-Markovnikov', steps: [
            step('B and H add together, same face', {
                b: [130, 60, 'H2B', { e: 1 }], h: [210, 60, 'H'], c1: [130, 140, 'H2C', { e: 1 }], c2: [210, 140, 'CH', { s: 1 }], e: [262, 165, 'Et', { s: 1 }]
            }, ['b-h', 'c1=c2', 'c2-e'], ['c1-c2>b@50', 'b-h>c2@38'], [[30, 188, 'B takes the less crowded end']]),
            step('With H2O2 and NaOH: butyl hops from B to O', {
                b: [130, 125, 'Bu2B', { e: 1, q: '−', qa: 270 }], r: [130, 65, 'Bu'], o: [190, 125, 'O', { lp: [270] }], oh: [250, 125, 'OH', { s: 1 }]
            }, ['b-r', 'b-o', 'o-oh'], ['b-r>o@34', 'o-oh>oh@-34'])],
            gives: 'CH3CH2CH2CH2-OH', tip: 'NaOH then cuts B-O. OH ends up on the end carbon.' },
        q11: { name: 'Claisen condensation', type: 'ester + ester', steps: [
            makeEnolate('EtO', 'OEt'),
            enolateAttack('It attacks a second ester', 'EtO', [], 'OEt', 'H3C'),
            step('C=O reforms and ethoxide leaves', {
                o: [165, 45, 'O', { lp: [0, 90, 180], q: '−', qa: 135 }], c: [165, 105], g: [115, 132, 'EtO2C-CH2', { e: 1 }], m: [165, 162, 'CH3', { s: 1 }], l: [225, 105, 'OEt', { s: 1 }]
            }, ['o-c', 'c-g', 'c-m', 'c-l'], ['o:0>o-c@16', 'c-l>l@-34'])],
            gives: 'CH3-CO-CH2-CO2Et + EtOH', tip: 'Base then takes the acidic CH2 proton, so use a full equivalent. Finish with acid.' },
        q12: { name: 'Heck reaction', type: 'Pd catalysis', steps: [
            { title: 'Palladium goes round and round', cycle: [['Pd(0)', 'Ph-I in'], ['Ph-Pd-I', 'styrene in'], ['Ph-C-C-Pd', 'stilbene out'], ['H-Pd-I', 'base takes HI']] },
            step('Insertion: Ph and Pd add across C=C', {
                pd: [125, 60, 'IPd', { e: 1 }], p: [210, 60, 'Ph', { s: 1 }], c1: [125, 140], c2: [210, 140, 'CH2', { s: 1 }], g: [80, 165, 'Ph', { e: 1 }]
            }, ['pd-p', 'c1=c2', 'c1-g'], ['pd-p>c2@36', 'c1-c2>pd@50']),
            step('Pd takes back an H: trans C=C', {
                pd: [125, 60, 'IPd', { e: 1 }], h: [210, 60, 'H'], c1: [125, 140], c2: [210, 140], g: [80, 165, 'Ph', { e: 1 }], p: [255, 165, 'Ph', { s: 1 }]
            }, ['pd-c1', 'c1-c2', 'c2-h', 'c1-g', 'c2-p!'], ['c2-h>pd@-16', 'pd-c1>c1-c2@20'])],
            gives: 'trans-stilbene + Et3NH⁺ I⁻', tip: 'Pd is recycled. Et3N only mops up the HI.' },
        q13: { name: 'Michael addition', type: 'conjugate addition', steps: [
            step('Base takes the proton between two C=O', {
                b: [70, 60, 'EtO', { e: 1, lp: [0, 90, 270], q: '−', qa: 45 }], h: [155, 60, 'H'], c: [155, 120, 'CH', { s: 1 }], g1: [105, 148, 'EtO2C', { e: 1 }], g2: [208, 148, 'CO2Et', { s: 1 }]
            }, ['c-h', 'c-g1', 'c-g2'], ['b:0>h@24', 'c-h>c@-30']),
            step('It attacks the far end of C=C-C=O', {
                n: [90, 80, 'C', { lp: [0], q: '−', qa: 45 }], nh: [90, 28, 'H'], n1: [48, 80, 'EtO2C', { e: 1 }], n2: [90, 132, 'CO2Et', { s: 1 }], cb: [170, 110], ca: [215, 84], c: [262, 110], o: [262, 162, 'O', { lp: [180, 270] }], g: [300, 84, 'OEt', { s: 1 }]
            }, ['n-nh', 'n-n1', 'n-n2', 'cb=ca', 'ca-c', 'c=o', 'c-g'], ['n:0>cb@22', 'cb-ca>ca-c@62', 'c-o>o@24'], [[165, 132, 'β'], [209, 108, 'α']])],
            gives: '(EtO2C)2CH-CH2CH2-CO2Et', tip: 'Then H⁺ lands on the α-carbon. Think 1,4, not 1,2.' },
        q14: { name: 'PCC oxidation', type: 'alcohol to ketone', steps: chromium('ring', 'R', 'Cl', ''),
            gives: 'cyclohexanone (R2C=O)', tip: 'No C-H on the alcohol carbon? No oxidation.' },
        q15: { name: 'Borohydride reduction', type: 'hydride addition', steps: [
            step('Hydride attacks the C=O carbon', {
                b: [70, 70, 'H3B', { e: 1, q: '−', qa: 90 }], h: [125, 70, 'H'], ...ring(225, 118), o: [225, 28, 'O', { lp: [0, 180] }], t: [225, 188, 'tBu', { s: 1 }]
            }, ['b-h', ...RING, 'r1=o', 'r4-t'], ['b-h>r1@44', 'r1-o>o@26']),
            protonate('The alcohol solvent gives H⁺', {
                ...ring(105, 125, 34), o: [160, 95, 'O', { lp: [0, 90], q: '−', qa: 270 }], t: [46, 158, 'tBu', { e: 1 }]
            }, [...RING, 'r0-o', 'r3-t'], 'o:0', 'OCH3', '')],
            gives: 'trans-4-tert-butylcyclohexanol (main)', tip: 'Small hydrides attack axially, so OH ends up equatorial.' },
        q16: { name: 'Acid + base', type: 'proton transfer', steps: [
            step('Hydroxide takes the acidic H', {
                b: [75, 90, 'HO', { e: 1, lp: [0, 90, 270], q: '−', qa: 45 }], h: [155, 90, 'H'], o: [205, 90, 'O'], c: [250, 116], o2: [250, 168, 'O'], m: [292, 90, 'CH3', { s: 1 }]
            }, ['h-o', 'o-c', 'c=o2', 'c-m'], ['b:0>h@28', 'h-o>o@32']),
            step('Two oxygens share the charge', {
                m: [115, 130, 'H3C', { e: 1 }], c: [165, 105], o1: [165, 48, 'O', { lp: [90, 180] }], o2: [215, 130, 'O', { lp: [50, 320], q: '−', qa: 0 }]
            }, ['m-c', 'c=o1', 'c-o2'], ['o2:50>c-o2@-14', 'c-o1>o1@-28'])],
            gives: 'CH3CO2⁻ Na⁺ + H2O', tip: 'That sharing is why carboxylic acids are acidic (pKa 4.8).' },
        q17: { name: 'Halide to alcohol', type: 'SN2', steps: sn2('HO', 'CH2CH2CH3'),
            gives: 'CH3CH2CH2CH2-OH + Br⁻', tip: 'Rate depends on both partners: that is the 2 in SN2.' },
        q18: { name: 'Alcohol dehydration', type: 'acid + heat', steps: [
            protonate('Turn OH into a good leaving group', {
                e: [100, 120, 'CH3CH2', { e: 1 }], o: [150, 95, 'O', { lp: [0, 90] }], h0: [150, 145, 'H']
            }, ['e-o', 'o-h0'], 'o:0', 'OSO3H', ''),
            step('Water leaves as the C=C forms', {
                b: [75, 50, 'HO3SO', { e: 1, lp: [0, 90, 270], q: '−', qa: 45 }], h: [152, 50, 'H'], c1: [168, 108, 'C'], h1: [122, 128, 'H'], h2: [152, 162, 'H'], c2: [232, 108, 'C'],
                h3: [247, 54, 'H'], h4: [280, 108, 'H'], l: [248, 166, 'OH2', { s: 1, q: '+', qa: 270 }]
            }, ['c1-h', 'c1-h1', 'c1-h2', 'c1-c2', 'c2-h3', 'c2-h4', 'c2-l'], ['b:0>h@24', 'c1-h>c1-c2@30', 'c2-l>l@-32'])],
            gives: 'CH2=CH2 + H2O', tip: 'About 170 °C. Cooler, and you get diethyl ether instead.' },
        q19: { name: 'Dichromate oxidation', type: 'alcohol to aldehyde', steps: chromium('ethyl', 'H', 'OH2', '+'),
            gives: 'CH3-CH=O', tip: 'Distil the aldehyde off as it forms, or it goes on to acetic acid.' },
        q20: { name: 'Amide formation', type: 'acyl substitution', steps: [
            attack('Ammonia attacks the C=O carbon', { n: [90, 105, 'H3N', { e: 1, lp: [0] }] }, [], 'CH3', 'Cl'),
            collapse('C=O reforms and chloride leaves', ['H3N', { q: '+', qa: 90 }], 'CH3', ['Cl', { lp: [0, 90, 270] }]),
            step('A second ammonia takes H⁺', {
                c: [90, 125], o: [90, 70, 'O'], m: [45, 150, 'H3C', { e: 1 }], n: [138, 150, 'NH2', { s: 1, q: '+', qa: 270 }],
                h: [165, 98, 'H'], b: [245, 98, 'NH3', { s: 1, lp: [180] }]
            }, ['c=o', 'c-m', 'c-n', 'n-h'], ['b:180>h@-26', 'n-h>n@-24'])],
            gives: 'CH3-CO-NH2 + NH4⁺ Cl⁻', tip: 'Use two equivalents of ammonia: one attacks, one mops up the HCl.' },
        /* Starter */
        q21: { name: 'HBr addition', type: 'electrophilic addition', steps: [
            step('H⁺ adds to the end carbon', {
                c1: [80, 120, 'H2C', { e: 1 }], c2: [140, 120, 'CH', { s: 1 }], m: [178, 158, 'CH3', { s: 1 }], h: [205, 65, 'H'], br: [268, 65, 'Br', { lp: [0, 90, 270] }]
            }, ['c1=c2', 'c2-m', 'h-br'], ['c1-c2>h@44', 'h-br>br@-30']),
            step('Bromide takes the cation', {
                b: [80, 105, 'Br', { lp: [0, 90, 270], q: '−', qa: 45 }], c: [200, 105, 'CH', { q: '+', qa: 0 }], m: [200, 50, 'CH3', { s: 1 }], n: [225, 158, 'CH3', { s: 1 }]
            }, ['c-m', 'c-n'], ['b:0>c@34'])],
            gives: '(CH3)2CH-Br', tip: 'H goes to the carbon with more H, so the better cation forms.' },
        q22: { name: 'Bromine addition', type: 'anti addition', steps: [
            step('The C=C grabs Br and makes a bromonium ion', {
                ...ring(80, 105), a: [185, 105, 'Br'], b: [255, 105, 'Br', { lp: [0, 90, 270] }]
            }, [...RING.slice(0, 5), 'r5=r0', 'a-b'], ['r5-r0>a@24', 'a-b>b@-32']),
            step('Bromide opens it from the other face', {
                ...ring(110, 90), b: [205, 90, 'Br', { q: '+', qa: 0 }], n: [225, 170, 'Br', { lp: [0, 180, 270], q: '−', qa: 45 }]
            }, [...RING, 'r0-b', 'r5-b'], ['n:180>r5@-24', 'r5-b>b@-22'])],
            gives: 'trans-1,2-dibromocyclohexane', tip: 'Front and back: the two Br always end up on opposite faces.' },
        q23: { name: 'Hydrogenation', type: 'surface reaction', steps: [
            step('H2 splits on the palladium', {
                ...ring(80, 105), h1: [190, 86, 'H'], h2: [190, 124, 'H'], p0: [250, 40, 'Pd'], p1: [250, 86, 'Pd'], p2: [250, 124, 'Pd'], p3: [250, 170, 'Pd']
            }, [...RING.slice(0, 5), 'r5=r0', 'h1-p1', 'h2-p2', 'p0-p1', 'p1-p2', 'p2-p3']),
            step('Both H land on the same face', {
                ...ring(80, 105), h1: [165, 72, 'H'], h2: [165, 138, 'H'], p0: [250, 40, 'Pd'], p1: [250, 86, 'Pd'], p2: [250, 124, 'Pd'], p3: [250, 170, 'Pd']
            }, [...RING, 'r0-h1!', 'r5-h2!', 'p0-p1', 'p1-p2', 'p2-p3'])],
            gives: 'cyclohexane', tip: 'No electron arrows here: the metal surface does the work.' },
        q24: { name: 'Nitrile synthesis', type: 'SN2', steps: sn2('N≡C', 'CH2CH2CH3', [0]),
            gives: 'CH3CH2CH2CH2-C≡N + Br⁻', tip: 'Cyanide adds exactly one carbon.' },
        q25: { name: 'Saponification', type: 'ester hydrolysis', steps: [
            attack('Hydroxide attacks the C=O carbon', { n: [90, 105, 'HO', { e: 1, lp: [0, 90, 270], q: '−', qa: 45 }] }, [], 'CH3', 'OEt'),
            collapse('C=O reforms and ethoxide leaves', ['HO'], 'CH3', ['OEt']),
            step('Ethoxide takes H⁺: no way back', {
                b: [75, 90, 'EtO', { e: 1, lp: [0, 90, 270], q: '−', qa: 45 }], h: [155, 90, 'H'], o: [205, 90, 'O'], c: [250, 116], p: [250, 168, 'O'], m: [292, 90, 'CH3', { s: 1 }]
            }, ['h-o', 'o-c', 'c=p', 'c-m'], ['b:0>h@28', 'h-o>o@32'])],
            gives: 'CH3CO2⁻ Na⁺ + EtOH', tip: 'Base is used up, not returned. That last step pulls everything forward.' },
        q26: { name: 'Phenol as an acid', type: 'proton transfer', steps: [
            step('Hydroxide takes H⁺', {
                b: [50, 80, 'HO', { e: 1, lp: [0, 90, 270], q: '−', qa: 45 }], h: [122, 80, 'H'], o: [175, 80, 'O'], ...ring(255, 118)
            }, ['h-o', 'o-r2', ...AROMATIC], ['b:0>h@26', 'h-o>o@30']),
            step('The ring shares the charge', {
                ...ring(130, 115), o: [210, 74, 'O', { lp: [0, 90, 270], q: '−', qa: 45 }]
            }, ['o-r0', ...AROMATIC], ['o:90>r0-o@-24', 'r0-r1>r1@-20'])],
            gives: 'C6H5-O⁻ Na⁺ + H2O', tip: 'pKa 10 for phenol, 16 for cyclohexanol. The ring makes the difference.' },
        q27: { name: 'Making an amine salt', type: 'proton transfer', steps: [
            step('Nitrogen takes H⁺', {
                n: [90, 105, 'N', { lp: [0] }], g: [48, 78, 'H3C', { e: 1 }], h1: [90, 50, 'H'], h2: [90, 160, 'H'], h: [175, 105, 'H'], l: [240, 105, 'Cl', { lp: [0, 90, 270] }]
            }, ['n-g', 'n-h1', 'n-h2', 'h-l'], ['n:0>h@28', 'h-l>l@-32']),
            step('The result is an ionic salt', {
                n: [120, 105, 'N', { q: '+', qa: 45 }], g: [70, 105, 'H3C', { e: 1 }], h1: [120, 50, 'H'], h2: [120, 160, 'H'], h: [175, 105, 'H'], l: [245, 105, 'Cl', { lp: [0, 90, 180, 270], q: '−', qa: 45 }]
            }, ['n-g', 'n-h1', 'n-h2', 'n-h!'])],
            gives: 'CH3NH3⁺ Cl⁻', tip: 'Charged means water-soluble. Add base to get the free amine back.' },
        q28: { name: 'Making aspirin', type: 'acyl substitution', steps: [
            attack('The phenol OH attacks the anhydride', ...nucleophile('O', 'Ar'), 'CH3', 'OAc', [[20, 190, 'Ar = ring with CO2H']]),
            collapse('H⁺ is lost, then acetate leaves', ['ArO'], 'CH3', ['OAc'])],
            gives: 'aspirin + CH3CO2H', tip: 'Acetic anhydride brings its own leaving group: acetate.' },
        q29: { name: 'Radical chlorination', type: 'radical chain', steps: [
            step('Start: light splits Cl2', { a: [125, 105, 'Cl'], b: [215, 105, 'Cl'] }, ['a-b'], ['a-b>a@-34~', 'a-b>b@34~'], [[155, 160, 'light']]),
            step('Cl• pulls an H off methane', {
                a: [80, 105, 'Cl', { q: '•', qa: 0 }], h: [175, 105, 'H'], c: [245, 105, 'CH3', { s: 1 }]
            }, ['h-c'], ['a>a-h@26~', 'h-c>a-h@-34~', 'h-c>c@-32~']),
            step('CH3• takes Cl from Cl2: the chain goes on', {
                a: [80, 105, 'H3C', { e: 1, q: '•', qa: 0 }], h: [175, 105, 'Cl'], c: [245, 105, 'Cl']
            }, ['h-c'], ['a>a-h@26~', 'h-c>a-h@-34~', 'h-c>c@-32~'])],
            gives: 'CH3-Cl + HCl', tip: 'Half-headed arrows move one electron, not two.' },
        q30: { name: 'Acetylide alkylation', type: 'SN2', steps: sn2('HC≡C', 'CH3', [0]),
            gives: 'HC≡C-CH2CH3 + Br⁻', tip: 'A new C-C bond in one step. Use primary halides.' },
        q31: { name: 'Alcohol to chloride', type: 'SN1', steps: [
            protonate('Turn OH into a good leaving group', {
                e: [105, 120, '(CH3)3C', { e: 1 }], o: [155, 95, 'O', { lp: [0, 90] }], h0: [155, 145, 'H']
            }, ['e-o', 'o-h0'], 'o:0', 'Cl', ''),
            tertiaryLeaves('Water leaves', 'OH2', { s: 1, q: '+', qa: 90 }),
            attackCation('Chloride takes the cation', { o: [95, 105, 'Cl', { lp: [0, 90, 270], q: '−', qa: 45 }] }, [])],
            gives: '(CH3)3C-Cl + H2O', tip: 'OH never leaves by itself. H2O does.' },
        q32: { name: 'Alkene hydration', type: 'acid catalyzed', steps: [
            step('H⁺ adds to the CH2 end', {
                c1: [80, 125, 'H2C', { e: 1 }], c2: [140, 125], m: [180, 105, 'CH3', { s: 1 }], n: [165, 165, 'CH3', { s: 1 }], h: [205, 50, 'H'], a: [255, 50, 'OH2', { s: 1, q: '+', qa: 90 }]
            }, ['c1=c2', 'c2-m', 'c2-n', 'h-a'], ['c1-c2>h@44', 'h-a>a@-30']),
            attackCation('Water attacks the cation', ...oxygen('H')),
            loseProton('H')],
            gives: '(CH3)3C-OH', tip: 'Acid goes in, acid comes out: it is a true catalyst.' },
        /* Core */
        q33: { name: 'Imine formation', type: 'condensation', steps: [
            attack('The amine attacks the C=O carbon', ...nucleophile('N', 'H3C'), 'Ph', 'H'),
            nitrogenPushes('H3C', 'H', 'Ph', 'H'),
            step('Lose H⁺ from nitrogen', {
                c: [90, 125], n: [90, 70, 'N', { q: '+', qa: 180 }], m: [90, 18, 'CH3', { s: 1 }], h: [140, 45, 'H'], b: [215, 45, 'OH2', { s: 1, lp: [180] }],
                p: [45, 150, 'Ph', { e: 1 }], h1: [135, 150, 'H']
            }, ['c=n', 'n-m', 'n-h', 'c-p', 'c-h1'], ['b:180>h@-26', 'n-h>n@24'])],
            gives: 'Ph-CH=N-CH3 + H2O', tip: 'Mild acid, about pH 5, is the sweet spot.' },
        q34: { name: 'Acetal formation', type: 'acid catalyzed', steps: [
            attack('With acid on: the first OH attacks', ...nucleophile('O', 'R'), 'CH3', 'CH3', [[20, 190, 'R = CH2CH2OH']], ['OH', { s: 1, q: '+', qa: 90 }]),
            step('H⁺ hops across, then water leaves', {
                o: [160, 50, 'O', { lp: [0, 180] }], r: [160, 12, 'R'], c: [160, 105], g: [112, 132, 'H3C', { e: 1 }], m: [160, 162, 'CH3', { s: 1 }], w: [220, 105, 'OH2', { s: 1, q: '+', qa: 90 }]
            }, ['r-o', 'o-c', 'c-g', 'c-m', 'c-w'], ['o:0>o-c@16', 'c-w>w@-34']),
            step('The second OH closes the ring', {
                c: [130, 105], m: [85, 75, 'H3C', { e: 1 }], n: [85, 135, 'H3C', { e: 1 }], o1: [172, 65, 'O', { q: '+', qa: 90 }], a: [225, 78], b: [225, 132],
                o2: [180, 152, 'O', { lp: [150] }], h: [180, 195, 'H']
            }, ['c=o1', 'o1-a', 'a-b', 'b-o2', 'o2-h', 'c-m', 'c-n'], ['o2:150>c@22', 'c-o1>o1@24'], [[235, 185, 'then H⁺ leaves']])],
            gives: 'cyclic acetal + H2O', tip: 'Safe in base, gone in aqueous acid. That is what makes it a protecting group.' },
        q35: { name: 'Glycoside formation', type: 'acetal of a sugar', steps: [
            step('The ring O pushes water out', {
                ...ring(115, 115), r1: [115, 77, 'O', { lp: [90] }], w: [200, 77, 'OH2', { s: 1, q: '+', qa: 90 }]
            }, [...RING, 'r0-w'], ['r1:90>r1-r0@14', 'r0-w>w@-26'], [[20, 192, 'other OH groups not drawn']]),
            step('Methanol attacks carbon 1', {
                ...ring(95, 105), r1: [95, 67, 'O', { q: '+', qa: 90 }], o: [235, 86, 'O', { lp: [180, 90] }], m: [278, 62, 'CH3', { s: 1 }], h: [235, 136, 'H']
            }, [...RING.slice(1), 'r0=r1', 'o-m', 'o-h'], ['o:180>r0@30', 'r0-r1>r1@-20'], [[20, 192, 'then H⁺ leaves']])],
            gives: 'methyl α-D-glucopyranoside (main)', tip: 'Only carbon 1 does this, because the ring O can help.' },
        q36: { name: 'Disulfide formation', type: 'oxidation', steps: [
            step('Sulfur attacks iodine', {
                ...nucleophile('S', 'Et')[0], i: [190, 105, 'I'], j: [255, 105, 'I', { lp: [0, 90, 270] }]
            }, ['n-ng', 'n-nh', 'i-j'], ['n:0>i@32', 'i-j>j@-32']),
            step('A second thiol attacks that sulfur', {
                ...nucleophile('S', 'Et')[0], i: [190, 105, 'S'], g: [190, 50, 'Et', { s: 1 }], j: [255, 105, 'I', { lp: [0, 90, 270] }]
            }, ['n-ng', 'n-nh', 'i-j', 'i-g'], ['n:0>i@32', 'i-j>j@-32'], [[20, 190, 'each thiol also loses H⁺']])],
            gives: 'Et-S-S-Et + 2 HI', tip: 'Two thiols in, one S-S bond out.' },
        q37: { name: 'Epoxidation', type: 'one-step addition', steps: [
            step('One O jumps over, four arrows at once', {
                ...ring(65, 110), o1: [160, 110, 'O'], h: [180, 55, 'H'], o2: [210, 150, 'O'], c: [260, 122], o3: [248, 62, 'O', { lp: [90] }], r: [300, 146, 'Ar', { s: 1 }]
            }, [...RING.slice(0, 5), 'r5=r0', 'o1-h', 'o1-o2', 'o2-c', 'c=o3', 'c-r'],
            ['r5-r0>o1@-20', 'o1-o2>o2-c@18', 'c-o3>h@34', 'o1-h>r0-o1@-20']),
            step('The epoxide', { ...ring(130, 105), o: [205, 105, 'O'] }, [...RING, 'r0-o!', 'r5-o!'])],
            gives: 'cyclohexene oxide + ArCO2H', tip: 'Both C-O bonds form together, so the O sits on one face.' },
        q38: { name: 'Nitration', type: 'aromatic substitution', steps: [
            step('Acid makes the electrophile, NO2⁺', {
                w: [95, 105, 'H2O', { e: 1, q: '+', qa: 90 }], n: [170, 105, 'N', { q: '+', qa: 270 }], a: [205, 60, 'O'], b: [215, 140, 'O', { lp: [0, 90, 270], q: '−', qa: 315 }]
            }, ['w-n', 'n=a', 'n-b'], ['w-n>w@34', 'b:90>n-b@-18'], [[20, 190, 'HNO3 + H⁺']]),
            step('The ring attacks it', {
                ...ring(75, 105), n: [195, 105, 'N', { q: '+', qa: 0 }], a: [195, 50, 'O', { lp: [0, 90] }], b: [195, 160, 'O']
            }, [...KEKULE, 'n=a', 'n=b'], ['r5-r0>n@34', 'n-a>a@26']),
            rearomatize('NO2', { b: [238, 74, 'OH2', { s: 1, lp: [180] }] }, [])],
            gives: 'Ph-NO2 + H2O', tip: 'The ring only gives up its aromaticity for a moment.' },
        q39: { name: 'Friedel-Crafts acylation', type: 'aromatic substitution', steps: [
            step('AlCl3 pulls chloride off', {
                m: [90, 130, 'H3C', { e: 1 }], c: [140, 105], o: [140, 50, 'O', { lp: [0, 180] }], l: [205, 105, 'Cl', { q: '+', qa: 90 }], a: [255, 105, 'AlCl3', { s: 1, q: '−', qa: 90 }]
            }, ['m-c', 'c=o', 'c-l', 'l-a'], ['o:0>c-o@14', 'c-l>l@-34']),
            step('The ring attacks the acylium ion', {
                ...ring(75, 105), c: [195, 105, 'C'], o: [195, 45, 'O', { q: '+', qa: 0 }], m: [195, 160, 'CH3', { s: 1 }]
            }, [...KEKULE, 'c#o', 'c-m'], ['r5-r0>c@34', 'c-o>o@26']),
            rearomatize('COCH3', { b: [238, 74, 'Cl', { lp: [180, 90, 270] }], al: [280, 74, 'AlCl3', { s: 1, q: '−', qa: 90 }] }, ['b-al'])],
            gives: 'Ph-CO-CH3 + HCl', tip: 'It stops after one: the C=O makes the ring less reactive.' },
        q40: { name: 'Grignard + ketone', type: 'nucleophilic addition', steps: [
            step('The C-Mg bond attacks the C=O carbon', {
                p: [95, 115, 'H3C', { e: 1 }], m: [95, 55, 'MgBr', { s: 1 }], c: [225, 115], o: [225, 58, 'O', { lp: [0, 90] }], a: [268, 142, 'CH3', { s: 1 }], b: [205, 165, 'CH3', { s: 1 }]
            }, ['p-m', 'c=o', 'c-a', 'c-b'], ['p-m>c@28', 'c-o>o@-26']),
            protonate('Then acid: H⁺ on oxygen', {
                p: [105, 120, '(CH3)3C', { e: 1 }], o: [155, 95, 'O', { lp: [0, 90], q: '−', qa: 270 }]
            }, ['p-o'], 'o:0')],
            gives: '(CH3)3C-OH', tip: 'Ketone in, tertiary alcohol out.' },
        q41: { name: 'Making paracetamol', type: 'amide formation', steps: [
            attack('Nitrogen attacks the anhydride', ...nucleophile('N', 'Ar'), 'CH3', 'OAc', [[20, 190, 'Ar = HO-C6H4']]),
            collapse('H⁺ is lost, then acetate leaves', ['ArNH'], 'CH3', ['OAc'])],
            gives: 'paracetamol + CH3CO2H', tip: 'N beats O: nitrogen is the better nucleophile.' },
        q42: { name: 'Cyanohydrin formation', type: 'nucleophilic addition', steps: [
            attack('Cyanide attacks the C=O carbon', { n: [90, 105, 'N≡C', { e: 1, lp: [0], q: '−', qa: 45 }] }, [], 'Ph', 'H'),
            protonate('Oxygen takes H⁺ from HCN', {
                c: [105, 120], p: [60, 145, 'Ph', { e: 1 }], n: [105, 172, 'CN', { s: 1 }], x: [75, 80, 'H'], o: [155, 95, 'O', { lp: [0, 90], q: '−', qa: 270 }]
            }, ['c-p', 'c-n', 'c-x', 'c-o'], 'o:0', 'CN', '')],
            gives: 'Ph-CH(OH)-CN', tip: 'The last step gives cyanide back, ready to go again.' },
        q43: { name: 'Ester reduction', type: 'hydride, twice', steps: [
            hydride('Hydride attacks the ester', 'Ph', 'OCH3'),
            collapse('Methoxide leaves: now an aldehyde', ['H'], 'Ph', ['OCH3']),
            hydride('A second hydride adds', 'Ph', 'H', [[20, 190, 'then water gives OH']])],
            gives: 'Ph-CH2-OH + CH3OH', tip: 'It cannot stop at the aldehyde, which reacts faster than the ester.' },
        q44: { name: 'Acid chloride formation', type: 'activation', steps: [
            step('The acid attacks sulfur', {
                ...nucleophile('O', 'PhCO')[0], s: [195, 105, 'S'], o: [195, 50, 'O'], k: [195, 160, 'Cl'], l: [255, 105, 'Cl', { lp: [0, 90, 270] }]
            }, ['n-ng', 'n-nh', 's=o', 's-k', 's-l'], ['n:0>s@32', 's-l>l@-34']),
            attack('H⁺ is lost, then chloride attacks', { n: [90, 105, 'Cl', { lp: [0, 90, 270], q: '−', qa: 45 }] }, [], 'Ph', 'OSOCl'),
            collapse('The big leaving group falls apart', ['Cl'], 'Ph', ['OSOCl'], [[20, 190, 'leaves as SO2 + Cl⁻']])],
            gives: 'Ph-CO-Cl + SO2 + HCl', tip: 'Two by-products are gases. Once they escape, there is no way back.' },
        /* Advanced */
        q45: { name: 'Suzuki coupling', type: 'Pd catalysis', steps: [
            { title: 'Palladium goes round and round', cycle: [['Pd(0)', 'Ph-I in'], ['Ph-Pd-I', 'OH swaps I'], ['Ph-Pd-OH', 'B gives Ph'], ['Ph-Pd-Ph', 'Ph-Ph out']] },
            step('Boron hands its ring to palladium', {
                pd: [125, 55, 'PhPd', { e: 1 }], o: [215, 55, 'O', { q: '+', qa: 0 }], h: [215, 12, 'H'], b: [215, 140, 'B(OH)2', { s: 1, q: '−', qa: 270 }], p: [125, 140, 'Ph']
            }, ['pd-o', 'o-h', 'o-b', 'b-p'], ['b-p>pd@-20', 'pd-o>o@30']),
            step('The two rings join, Pd leaves', {
                pd: [170, 50, 'Pd', { lp: [90] }], a: [115, 135, 'Ph', { e: 1 }], b: [225, 135, 'Ph', { s: 1 }]
            }, ['pd-a', 'pd-b', 'a.b!'], ['pd-a>a-b@-34', 'pd-b>pd@-34'])],
            gives: 'Ph-Ph + B(OH)3 + I⁻', tip: 'No base, no reaction: it gets boron and Pd to meet.' },
        q46: { name: 'Enamine formation', type: 'condensation', steps: [
            attack('The amine attacks the C=O carbon', ...nucleophile('N', 'R', 'R'), 'CH2', 'CH2', [[15, 192, 'R, R = one ring; so are the CH2 groups']]),
            nitrogenPushes('R', 'R', 'H2C', 'CH2'),
            step('No H on nitrogen, so an α-H leaves', {
                c: [120, 105], n: [120, 52, 'N', { q: '+', qa: 90 }], a: [75, 28, 'R'], b: [165, 28, 'R'], g: [75, 130, 'H2C', { e: 1 }], x: [172, 130, 'CH'], h: [205, 172, 'H'], w: [270, 172, 'OH2', { s: 1, lp: [180] }]
            }, ['c=n', 'n-a', 'n-b', 'c-g', 'c-x', 'x-h'], ['w:180>h@-22', 'x-h>c-x@28', 'c-n>n@24'])],
            gives: 'enamine + H2O', tip: 'Primary amine: imine. Secondary amine: enamine.' },
        q47: { name: 'Robinson annulation', type: 'Michael, then aldol', steps: [
            step('Michael: the enolate attacks the far carbon', {
                ...ring(65, 105), o: [142, 62, 'O', { lp: [0, 90, 180], q: '−', qa: 45 }], b: [195, 140], a: [232, 112], c: [274, 134], p: [274, 184, 'O', { lp: [0, 180] }], m: [306, 108, 'CH3', { s: 1 }]
            }, [...RING.slice(0, 5), 'r5=r0', 'r0-o', 'b=a', 'a-c', 'c=p', 'c-m'], ['o:0>r0-o@30', 'r5-r0>b@-34', 'b-a>a-c@34', 'c-p>p@24']),
            step('Aldol: the new enolate closes the ring', {
                ...ring(95, 118), o: [128, 45, 'O', { lp: [0, 90] }], h: [161, 80], c: [194, 99], k: [194, 137], d: [161, 156], e: [238, 74, 'O', { lp: [0, 90, 270], q: '−', qa: 45 }]
            }, [...RING, 'r0=o', 'r5-d', 'd-k', 'k-c', 'c=h', 'c-e'], ['e:90>c-e@-22', 'c-h>h-r0@-26', 'r0-o>o@26']),
            step('Lose water: the enone appears', {
                ...ring(95, 118), o: [128, 45, 'OH', { s: 1 }], h: [161, 80], c: [194, 99], k: [194, 137], d: [161, 156], e: [238, 74, 'O', { lp: [0, 90, 270], q: '−', qa: 45 }]
            }, [...RING, 'r0-o', 'r0-h', 'r5-d', 'd-k', 'k-c', 'c=h', 'c-e'], ['e:90>c-e@-22', 'c-h>h-r0@30', 'r0-o>o@26'], [[20, 192, 'after H⁺ swaps']])],
            gives: 'fused enone + H2O', tip: 'Four carbons come from the enone, two were already in the ring.' },
        q48: { name: 'Baeyer-Villiger oxidation', type: 'rearrangement', steps: [
            attack('The peracid adds to the ketone', ...nucleophile('O', 'ArCO2'), 'CH2', 'CH2', [[20, 192, 'both CH2 are in the ring']]),
            step('A ring carbon hops onto oxygen', {
                o: [130, 50, 'O', { lp: [0, 180] }], x: [130, 12, 'H'], c: [130, 105], g: [85, 130, 'H2C', { e: 1 }], r: [148, 160, 'CH2', { s: 1 }], a: [195, 105, 'O'], b: [255, 105, 'O2CAr', { s: 1 }]
            }, ['x-o', 'o-c', 'c-g', 'c-r', 'c-a', 'a-b'], ['o:0>o-c@14', 'c-r>a@-22', 'a-b>b@34'], [[20, 192, 'then H⁺ leaves']])],
            gives: 'ε-caprolactone + ArCO2H', tip: 'The weak O-O bond is the engine: it breaks, a carbon moves in.' },
        q49: { name: 'Beckmann rearrangement', type: 'C to N shift', steps: [
            protonate('Turn N-OH into a good leaving group', {
                k: [40, 95, 'R', { e: 1 }], b: [75, 165, 'R′'], c: [75, 115], n: [115, 82, 'N'], o: [165, 95, 'O', { lp: [0, 90] }], h0: [165, 145, 'H']
            }, ['c-k', 'c-b', 'c=n', 'n-o', 'o-h0'], 'o:0', 'OSO3H', ''),
            step('The group opposite moves as water leaves', {
                a: [80, 100, 'R', { e: 1 }], b: [130, 175, 'R′'], c: [130, 122], n: [175, 82, 'N'], w: [240, 95, 'OH2', { s: 1, q: '+', qa: 90 }]
            }, ['c-a', 'c-b', 'c=n', 'n-w'], ['c-a>n@34', 'n-w>w@-30']),
            step('Water attacks the carbon', {
                w: [90, 105, 'O', { lp: [0, 90] }], x: [48, 78, 'H'], y: [90, 155, 'H'], c: [195, 105, 'C'], n: [255, 105, 'N', { q: '+', qa: 90 }], b: [195, 160, 'R′'], a: [295, 105, 'R', { s: 1 }]
            }, ['w-x', 'w-y', 'c#n', 'c-b', 'n-a'], ['w:0>c@32', 'c-n>n@-30'], [[20, 192, 'then H⁺ moves: C=O and N-H']])],
            gives: 'ε-caprolactam', tip: 'R and R′ are two ends of one ring, so the ring grows by one N.' },
        q50: { name: 'Gabriel synthesis', type: 'SN2', steps: [
            step('Nitrogen attacks once, and only once', {
                ...ring(45, 105), n: [145, 105, 'N', { lp: [0], q: '−', qa: 45 }], c1: [112, 68], c2: [112, 142], o1: [112, 18, 'O'], o2: [112, 190, 'O'],
                c: [230, 105, 'C'], m: [230, 50, 'CH3', { s: 1 }], h1: [208, 155, 'H'], h2: [252, 155, 'H'], br: [290, 105, 'Br', { lp: [0, 90, 270] }]
            }, [...KEKULE, 'n-c1', 'n-c2', 'c1=o1', 'c2=o2', 'c1-r0', 'c2-r5', 'c-m', 'c-h1', 'c-h2', 'c-br'], ['n:0>c@34', 'c-br>br@-32']),
            step('The product, ready for hydrazine', {
                ...ring(75, 105), n: [175, 105, 'N'], c1: [142, 68], c2: [142, 142], o1: [142, 18, 'O'], o2: [142, 190, 'O'], c: [225, 105, 'CH2CH3', { s: 1 }]
            }, [...KEKULE, 'n-c1', 'n-c2', 'c1=o1', 'c2=o2', 'c1-r0', 'c2-r5', 'n-c!'], [], [[180, 160, 'then: H2N-CH2CH3']])],
            gives: 'N-ethylphthalimide + Br⁻', tip: 'Both C=O groups tie up nitrogen, so it cannot react again.' },
        q51: { name: 'Azo coupling', type: 'aromatic substitution', steps: [
            step('The para carbon attacks nitrogen', {
                ...ring(85, 105), x: [28, 70, 'HO', { e: 1 }], a: [195, 105, 'N'], b: [250, 105, 'N', { q: '+', qa: 90 }], p: [295, 105, 'Ph', { s: 1 }]
            }, [...KEKULE, 'x-r2', 'a#b', 'b-p'], ['r5-r0>a@32', 'a-b>b@-30']),
            rearomatize('N=N-Ph', { b: [238, 74, 'OH2', { s: 1, lp: [180] }], x: [23, 70, 'HO', { e: 1 }] }, ['x-r2'])],
            gives: 'HO-C6H4-N=N-Ph', tip: 'N≡N⁺ is a weak electrophile. It needs the push from OH.' },
        q52: { name: 'Click reaction', type: '[3+2]', steps: [
            step('Six electrons close the ring', {
                a: [100, 148, 'N', { lp: [0], q: '−', qa: 270 }], b: [75, 100, 'N', { q: '+', qa: 180 }], n: [100, 52, 'N'], g: [52, 180, 'Bn'], c: [215, 62], d: [215, 138], p: [258, 40, 'Ph', { s: 1 }], h: [258, 160, 'H']
            }, ['g-a', 'a-b', 'b#n', 'c#d', 'c-p', 'd-h'], ['a:0>d@-22', 'd-c>c-n@-34', 'b-n>b@-30']),
            step('The triazole', {
                a: [135, 148, 'N'], b: [105, 100, 'N'], n: [135, 52, 'N'], g: [90, 180, 'Bn'], c: [195, 68], d: [195, 132], p: [238, 45, 'Ph', { s: 1 }], h: [238, 158, 'H']
            }, ['g-a', 'a-b', 'b=n', 'c=d', 'c-p', 'd-h', 'n-c!', 'a-d!'], [], [[20, 20, 'copper steers it']])],
            gives: '1,4-triazole', tip: 'With copper it goes in steps. This is the overall electron flow.' },
        q53: { name: 'Aromatic substitution, SNAr', type: 'add, then eliminate', steps: [
            step('The amine adds to the C-F carbon', {
                ...ring(205, 115), ...nucleophile('N', 'H3C')[0], f: [140, 55, 'F'], a: [205, 25, 'NO2', { s: 1 }], b: [275, 155, 'NO2', { s: 1 }]
            }, [...KEKULE, 'n-ng', 'n-nh', 'n-nx', 'r2-f', 'r1-a', 'r5-b'], ['n:0>r2@-18', 'r2-r1>r1@-20']),
            step('Fluoride leaves, the ring recovers', {
                ...ring(205, 115), n: [120, 125, 'CH3HN', { e: 1 }], f: [150, 50, 'F', { lp: [90, 180] }], a: [205, 25, 'NO2', { s: 1 }], b: [275, 155, 'NO2', { s: 1 }], q: [224, 66, '−']
            }, ['r0-r1', 'r1-r2', 'r2-r3', 'r3=r4', 'r4-r5', 'r5=r0', 'r2-n!', 'r2-f', 'r1-a', 'r5-b'], ['r1>r1-r2@20', 'r2-f>f@26'], [[20, 192, 'after losing H⁺ from N']])],
            gives: 'N-methyl-2,4-dinitroaniline + HF (as a salt)', tip: 'No nitro groups, no reaction: they hold the negative charge.' },
        q54: { name: 'Paracetamol overdose', type: 'conjugate addition', steps: [
            step('Cysteine sulfur attacks NAPQI', {
                ...ring(210, 100), o: [210, 18, 'O'], c: [210, 178, 'NAc', { s: 1, lp: [270] }], ...nucleophile('S', 'Cys')[0]
            }, ['r0-r1', 'r1-r2', 'r2=r3', 'r3-r4', 'r4-r5', 'r5=r0', 'r1=o', 'r4=c', 'n-ng', 'n-nh'], ['n:0>r2@24', 'r2-r3>r3-r4@-26', 'r4-c>c@-26']),
            step('H⁺ moves and the ring turns aromatic', {
                ...ring(210, 100), o: [210, 18, 'O', { lp: [0, 90] }], c: [210, 178, 'NHAc', { s: 1 }], s: [140, 125, 'CysS', { e: 1 }], h: [150, 48, 'H'], b: [80, 48, 'B', { lp: [0] }]
            }, ['r0-r1', 'r1-r2', 'r2-r3', 'r3=r4', 'r4-r5', 'r5=r0', 'r1=o', 'r4-c', 'r2-s!', 'r2-h'], ['b:0>h@20', 'r2-h>r1-r2@20', 'r1-o>o@-26'])],
            gives: 'paracetamol-S-cysteine', tip: 'Glutathione does this safely, until it runs out.' },
        q55: { name: 'Knoevenagel condensation', type: 'aldol-type', steps: [
            attack('The malonate anion attacks', {
                n: [90, 105, 'C', { lp: [0], q: '−', qa: 45 }], nh: [90, 52, 'H'], ng: [48, 105, 'EtO2C', { e: 1 }], nx: [90, 160, 'CO2Et', { s: 1 }]
            }, ['n-nh', 'n-ng', 'n-nx'], 'Ph', 'H'),
            step('H⁺ swaps, then water leaves', {
                a: [125, 110, 'C', { lp: [90], q: '−', qa: 135 }], e: [80, 135, 'EtO2C', { e: 1 }], f: [125, 165, 'CO2Et', { s: 1 }], b: [190, 110, 'CH'], p: [228, 150, 'Ph', { s: 1 }], o: [220, 62, 'OH', { s: 1 }]
            }, ['a-e', 'a-f', 'a-b', 'b-p', 'b-o'], ['a:90>a-b@20', 'b-o>o@28'])],
            gives: 'PhCH=C(CO2Et)2 + H2O', tip: 'Two esters, one very acidic CH2: a weak amine base is enough.' },
        q56: { name: 'Ozonolysis', type: 'oxidative cleavage', steps: [
            step('Ozone adds across the C=C', {
                a: [110, 65, '(CH3)2C', { e: 1 }], b: [110, 145, '(CH3)2C', { e: 1 }], x: [205, 65, 'O'], y: [245, 105, 'O', { q: '+', qa: 0 }], z: [205, 145, 'O', { lp: [180, 270], q: '−', qa: 315 }]
            }, ['a=b', 'x=y', 'y-z'], ['z:180>b@-20', 'a-b>x@34', 'x-y>y@30']),
            step('The ring falls apart', {
                a: [120, 65, '(CH3)2C', { e: 1 }], b: [120, 145, '(CH3)2C', { e: 1 }], x: [195, 65, 'O', { lp: [90] }], y: [235, 105, 'O'], z: [195, 145, 'O']
            }, ['a-b', 'a-x', 'x-y', 'y-z', 'z-b'], ['x:90>a-x@-16', 'a-b>b-z@20', 'y-z>y@-26'], [[20, 192, 'one ketone + one carbonyl oxide']]),
            step('They rejoin; Me2S takes the extra O', {
                s: [75, 78, 'Me2S', { e: 1, lp: [0] }], x: [165, 78, 'O'], y: [165, 138, 'O', { lp: [180, 270] }], b: [220, 155, 'C(CH3)2', { s: 1 }], z: [245, 108, 'O'], a: [220, 60, 'C(CH3)2', { s: 1 }]
            }, ['x-y', 'y-b', 'b-z', 'z-a', 'a-x'], ['s:0>x@24', 'x-y>y@30'], [[20, 192, 'general scheme: ketones rejoin less easily']])],
            gives: '2 (CH3)2C=O + Me2S=O', tip: 'Cut the C=C with scissors, and put an O on each end.' },
        q57: { name: 'Simmons-Smith reaction', type: 'cyclopropanation', steps: [
            step('Both C-C bonds form at once', {
                ...ring(75, 105), c: [175, 105, 'CH2', { s: 1 }], z: [175, 45, 'ZnI', { s: 1 }], i: [175, 165, 'I', { lp: [0, 270] }]
            }, [...RING.slice(0, 5), 'r5=r0', 'c-z', 'c-i'], ['r5-r0>c@-20', 'c-z>r0-c@-20', 'c-i>i@28']),
            step('One new CH2, on one face', { ...ring(130, 105), c: [205, 105, 'CH2', { s: 1 }] }, [...RING, 'r0-c!', 'r5-c!'])],
            gives: 'norcarane + ZnI2', tip: 'Zinc holds the CH2 until the alkene takes it.' },
        q58: { name: 'Paal-Knorr synthesis', type: 'ring closing', steps: [
            attack('Ammonia attacks one C=O', { n: [90, 105, 'H3N', { e: 1, lp: [0] }] }, [], 'CH3', 'CH2R'),
            step('The same N attacks the other C=O', {
                n: [165, 155, 'N', { lp: [30] }], x: [147, 190, 'H'], y: [185, 190, 'H'], a: [110, 118], b: [128, 62], c: [202, 62], d: [220, 118], m: [70, 145, 'H3C', { e: 1 }], w: [65, 100, 'HO', { e: 1 }], o: [270, 100, 'O', { lp: [0, 90] }], k: [255, 155, 'CH3', { s: 1 }]
            }, ['n-x', 'n-y', 'n-a', 'a-b', 'b-c', 'c-d', 'd=o', 'd-k', 'a-m', 'a-w'], ['n:30>d@-10', 'd-o>o@-24']),
            step('Two waters leave: aromatic', {
                n: [165, 150, 'N'], x: [165, 190, 'H'], a: [112, 118], b: [130, 62], c: [200, 62], d: [218, 118], m: [72, 142, 'H3C', { e: 1 }], k: [258, 142, 'CH3', { s: 1 }]
            }, ['n-x', 'n-a', 'n-d', 'a=b!', 'b-c', 'c=d!', 'a-m', 'd-k'])],
            gives: '2,5-dimethylpyrrole + 2 H2O', tip: 'Count 1,4 between the two C=O groups: that makes five in the ring.' },
        q59: { name: 'Fischer indole synthesis', type: '[3,3] shift', steps: [
            attack('Make the hydrazone (lose water, like an imine)', ...nucleophile('N', 'PhNH'), 'CH3', 'CH3'),
            step('[3,3]: N-N breaks, C-C forms', {
                ...ring(80, 112), a: [158, 62, 'NH'], b: [215, 82, 'NH', { s: 1 }], c: [218, 135], d: [165, 162, 'CH2'], m: [262, 158, 'CH3', { s: 1 }]
            }, [...KEKULE, 'r0-a', 'a-b', 'b-c', 'c=d', 'c-m'], ['a-b>b-c@-20', 'c-d>d-r5@-20', 'r5-r0>r0-a@26']),
            step('The ring NH2 attacks the C=N', {
                ...ring(80, 112), a: [150, 72, 'N', { lp: [0] }], h: [150, 28, 'H'], j: [115, 50, 'H'], c: [205, 118], d: [155, 152], b: [255, 92, 'NH', { s: 1, lp: [90] }], m: [240, 158, 'CH3', { s: 1 }]
            }, [...KEKULE, 'r0-a', 'a-h', 'a-j', 'r5-d', 'd-c', 'c=b', 'c-m'], ['a:0>c@20', 'c-b>b@-24']),
            step('Ammonia leaves, then H⁺', {
                ...ring(80, 112), a: [150, 72, 'N', { lp: [45] }], h: [150, 28, 'H'], c: [195, 112], d: [155, 152], b: [255, 92, 'NH3', { s: 1, q: '+', qa: 90 }], m: [230, 155, 'CH3', { s: 1 }]
            }, [...KEKULE, 'r0-a', 'a-h', 'a-c!', 'r5-d', 'd-c', 'c-b', 'c-m'], ['a:45>a-c@20', 'c-b>b@-26'])],
            gives: '2-methylindole + NH3', tip: 'The N on the ring stays. The other one leaves as ammonia.' },
        q60: { name: 'Beta-lactam opening', type: 'strain release', steps: [
            step('Methoxide attacks the C=O carbon', {
                x: [70, 85, 'H3CO', { e: 1, lp: [0, 90, 270], q: '−', qa: 45 }], c: [175, 85], o: [150, 32, 'O', { lp: [90, 180] }], a: [235, 85], b: [235, 145], n: [175, 145, 'HN', { e: 1 }]
            }, ['c=o', 'c-a', 'a-b', 'b-n', 'n-c'], ['x:0>c@-20', 'c-o>o@22']),
            step('The strained C-N bond snaps', {
                x: [120, 85, 'H3CO', { e: 1 }], c: [175, 85], o: [175, 32, 'O', { lp: [0, 90, 180], q: '−', qa: 45 }], a: [235, 85], b: [235, 145], n: [175, 145, 'HN', { e: 1 }]
            }, ['x-c!', 'c-o', 'c-a', 'a-b', 'b-n', 'n-c'], ['o:0>c-o@14', 'c-n>n@34'], [[20, 192, 'then N picks up H⁺']])],
            gives: 'CH3O2C-CH2CH2-NH2', tip: 'Bacterial enzymes do this to penicillin, and stay stuck to it.' }
    };
    
    /* ---------- Drawing ---------- */
    
    const n = (value) => Number(value.toFixed(1));
    const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    
    // Numbers after a letter or bracket become subscripts
    const formula = (text) => escape(text).replace(/([A-Za-z)])(\d+)/g, '$1<tspan class="sub" dy="4">$2</tspan><tspan dy="-4">\u200b</tspan>');
    const formulaHtml = (text) => escape(text).replace(/SN([12])/g, 'S<sub>N</sub>$1').replace(/([A-Za-z)])(\d+)/g, '$1<sub>$2</sub>')
        .replace(/⁻/g, '<sup>−</sup>').replace(/⁺/g, '<sup>+</sup>');
    
    const polar = ([x, y], angle, distance) => [x + distance * Math.cos(angle * Math.PI / 180), y - distance * Math.sin(angle * Math.PI / 180)];
    
    // Where things are on the sheet
    const geometry = (atoms) => {
        const at = (name) => {
            if (!atoms[name]) throw new Error(`Unknown atom "${name}"`);
            return atoms[name];
        };
        // How much room a label needs on the side a bond leaves from
        const room = (name, direction) => {
            const [, , label, o = {}] = at(name);
            if (!label) return 0;
            const wide = (o.s && direction > .7) || (o.e && direction < -.7);
            return 11 + (wide ? label.slice(1).replace(/\d/g, '').length * 11 + (/\d/.test(label) ? 6 : 0) : 0);
        };
        // The start or end of an arrow
        const spot = (end) => {
            const pair = end.match(/^(\w+):(\d+)$/);
            if (pair) return { p: polar(at(pair[1]), Number(pair[2]), 19), gap: 0 };
            if (end.includes('-')) {
                const names = end.split('-');
                const [a, b] = names.map(at);
                const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
                const ra = room(names[0], (b[0] - a[0]) / length);
                const rb = room(names[1], (a[0] - b[0]) / length);
                const t = (ra + (length - rb)) / 2 / length;
                return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], gap: 5 };
            }
            return { p: at(end), gap: at(end)[2] ? 14 : 7 };
        };
        return { at, room, spot };
    };
    
    const drawArrows = (atoms, arrows) => {
        const { spot } = geometry(atoms);
        const out = [];
        arrows.forEach((arrow, i) => {
            const [, from, to, bend, half] = arrow.match(/^(.+)>(.+)@(-?\d+)(~?)$/);
            const a = spot(from);
            const b = spot(to);
            const dx = b.p[0] - a.p[0];
            const dy = b.p[1] - a.p[1];
            const length = Math.hypot(dx, dy);
            const c = [a.p[0] + dx / 2 + dy / length * bend, a.p[1] + dy / 2 - dx / length * bend];
            const toward = (p, gap) => {
                const d = Math.hypot(c[0] - p[0], c[1] - p[1]);
                return [p[0] + (c[0] - p[0]) / d * gap, p[1] + (c[1] - p[1]) / d * gap];
            };
            // Stop short of a lone pair that is already drawn on the target atom
            const pairs = (atoms[to] && atoms[to][3] && atoms[to][3].lp) || [];
            const arriving = Math.atan2(b.p[1] - c[1], c[0] - b.p[0]) * 180 / Math.PI;
            if (pairs.some(angle => Math.abs((arriving - angle + 540) % 360 - 180) < 42)) b.gap = 21;
            const s = toward(a.p, a.gap);
            const e = toward(b.p, b.gap);
            const angle = Math.atan2(e[1] - c[1], e[0] - c[0]);
            const barb = (turn) => `${n(e[0] - 10 * Math.cos(angle + turn))} ${n(e[1] - 10 * Math.sin(angle + turn))}`;
            out.push(`<path class="arrow" style="--i:${i}" pathLength="1" d="M${n(s[0])} ${n(s[1])}Q${n(c[0])} ${n(c[1])} ${n(e[0])} ${n(e[1])}"/>`,
                `<path class="tip" style="--i:${i}" d="M${half ? '' : `${barb(.5 * Math.sign(-bend))}L`}${n(e[0])} ${n(e[1])}L${barb(.5 * Math.sign(bend))}"/>`);
        });
        return out.join('');
    };
    
    const drawStep = ({ atoms, bonds, arrows, words }) => {
        const { at, room } = geometry(atoms);
        const out = [];
        
        bonds.forEach(bond => {
            const [, a, type, b, fresh] = bond.match(/^(\w+)([-=#.])(\w+)(!?)$/);
            const [x1, y1] = at(a);
            const [x2, y2] = at(b);
            const length = Math.hypot(x2 - x1, y2 - y1);
            const ux = (x2 - x1) / length;
            const uy = (y2 - y1) / length;
            const line = (shift) => `M${n(x1 + ux * room(a, ux) - uy * shift)} ${n(y1 + uy * room(a, ux) + ux * shift)}L${n(x2 - ux * room(b, -ux) - uy * shift)} ${n(y2 - uy * room(b, -ux) + ux * shift)}`;
            const path = type === '=' ? line(-3) + line(3) : type === '#' ? line(-4.5) + line(0) + line(4.5) : line(0);
            out.push(`<path class="bond${type === '.' ? ' partial' : ''}${fresh ? ' fresh' : ''}" d="${path}"/>`);
        });
        
        Object.values(atoms).forEach(([x, y, label, o = {}]) => {
            if (!label) return;
            const anchor = o.s ? 'start' : o.e ? 'end' : 'middle';
            out.push(`<text x="${n(x + (o.s ? -6 : o.e ? 6 : 0))}" y="${n(y + 6)}" text-anchor="${anchor}">${formula(label)}</text>`);
            (o.lp || []).forEach(angle => {
                const [px, py] = polar([x, y], angle, 14);
                [-3.2, 3.2].forEach(d => {
                    const [dx, dy] = polar([px, py], angle + 90, d);
                    out.push(`<circle class="dot" cx="${n(dx)}" cy="${n(dy)}" r="1.7"/>`);
                });
            });
            if (o.q) {
                const [qx, qy] = polar([x, y], o.qa, !o.lp ? 17 : o.lp.includes(o.qa) ? 25 : 21);
                out.push(`<text class="charge" x="${n(qx)}" y="${n(qy + 5)}" text-anchor="middle">${o.q}</text>`);
            }
        });
        
        words.forEach(([x, y, text]) => out.push(`<text class="word" x="${x}" y="${y}">${formula(text)}</text>`));
        
        return out.join('') + drawArrows(atoms, arrows);
    };
    
    const drawCycle = (stations) => {
        const spots = [[170, 26, 246, 44], [262, 108, 246, 176], [170, 190, 94, 176], [78, 108, 94, 44]];
        const arcs = ['M202 36Q244 46 254 86', 'M254 126Q244 170 216 180', 'M124 180Q96 170 86 126', 'M86 86Q96 46 138 36'];
        const ends = [[254, 86, 1.33], [216, 180, 2.8], [86, 126, -1.8], [138, 36, -.23]];
        return stations.map(([label, note], i) => {
            const [x, y, nx, ny] = spots[i];
            const [ex, ey, angle] = ends[i];
            const barb = (turn) => `${n(ex - 10 * Math.cos(angle + turn))} ${n(ey - 10 * Math.sin(angle + turn))}`;
            const right = i < 2;
            return `<text x="${x}" y="${y}" dy="5" text-anchor="middle">${formula(label)}</text>`
                + `<text class="word" x="${nx}" y="${ny}" text-anchor="${right ? 'start' : 'end'}">${formula(note)}</text>`
                + `<path class="arrow" style="--i:${i}" pathLength="1" d="${arcs[i]}"/><path class="tip" style="--i:${i}" d="M${barb(.5)}L${ex} ${ey}L${barb(-.5)}"/>`;
        }).join('');
    };
    
    /** The inside of an SVG with viewBox "0 0 340 200" for one step */
    const draw = (item) => item.cycle ? drawCycle(item.cycle) : drawStep(item);
    
    return { get: (id) => pages[id], draw, drawArrows, geometry, formulaHtml };
})();
