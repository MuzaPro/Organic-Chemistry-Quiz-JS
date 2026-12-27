/**
 * Checks the question bank for mistakes the quiz would only show at play time.
 * Run with: npm run check   (or: node scripts/check-questions.js [file.json])
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const TEXT_FIELDS = ['id', 'questionText', 'reactionType', 'correctFeedback', 'incorrectFeedback', 'whereItMatters', 'chemistryNotes'];
const LEVELS = ['starter', 'core', 'advanced'];
const TOPICS = ['substitution', 'alkenes', 'carbonyls', 'aromatics', 'nitrogen', 'redox', 'medicine'];
const LONGEST_WHY_NOT = 95; // two of them have to fit on a phone
const REAGENTS_PER_ANSWER = 2; // the quiz has two drop zones

// Exact-case check: Windows ignores case in file names, the live site does not
const fileExists = (relativePath) => {
    const full = path.join(ROOT, relativePath);
    return fs.existsSync(full) && fs.readdirSync(path.dirname(full)).includes(path.basename(full));
};

const checkMolecule = (molecule, label) => {
    const errors = [];
    if (!molecule || !molecule.name) return [`${label}: no name`];
    if (!molecule.imagePath && !molecule.textRepresentation) {
        errors.push(`${label}: needs an imagePath or a textRepresentation`);
    }
    if (molecule.imagePath && !fileExists(molecule.imagePath)) {
        errors.push(`${label}: image not found: ${molecule.imagePath}`);
    }
    return errors;
};

const checkQuestions = (data) => {
    if (!data || !Array.isArray(data.questions)) return ['The file needs a "questions" list at the top level'];
    
    const errors = [];
    const seenIds = new Set();
    
    data.questions.forEach((question, index) => {
        const name = question.id || `question number ${index + 1}`;
        const report = (message) => errors.push(`${name}: ${message}`);
        
        TEXT_FIELDS.filter(field => !question[field]).forEach(field => report(`missing ${field}`));
        if (!LEVELS.includes(question.level)) report(`level must be one of: ${LEVELS.join(', ')}`);
        const topics = question.topics || [];
        if (!topics.length || topics.some(topic => !TOPICS.includes(topic))) report(`topics must be one or more of: ${TOPICS.join(', ')}`);
        if (seenIds.has(question.id)) report('id is used twice');
        seenIds.add(question.id);
        
        const conditions = question.conditions;
        if (!Array.isArray(conditions) || conditions.length !== 2 || conditions.some(text => typeof text !== 'string')) {
            report('conditions must be two texts: above and below the arrow (either can be empty)');
        } else if (!conditions.some(Boolean)) report('conditions: say something above or below the arrow');
        
        const reagents = question.reagents || [];
        const reagentIds = reagents.map(reagent => reagent.id);
        if (new Set(reagentIds).size !== reagentIds.length) report('the same reagent id appears twice');
        
        checkMolecule(question.product, 'product').forEach(report);
        reagents.forEach(reagent => checkMolecule(reagent, `reagent ${reagent.id}`).forEach(report));
        
        const answer = question.correctReagents || [];
        if (new Set(answer).size !== REAGENTS_PER_ANSWER) report(`the answer needs ${REAGENTS_PER_ANSWER} different reagents`);
        answer.filter(id => !reagentIds.includes(id)).forEach(id => report(`the answer uses "${id}", which is not a card`));
        reagents.forEach(({ id, whyNot }) => {
            if (answer.includes(id)) {
                if (whyNot) report(`${id} is a right answer, so it can't have a whyNot`);
            } else if (!whyNot) report(`${id}: missing whyNot (why is this card wrong?)`);
            else if (whyNot.length > LONGEST_WHY_NOT) report(`${id}: whyNot is longer than ${LONGEST_WHY_NOT} characters`);
        });
        if (question.alternativeAnswers) report('only one right answer is allowed: swap the card that causes a second one');
    });
    
    return errors;
};

module.exports = { checkQuestions };

if (require.main === module) {
    const file = process.argv[2] || path.join(ROOT, 'data', 'questions.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const errors = checkQuestions(data);
    errors.forEach(error => console.error(`- ${error}`));
    console.log(errors.length ? `${errors.length} problem(s) found` : `${data.questions.length} questions OK`);
    process.exitCode = errors.length ? 1 : 0;
}
