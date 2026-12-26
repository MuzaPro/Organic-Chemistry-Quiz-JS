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
 *   bonds  'a-b' single, 'a=b' double, 'a.b' forming or breaking, '!' at the end = new bond
 *   arrows 'from>to@bend'. An end is an atom 'a', a lone pair 'a:90' or a bond 'a-b'.
 *          A positive bend bulges to the left of the direction of travel.
 *   words  [x, y, text]
 */
const Mechanisms = (() => {
    const step = (title, atoms, bonds, arrows = [], words = []) => ({ title, atoms, bonds, arrows, words });
    
    /* ---------- Steps shared by several reactions ---------- */
    
    const sn2 = (nucleophile, group) => [
        step('Attack from behind, in one move', {
            nu: [80, 105, nucleophile, { e: 1, lp: [0, 90, 270], q: '−', qa: 45 }], c: [190, 105, 'C'],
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
    
    /* ---------- One page per question ---------- */
    
    const pages = {
        q1: { name: 'Williamson ether synthesis', type: 'SN2', steps: sn2('CH3O', 'CH3'),
            gives: 'CH3-O-CH2CH3 + Br⁻', tip: 'Crowded carbons block the back door: use CH3 or primary halides.' },
        q2: { name: 'SN1 substitution', type: 'SN1', steps: [
            step('Slow: chloride leaves by itself', {
                c: [165, 105, 'C'], a: [165, 50, 'CH3', { s: 1 }], b: [110, 105, 'H3C', { e: 1 }], d: [165, 160, 'CH3', { s: 1 }], l: [230, 105, 'Cl', { lp: [0, 90, 270] }]
            }, ['c-a', 'c-b', 'c-d', 'c-l'], ['c-l>l@-34']),
            step('Fast: ethanol attacks the flat cation', {
                e: [55, 75, 'Et', { e: 1 }], o: [95, 105, 'O', { lp: [0, 90] }], h: [95, 155, 'H'],
                c: [210, 105, 'C', { q: '+', qa: 0 }], a: [210, 50, 'CH3', { s: 1 }], b: [180, 155, 'H3C', { e: 1 }], d: [245, 155, 'CH3', { s: 1 }]
            }, ['e-o', 'o-h', 'c-a', 'c-b', 'c-d'], ['o:0>c@34']),
            step('Lose H⁺', {
                t: [60, 135, 'tBu', { e: 1 }], o: [105, 105, 'O', { q: '+', qa: 90, lp: [90] }], e: [60, 75, 'Et', { e: 1 }], h: [160, 105, 'H'], b: [240, 105, 'O', { lp: [180, 90] }], be: [285, 80, 'Et', { s: 1 }], bh: [240, 155, 'H']
            }, ['t-o', 'o-e', 'o-h', 'b-be', 'b-bh'], ['b:180>h@-28', 'o-h>o@32'])],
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
        q4: { name: 'Fischer esterification', type: 'acid catalysed', steps: [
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
        q6: { name: 'Aldol condensation', type: 'base catalysed', steps: [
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
            }, ['r0-r1', 'r2-r3', 'r4-r5', 'r5=r0', 'r1=r2', 'r3=r4', 'c-m', 'c-l', 'l-al'], ['r5-r0>c@34', 'c-l>l@-42']),
            step('H⁺ leaves: aromatic again', {
                ...ring(80, 105), h: [170, 74, 'H'], e: [150, 162, 'CH2CH3', { s: 1 }], b: [238, 74, 'Cl', { lp: [180, 90, 270] }], al: [280, 74, 'AlCl3', { s: 1, q: '−', qa: 90 }], q: [122, 68, '+']
            }, ['r0-r1', 'r1=r2', 'r2-r3', 'r3=r4', 'r4-r5', 'r5-r0', 'r5-h', 'r5-e!', 'b-al'], ['b:180>h@-26', 'r5-h>r5-r0@-22'])],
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
            step('Ammonia attacks the C=O carbon', {
                n: [90, 105, 'H3N', { e: 1, lp: [0] }], c: [200, 105], o: [200, 50, 'O', { lp: [180, 90] }], m: [178, 158, 'CH3', { s: 1 }], g: [252, 125, 'Cl', { s: 1 }]
            }, ['c=o', 'c-m', 'c-g'], ['n:0>c@34', 'c-o>o@-28']),
            step('C=O reforms and chloride leaves', {
                o: [160, 45, 'O', { lp: [0, 90, 180], q: '−', qa: 135 }], c: [160, 105], n: [112, 132, 'H3N', { e: 1, q: '+', qa: 90 }],
                m: [160, 162, 'CH3', { s: 1 }], l: [220, 105, 'Cl', { lp: [0, 90, 270] }]
            }, ['o-c', 'c-n', 'c-m', 'c-l'], ['o:0>o-c@16', 'c-l>l@-34']),
            step('A second ammonia takes H⁺', {
                c: [90, 125], o: [90, 70, 'O'], m: [45, 150, 'H3C', { e: 1 }], n: [138, 150, 'NH2', { s: 1, q: '+', qa: 270 }],
                h: [165, 98, 'H'], b: [245, 98, 'NH3', { s: 1, lp: [180] }]
            }, ['c=o', 'c-m', 'c-n', 'n-h'], ['b:180>h@-26', 'n-h>n@-24'])],
            gives: 'CH3-CO-NH2 + NH4⁺ Cl⁻', tip: 'Use two equivalents of ammonia: one attacks, one mops up the HCl.' }
    };
    
    /* ---------- Drawing ---------- */
    
    const n = (value) => Number(value.toFixed(1));
    const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    
    // Numbers after a letter or bracket become subscripts
    const formula = (text) => escape(text).replace(/([A-Za-z)])(\d+)/g, '$1<tspan class="sub" dy="4">$2</tspan><tspan dy="-4">\u200b</tspan>');
    const formulaHtml = (text) => escape(text).replace(/SN([12])/g, 'S<sub>N</sub>$1').replace(/([A-Za-z)])(\d+)/g, '$1<sub>$2</sub>')
        .replace(/⁻/g, '<sup>−</sup>').replace(/⁺/g, '<sup>+</sup>');
    
    const polar = ([x, y], angle, distance) => [x + distance * Math.cos(angle * Math.PI / 180), y - distance * Math.sin(angle * Math.PI / 180)];
    
    const drawStep = ({ atoms, bonds, arrows, words }) => {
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
        const out = [];
        
        bonds.forEach(bond => {
            const [, a, type, b, fresh] = bond.match(/^(\w+)([-=.])(\w+)(!?)$/);
            const [x1, y1] = at(a);
            const [x2, y2] = at(b);
            const length = Math.hypot(x2 - x1, y2 - y1);
            const ux = (x2 - x1) / length;
            const uy = (y2 - y1) / length;
            const line = (shift) => `M${n(x1 + ux * room(a, ux) - uy * shift)} ${n(y1 + uy * room(a, ux) + ux * shift)}L${n(x2 - ux * room(b, -ux) - uy * shift)} ${n(y2 - uy * room(b, -ux) + ux * shift)}`;
            const path = type === '=' ? line(-3) + line(3) : line(0);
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
        
        // Electron arrows, drawn last and in order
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
        arrows.forEach((arrow, i) => {
            const [, from, to, bend] = arrow.match(/^(.+)>(.+)@(-?\d+)$/);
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
                `<path class="tip" style="--i:${i}" d="M${barb(.5)}L${n(e[0])} ${n(e[1])}L${barb(-.5)}"/>`);
        });
        return out.join('');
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
    
    return { get: (id) => pages[id], draw, formulaHtml };
})();
