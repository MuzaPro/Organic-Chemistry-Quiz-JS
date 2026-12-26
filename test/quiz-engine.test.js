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
const startEngine = async (questions, ...options) => {
    const context = vm.createContext({
        console,
        fetch: async () => ({ ok: true, json: async () => structuredClone({ questions }) })
    });
    vm.runInContext(`${engineSource}\nglobalThis.engine = QuizEngine;`, context);
    await context.engine.loadQuestions(...options);
    return context.engine;
};

test('a session has 5 questions, or all of them if there are fewer', async () => {
    assert.strictEqual((await startEngine(bank.questions)).getTotalQuestions(), 5);
    assert.strictEqual((await startEngine(bank.questions.slice(0, 3))).getTotalQuestions(), 3);
});

test('a round only has questions of the chosen level', async () => {
    for (const level of ['starter', 'core', 'advanced']) {
        assert.strictEqual(bank.questions.filter(question => question.level === level).length, 20, level);
        const round = (await startEngine(bank.questions, level)).getQuestions();
        assert.ok(round.length === 5 && round.every(question => question.level === level), level);
    }
});

test('unsolved questions come first, then the ones solved longest ago', async () => {
    const ids = bank.questions.filter(question => question.level === 'core').map(question => question.id);
    const round = async (solved) => Array.from((await startEngine(bank.questions, 'core', solved)).getQuestions(), question => question.id).sort();
    assert.deepStrictEqual(await round(ids.slice(5)), ids.slice(0, 5).sort());
    assert.deepStrictEqual(await round(ids), ids.slice(0, 5).sort());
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
        assert.strictEqual(engine.checkAnswer([...question.correctReagents].reverse()), true, question.id);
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
                if (key([a, b]) !== key(question.correctReagents)) assert.strictEqual(engine.checkAnswer([a, b]), false);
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
