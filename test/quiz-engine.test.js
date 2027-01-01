/**
 * Tests for the real js/quiz-engine.js and the question bank.
 * Run with: npm test   (Node 18 or newer, nothing to install)
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { checkQuestions } = require('../scripts/check-questions.js');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const engineSource = read('js/quiz-engine.js');
const bank = JSON.parse(read('data/questions.json'));

// Start a fresh engine with the given questions
const startEngine = async (questions, choice, history) => {
    const context = vm.createContext({
        console,
        fetch: async () => ({ ok: true, json: async () => structuredClone({ questions }) })
    });
    vm.runInContext(`${engineSource}\nglobalThis.engine = QuizEngine;`, context);
    await context.engine.startRound(choice, history);
    return context.engine;
};

test('a session has 5 questions, or all of them if there are fewer', async () => {
    assert.strictEqual((await startEngine(bank.questions)).getTotalQuestions(), 5);
    assert.strictEqual((await startEngine(bank.questions.slice(0, 3))).getTotalQuestions(), 3);
});

test('a round only has questions of the chosen level', async () => {
    for (const level of ['starter', 'core', 'advanced']) {
        assert.strictEqual(bank.questions.filter(question => question.level === level).length, 20, level);
        const round = (await startEngine(bank.questions, { level })).getQuestions();
        assert.ok(round.length === 5 && round.every(question => question.level === level), level);
    }
});

const roundIds = async (choice, history) =>
    Array.from((await startEngine(bank.questions, choice, history)).getQuestions(), question => question.id).sort();

test('unsolved questions come first, then the ones solved longest ago', async () => {
    const ids = bank.questions.filter(question => question.level === 'core').map(question => question.id);
    assert.deepStrictEqual(await roundIds({ level: 'core' }, { solved: ids.slice(5) }), ids.slice(0, 5).sort());
    assert.deepStrictEqual(await roundIds({ level: 'core' }, { solved: ids }), ids.slice(0, 5).sort());
});

test('old mistakes lead a round, at most three, and only if they fit the choice', async () => {
    const core = bank.questions.filter(question => question.level === 'core').map(question => question.id);
    const round = await roundIds({ level: 'core' }, { due: ['q1', ...core.slice(0, 4)] });
    assert.ok(core.slice(0, 3).every(id => round.includes(id)));
    assert.ok(!round.includes(core[3]) && !round.includes('q1'));
});

test("today's mistakes wait until the new questions are used up", async () => {
    const core = bank.questions.filter(question => question.level === 'core').map(question => question.id);
    const recent = core.slice(0, 4);
    for (let i = 0; i < 20; i++) assert.ok((await roundIds({ level: 'core' }, { recent })).every(id => !recent.includes(id)));
});

test('a topic mixes the levels up to the chosen one', async () => {
    const engine = await startEngine(bank.questions);
    const found = engine.findQuestions({ topic: 'carbonyls', level: 'core' });
    assert.ok(found.length > 5 && found.every(({ topics, level }) => topics.includes('carbonyls') && level !== 'advanced'));
    assert.ok(found.some(({ level }) => level === 'starter'));
    assert.deepStrictEqual(await roundIds({ ids: ['q3', 'q60'] }), ['q3', 'q60']);
});

test('a mistake comes back once, and getting it right then counts', async () => {
    const [a, b] = bank.questions;
    const engine = await startEngine([a, b]);
    const answer = () => engine.checkAnswer(engine.getCurrentQuestion().correctReagents);
    const wrongCard = () => engine.getCurrentQuestion().reagents.find(({ id }) => !engine.getCurrentQuestion().correctReagents.includes(id)).id;
    const missedId = engine.getCurrentQuestion().id;
    
    const card = wrongCard();
    const wrong = engine.checkAnswer([engine.getCurrentQuestion().correctReagents[0], card]);
    assert.ok(!wrong.correct && wrong.first);
    assert.deepStrictEqual(Array.from(wrong.wrong), [card]);
    engine.checkAnswer([engine.getCurrentQuestion().correctReagents[0], card]);
    assert.ok(answer().correct);
    assert.deepStrictEqual([engine.getScore(), engine.getResults()[0]], [0, 'helped']);
    
    assert.ok(engine.nextQuestion());
    assert.ok(answer().first && !engine.isLast() && !engine.isBack());
    assert.deepStrictEqual(Array.from(engine.getRepeats(), question => question.id), [missedId]);
    assert.ok(engine.nextQuestion());
    assert.ok(engine.isBack() && engine.isLast());
    assert.strictEqual(engine.getRepeats().length, 0);
    assert.strictEqual(engine.getRepeatProgress().total, 1);
    assert.strictEqual(engine.getCurrentQuestion().id, missedId);
    assert.ok(answer().correct);
    assert.strictEqual(engine.getScore(), 2);
    assert.ok(!engine.nextQuestion());
});

test('a skipped question comes back once, then counts as missed', async () => {
    const engine = await startEngine([bank.questions[0]]);
    engine.skip();
    assert.ok(engine.nextQuestion() && engine.isBack());
    engine.skip();
    assert.ok(!engine.nextQuestion());
    assert.deepStrictEqual(Array.from(engine.getResults()), ['missed']);
});

test('different questions come up', async () => {
    const seen = new Set();
    for (let i = 0; i < 50; i++) seen.add((await startEngine(bank.questions)).getCurrentQuestion().id);
    assert.ok(seen.size > 1);
});

test('reagent cards are shuffled', async () => {
    const question = bank.questions[0];
    const firstCards = new Set();
    for (let i = 0; i < 100; i++) {
        const { reagents } = (await startEngine([question])).getCurrentQuestion();
        assert.strictEqual(reagents.length, question.reagents.length);
        firstCards.add(reagents[0].id);
    }
    assert.ok(firstCards.size > 1);
});

test('the answer is accepted in any order', async () => {
    for (const question of bank.questions) {
        const engine = await startEngine([question]);
        assert.strictEqual(engine.checkAnswer([...question.correctReagents].reverse()).correct, true, question.id);
        assert.strictEqual(engine.getScore(), 1);
    }
});

test('every other pair is rejected and does not score', async () => {
    for (const question of bank.questions) {
        const engine = await startEngine([question]);
        const key = (pair) => [...pair].sort().join('+');
        const ids = question.reagents.map(reagent => reagent.id);
        for (const a of ids) {
            for (const b of ids.filter(id => id !== a)) {
                if (key([a, b]) !== key(question.correctReagents)) assert.strictEqual(engine.checkAnswer([a, b]).correct, false);
            }
        }
        assert.strictEqual(engine.getScore(), 0);
    }
});

test('the question bank has no mistakes the checker can find', () => {
    assert.deepStrictEqual(checkQuestions(bank), []);
});

test('the checker catches a missing image and an unknown reagent', () => {
    const broken = structuredClone(bank.questions[0]);
    broken.product.imagePath = 'assets/molecules/no-such-file.svg';
    broken.correctReagents[0] = 'no-such-reagent';
    const errors = checkQuestions({ questions: [broken] }).join('\n');
    assert.match(errors, /image not found/);
    assert.match(errors, /not a card/);
});

test('every question has a notebook page whose drawings work', () => {
    const context = vm.createContext({});
    vm.runInContext(`${read('js/mechanisms.js')}\nglobalThis.mechanisms = Mechanisms;`, context);
    bank.questions.forEach(({ id }) => {
        const page = context.mechanisms.get(id);
        assert.ok(page && page.name && page.type && page.gives && page.tip, `${id} has no complete notebook page`);
        assert.ok(page.steps.length > 0, `${id} has no steps`);
        page.steps.forEach(step => {
            const drawing = context.mechanisms.draw(step);
            assert.ok(drawing && !/NaN|undefined/.test(drawing), `${id}: "${step.title}" does not draw`);
        });
    });
});

test('push the electrons: a hint for every arrow, and equal arrows count as equal', () => {
    const context = vm.createContext({});
    vm.runInContext(`${read('js/mechanisms.js')}\n${read('js/electrons.js')}\nglobalThis.mechanisms = Mechanisms; globalThis.electrons = Electrons;`, context);
    const { mechanisms, electrons } = context;
    electrons.ids.forEach(id => {
        const steps = mechanisms.get(id).steps.filter(step => step.arrows && step.arrows.length);
        assert.strictEqual(electrons.hints[id].length, steps.length, id);
        steps.forEach((step, i) => {
            assert.strictEqual(electrons.hints[id][i].length, step.arrows.length, `${id} step ${i + 1}`);
            assert.strictEqual(new Set(step.arrows.map(electrons.meaning)).size, step.arrows.length, `${id} step ${i + 1}: two arrows mean the same`);
        });
    });
    assert.strictEqual(electrons.meaning('o:0>o-c@16'), electrons.meaning('o:90>c'));
    assert.strictEqual(electrons.meaning('c1-h>c1-c2@30'), electrons.meaning('h-c1>c2'));
    assert.notStrictEqual(electrons.meaning('c-br>br@-34'), electrons.meaning('c-br>c'));
});

test('a list has every question that fits, in order, and never repeats one', async () => {
    const engine = await startEngine(bank.questions, { level: 'core' });
    await engine.startList({ level: 'core' });
    const ids = bank.questions.filter(question => question.level === 'core').map(question => question.id);
    assert.deepStrictEqual(Array.from(engine.getQuestions(), question => question.id), ids);
    
    engine.goTo(ids[7]);
    assert.strictEqual(engine.getCurrentQuestion().id, ids[7]);
    engine.goTo(ids[19]);
    const { reagents, correctReagents } = engine.getCurrentQuestion();
    engine.checkAnswer(reagents.map(({ id }) => id).filter(id => !correctReagents.includes(id)).slice(0, 2));
    assert.strictEqual(engine.getRepeats().length, 0);
    assert.ok(engine.isLast());
});
