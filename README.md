# The Last Borewell

**Four farmers. One water table. Ten seasons.** A browser game about shared groundwater.

**[Play it now](https://borewell-pink.vercel.app)** · a match takes a few minutes · phone or computer · nothing to install

![Two futures side by side: the same choices with and without village rules](docs/screens/two-futures.jpg)

## Why

730 of India's 6,762 groundwater assessment units are over-exploited. Each farmer decides alone what to grow and how deep to drill, but everyone pumps from the same water. That is hard to feel from a chart. In this game you do nothing unusual, everyone does what you do, and your well runs dry.

## How a match goes

1. **Farm ten seasons.** Grow paddy, maize or pulses. Paddy pays the most and drinks the most. Three computer neighbours play too: one greedy, one careful, one who copies you.
2. **See the damage.** Wells run dry, and neighbours drill deeper.
3. **Pick village rules.** Canal water, late sowing, or support for switching crops.
4. **Guess first.** Where will the water end up if you make the same choices under the new rules?
5. **Compare.** Both futures play side by side.

| | |
| --- | --- |
| ![One season](docs/screens/season.jpg) | ![After ten seasons](docs/screens/result.jpg) |

## No single rule is enough

Grow paddy for all ten seasons without drilling, and this is what the model gives:

| Village rules | Water depth at the end | Your well |
| --- | --- | --- |
| None | 49.1 m | Dry |
| Canal water only | 44.2 m | Dry |
| Late sowing only | 43.8 m | Dry |
| Crop switch support only | 42.75 m | Dry |
| Canal water and late sowing | 39.11 m | Still has water |
| All three | 34.02 m | Still has water |

Your well is 40 m deep.

## How it works

- `src/logic.js` is the whole model: crop water use, pumping cost (higher as the water drops), drilling, recharge and the three rules.
- `src/bots.js` holds the three neighbours and the replay, which plays your exact moves again under new rules while the neighbours choose afresh.
- `src/explain.js` breaks down each season's water change, so the screen can say why the level moved.
- The village is drawn with three.js, with a flat drawing as a fallback.
- Tests cover the model, the neighbours, the explanations and the sound cues.

React, Vite and three.js. No server and no account.

```
npm install
npm run dev
npm test
```

## Limits

This is a teaching game with simplified numbers, not a forecast. Money is game points.

## Team NOVA FORGE

Harjashan, Ansh, Hiteshi. Built at HackMas 2026.

Sound, font and code credits are in [docs/CREDITS.md](docs/CREDITS.md). Design notes are in [docs/DESIGN.md](docs/DESIGN.md).
