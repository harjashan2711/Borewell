# The Last Borewell

Browser game for the HackMas hackathon. Four farmers share one aquifer for 10 seasons. The player picks a crop each season, the water sinks, wells go dry. Then the player rewinds, turns on village rules, and compares the two futures side by side.

Stack: React + Vite, plain JavaScript and CSS, deployed by Vercel on every push to `main`. No AI model, no backend.

Read `docs/DESIGN.md` before building or changing anything the player sees.

## Who owns which files

- Harjashan: `src/logic.js`, `src/bots.js`, `src/explain.js`, `src/labels.js`, `src/sound.js`, `src/SoundButton.jsx`, `src/sound.css`, their tests, `public/sounds/`, `src/App.jsx`
- Ansh: `src/components/`, `src/styles.css`
- Hiteshi: `src/screens/`, `src/data/states.json`, `src/text.js`

Do not edit another person's files unless asked to.

## Rules

- All game numbers live in `src/logic.js`. Import them, never retype them.
- Do not change the game numbers without running `npm test`.
- Do not change the shape of `state`: `{ season, waterDepth, farmers: [{ name, crop, wellDepth, money, dry }], rules: { canal, lateSowing, cropSwitch } }`.
- Farmer 0 is always the player. A match ends when `isOver(state)` is true.
- `playSeason(state, { crop, drill })` plays one season. `replay(moves, rules)` returns every state of a match.
- Components only draw what they are given. State lives in `App.jsx`.
- `Start` takes `onPlay`. `Result` takes `before`, `after`, `prediction`, `rules`, `onToggle`, `onReplay`, `onAnswer`, `onNewMatch`. `before` and `after` are the state arrays from `replay`; `after` and `prediction` are `null` until the comparison.
- Sounds start from the player's press in `App.jsx`. `onAnswer` is called when the comparison shows its answer. The game must work with audio blocked.
- Must work at 360 px wide and by keyboard.
- Show "This is a simplified model, not a forecast" in the game.
- No new packages without asking.

## Checks before every commit

`npm test`, `npm run lint`, `npm run build`
