/**
 * Push the electrons
 * The player draws the curved arrows of a mechanism. The steps and the right arrows come from
 * mechanisms.js. Here is only one hint per arrow, in the same order as the step's arrows.
 *
 * An arrow can be dragged, or drawn with two taps (or two presses of Enter): start, then end.
 */
const Electrons = (() => {
    const HINTS = {
        q1: [['Methoxide is full of electrons. Which carbon has bromine pulling on it?', "Carbon can't hold five bonds. Which bond has to break?"]],
        q3: [['The base wants an H. Start at its lone pair.', 'The C-H electrons are free now. They become the new C=C.', 'That carbon would have five bonds. What leaves?']],
        q6: [
            ['The base wants the H next to the C=O.', 'The C-H electrons slide in to make a C=C.', 'The C=O carbon has one bond too many. Oxygen can take a pair.'],
            ['Oxygen pushes a lone pair back down to remake its C=O.', 'The C=C electrons reach out for the aldehyde carbon.', 'The aldehyde carbon has one bond too many. Oxygen can take a pair.'],
            ['Oxygen pushes a lone pair back down to remake its C=O.', 'The C=C moves along by one bond.', 'That carbon has one bond too many. The OH leaves with a pair.']
        ],
        q21: [
            ['The C=C has the loosest electrons here. What would they grab?', 'H can only hold one bond. Who takes the H-Br electrons?'],
            ['Bromide has pairs to spare, and there is an empty spot on the C⁺.']
        ],
        q60: [
            ['Methoxide attacks the C=O carbon.', 'The C=O carbon has one bond too many. Oxygen can take a pair.'],
            ['O⁻ pushes a lone pair back down to remake the C=O.', 'Breaking one bond opens the tight ring. Nitrogen takes the pair.']
        ]
    };
    // Arrows that aren't wrong chemistry, but aren't the ones to draw here
    const CLOSE = { q6: { 'ca-h>ca': 'That makes a carbanion. Go one further: put the pair between the two carbons.' } };
    const START = 'Drag from electrons (a lone pair or a bond) to where they go.';
    
    const REACH = 34;   // how near the pointer must be, in drawing units
    const $ = (id) => document.getElementById(id);
    
    let question = '';
    let steps = [];
    let at = 0;
    let drawn = [];      // which arrows of this step are there
    let misses = 0;      // in this step, since the last right arrow
    let mistakes = 0;    // in the whole mechanism
    let spots = [];
    let start = null;    // the spot an arrow is being drawn from
    let press = null;
    let near = null;
    
    const bondKey = (a, b) => [a, b].sort().join('-');
    
    /**
     * What an arrow means, so that equal arrows count as equal: a lone pair on O that forms O=C
     * may point at the bond or at the carbon.
     */
    const meaning = (arrow) => {
        const [from, to] = arrow.split('@')[0].split('>');
        const source = from.includes('-') ? bondKey(...from.split('-')) : from.split(':')[0];
        const own = source.split('-');
        if (!to.includes('-')) return `${source}>${to}`;
        const others = to.split('-').filter(atom => !own.includes(atom));
        return `${source}>${others.length === 1 ? others[0] : bondKey(...to.split('-'))}`;
    };
    
    const step = () => steps[at];
    const nextArrow = () => step().arrows.findIndex((_, i) => !drawn[i]);
    const isDone = () => nextArrow() < 0;
    
    const say = (text, good = false) => {
        $('push-say').textContent = text;
        $('push-say').classList.toggle('good', good);
    };
    
    /* ---------- The sheet ---------- */
    
    const findSpots = ({ atoms, bonds }) => {
        const { spot } = Mechanisms.geometry(atoms);
        const label = (name) => atoms[name][2] || 'carbon';
        const found = [];
        Object.entries(atoms).forEach(([name, [x, y, text, options = {}]]) => {
            if (text === '+') return;   // a charge drawn on its own
            found.push({ id: name, x, y, name: label(name) });
            (options.lp || []).forEach(angle => {
                const [px, py] = spot(`${name}:${angle}`).p;
                found.push({ id: `${name}:${angle}`, x: px, y: py, source: true, name: `lone pair on ${label(name)}` });
            });
        });
        bonds.forEach(bond => {
            const [, a, , b] = bond.match(/^(\w+)([-=#.])(\w+)/);
            const [x, y] = spot(`${a}-${b}`).p;
            found.push({ id: `${a}-${b}`, x, y, source: true, target: true, name: `bond between ${label(a)} and ${label(b)}` });
        });
        return found;
    };
    
    const showStep = () => {
        drawn = [];
        misses = 0;
        start = press = near = null;
        const svg = $('push-svg');
        spots = findSpots(step());
        svg.innerHTML = Mechanisms.draw({ ...step(), arrows: [] });
        const { x, y, width, height } = svg.getBBox();
        // Room around the molecule for arrows that bulge out
        svg.setAttribute('viewBox', `${x - 14} ${y - 16} ${width + 28} ${height + 32}`);
        svg.insertAdjacentHTML('beforeend', '<path class="arrow aim" id="push-aim"/><circle id="push-from" class="halo" r="13"/><circle id="push-to" class="halo" r="15"/>'
            + spots.map((spot, i) => `<circle class="spot" data-i="${i}" cx="${spot.x}" cy="${spot.y}" r="12" tabindex="0" role="button" aria-label="${spot.name}"/>`).join(''));
        $('push-title').innerHTML = `${steps.length > 1 ? `${at + 1}. ` : ''}${Mechanisms.formulaHtml(step().title)}`;
        say(START);
        updateBar();
    };
    
    const updateBar = () => {
        $('push-count').innerHTML = step().arrows.map((_, i) => `<i${drawn[i] ? ' class="on"' : ''}></i>`).join('');
        $('push-count').setAttribute('aria-label', `${drawn.filter(Boolean).length} of ${step().arrows.length} arrows drawn`);
        $('push-next').textContent = !isDone() ? 'Show me' : at < steps.length - 1 ? 'Next step' : 'Done';
        $('push-next').classList.toggle('main', isDone());
    };
    
    const halo = (id, spot) => {
        const circle = $(id);
        circle.classList.toggle('on', Boolean(spot));
        if (spot) { circle.setAttribute('cx', spot.x); circle.setAttribute('cy', spot.y); }
    };
    
    const aim = (point) => {
        const path = $('push-aim');
        if (!start || !point) return path.removeAttribute('d');
        const dx = point.x - start.x;
        const dy = point.y - start.y;
        const bend = (dx < 0 ? -1 : 1) * .28;
        path.setAttribute('d', `M${start.x} ${start.y}Q${start.x + dx / 2 + dy * bend} ${start.y + dy / 2 - dx * bend} ${point.x} ${point.y}`);
    };
    
    const letGo = () => {
        start = press = near = null;
        halo('push-from');
        halo('push-to');
        aim();
    };
    
    /* ---------- Judging an arrow ---------- */
    
    const place = (i) => {
        drawn[i] = true;
        misses = 0;
        $('push-from').classList.remove('hint');
        $('push-aim').insertAdjacentHTML('beforebegin', `<g style="--base:-1.25">${Mechanisms.drawArrows(step().atoms, [step().arrows[i]])}</g>`);
        AudioManager.play('snap', i);
        if (navigator.vibrate) navigator.vibrate(14);
        if (isDone()) {
            AudioManager.play('correct');
            const last = at === steps.length - 1;
            say(!last ? 'All the electrons are in place.'
                : mistakes ? 'That is the whole mechanism. Try it again later without a slip.' : 'The whole mechanism, without a slip!', true);
        } else {
            say('Yes. And the next one?', true);
        }
        updateBar();
    };
    
    const judge = (from, to) => {
        const drawnArrow = meaning(`${from.id}>${to.id}`);
        letGo();
        if (isDone()) return;
        const answers = step().arrows.map(meaning);
        const hit = answers.findIndex((answer, i) => answer === drawnArrow && !drawn[i]);
        if (hit >= 0) return place(hit);
        if (answers.includes(drawnArrow)) return say('That arrow is already there.');
        misses++;
        mistakes++;
        AudioManager.play('wrong');
        Effects.animate($('push-svg'), [{ translate: '0' }, { translate: '-7px' }, { translate: '6px' }, { translate: '0' }], { duration: 260 });
        const next = nextArrow();
        const source = drawnArrow.split('>')[0];
        const rightStart = answers.some((answer, i) => !drawn[i] && answer.split('>')[0] === source);
        const close = CLOSE[question]?.[drawnArrow];
        say(close || `${rightStart ? 'Right electrons, wrong place.' : 'Those electrons stay put in this step.'} ${HINTS[question][at][next]}`);
        if (misses > 1) glow(next);
    };
    
    // Show where the next arrow starts
    const glow = (i) => {
        const from = step().arrows[i].split('>')[0];
        halo('push-from', spots.find(spot => spot.id === from || (spot.id.includes('-') && from.includes('-') && bondKey(...spot.id.split('-')) === bondKey(...from.split('-')))));
        $('push-from').classList.add('hint');
    };
    
    /* ---------- Pointer and keyboard ---------- */
    
    const toSheet = (event) => new DOMPoint(event.clientX, event.clientY).matrixTransform($('push-svg').getScreenCTM().inverse());
    
    const nearest = (point, fits) => {
        let best = null;
        spots.filter(fits).forEach(spot => {
            // An atom wins over a bond that is about as near
            const distance = Math.hypot(spot.x - point.x, spot.y - point.y) + (spot.target ? 6 : 0);
            if (distance < REACH && (!best || distance < best.distance)) best = { spot, distance };
        });
        return best && best.spot;
    };
    const nearestStart = (point) => nearest(point, spot => spot.source);
    const isEnd = (spot) => (!spot.source || spot.target) && spot !== start && spot.id !== start.id.split(':')[0];
    
    const pick = (spot) => {
        start = spot;
        $('push-from').classList.remove('hint');
        halo('push-from', spot);
        AudioManager.play('lift');
    };
    
    const initialize = () => {
        const svg = $('push-svg');
        svg.addEventListener('pointerdown', (event) => {
            if (event.button !== 0 || isDone()) return;
            const point = toSheet(event);
            press = { x: event.clientX, y: event.clientY, second: Boolean(start) };
            if (!start) {
                const spot = nearestStart(point);
                if (!spot) {
                    press = null;
                    say('An arrow starts from electrons: a lone pair (two dots) or a bond.');
                    return;
                }
                pick(spot);
            }
            svg.setPointerCapture(event.pointerId);
        });
        svg.addEventListener('pointermove', (event) => {
            if (!press || !start) return;
            const point = toSheet(event);
            const target = nearest(point, isEnd);
            if (target && target !== near) AudioManager.play('tick', 4);
            near = target;
            halo('push-to', target);
            aim(target || point);
        });
        svg.addEventListener('pointerup', (event) => {
            if (!press || !start) return;
            const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8;
            const second = press.second;
            press = null;
            if (!moved && !second) return aim();   // a tap: wait for the second one
            const target = nearest(toSheet(event), isEnd);
            if (target) judge(start, target);
            else letGo();
        });
        svg.addEventListener('pointercancel', letGo);
        svg.addEventListener('keydown', (event) => {
            const spot = spots[event.target.dataset?.i];
            if (!spot || isDone() || (event.key !== 'Enter' && event.key !== ' ')) return;
            event.preventDefault();
            if (start && isEnd(spot)) judge(start, spot);
            else if (start) letGo();
            else if (spot.source) pick(spot);
            else say('An arrow starts from electrons: a lone pair (two dots) or a bond.');
        });
        $('push-next').addEventListener('click', () => {
            letGo();
            if (!isDone()) {
                mistakes++;
                place(nextArrow());
            } else if (at < steps.length - 1) {
                at++;
                showStep();
            } else {
                $('push').close();
            }
        });
        $('push-close').addEventListener('click', () => $('push').close());
    };
    
    const open = (id) => {
        question = id;
        const page = Mechanisms.get(id);
        steps = page.steps.filter(({ arrows }) => arrows && arrows.length);
        at = 0;
        mistakes = 0;
        $('push-name').textContent = page.name;
        AudioManager.play('lift');
        $('push').showModal();
        showStep();
        $('push').focus({ preventScroll: true });
    };
    
    return { ids: Object.keys(HINTS), hints: HINTS, meaning, initialize, open };
})();
