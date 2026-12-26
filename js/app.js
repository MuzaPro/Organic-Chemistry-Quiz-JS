/**
 * Organic Chemistry Quiz
 * Screens, reagents and the reaction sequence. Questions and scoring live in quiz-engine.js.
 */
const $ = (id) => document.getElementById(id);
const { sleep } = Effects;

const wells = document.querySelectorAll('.well[data-zone]');
const flow = document.querySelector('.flow');
const channel = document.querySelector('.channel');

let busy = true;      // a sequence is playing
let solved = false;   // the current question has been answered correctly
let results = [];     // one entry per finished question: true if solved

const middle = (element) => {
    const r = element.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
};

/* ---------- Molecules ---------- */

const ATOM_COLORS = {
    '#000000': 'currentColor', '#FF0000': 'var(--m-o)', '#0000FF': 'var(--m-n)', '#00CC00': 'var(--m-cl)',
    '#7F4C19': 'var(--m-br)', '#FF7F00': 'var(--m-p)', '#CCCC00': 'var(--m-s)', '#A01EEF': 'var(--m-i)'
};
const moleculeCache = new Map();

// Load a molecule drawing without its white background, in the colours of the theme
const loadMolecule = (path) => {
    if (!moleculeCache.has(path)) {
        moleculeCache.set(path, fetch(path).then(async (response) => {
            if (!response.ok) throw new Error(`Image not found: ${path}`);
            const text = (await response.text()).replace(/#[0-9a-f]{6}/gi, c => ATOM_COLORS[c.toUpperCase()] || c);
            const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
            [...svg.children].filter(child => child.localName === 'rect').forEach(rect => rect.remove());
            svg.setAttribute('aria-hidden', 'true');
            return svg;
        }).catch(error => {
            console.error(error);
            return null;
        }));
    }
    return moleculeCache.get(path);
};

const drawMolecule = async (molecule, parent) => {
    const picture = document.createElement('div');
    picture.className = 'pic';
    const svg = molecule.imagePath ? await loadMolecule(molecule.imagePath) : null;
    if (svg) picture.append(document.importNode(svg, true));
    else picture.textContent = molecule.textRepresentation || molecule.formula || '';
    const name = document.createElement('div');
    name.className = 'name';
    // Let very long names break between their parts, with a hyphen
    name.textContent = molecule.name.replace(/(cyclohexyl|phenyl|cyclo(?=penta))(?=[a-z])/gi, '$1\u00AD');
    parent.replaceChildren(picture, name);
};

/* ---------- Questions ---------- */

const say = (text, type = '') => {
    $('feedback').textContent = text;
    $('feedback').className = `feedback ${type}`;
};

const keyIn = (well) => well.querySelector('.key');

// Draw a knob with one arc segment per question. The dimple points at the current one.
const drawDial = (dial, { value, total, won, turn }) => {
    if (!dial.firstChild) {
        dial.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"></svg>
            <div class="knob"><div class="dimple"></div><b></b><i></i><b></b></div>`;
    }
    const span = 270 / total;
    const arc = (radius, from, length, name) => `<circle class="${name}" cx="60" cy="60" r="${radius}" pathLength="360"
        ${name === 'ticks' ? '' : `stroke-dasharray="${length} 360" stroke-dashoffset="${-from}"`}/>`;
    dial.querySelector('svg').innerHTML = arc(55, 0, 0, 'ticks')
        + Array.from({ length: total }, (_, i) => arc(44.5, i * span + 1.5, span - 3, `seg${won[i] ? ' won' : ''}`)).join('');
    dial.querySelector('.dimple').style.setProperty('--turn', `${-135 + 270 * turn}deg`);
    const [first, second] = dial.querySelectorAll('b');
    first.textContent = value;
    second.textContent = total;
};

const updateProgress = () => {
    const current = QuizEngine.getCurrentQuestionNumber();
    const total = QuizEngine.getTotalQuestions();
    const right = results.filter(Boolean).length;
    drawDial($('progress'), { value: current + 1, total, won: results, turn: (current + .5) / total });
    $('progress').setAttribute('aria-label', `Question ${current + 1} of ${total}, ${right} solved`);
};

const updateButtons = () => {
    const ready = [...wells].every(keyIn);
    const last = QuizEngine.getCurrentQuestionNumber() === QuizEngine.getTotalQuestions() - 1;
    $('main-btn').textContent = !solved ? 'Check answer' : last ? 'See your score' : 'Next question';
    $('main-btn').disabled = busy || (!solved && !ready);
    $('skip-btn').hidden = solved;
    $('skip-btn').disabled = busy;
    $('console').classList.toggle('locked', busy || solved);
};

const showQuestion = async () => {
    busy = true;
    solved = false;
    const question = QuizEngine.getCurrentQuestion();
    
    wells.forEach(well => { well.replaceChildren(); well.classList.remove('live'); });
    $('product').classList.remove('live');
    channel.classList.remove('hot');
    flow.getAnimations().forEach(animation => animation.cancel());
    $('question-text').textContent = question.questionText.replace(/:\s*$/, '');
    say('');
    updateProgress();
    updateButtons();
    
    const sockets = await Promise.all(question.reagents.map(async (reagent) => {
        const socket = document.createElement('div');
        socket.className = 'socket';
        const key = document.createElement('button');
        key.className = 'key';
        key.dataset.id = reagent.id;
        key.home = socket;
        await drawMolecule(reagent, key);
        socket.append(key);
        return socket;
    }));
    await drawMolecule(question.product, $('product'));
    $('tray').replaceChildren(...sockets);
    
    // Reagents drop into the tray one by one
    sockets.forEach((socket, i) => {
        Effects.animate(socket.firstChild, [
            { transform: 'translateY(-70px) scale(1.12)', opacity: 0 },
            { transform: 'none', opacity: 1 }
        ], { duration: 360, delay: i * 65, fill: 'backwards', easing: 'cubic-bezier(.3,1.5,.5,1)' });
        setTimeout(() => AudioManager.play('tick', i), i * 65 + 170);
    });
    await sleep(Effects.calm ? 0 : 480);
    busy = false;
    updateButtons();
};

/* ---------- Moving reagents ---------- */

// The snap: a click, a small squash and a ripple through the wall
const snapInto = (key, well) => {
    const from = key.parentElement;
    const previous = keyIn(well);
    if (previous && previous !== key) {
        Effects.moveInto(previous, from.matches('.well') ? from : previous.home);
    }
    Effects.moveInto(key, well, { duration: 260 });
    setTimeout(() => {
        AudioManager.play('snap', Number(well.dataset.zone));
        if (navigator.vibrate) navigator.vibrate(14);
        Effects.animate(well, [{ scale: 1 }, { scale: .94 }, { scale: 1.03 }, { scale: 1 }], { duration: 260 });
        Effects.wave(...middle(well), .28);
    }, Effects.calm ? 0 : 130);
    say('');
    updateButtons();
};

const sendHome = (key) => {
    Effects.moveInto(key, key.home);
    AudioManager.play('lift');
    updateButtons();
};

const handleTap = (key) => {
    const refocus = document.activeElement === key;
    if (key.parentElement.matches('.well')) {
        sendHome(key);
    } else {
        const open = [...wells].find(well => !keyIn(well));
        if (!open) {
            say('Both slots are full. Tap one to empty it first.');
            return;
        }
        snapInto(key, open);
    }
    if (refocus) key.focus({ preventScroll: true });
};

const handleDrop = (key, well) => well ? snapInto(key, well) : sendHome(key);

/* ---------- The reaction ---------- */

const runFlow = (keyframes, duration) => flow.animate(keyframes, { duration, fill: 'forwards', easing: 'cubic-bezier(.5,0,.3,1)' });

const reactionWorks = async (feedback) => {
    solved = true;
    results[QuizEngine.getCurrentQuestionNumber()] = true;
    const time = Effects.calm ? 0 : 1;
    
    AudioManager.play('charge');
    wells.forEach(well => well.classList.add('live'));
    wells.forEach(well => Effects.animate(keyIn(well), [
        { transform: 'none' }, { transform: 'translateX(-2px) rotate(-1deg)' }, { transform: 'translateX(2px) rotate(1deg)' }, { transform: 'none' }
    ], { duration: 90, iterations: 6 }));
    await sleep(320 * time);
    runFlow([{ transform: 'translateX(-101%)' }, { transform: 'none' }], 420 * time);
    await sleep(400 * time);
    
    channel.classList.add('hot');
    $('product').classList.add('live');
    AudioManager.play('boom');
    AudioManager.play('correct');
    if (navigator.vibrate) navigator.vibrate([25, 40, 60]);
    const [x, y] = middle($('product'));
    Effects.burst(x, y);
    Effects.wave(x, y, 1);
    Effects.wave(x, y, .6, 260);
    Effects.animate($('product'), [{ scale: 1 }, { scale: 1.22 }, { scale: .95 }, { scale: 1 }], { duration: 560, easing: 'ease-out' });
    Effects.animate($('console'), [{ translate: '0 0' }, { translate: '0 7px' }, { translate: '0 -3px' }, { translate: '0 0' }], { duration: 380 });
    say(feedback, 'good');
    updateProgress();
    await sleep(350 * time);
};

const reactionFails = async (feedback) => {
    const time = Effects.calm ? 0 : 1;
    // The energy starts down the channel, then drains back
    AudioManager.play('charge');
    runFlow([
        { transform: 'translateX(-101%)' }, { transform: 'translateX(-52%)', offset: .45 }, { transform: 'translateX(-101%)' }
    ], 760 * time);
    await sleep(380 * time);
    AudioManager.play('wrong');
    say(feedback);
    Effects.animate($('reaction'), [
        { translate: '0' }, { translate: '-9px' }, { translate: '8px' }, { translate: '-5px' }, { translate: '3px' }, { translate: '0' }
    ], { duration: 380 });
    await sleep(420 * time);
    // The magnets let go and both reagents spring back to the tray
    [...wells].map(keyIn).forEach((key, i) => Effects.moveInto(key, key.home, { duration: 460, delay: i * 70 }));
    AudioManager.play('lift');
    await sleep(520 * time);
};

const checkAnswer = async () => {
    busy = true;
    updateButtons();
    const answer = [...wells].map(well => keyIn(well).dataset.id);
    if (QuizEngine.checkAnswer(answer)) await reactionWorks(QuizEngine.getCurrentQuestion().correctFeedback);
    else await reactionFails(QuizEngine.getCurrentQuestion().incorrectFeedback);
    busy = false;
    updateButtons();
    if (solved) $('main-btn').focus({ preventScroll: true });
};

const goToNext = () => {
    if (QuizEngine.nextQuestion()) return showQuestion();
    return showResults();
};

/* ---------- Lab notebook ---------- */

const showWrittenNotes = (show) => {
    $('notes-content').hidden = !show;
    $('notes-more').setAttribute('aria-expanded', show);
};

const openNotebook = () => {
    const question = QuizEngine.getCurrentQuestion();
    const page = Mechanisms.get(question.id);
    $('notes-content').innerHTML = question.chemistryNotes;
    
    // A question without a drawing yet still has its written notes
    document.querySelector('.book').hidden = !page;
    $('notes-replay').hidden = !page;
    $('notes-more').hidden = !page;
    showWrittenNotes(!page);
    
    if (page) {
        const html = Mechanisms.formulaHtml;
        let base = 0;
        const steps = page.steps.map((step, i) => {
            const drawing = `<div class="step"><h3>${page.steps.length > 1 ? `${i + 1}. ` : ''}${html(step.title)}</h3>
                <svg viewBox="0 0 340 200" style="--base:${base}" role="img" aria-label="Drawing of this step">${Mechanisms.draw(step)}</svg></div>`;
            base += (step.arrows || step.cycle).length;
            return drawing;
        });
        const half = Math.ceil(steps.length / 2);
        $('note-name').textContent = page.name;
        $('note-type').innerHTML = html(page.type);
        $('steps-left').innerHTML = steps.slice(0, half).join('');
        $('steps-right').innerHTML = steps.slice(half).join('');
        $('note-gives').innerHTML = html(page.gives);
        $('note-tip').innerHTML = html(page.tip);
    }
    AudioManager.play('lift');
    $('notes').showModal();
    $('notes').scrollTop = 0;
    if (page && matchMedia('(min-width: 761px)').matches) {
        Effects.animate(document.querySelector('.page.left'), [{ transform: 'rotateY(105deg)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)' });
    }
};

/* ---------- Screens ---------- */

const enter = (element) => {
    element.hidden = false;
    Effects.animate(element, [
        { translate: '0 90px', scale: .9, opacity: 0 }, { translate: '0 0', scale: 1, opacity: 1 }
    ], { duration: 620, easing: 'cubic-bezier(.25,1.3,.45,1)' });
};

const startQuiz = async () => {
    busy = true;
    try {
        await QuizEngine.loadQuestions();
    } catch (error) {
        document.querySelector('#intro p').textContent = "The questions didn't load. Check your connection and reload the page.";
        $('start-slider').style.setProperty('--at', 0);
        $('intro').hidden = false;
        return;
    }
    results = [];
    $('intro').hidden = true;
    $('results').hidden = true;
    enter($('console'));
    await showQuestion();
};

const showResults = async () => {
    const score = QuizEngine.getScore();
    const total = QuizEngine.getTotalQuestions();
    const share = score / total;
    $('console').hidden = true;
    const dial = $('result-dial');
    const showScore = (value) => drawDial(dial, { value, total, won: Array(value).fill(true), turn: value / total });
    showScore(0);
    dial.setAttribute('aria-label', `Your score: ${score} of ${total}`);
    $('result-text').textContent =
        share === 1 ? 'Every reaction worked. Perfect run!' :
        share >= .8 ? 'Excellent. Only one got away.' :
        share >= .5 ? 'Good work. Another round will sharpen it.' :
        'A tough set. The notes help, so try them next round.';
    enter($('results'));
    $('result-text').focus({ preventScroll: true });
    
    await sleep(Effects.calm ? 0 : 440);
    for (let i = 1; i <= score; i++) {
        await sleep(Effects.calm ? 0 : 260);
        showScore(i);
        AudioManager.play('snap', i);
        Effects.wave(...middle(dial), .3);
    }
    if (share === 1) {
        const [x, y] = middle(dial);
        AudioManager.play('boom');
        AudioManager.play('correct');
        Effects.burst(x, y, 46);
        [0, 260, 520].forEach(delay => Effects.wave(x, y, 1, delay));
    }
};

/* ---------- Slide to start ---------- */

const setupSlider = () => {
    const slider = $('start-slider');
    const knob = $('start-btn');
    let at = 0;
    let grab = null;
    let dragged = false;
    let started = false;
    
    const set = (value) => {
        at = Math.max(0, Math.min(1, value));
        slider.style.setProperty('--at', at);
    };
    const glide = async (goal) => {
        const from = at;
        const start = performance.now();
        const length = Effects.calm ? 1 : 260;
        for (let t = 0; t < 1;) {
            await sleep(12);
            t = Math.min(1, (performance.now() - start) / length);
            set(from + (goal - from) * (1 - (1 - t) ** 3));
        }
    };
    const start = async () => {
        if (started) return;
        started = true;
        await glide(1);
        AudioManager.play('snap', 2);
        AudioManager.play('boom');
        Effects.wave(...middle(knob), 1);
        Effects.burst(...middle(knob), 18);
        Effects.animate($('intro'), [{ scale: 1, opacity: 1 }, { scale: 1.06, opacity: 0 }], { duration: 300, delay: 180, fill: 'forwards' });
        await sleep(Effects.calm ? 0 : 480);
        startQuiz().then(() => {
            if (!$('intro').hidden) {
                $('intro').getAnimations().forEach(animation => animation.cancel());
                started = false;
                set(0);
            }
        });
    };
    
    knob.addEventListener('pointerdown', (event) => {
        grab = event.clientX;
        dragged = false;
        knob.setPointerCapture(event.pointerId);
    });
    knob.addEventListener('pointermove', (event) => {
        if (grab === null || started) return;
        if (Math.abs(event.clientX - grab) > 4) dragged = true;
        set((event.clientX - grab) / (slider.clientWidth - 72));
    });
    knob.addEventListener('lostpointercapture', () => {
        if (grab === null) return;
        grab = null;
        if (dragged && !started) at > .6 ? start() : glide(0);
    });
    knob.addEventListener('click', () => { if (!dragged) start(); dragged = false; });
};

/* ---------- Start up ---------- */

AudioManager.initialize();
ThemeManager.initialize();
Effects.initialize();
setupSlider();

DragDrop.initialize({
    wells,
    canMove: () => !busy && !solved,
    onPickUp: () => AudioManager.play('lift'),
    onCapture: () => AudioManager.play('tick', 4),
    onDrop: handleDrop,
    onTap: handleTap
});

$('main-btn').addEventListener('click', () => solved ? goToNext() : checkAnswer());
$('skip-btn').addEventListener('click', goToNext);
$('again-btn').addEventListener('click', startQuiz);
$('notes-btn').addEventListener('click', openNotebook);
$('notes-close').addEventListener('click', () => $('notes').close());
$('notes').addEventListener('click', (event) => { if (event.target === $('notes')) $('notes').close(); });
$('notes-replay').addEventListener('click', () => {
    // Restarting the drawings restarts their arrow animations
    document.querySelectorAll('.step svg').forEach(svg => { svg.replaceWith(svg.cloneNode(true)); });
    $('notes').scrollTo({ top: 0, behavior: 'smooth' });
});
$('notes-more').addEventListener('click', () => {
    const show = $('notes-content').hidden;
    showWrittenNotes(show);
    if (show) $('notes-content').scrollIntoView({ behavior: Effects.calm ? 'auto' : 'smooth', block: 'nearest' });
});
