/**
 * Review version
 * The same quiz for friends who know chemistry: add ?review to the address (?review=q12 opens question 12).
 * Every question comes up in order, and a problem can be reported from any screen.
 *
 * js/feedback.js keeps the reports and sends them.
 */
const Review = (() => {
    const PROBLEMS = [
        'The answer is wrong', 'Another pair works too', 'A drawing is wrong', 'Conditions are wrong',
        'Explanation is wrong', 'Question is unclear', 'Typo or wording', 'Something else'
    ];

    const params = new URLSearchParams(location.search);
    const active = params.has('review');
    const startAt = params.get('review');

    const $ = (id) => document.getElementById(id);
    const FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4.5c4-2.5 8 2.5 12 0v9c-4 2.5-8-2.5-12 0"/></svg>';
    const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    const LIST = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>';

    let options = null;
    let about = null;      // what the open form is about
    let passing = null;    // a message on the report buttons, for a moment

    const number = (question) => question.id.replace(/^q/, '');
    const escape = (text) => text.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

    /* ---------- The report buttons ---------- */

    const share = async () => {
        if (await Feedback.shareWaiting() !== 'copied') return;
        clearTimeout(passing?.timer);
        passing = { text: 'Copied. Now paste it', timer: setTimeout(() => { passing = null; refresh(); }, 5000) };
        refresh();
    };

    const refresh = () => {
        const { question } = options.getContext();
        const mine = question ? Feedback.getFor(question.id) : [];
        const text = passing ? passing.text
            : !mine.length ? 'Report a problem'
            : mine.every(({ sent }) => sent) ? 'Sent. Add another?'
            : Feedback.isSending() ? 'Sending…'
            : 'Saved, not sent yet';
        document.querySelectorAll('.report-btn span').forEach(label => { if (label.textContent !== text) label.textContent = text; });

        const count = Feedback.isSending() ? 0 : Feedback.getWaiting().length;
        const reports = count === 1 ? '1 report' : `${count} reports`;
        $('questions-send').hidden = !count;
        $('questions-send').textContent = `Send ${reports} as a message`;
        $('saved-btn').textContent = count ? `All questions (${reports} not sent yet)` : 'All questions';
    };

    /* ---------- The report form ---------- */

    const isFilled = () => $('report-details').value.trim() || document.querySelector('#report input:checked');
    const showReady = () => { $('report-send').disabled = !isFilled(); };

    // Keep the form above the on-screen keyboard
    const fitScreen = () => {
        const screen = window.visualViewport;
        if (!screen || !$('report').open) return;
        $('report').style.top = `${screen.offsetTop}px`;
        $('report').style.height = `${screen.height}px`;
        if (document.activeElement.matches('#report textarea, #report-from')) $('report').scrollTop = $('report').scrollHeight;
    };

    const openForm = () => {
        const context = options.getContext();
        // A half-written report stays if the form was closed by accident, but not on another question
        if (about?.question !== context.question) $('report-form').reset();
        about = context;
        $('report-about').textContent = `Question ${number(context.question)}: ${options.reactionName(context.question)}`;
        $('report-from').hidden = Feedback.isTester() || Boolean(options.recall('name', ''));
        showReady();
        $('report').showModal();
        fitScreen();
    };

    const submit = (event) => {
        event.preventDefault();
        if (!isFilled()) return;
        const { question, where, onScreen, tried } = about;
        const name = (id) => question.reagents.find(reagent => reagent.id === id).name;
        const from = options.recall('name', '') || $('report-from').value.trim();
        if (from) options.remember('name', from);
        about = null;
        Feedback.add({
            item: question.id,
            title: `Question ${number(question)}: ${options.reactionName(question)}, ${question.product.name}`,
            problems: [...document.querySelectorAll('#report input:checked')].map(input => input.value).join(', '),
            details: $('report-details').value.trim(),
            reviewer: from,
            context: {
                'Where': where,
                'On screen': onScreen,
                'Tried': tried.map(({ answer, correct }) => `${answer.map(name).join(' + ')} (${correct ? 'right' : 'wrong'})`).join('; '),
                'Right answer': question.correctReagents.map(name).join(' + ')
            },
            link: `${location.origin}${location.pathname}?review=${question.id}`
        });
        $('report-form').reset();
        $('report').close();
        refresh();
        if (!Feedback.hasDatabase) share();
    };

    /* ---------- All questions ---------- */

    const note = (id) => {
        const count = Feedback.getFor(id).length;
        return count ? `${count} report${count > 1 ? 's' : ''}` : options.isChecked(id) ? 'checked' : '';
    };

    const showQuestions = () => {
        $('questions-list').innerHTML = QuizEngine.LEVELS.map(level => `<h3>${level}</h3><ul>${QuizEngine.findQuestions({ level }).map(question => `
            <li><button data-id="${question.id}"><b>${number(question)}. ${escape(options.reactionName(question))}</b>
            <span>${[escape(question.product.name), note(question.id)].filter(Boolean).join(' · ')}</span></button></li>`).join('')}</ul>`).join('');
        refresh();
        $('questions').showModal();
        const current = options.getContext().question;
        if (current) $('questions-list').querySelector(`[data-id="${current.id}"]`).scrollIntoView({ block: 'center' });
    };

    /** For the written notes: the texts a player only sees after a mistake */
    const extraNotes = (question) => {
        const wrong = question.reagents.filter(reagent => reagent.whyNot);
        return `<h3>Shown after a wrong card</h3><ul>${wrong.map(({ name, whyNot }) => `<li><strong>${escape(name)}:</strong> ${escape(whyNot)}</li>`).join('')}</ul>
            <h3>Shown after the same mistake again</h3><p>${escape(question.incorrectFeedback)}</p>`;
    };

    /* ---------- Start up ---------- */

    /**
     * @param {Object} settings
     * @param {Function} settings.recall, settings.remember - storage on this device
     * @param {Function} settings.getContext - what is on screen: { question, where, onScreen, tried }
     * @param {Function} settings.reactionName - the name of a question
     * @param {Function} settings.isChecked - whether a question id has been looked at
     * @param {Function} settings.openQuestion - go to a question id
     */
    const initialize = (settings) => {
        options = settings;

        document.documentElement.classList.add('reviewing');
        document.title = 'Review: Organic Chemistry Quiz';
        document.querySelector('h1 .small').textContent = 'Review version';
        document.querySelector('#intro p').textContent = 'Solve it or show the answer. Report anything that looks wrong.';
        $('skip-btn').textContent = 'Show answer';
        $('level-btn').textContent = 'Check more questions';
        $('level-btn').classList.add('main');
        $('again-btn').hidden = true;

        document.body.insertAdjacentHTML('beforeend', `
            <dialog id="report" aria-labelledby="report-name">
                <form id="report-form">
                    <header>
                        <div><h2 id="report-name">What's wrong?</h2><p id="report-about"></p></div>
                        <button type="button" class="round" id="report-close" aria-label="Close">${CROSS}</button>
                    </header>
                    <div class="problems" role="group" aria-labelledby="report-name">${PROBLEMS.map(problem =>
                        `<label><input type="checkbox" value="${problem}"><span>${problem}</span></label>`).join('')}</div>
                    <textarea id="report-details" rows="3" maxlength="2000" aria-label="Details, optional" placeholder="Details, if you like. The question and the cards you tried are sent along."></textarea>
                    <input id="report-from" maxlength="60" autocomplete="given-name" aria-label="Your name" placeholder="Your name (asked only once)">
                    <button class="btn main" id="report-send">Send report</button>
                </form>
            </dialog>
            <dialog id="questions" class="single" aria-labelledby="questions-name">
                <div class="paper"><h2 id="questions-name">All questions</h2><div id="questions-list"></div></div>
                <div class="bar"><button class="btn" id="questions-send" hidden></button><button class="btn main" id="questions-close">Close</button></div>
            </dialog>`);

        const button = (place, where) => place.insertAdjacentHTML(where, `<button type="button" class="btn report-btn">${FLAG}<span role="status">Report a problem</span></button>`);
        button($('notes-btn'), 'afterend');
        button(document.querySelector('#notes .pager'), 'afterend');
        button($('push'), 'beforeend');
        document.querySelectorAll('.report-btn').forEach(element => element.addEventListener('click', openForm));

        document.querySelector('.switches').insertAdjacentHTML('afterbegin', `<button id="questions-btn" class="round" title="All questions">${LIST}</button>`);
        $('questions-btn').addEventListener('click', showQuestions);
        $('questions-close').addEventListener('click', () => $('questions').close());
        $('questions-send').addEventListener('click', share);
        $('questions-list').addEventListener('click', (event) => {
            const row = event.target.closest('button');
            if (!row) return;
            $('questions').close();
            options.openQuestion(row.dataset.id);
        });

        $('report-form').addEventListener('submit', submit);
        $('report-form').addEventListener('input', showReady);
        $('report-close').addEventListener('click', () => $('report').close());
        $('report').addEventListener('click', (event) => { if (event.target === $('report')) $('report').close(); });
        window.visualViewport?.addEventListener('resize', fitScreen);
        window.visualViewport?.addEventListener('scroll', fitScreen);

        Feedback.initialize(refresh);
    };

    return { active, startAt, initialize, refresh, showQuestions, extraNotes, note };
})();
