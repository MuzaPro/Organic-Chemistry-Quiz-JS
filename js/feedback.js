/**
 * Feedback
 * Sends feedback to one Supabase database that several projects can share (scripts/feedback-database.sql).
 * Nothing in this file is about chemistry: copy it to another project and change PROJECT.
 *
 * Feedback is kept in the browser first and only counts as sent once the database has confirmed it.
 * Until then it is tried again: after a while, when the connection returns, and on the next visit.
 * Without a database, or when it can't be reached, it can go out as a normal message instead.
 *
 * A personal link (?from=code) says which tester it is. The code is remembered, so projects under the
 * same address share it. There is nothing to log in to, and a code only signs feedback: it opens nothing.
 */
const Feedback = (() => {
    const PROJECT = 'organic-chemistry-quiz';
    // From the Supabase dashboard, under Connect. The publishable key is made to be public: all it can do is add feedback
    const DATABASE = 'https://tcjpcgupfcfjeepksooa.supabase.co';
    const KEY = 'sb_publishable_9F0rxJnSwqOv4AtCM8MiPA_MMD0qsWz';
    
    const STORE = `feedback-${PROJECT}`;
    const TESTER = 'feedback-tester';
    const LONGEST_WAIT = 20000;   // milliseconds for one message to arrive
    const TRY_AGAIN = 30000;      // milliseconds after a failure
    
    const hasDatabase = Boolean(DATABASE && KEY);
    let tester = null;         // the code from a personal link
    let list = [];             // all feedback given on this device: { row, sent }
    let sending = false;
    let timer = 0;
    let onChange = () => {};
    
    const save = () => {
        try { localStorage.setItem(STORE, JSON.stringify(list)); } catch { /* private window: it still sends, if the page stays open */ }
    };
    const getWaiting = () => list.filter(entry => !entry.sent);
    
    const post = async (row) => {
        const response = await fetch(`${DATABASE}/rest/v1/feedback`, {
            method: 'POST',
            headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
            body: JSON.stringify(row),
            keepalive: true,   // finishes even if the page is closed
            signal: AbortSignal.timeout?.(LONGEST_WAIT)
        });
        if (response.ok) return;
        // 23505: it is already there, but the answer got lost the first time
        const { code, message } = await response.json().catch(() => ({}));
        if (code !== '23505') throw new Error(`Status ${response.status} ${message || ''}`);
    };
    
    /** Send everything that is waiting, one by one */
    const sendWaiting = async () => {
        if (!hasDatabase || sending || !getWaiting().length) return;
        clearTimeout(timer);
        sending = true;
        onChange();
        const tried = new Set();
        // Looked up again each time, because more can be added meanwhile
        for (let entry; (entry = getWaiting().find(one => !tried.has(one)));) {
            tried.add(entry);
            try {
                await post(entry.row);
                entry.sent = true;
                save();
            } catch (error) {
                console.warn('Feedback not sent yet:', error.message);
            }
        }
        sending = false;
        if (getWaiting().length) timer = setTimeout(sendWaiting, TRY_AGAIN);
        onChange();
    };
    
    /**
     * @param {Object} row
     * @param {string} row.item - what it is about, such as a question id
     * @param {string} row.title - the same, for people
     * @param {string} row.problems - what is wrong, in a few words
     * @param {string} row.details - in the reviewer's own words
     * @param {string} row.reviewer - a name
     * @param {Object} row.context - anything else that helps
     * @param {string} row.link - where to see it
     */
    const add = (row) => {
        const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
        list.push({ row: { id, project: PROJECT, tester, written_at: new Date().toISOString(), ...row }, sent: false });
        save();
        sendWaiting();
    };
    
    const asMessage = ({ title, problems, details, context, tester, reviewer, link }) => [
        title, problems, details, ...Object.entries(context).filter(([, text]) => text).map(([name, text]) => `${name}: ${text}`), (reviewer || tester) && `From: ${reviewer || tester}`, link
    ].filter(Boolean).join('\n');
    
    /**
     * Send what is waiting as a normal message, through the share menu of the phone
     * @returns {string} 'shared', 'copied' (no share menu here) or '' if it was called off
     */
    const shareWaiting = async () => {
        const entries = getWaiting();
        const text = entries.map(({ row }) => asMessage(row)).join('\n\n');
        try {
            if (navigator.share) await navigator.share({ text });
            else await navigator.clipboard.writeText(text);
        } catch {
            return '';
        }
        // With a database they stay in line for it as well: nobody knows whether the message was really sent
        if (!hasDatabase) entries.forEach(entry => { entry.sent = true; });
        save();
        onChange();
        return navigator.share ? 'shared' : 'copied';
    };
    
    /** @param {Function} changed - called when something was sent, or couldn't be */
    const initialize = (changed) => {
        onChange = changed;
        const code = new URLSearchParams(location.search).get('from')?.toLowerCase();
        tester = /^[a-z0-9-]{4,40}$/.test(code) ? code : null;
        try {
            if (tester) localStorage.setItem(TESTER, tester);
            else tester = localStorage.getItem(TESTER);
            list = JSON.parse(localStorage.getItem(STORE)) || [];
        } catch { /* private window */ }
        addEventListener('online', sendWaiting);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) sendWaiting(); });
        sendWaiting();
    };
    
    return {
        initialize, add, shareWaiting, hasDatabase,
        getWaiting,
        getFor: (item) => list.filter(({ row }) => row.item === item),
        isSending: () => sending,
        isTester: () => Boolean(tester)
    };
})();
