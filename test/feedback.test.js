/**
 * Tests for js/feedback.js: feedback must not get lost.
 * Run with: npm test
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'js/feedback.js'), 'utf8')
    .replace(/DATABASE = '[^']*'/, "DATABASE = 'https://database.test'").replace(/KEY = '[^']*'/, "KEY = 'key'");

// Open the page: the same storage each time, and a database that gives this answer
const openPage = (storage, answer, { search = '', code = '' } = {}) => {
    const received = [];
    const events = {};
    const context = vm.createContext({
        AbortSignal, clearTimeout, URLSearchParams,
        location: { search },
        console: { warn() {} },
        setTimeout: (fn) => { events.later = fn; return 1; },
        localStorage: { getItem: key => storage[key] ?? null, setItem: (key, value) => { storage[key] = value; } },
        addEventListener: (name, fn) => { events[name] = fn; },
        document: { addEventListener() {} },
        navigator: {},
        fetch: async (url, { body }) => {
            const status = answer();
            if (!status) throw new TypeError('Failed to fetch');
            received.push(JSON.parse(body));
            return { ok: status < 300, status, json: async () => ({ code }) };
        }
    });
    vm.runInContext(`${source}\nglobalThis.feedback = Feedback;`, context);
    context.feedback.initialize(() => {});
    return { feedback: context.feedback, received, events };
};
const settle = () => new Promise(resolve => setImmediate(resolve));
const report = { item: 'q1', title: 'Question 1', problems: 'Typo', details: '', reviewer: 'Dana', context: {}, link: '' };

test('feedback is sent once', async () => {
    const storage = {};
    const page = openPage(storage, () => 201);
    page.feedback.add(report);
    await settle();
    assert.strictEqual(page.received.length, 1);
    assert.strictEqual(page.feedback.getWaiting().length, 0);
    
    const next = openPage(storage, () => 201);
    await settle();
    assert.strictEqual(next.received.length, 0);
    assert.strictEqual(next.feedback.getFor('q1').length, 1);
});

test('what could not be sent is sent on the next visit', async () => {
    for (const failure of [0, 500, 540]) {   // no connection, an error, a paused project
        const storage = {};
        const page = openPage(storage, () => failure);
        page.feedback.add(report);
        page.feedback.add({ ...report, item: 'q2' });
        await settle();
        assert.strictEqual(page.feedback.getWaiting().length, 2);
        assert.strictEqual(page.feedback.isSending(), false);
        
        const next = openPage(storage, () => 201);
        await settle();
        assert.deepStrictEqual(next.received.map(row => row.item), ['q1', 'q2']);
        assert.strictEqual(next.feedback.getWaiting().length, 0);
    }
});

test('it is tried again by itself, and when the connection returns', async () => {
    for (const event of ['later', 'online']) {
        let status = 0;
        const page = openPage({}, () => status);
        page.feedback.add(report);
        await settle();
        status = 201;
        page.events[event]();
        await settle();
        assert.strictEqual(page.feedback.getWaiting().length, 0, event);
    }
});

test('feedback that is in the database already counts as sent', async () => {
    const page = openPage({}, () => 409, { code: '23505' });
    page.feedback.add(report);
    await settle();
    assert.strictEqual(page.feedback.getWaiting().length, 0);
    
    // Any other conflict is a real failure
    const other = openPage({}, () => 409, { code: '23503' });
    other.feedback.add(report);
    await settle();
    assert.strictEqual(other.feedback.getWaiting().length, 1);
});

test('a personal link signs the feedback, also on later visits without it', async () => {
    const storage = {};
    openPage(storage, () => 201, { search: '?review&from=Dana-7k2x' });
    const page = openPage(storage, () => 201, { search: '?review' });
    page.feedback.add(report);
    await settle();
    assert.strictEqual(page.received[0].tester, 'dana-7k2x');
    
    const odd = openPage({}, () => 201, { search: '?from=<script>' });
    odd.feedback.add(report);
    await settle();
    assert.strictEqual(odd.received[0].tester, null);
});
