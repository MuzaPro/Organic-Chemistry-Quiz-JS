/**
 * Quiz Engine
 * Handles loading questions, checking answers, and tracking progress
 */

const QuizEngine = (() => {
    // Private variables
    let questions = [];
    let currentQuestionIndex = 0;
    let score = 0;
    
    /**
     * Number of questions to display per quiz session
     * @constant {number}
     */
    const QUESTIONS_PER_SESSION = 5;
    
    /**
     * Load a round of questions from the JSON file
     * @param {string} [level] - Only use questions of this level
     * @param {Array} [solved] - Ids solved before, oldest first. Unsolved questions come up first, then the oldest.
     * @returns {Promise} A promise that resolves when questions are loaded
     */
    const loadQuestions = async (level, solved = []) => {
        try {
            const response = await fetch('data/questions.json');
            
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }
            
            let data = await response.json();
            let allQuestions = level ? data.questions.filter(question => question.level === level) : data.questions;
            
            // Shuffle all questions first
            shuffleQuestions(allQuestions);
            allQuestions.sort((a, b) => solved.indexOf(a.id) - solved.indexOf(b.id));
            
            // Limit to QUESTIONS_PER_SESSION (or use all if fewer are available)
            if (allQuestions.length > QUESTIONS_PER_SESSION) {
                allQuestions = allQuestions.slice(0, QUESTIONS_PER_SESSION);
            }
            
            shuffleQuestions(allQuestions);
            
            // Shuffle each question's cards so the answer isn't given away by position
            allQuestions.forEach(question => shuffleQuestions(question.reagents));
            
            questions = allQuestions; // Update the questions array
            currentQuestionIndex = 0;
            score = 0;
            
            return true;
        } catch (error) {
            console.error('Error loading questions:', error);
            throw error;
        }
    };
    
    /**
     * Shuffle an array in place (used for questions and for reagent cards)
     */
    const shuffleQuestions = (questionsArray) => {
        // Fisher-Yates shuffle algorithm
        for (let i = questionsArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [questionsArray[i], questionsArray[j]] = [questionsArray[j], questionsArray[i]];
        }
    };
    
    /**
     * Make a question the current one
     * @param {number} index - The index of the question
     * @returns {boolean} Whether that question exists
     */
    const loadQuestion = (index) => {
        if (index < 0 || index >= questions.length) return false;
        currentQuestionIndex = index;
        return true;
    };
    
    /**
     * Compare two sets of reagent IDs, ignoring order
     */
    const isSameAnswer = (a, b) =>
        JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
    
    /**
     * Check if the provided answer is correct
     * @param {Array} userAnswer - Array of reagent IDs
     * @returns {boolean} Whether the answer is correct
     */
    const checkAnswer = (userAnswer) => {
        const isCorrect = isSameAnswer(userAnswer, questions[currentQuestionIndex].correctReagents);
        
        // Update score if correct
        if (isCorrect) {
            score++;
        }
        
        return isCorrect;
    };
    
    /**
     * Move to the next question
     * @returns {boolean} Whether there was a next question to load
     */
    const nextQuestion = () => {
        if (currentQuestionIndex < questions.length - 1) {
            return loadQuestion(currentQuestionIndex + 1);
        }
        return false; // No more questions
    };
    
    /**
     * Get the current question data
     * @returns {Object} The current question object
     */
    const getCurrentQuestion = () => {
        return questions[currentQuestionIndex];
    };
    
    /**
     * Get all questions of this round
     * @returns {Array} The question objects
     */
    const getQuestions = () => {
        return questions;
    };
    
    /**
     * Get the index of the current question (starts at 0)
     * @returns {number} The index
     */
    const getCurrentQuestionNumber = () => {
        return currentQuestionIndex;
    };
    
    /**
     * Get the total number of questions
     * @returns {number} The total number of questions
     */
    const getTotalQuestions = () => {
        return questions.length;
    };
    
    /**
     * Get the current score
     * @returns {number} The current score
     */
    const getScore = () => {
        return score;
    };
    
    // Public API
    return {
        loadQuestions,
        loadQuestion,
        checkAnswer,
        nextQuestion,
        getCurrentQuestion,
        getQuestions,
        getCurrentQuestionNumber,
        getTotalQuestions,
        getScore
    };
})();
