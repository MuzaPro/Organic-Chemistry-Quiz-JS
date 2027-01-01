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
let explained = [];   // wrong cards the player has been told about in this question
let tried = [];       // the pairs checked in this question

const middle = (element) => {
    const r = element.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
};

/* ---------- Level and progress, remembered on this device ---------- */

// The review version keeps its own progress. There, "solved" means looked at
const STORE = Review.active ? 'review-' : 'quiz-';
const DONE = Review.active ? 'checked' : 'solved';

const recall = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(STORE + key)) ?? fallback; } catch { return fallback; }
};
const remember = (key, value) => {
    try { localStorage.setItem(STORE + key, JSON.stringify(value)); } catch { /* private window: play on without it */ }
};

const TOPICS = {
    substitution: 'Substitution & elimination', alkenes: 'Alkenes & alkynes', carbonyls: 'Carbonyls & acids', aromatics: 'Aromatics',
    nitrogen: 'Nitrogen', redox: 'Redox', medicine: 'Drugs & biology'
};
const SMALLEST_TOPIC = 3;   // fewer questions than this don't make a round

let level = recall('level', 'starter');
let topic = recall('topic', 'all');     // 'all', 'mistakes', 'arrows' or one of TOPICS
let solvedIds = recall('solved', []);   // last solved at the end
if (!Array.isArray(solvedIds)) solvedIds = Object.values(solvedIds).flat();   // it used to be one list per level
let missed = recall('missed', {});      // question id: the day it went wrong
let savedIds = recall('saved', []);     // bookmarked questions, in the order they were saved

const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const missedIds = () => Object.keys(missed).sort((a, b) => missed[a] - missed[b]);

const rememberSolved = (id) => {
    solvedIds = [...solvedIds.filter(other => other !== id), id];
    remember('solved', solvedIds);
};
const rememberMissed = (id, isMissed) => {
    if (isMissed) missed[id] = today();
    else delete missed[id];
    remember('missed', missed);
};

// Which questions a topic stands for, at the chosen level
const choiceFor = (name) =>
    name === 'all' ? { level } :
    name === 'mistakes' ? { ids: missedIds() } :
    name === 'arrows' ? { ids: Electrons.ids } : { topic: name, level };

const showChoices = () => {
    const isSolved = ({ id }) => solvedIds.includes(id);
    const mistakes = missedIds().length;
    const size = (name) => QuizEngine.findQuestions(choiceFor(name)).length;
    const usable = (name) => name in TOPICS ? size(name) >= SMALLEST_TOPIC : size(name) > 0;
    if (!usable(topic)) topic = 'all';
    
    document.querySelectorAll('#levels input').forEach(input => {
        const questions = QuizEngine.findQuestions({ level: input.value });
        const count = questions.filter(isSolved).length;
        input.checked = input.value === level;
        input.parentElement.querySelector('i').textContent = `${count} of ${questions.length} ${DONE}`;
        input.parentElement.style.setProperty('--done', count / questions.length);
    });
    $('levels').classList.toggle('idle', topic === 'mistakes' || topic === 'arrows');
    
    const chips = [['all', 'All topics'], ...(mistakes ? [['mistakes', `My mistakes (${mistakes})`]] : []), ['arrows', 'Push electrons'], ...Object.entries(TOPICS)];
    $('topics').innerHTML = chips.map(([name, label]) => `<label><input type="radio" name="topic" value="${name}"
        ${name === topic ? 'checked' : ''} ${usable(name) ? '' : 'disabled'}><span>${label.replace('&', '&amp;')}</span></label>`).join('');
    
    const questions = QuizEngine.findQuestions(choiceFor(topic));
    const solvedText = `${questions.length} questions, ${questions.filter(isSolved).length} ${DONE}`;
    $('topic-note').textContent =
        topic === 'all' ? 'Pick a topic, or mix them all' :
        topic === 'mistakes' ? 'Reactions you missed or skipped' :
        topic === 'arrows' ? 'Solve it, then draw the arrows yourself' :
        level === 'starter' ? solvedText : `Starter to ${level}: ${solvedText}`;
    if (Review.active) Review.refresh();
    else $('saved-btn').textContent = savedIds.length ? `Saved reactions (${savedIds.length})` : 'Saved reactions';
};

/* ---------- Molecules ---------- */

const ATOM_COLORS = {
    '#000000': 'currentColor', '#FF0000': 'var(--m-o)', '#0000FF': 'var(--m-n)', '#00CC00': 'var(--m-cl)', '#33CCCC': 'var(--m-cl)',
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
            // Crop to the molecule, so wide ones can use the full width of a card. Small ones are not blown up.
            document.body.append(svg);
            const { x, y, width, height } = svg.getBBox();
            svg.remove();
            const w = Math.max(width + 4, 90);
            const h = Math.max(height + 4, 62);
            svg.setAttribute('viewBox', `${x + (width - w) / 2} ${y + (height - h) / 2} ${w} ${h}`);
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
    name.textContent = molecule.name.replace(/(cyclohexyl|phenyl|cyclo(?=penta|hex)|bromo|chloro|fluoro|iodo|aceto|nitro|methyl(?=am|ind|prop)|ethyl(?=benz)|acet(?=al|am)|norbor|phen(?=ox)|ammonium|benzylidene|capro|paraceta|mandelo|pentane|dioxo|azo|phthal|octa|tri(?=azole)|carboxyl|butyl|benzyl|norcar|hydroxy|pyrro|azetidin)(?=[a-z])/gi, '$1\u00AD');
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
        + Array.from({ length: total }, (_, i) => arc(44.5, i * span + 1.5, span - 3, `seg${won[i] ? ` ${won[i]}` : ''}`)).join('');
    dial.querySelector('.dimple').style.setProperty('--turn', `${-135 + 270 * turn}deg`);
    const [first, second] = dial.querySelectorAll('b');
    first.textContent = value;
    second.textContent = total;
};

const updateProgress = () => {
    const current = QuizEngine.getCurrentQuestionNumber();
    const total = QuizEngine.getTotalQuestions();
    if (QuizEngine.isBack()) {
        // The second go counts only the reactions that came back. They light up once they are right
        const { number, total: repeats, results } = QuizEngine.getRepeatProgress();
        drawDial($('progress'), { value: number + 1, total: repeats, won: results.map(result => result === 'won' ? 'won' : ''), turn: (number + .5) / repeats });
        $('progress').setAttribute('aria-label', `Second go: ${number + 1} of ${repeats}`);
        return;
    }
    const won = Review.active ? QuizEngine.getQuestions().map(({ id }) => solvedIds.includes(id) ? 'won' : '') : QuizEngine.getResults();
    drawDial($('progress'), { value: current + 1, total, won, turn: (current + .5) / total });
    $('progress').setAttribute('aria-label', `Question ${current + 1} of ${total}, ${won.filter(result => result === 'won').length} ${DONE}`);
};

const updateButtons = () => {
    const ready = [...wells].every(keyIn);
    $('main-btn').textContent = !solved ? 'Check answer' : Review.active ? (nextToReview() ? 'Next question' : 'Finish') : QuizEngine.isLast() ? 'See your score' : QuizEngine.getRepeats().length ? 'Finish round' : 'Next question';
    $('main-btn').disabled = busy || (!solved && !ready);
    $('skip-btn').hidden = solved;
    $('skip-btn').disabled = busy;
    $('push-btn').hidden = busy || !solved || !Electrons.ids.includes(QuizEngine.getCurrentQuestion().id);
    $('console').classList.toggle('locked', busy || solved);
};

const showQuestion = async () => {
    busy = true;
    solved = false;
    explained = [];
    tried = [];
    const question = QuizEngine.getCurrentQuestion();
    
    wells.forEach(well => { well.replaceChildren(); well.classList.remove('live'); });
    $('product').classList.remove('live');
    channel.classList.remove('hot');
    flow.getAnimations().forEach(animation => animation.cancel());
    $('question-text').textContent = question.questionText.replace(/:\s*$/, '');
    $('second-go').hidden = !QuizEngine.isBack();
    const [over, under] = question.conditions;
    $('over-arrow').innerHTML = Mechanisms.formulaHtml(over);
    $('under-arrow').innerHTML = Mechanisms.formulaHtml(under);
    say('');
    updateProgress();
    updateButtons();
    if (Review.active) Review.refresh();
    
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

const reactionFails = async (feedback, wrong) => {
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
    // The magnets let go of the wrong reagents. A right one stays in its slot
    [...wells].map(keyIn).filter(key => wrong.includes(key.dataset.id)).forEach((key, i) => Effects.moveInto(key, key.home, { duration: 460, delay: i * 70 }));
    AudioManager.play('lift');
    await sleep(520 * time);
};

// Why the chosen cards don't work. Wrong again with the same cards: a hint about the reaction
const explain = (question, answer, wrong) => {
    const card = (id) => question.reagents.find(reagent => reagent.id === id);
    if (wrong.every(id => explained.includes(id))) return question.incorrectFeedback.replace(/^Incorrect\.\s*|\s*Try again!$/g, '');
    explained.push(...wrong);
    const kept = answer.find(id => !wrong.includes(id));
    return [kept ? `${card(kept).name} fits.` : '', ...wrong.map(id => card(id).whyNot)].join(' ').trim();
};

const checkAnswer = async () => {
    busy = true;
    updateButtons();
    const answer = [...wells].map(well => keyIn(well).dataset.id);
    const question = QuizEngine.getCurrentQuestion();
    const { correct, first, wrong } = QuizEngine.checkAnswer(answer);
    tried.push({ answer, correct });
    if (!Review.active) {
        if (correct && first) rememberSolved(question.id);
        // Coming back in the same round is only practice: a mistake is cleared by getting it right another time
        if (first && !QuizEngine.isBack()) rememberMissed(question.id, !correct);
    }
    if (correct) await reactionWorks(question.correctFeedback);
    else await reactionFails(explain(question, answer, wrong), wrong);
    busy = false;
    updateButtons();
    if (solved) $('main-btn').focus({ preventScroll: true });
};

const skip = () => {
    rememberMissed(QuizEngine.getCurrentQuestion().id, true);
    QuizEngine.skip();
    return goToNext();
};

const goToNext = () => {
    if (Review.active) return goToNextReview();
    if (QuizEngine.getRepeats().length) return offerSecondGo();
    if (QuizEngine.nextQuestion()) return showQuestion();
    return showResults();
};

/* ---------- Reviewing (js/review.js) ---------- */

let again = false;   // everything in this list was checked before, so go through all of it once more

// Start with the given question, or with the first one that isn't checked yet
const startReview = async (choice, id) => {
    await QuizEngine.startList(choice);
    const unchecked = QuizEngine.getQuestions().find(question => !solvedIds.includes(question.id));
    again = !unchecked;
    QuizEngine.goTo(id || unchecked?.id);
};

// The next question that isn't checked yet. After the last one, those that were passed over
const nextToReview = () => {
    const questions = QuizEngine.getQuestions();
    const current = QuizEngine.getCurrentQuestionNumber();
    const others = [...questions.slice(current + 1), ...questions.slice(0, current)];
    return others.find(({ id }) => !solvedIds.includes(id)) || (again ? questions[current + 1] : undefined);
};

const goToNextReview = () => {
    const next = nextToReview();
    rememberSolved(QuizEngine.getCurrentQuestion().id);
    if (!next) return showResults();
    QuizEngine.goTo(next.id);
    return showQuestion();
};

// From the list of all questions, or from a link
const openQuestion = async (id) => {
    while (busy && !$('console').hidden) await sleep(50);   // let the cards land first
    level = QuizEngine.findQuestions({ ids: [id] })[0].level;
    topic = 'all';
    return startQuiz(topic, id);
};

// Put the right cards in the slots and run the reaction
const showAnswer = async () => {
    busy = true;
    updateButtons();
    const { correctReagents, correctFeedback } = QuizEngine.getCurrentQuestion();
    const isRight = (key) => correctReagents.includes(key.dataset.id);
    [...wells].map(keyIn).filter(key => key && !isRight(key)).forEach(key => Effects.moveInto(key, key.home));
    const open = [...wells].filter(well => !keyIn(well));
    [...$('tray').querySelectorAll('.key')].filter(isRight).forEach((key, i) => Effects.moveInto(key, open[i]));
    AudioManager.play('snap');
    await sleep(Effects.calm ? 0 : 380);
    await reactionWorks(correctFeedback);
    busy = false;
    updateButtons();
    $('main-btn').focus({ preventScroll: true });
};

// What is on screen, for a report
const getReviewContext = () => {
    const current = QuizEngine.getCurrentQuestion();
    const inNotes = $('notes').open;
    const question = inNotes ? QuizEngine.findQuestions({ ids: [openedId] })[0] : current;
    const page = { step: book.querySelector('.step.current h3')?.textContent, summary: 'result and tips', words: 'written notes' }[book.dataset.sheet];
    return {
        question,
        where: $('push').open ? `Push the electrons: ${$('push-title').textContent}`
            : inNotes ? `Lab notes${onPhone.matches ? `: ${page}` : ''}`
            : solved ? 'Question, after the right answer' : 'Question',
        onScreen: inNotes || $('push').open ? '' : $('feedback').textContent,
        tried: question === current ? tried : []
    };
};

/* ---------- Lab notebook ---------- */

const showWrittenNotes = (show) => {
    $('notes-content').hidden = !show;
    $('notes-more').setAttribute('aria-expanded', show);
};

/* On phones the notebook is a pad with a coil on top: one sheet per step, then the
   result, then the written notes. Sheets flip up over the coil. */

const onPhone = matchMedia('(max-width: 760px)');
const book = document.querySelector('.book');
let sheets = [];    // 'step', 'summary' or 'words'
let sheet = 0;

const drawCoil = () => {
    const width = $('coil').clientWidth;
    const count = Math.floor((width - 26) / 22);
    const first = (width - (count - 1) * 22) / 2;
    const wire = (path, x) => [['#14171a', 5], ['#5d666f', 3.6], ['#aab4bd', 2, -.5], ['#ffffff', .9, -.9]]
        .map(([color, thick, shift = 0]) => `<path d="${path}" transform="translate(${x + shift} 0)" stroke="${color}" stroke-width="${thick}"/>`).join('');
    let holes = '';
    let back = '';
    let front = '';
    for (let i = 0; i < count; i++) {
        const x = first + i * 22;
        holes += `<ellipse cx="${x}" cy="38" rx="4.6" ry="5.2" fill="#fff"/><ellipse cx="${x}" cy="37" rx="4.6" ry="5.2" fill="#23282d"/>
            <path d="M${x + 1} 38C${x - 3} 34 ${x - 3} 30 ${x - 1} 25" stroke="#22344f" stroke-width="5" opacity=".2" transform="translate(4 3)"/>`;
        // Far side of the loop, in shade, running down behind the pad
        back += `<path d="M${x + 3} 5C${x + 10} 6 ${x + 12} 14 ${x + 12} 24" stroke="#14171a" stroke-width="4.4"/><path d="M${x + 3} 5C${x + 10} 6 ${x + 12} 14 ${x + 12} 24" stroke="#48515a" stroke-width="2.4"/>`;
        front += wire('M0 38C-6 30 -8 5 3 5', x);
    }
    $('coil').innerHTML = `<g fill="none" stroke-linecap="round">${back}${holes}${front}</g>`;
};

const showSheet = () => {
    const kind = sheets[sheet];
    book.dataset.sheet = kind;
    book.querySelectorAll('.step').forEach((step, i) => step.classList.toggle('current', kind === 'step' && i === sheet));
    book.scrollTop = 0;
    
    // Crop the drawing to what is in it, so it fills the page
    const svg = book.querySelector('.step.current svg');
    if (svg) {
        svg.style.setProperty('--base', 0);
        const { x, y, width, height } = svg.getBBox();
        const w = Math.max(width + 14, 235);
        svg.setAttribute('viewBox', `${x + (width - w) / 2} ${y - 7} ${w} ${height + 14}`);
    }
    $('pad-dots').innerHTML = sheets.map((_, i) => `<i${i === sheet ? ' class="on"' : ''}></i>`).join('');
    $('pad-dots').setAttribute('aria-label', `Page ${sheet + 1} of ${sheets.length}`);
    $('pad-back').disabled = sheet === 0;
    $('pad-next').textContent = sheet === sheets.length - 1 ? 'Done' : sheets[sheet + 1] === 'words' ? 'Read more' : 'Next';
};

const flip = (direction) => {
    const goal = sheet + direction;
    if (goal < 0) return;
    if (goal >= sheets.length) return $('notes').close();
    document.querySelectorAll('.book.old').forEach(old => old.remove());
    const old = book.cloneNode(true);
    old.classList.add('old');
    old.setAttribute('aria-hidden', 'true');
    book.after(old);
    old.scrollTop = book.scrollTop;
    sheet = goal;
    showSheet();
    AudioManager.play('lift');
    
    // Forward: the old sheet lifts off. Back: the earlier sheet drops down again.
    old.style.zIndex = direction > 0 ? 2 : 0;
    const flat = { transform: 'perspective(1100px) rotateX(0deg)', filter: 'brightness(1)' };
    const up = { transform: 'perspective(1100px) rotateX(96deg)', filter: 'brightness(.72)' };
    Effects.animate(direction > 0 ? old : book, direction > 0 ? [flat, up] : [up, flat],
        { duration: 460, easing: direction > 0 ? 'cubic-bezier(.45,.05,.75,.6)' : 'cubic-bezier(.2,.6,.35,1)', fill: direction > 0 ? 'forwards' : 'none' });
    setTimeout(() => old.remove(), Effects.calm ? 0 : 450);
};

const setupPad = () => {
    let from = null;
    book.addEventListener('pointerdown', (event) => { from = onPhone.matches ? [event.clientX, event.clientY] : null; });
    book.addEventListener('pointerup', (event) => {
        if (!from) return;
        const dx = event.clientX - from[0];
        const dy = event.clientY - from[1];
        from = null;
        const scrolls = book.scrollHeight > book.clientHeight + 1;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) flip(dx < 0 ? 1 : -1);
        else if (!scrolls && Math.abs(dy) > 40) flip(dy < 0 ? 1 : -1);
        else if (Math.hypot(dx, dy) < 8) {
            const svg = event.target.closest('.step')?.querySelector('svg');
            if (svg) svg.replaceWith(svg.cloneNode(true));
        }
    });
    book.addEventListener('pointercancel', () => { from = null; });
    $('pad-next').addEventListener('click', () => flip(1));
    $('pad-back').addEventListener('click', () => flip(-1));
    $('pad-close').addEventListener('click', () => $('notes').close());
    onPhone.addEventListener('change', () => {
        if (!$('notes').open) return;
        if (onPhone.matches) { showSheet(); drawCoil(); }
    });
};

const openNotebook = (question) => {
    const page = Mechanisms.get(question.id);
    const words = question.chemistryNotes + (Review.active ? Review.extraNotes(question) : '');
    $('notes-content').innerHTML = words;
    $('note-words').innerHTML = words;
    sheets = [...(page ? [...page.steps.map(() => 'step'), 'summary'] : []), 'words'];
    sheet = 0;
    
    // A question without a drawing yet still has its written notes
    book.hidden = !page && !onPhone.matches;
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
        $('note-use').textContent = question.whereItMatters;
    }
    openedId = question.id;
    showBookmark();
    AudioManager.play('lift');
    $('notes').showModal();
    $('notes').scrollTop = 0;
    if (Review.active) Review.refresh();
    if (onPhone.matches) {
        showSheet();
        drawCoil();
        $('pad-next').focus({ preventScroll: true });
    } else if (page) {
        Effects.animate(document.querySelector('.page.left'), [{ transform: 'rotateY(105deg)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)' });
    }
};

/* ---------- Bookmarks ---------- */

let openedId = '';   // the question whose notes are open

const showBookmark = () => {
    const isSaved = savedIds.includes(openedId);
    $('bookmark').setAttribute('aria-pressed', isSaved);
    $('bookmark').title = isSaved ? 'Remove from your saved reactions' : 'Save this reaction';
    $('bookmark').classList.remove('told');
};

const toggleBookmark = () => {
    const isSaved = savedIds.includes(openedId);
    savedIds = isSaved ? savedIds.filter(id => id !== openedId) : [...savedIds, openedId];
    remember('saved', savedIds);
    showBookmark();
    $('bookmark').firstChild.textContent = isSaved ? 'Removed' : 'Saved';
    void $('bookmark').offsetWidth;   // restart the little note beside the ribbon
    $('bookmark').classList.add('told');
    AudioManager.play(isSaved ? 'lift' : 'snap', 2);
    if (!isSaved) Effects.animate($('bookmark'), [{ translate: '0 -46px' }, { translate: '0 7px' }, { translate: '0 0' }], { duration: 340, easing: 'ease-out' });
};

const reactionName = (question) => Mechanisms.get(question.id)?.name || question.reactionType;

const showSaved = () => {
    const questions = savedIds.map(id => QuizEngine.findQuestions({ ids: [id] })[0]).filter(Boolean);
    $('saved-empty').hidden = questions.length > 0;
    $('saved-list').replaceChildren(...questions.map(question => {
        const row = document.createElement('button');
        row.innerHTML = '<b></b><span></span>';
        row.firstChild.textContent = reactionName(question);
        row.lastChild.textContent = question.topics.map(name => TOPICS[name]).join(', ');
        row.addEventListener('click', () => openNotebook(question));
        const item = document.createElement('li');
        item.append(row);
        return item;
    }));
};

/* ---------- Screens ---------- */

const enter = (element) => {
    element.hidden = false;
    Effects.animate(element, [
        { translate: '0 90px', scale: .9, opacity: 0 }, { translate: '0 0', scale: 1, opacity: 1 }
    ], { duration: 620, easing: 'cubic-bezier(.25,1.3,.45,1)' });
};

const startQuiz = async (name = topic, id) => {
    busy = true;
    const isOld = (id) => missed[id] < today();
    try {
        if (Review.active) await startReview(choiceFor(name), id);
        // Practising mistakes: the oldest first. Otherwise a few old mistakes, then new reactions
        else await QuizEngine.startRound(choiceFor(name), name === 'mistakes' ? { solved: missedIds() }
            : { solved: solvedIds, due: missedIds().filter(isOld), recent: missedIds().filter(id => !isOld(id)) });
    } catch (error) {
        document.querySelector('#intro p').textContent = "The questions didn't load. Check your connection and reload the page.";
        $('start-slider').style.setProperty('--at', 0);
        $('intro').hidden = false;
        return;
    }
    $('intro').hidden = true;
    $('results').hidden = true;
    enter($('console'));
    await showQuestion();
};

// The round's reactions, each opening its notebook page
const showReview = () => {
    const results = Review.active ? QuizEngine.getQuestions().map(() => 'won') : QuizEngine.getResults();
    $('review').replaceChildren(...QuizEngine.getQuestions().map((question, i) => {
        const row = document.createElement('button');
        row.className = results[i];
        const text = Review.active ? Review.note(question.id) : { won: 'solved', helped: 'solved with help', missed: 'missed' }[results[i]];
        row.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${results[i] === 'missed' ? 'M7 7l10 10M17 7L7 17' : 'M5 13l5 5 9-11'}"/></svg><b></b><span>${text}</span>`;
        row.querySelector('b').textContent = reactionName(question);
        row.addEventListener('click', () => openNotebook(question));
        const item = document.createElement('li');
        item.append(row);
        return item;
    }));
};

// On phones the topics are one long row: bring the chosen one into sight
const showChosenTopic = () => {
    const chosen = document.querySelector('#topics input:checked').parentElement;
    $('topics').scrollLeft = chosen.offsetLeft - $('topics').firstElementChild.offsetLeft - 40;
};

const chooseLevel = () => {
    $('results').hidden = true;
    showChoices();
    resetSlider();
    enter($('intro'));
    showChosenTopic();
    document.querySelector('#levels input:checked').focus({ preventScroll: true });
};

// After the last new question: repeat the missed ones now, or leave them for another day
const offerSecondGo = () => {
    const repeats = QuizEngine.getRepeats();
    const one = repeats.length === 1;
    $('console').hidden = true;
    $('offer-title').textContent = one ? 'One reaction got away' : `${repeats.length} reactions got away`;
    $('offer-text').textContent = `Want a second go at ${one ? 'it' : 'them'} now? If not, ${one ? 'it' : 'they'} will come back another day.`;
    $('offer-list').replaceChildren(...repeats.map(question => {
        const item = document.createElement('li');
        item.textContent = reactionName(question);
        return item;
    }));
    enter($('offer'));
    $('offer-title').focus({ preventScroll: true });
};

const startSecondGo = () => {
    $('offer').hidden = true;
    enter($('console'));
    QuizEngine.nextQuestion();
    return showQuestion();
};

const showResults = async () => {
    const total = QuizEngine.getTotalQuestions();
    const score = Review.active ? total : QuizEngine.getScore();
    const share = score / total;
    $('console').hidden = true;
    $('offer').hidden = true;
    const dial = $('result-dial');
    const showScore = (value) => drawDial(dial, { value, total, won: Array(value).fill('won'), turn: value / total });
    showScore(0);
    dial.setAttribute('aria-label', Review.active ? `${total} checked` : `Your score: ${score} of ${total}`);
    $('result-text').textContent =
        Review.active ? `All ${total} checked. Thank you!` :
        share === 1 ? 'Every reaction worked. Perfect run!' :
        share >= .8 ? 'Excellent. Only one got away.' :
        share >= .5 ? 'Good work. Another round will sharpen it.' :
        'A tough set. Read the notes below, then try again.';
    showReview();
    const mistakes = missedIds().length;
    $('practise-btn').hidden = !mistakes;
    $('practise-btn').textContent = `Practise mistakes (${mistakes})`;
    enter($('results'));
    $('result-text').focus({ preventScroll: true });
    
    await sleep(Effects.calm ? 0 : 440);
    for (let i = 1; i <= score; i++) {
        await sleep(Effects.calm ? 0 : Math.min(260, 1300 / total));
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

let resetSlider;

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
            if (!$('intro').hidden) resetSlider();
        });
    };
    
    resetSlider = () => {
        $('intro').getAnimations().forEach(animation => animation.cancel());
        started = false;
        set(0);
    };
    
    knob.addEventListener('pointerdown', (event) => {
        grab = event.clientX;
        dragged = false;
        knob.setPointerCapture(event.pointerId);
    });
    knob.addEventListener('pointermove', (event) => {
        if (grab === null || started) return;
        if (Math.abs(event.clientX - grab) > 4) dragged = true;
        set((event.clientX - grab) / (slider.clientWidth - knob.offsetWidth - 16));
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
setupPad();
if (!document.querySelector(`#levels input[value="${level}"]`)) level = 'starter';
Electrons.initialize();
if (Review.active) {
    Review.initialize({ recall, remember, reactionName, openQuestion, getContext: getReviewContext, isChecked: (id) => solvedIds.includes(id) });
}
QuizEngine.loadBank().catch(() => {}).then(() => {
    showChoices();
    showChosenTopic();
    if (Review.active && QuizEngine.findQuestions({ ids: [Review.startAt] }).length) openQuestion(Review.startAt);
});

DragDrop.initialize({
    wells,
    canMove: () => !busy && !solved,
    onPickUp: () => AudioManager.play('lift'),
    onCapture: () => AudioManager.play('tick', 4),
    onDrop: handleDrop,
    onTap: handleTap
});

$('main-btn').addEventListener('click', () => solved ? goToNext() : checkAnswer());
$('skip-btn').addEventListener('click', Review.active ? showAnswer : skip);
$('push-btn').addEventListener('click', () => Electrons.open(QuizEngine.getCurrentQuestion().id));
$('second-btn').addEventListener('click', startSecondGo);
$('score-btn').addEventListener('click', showResults);
$('again-btn').addEventListener('click', () => startQuiz());
$('practise-btn').addEventListener('click', () => startQuiz('mistakes'));
$('level-btn').addEventListener('click', chooseLevel);
$('levels').addEventListener('change', (event) => {
    level = event.target.value;
    if (topic === 'mistakes' || topic === 'arrows') topic = 'all';
    remember('level', level);
    remember('topic', topic);
    AudioManager.play('tick', 4);
    showChoices();
});
$('topics').addEventListener('change', (event) => {
    topic = event.target.value;
    remember('topic', topic);
    AudioManager.play('tick', 4);
    const { scrollLeft } = $('topics');
    showChoices();
    $('topics').scrollLeft = scrollLeft;
    document.querySelector('#topics input:checked').focus({ preventScroll: true });
});
$('bookmark').addEventListener('click', toggleBookmark);
$('saved-btn').addEventListener('click', () => {
    if (Review.active) return Review.showQuestions();
    showSaved();
    $('saved').showModal();
});
$('saved-close').addEventListener('click', () => $('saved').close());
$('saved').addEventListener('close', showChoices);
$('notes').addEventListener('close', () => { if ($('saved').open) showSaved(); });
$('notes-btn').addEventListener('click', () => openNotebook(QuizEngine.getCurrentQuestion()));
$('notes-close').addEventListener('click', () => $('notes').close());
$('notes').addEventListener('click', (event) => { if (event.target === $('notes') && !onPhone.matches) $('notes').close(); });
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
