/**
 * Quiz Engine
 * Picks the questions of a round, checks answers, keeps the score and brings mistakes back
 */
const QuizEngine = (() => {
    const QUESTIONS_PER_SESSION = 5;
    const MISTAKES_PER_SESSION = 3;   // old mistakes in a normal round, so there is room for new reactions
    const LEVELS = ['starter', 'core', 'advanced'];
    
    let bank = null;       // every question
    let round = [];        // the questions of this round
    let queue = [];        // what is still played: indexes into round. A missed question is added again at the end
    let position = 0;      // place in the queue
    let results = [];      // per question of the round: 'won' (right first time), 'helped' (right after a mistake) or 'missed'
    let tries = 0;         // wrong answers since the current question appeared
    let once = false;      // a list: every question is asked one time only
    
    /** Load the question file, once */
    const loadBank = async () => {
        if (bank) return bank;
        const response = await fetch('data/questions.json');
        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
        bank = (await response.json()).questions;
        return bank;
    };
    
    // Fisher-Yates, in place (used for questions and for reagent cards)
    const shuffle = (list) => {
        for (let i = list.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [list[i], list[j]] = [list[j], list[i]];
        }
        return list;
    };
    
    /**
     * The questions that fit a choice
     * @param {Object} choice
     * @param {Array} [choice.ids] - exactly these questions, whatever their level
     * @param {string} [choice.topic] - this topic, from the first level up to the chosen one
     * @param {string} [choice.level] - without a topic: only this level
     */
    const findQuestions = ({ ids, topic, level } = {}) => (bank || []).filter(question =>
        ids ? ids.includes(question.id) :
        topic ? question.topics.includes(topic) && LEVELS.indexOf(question.level) <= LEVELS.indexOf(level) :
        !level || question.level === level);
    
    /**
     * Start a round
     * @param {Object} [choice] - see findQuestions
     * @param {Object} [history]
     * @param {Array} [history.solved] - ids solved before, oldest first
     * @param {Array} [history.due] - ids missed on an earlier day, oldest first. They come up first
     * @param {Array} [history.recent] - ids missed today. They wait until the new questions are used up
     */
    const startRound = async (choice, { solved = [], due = [], recent = [] } = {}) => {
        await loadBank();
        const leading = due.filter(id => findQuestions(choice).some(question => question.id === id)).slice(0, MISTAKES_PER_SESSION);
        const rank = ({ id }) =>
            leading.includes(id) ? 0 :
            recent.includes(id) || due.includes(id) ? 2 :
            solved.includes(id) ? 3 + solved.indexOf(id) : 1;
        round = shuffle(findQuestions(choice)).sort((a, b) => rank(a) - rank(b)).slice(0, QUESTIONS_PER_SESSION);
        shuffle(round);
        begin(false);
    };
    
    /** Go through all of these questions, in the order of the question file. For the review version */
    const startList = async (choice) => {
        await loadBank();
        round = findQuestions(choice);
        begin(true);
    };
    
    const begin = (isList) => {
        // Shuffle each question's cards so the answer isn't given away by position
        round.forEach(question => shuffle(question.reagents));
        queue = round.map((_, i) => i);
        once = isList;
        position = 0;
        tries = 0;
        results = [];
    };
    
    /** In a list: go straight to one question */
    const goTo = (id) => {
        position = Math.max(0, round.findIndex(question => question.id === id));
        tries = 0;
    };
    
    const getCurrentQuestion = () => round[queue[position]];
    
    /** Whether the current question is here for the second time */
    const isBack = () => position >= round.length;
    
    // Ask a missed question once more at the end of the round
    const bringBack = () => { if (!once && !isBack()) queue.push(queue[position]); };
    
    /**
     * Check two reagents, in any order
     * @returns {{correct: boolean, first: boolean, wrong: Array}} first: whether this was the first try,
     *          wrong: the ids that don't belong
     */
    const checkAnswer = (answer) => {
        const { correctReagents } = getCurrentQuestion();
        const wrong = answer.filter(id => !correctReagents.includes(id));
        const correct = wrong.length === 0 && new Set(answer).size === correctReagents.length;
        const first = tries === 0;
        if (correct) {
            results[queue[position]] = first ? 'won' : 'helped';
        } else {
            if (first) bringBack();
            tries++;
        }
        return { correct, first, wrong };
    };
    
    /** Give up on the current question for now */
    const skip = () => {
        if (tries === 0) bringBack();
        results[queue[position]] ??= 'missed';
    };
    
    /** @returns {boolean} Whether there was another question */
    const nextQuestion = () => {
        if (isLast()) return false;
        position++;
        tries = 0;
        return true;
    };
    
    /** The questions waiting for a second go, once the last new question is done. Empty at any other time */
    const getRepeats = () => position === round.length - 1 ? queue.slice(round.length).map(i => round[i]) : [];
    
    /** In the second go: which one this is, and the results of all of them so far */
    const getRepeatProgress = () => {
        const repeats = queue.slice(round.length);
        const number = position - round.length;
        return { number, total: repeats.length, results: repeats.map((i, n) => n <= number ? results[i] : undefined) };
    };
    
    const isLast = () => position >= queue.length - 1;
    
    return {
        LEVELS,
        loadBank,
        findQuestions,
        startRound,
        startList,
        goTo,
        checkAnswer,
        skip,
        nextQuestion,
        isLast,
        isBack,
        getRepeats,
        getRepeatProgress,
        getCurrentQuestion,
        getQuestions: () => round,
        getResults: () => results,
        getCurrentQuestionNumber: () => queue[position],
        getTotalQuestions: () => round.length,
        getScore: () => results.filter(result => result === 'won').length
    };
})();
