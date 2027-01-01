# Organic Chemistry Quiz Game

[![Organic Chemistry Quiz: acetone and benzaldehyde snap into place and light up the product](assets/images/cover.jpg)](https://muzapro.github.io/Organic-Chemistry-Quiz-JS/)

**[Play it here](https://muzapro.github.io/Organic-Chemistry-Quiz-JS/)**

An interactive educational web application designed to help students learn organic chemistry reactions through drag-and-drop quizzes.


## Features

- **Interactive Drag-and-Drop Interface**: Easily move reagents to complete reaction mechanisms
- **60 Reactions in Three Levels**:
  - Starter (first course, pre-med): substitution, elimination, additions to alkenes, acids and bases, esters, aspirin
  - Core (second course, medicine, pharmacy): carbonyl chemistry, aromatic substitution, oxidation and reduction, sugars, disulfides, paracetamol
  - Advanced (chemistry majors and grads): name reactions, palladium coupling, click chemistry, heterocycles, how penicillin works
- **Lab Notebook**: Hand-drawn mechanisms with electron-pushing arrows, written notes, and where the reaction matters in medicine, biology or industry
- **Round Review**: Every round ends with its five reactions, each one opening its notebook page
- **Progress Tracking**: See how much of each level you have solved. Unsolved reactions come up first
- **Reasons, not just "wrong"**: Every wrong card explains why it doesn't fit, and a right one stays in its slot
- **Mistakes come back**: A missed or skipped reaction can be repeated at the end of the round, and returns on another day, until it is right first time
- **Topics**: Play one topic, from Starter up to the chosen level, or only your own mistakes
- **Push the electrons**: On five reactions (q1, q3, q6, q21, q60) the player draws the curved arrows
- **Saved reactions**: Tap the ribbon in the lab notes to keep a reaction in a notebook of your own
- **Mobile-Friendly Design**: Learn on any device with touch support
- **Audio Feedback**: Sound effects enhance the learning experience

## Demo

Try the live demo: [https://muzapro.github.io/Organic-Chemistry-Quiz-JS/](https://muzapro.github.io/Organic-Chemistry-Quiz-JS/)

## Installation

1. Clone the repository:
   ```
   git clone https://github.com/your-username/Organic-Chemistry-Quiz-JS.git
   ```

2. Navigate to the project directory:
   ```
   cd Organic-Chemistry-Quiz-JS
   ```

3. Open the project in VS Code or your preferred editor

4. Launch with a local server:
   - With Node.js: `npm start`, then open http://localhost:8766
   - Using VS Code Live Server extension
   - Or with Python: `python -m http.server`
   - Or with Node.js: `npx serve`

## Project Structure

```
organic-chemistry-quiz/
│
├── index.html              # Main HTML file
├── css/
│   └── styles.css          # Main stylesheet
│
├── js/
│   ├── app.js              # Main application logic
│   ├── quiz-engine.js      # Quiz functionality
│   ├── mechanisms.js       # Notebook drawings, one page per question
│   ├── drag-drop.js        # Dragging and magnetic slots
│   ├── effects.js          # Honeycomb wall, light and bursts
│   ├── theme-manager.js    # Light and dark mode
│   ├── review.js           # Review version, for friends who check the chemistry
│   ├── feedback.js         # Sends their reports to a database
│   └── audio.js            # Sound effects
│
├── data/
│   └── questions.json      # Question database
│
├── assets/
│   ├── images/             # Icons, backgrounds, etc
│   ├── molecules/          # SVG files for molecule structures
│   └── sound/              # Sound effects
│
└── README.md               # Project documentation
```

## Adding New Questions

To add new questions to the quiz, edit the `data/questions.json` file:

1. Each question requires:
   - Unique `id`
   - Level: `starter`, `core` or `advanced`
   - Question text
   - Product information (what is being synthesized)
   - List of available reagents
   - Correct reagent combination
   - Reaction type
   - Feedback messages
   - Where the reaction matters in real life
   - Chemistry notes

2. Example question format:
   ```json
   {
     "id": "q6",
     "level": "core",
     "topics": ["carbonyls"],
     "questionText": "Complete this reaction to form...",
     "product": {
       "name": "Product Name",
       "formula": "Chemical Formula",
       "imagePath": "assets/molecules/product-name.svg",
       "textRepresentation": "Text Representation"
     },
     "reagents": [
       // List of reagent objects
     ],
     "conditions": ["above the arrow", "below the arrow"],
     "correctReagents": ["reagent-id-1", "reagent-id-2"],
     "reactionType": "Reaction Type",
     "correctFeedback": "Correct answer feedback",
     "incorrectFeedback": "Incorrect answer feedback",
     "whereItMatters": "One sentence from medicine, biology or industry",
     "chemistryNotes": "Detailed notes about the reaction"
   }
   ```

3. Make sure only one pair of cards is right. See `data/question-authoring-guide.md`.

4. Draw its notebook page in `js/mechanisms.js`, under the same id. The top of that file explains the format.

5. Check your work (needs Node.js, nothing to install):
   ```
   npm run check
   npm test
   ```

## Adding New Molecule SVGs

1. Create SVG files for new molecules
2. Place them in the `assets/molecules/` directory
3. Reference them in the `questions.json` file

## Mobile Support

The application supports touch interactions on mobile devices:
- Drag molecules with touch gestures
- Tap to place or remove molecules
- On vertical phones the quiz fits one screen, and the lab notes become a pad with a coil on top: swipe to flip the pages
- Optimized for both portrait and landscape orientations

## Customization

- **Styling**: Edit `css/styles.css` to customize colors, fonts, and layout
- **Behavior**: Modify the JavaScript files to change quiz functionality
- **Questions**: Update `data/questions.json` to add or modify questions
- **Sounds**: Replace audio files in `assets/sound/` directory

## Technologies Used

- HTML5
- CSS3 
- JavaScript (ES6+)
- Pointer Events
- Canvas and SVG
- Web Audio API

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
- Mobile browsers (iOS Safari, Android Chrome)

## Review Version

**[Review the questions](https://muzapro.github.io/Organic-Chemistry-Quiz-JS/?review)**: the same game with `?review` in the address, for people who know chemistry.

- Every question of a level comes up in order, and "Show answer" skips the guessing
- "Report a problem" is on every screen: tap what is wrong, add a few words if needed, send
- A report says by itself which question it is about, which cards were tried and which text was on screen
- The last page of the lab notes also lists the texts players only see after a mistake
- `?review=q12` opens question 12
- Reviewing doesn't touch anyone's normal progress

Reports are kept on the reviewer's device until the database confirms them, and are sent again after a lost connection or on the next visit.

### Where the reports go

To one Supabase database, `muza-projects`, that several projects can share; the `project` column tells them apart. Steps 1 and 2 are done; they are here in case the database ever has to be made again.

1. In the Supabase dashboard, open the SQL Editor, paste `scripts/feedback-database.sql` and run it. Once, for all projects.
2. Put the project address and the publishable key at the top of `js/feedback.js`. That key is made to be public: visitors can add feedback, but not read or change any. Never put a secret key there.
3. Add each tester to the `testers` table, with a name and a background ("organic mechanisms", "electrochemistry"). They get a code.
4. Send each tester a personal link: `?review&from=their-code`. Their reports are signed from then on, without a login.
5. Read the reports in the Table Editor, under `feedback_overview`. Each one shows who wrote it and their background.

Testers and feedback both have a `user_id`, empty for now. When a project gets real accounts (Supabase Auth), a login can be tied to a tester there, and feedback from someone who is logged in is linked by itself.

While the address is empty, reports go out through the share menu of the phone, as a normal message.

For another project, copy `js/feedback.js` and change `PROJECT`.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## The Original Version

The quiz as it was in 2025 is kept under the tag `v1-original`. Its trailer:

https://github.com/user-attachments/assets/3c32e596-fe78-42b6-866c-c2507ff08955

## Acknowledgments

- Inspired by the organic chemistry course curriculum
- Molecule representations based on IUPAC conventions
- Special thanks to all educators who provided feedback during development

---

Developed with ❤️ for chemistry students

## Development

### Quiz Behavior

The quiz shows 5 questions per round. Up to three mistakes from earlier days come first, then reactions the player hasn't solved, then the ones solved longest ago. Only a right answer on the first try counts as solved. Level, topic, solved, missed and saved reactions are remembered in the player's own browser and never sent anywhere. Only the review version sends something: the reports that reviewers write.

Every wrong card needs a `whyNot` (at most 95 characters). To add electron pushing to a reaction, write one hint per arrow in `js/electrons.js`; the arrows themselves come from `js/mechanisms.js`.
