# Design guide

## What the player should feel

"I did nothing unusual, everyone did what I did, and the wells went dry." Then: "Same choices, different rules, and the village survives."

## Match flow

1. **Start.** Title, one line, Play. The first choice is on screen within 10 seconds. No instruction pages.
2. **Season 1.** Only the three crop buttons are enabled. Drill appears from season 2, once the player can afford it or their well has 8 m or less to spare. If they cannot afford it, it shows switched off with its cost.
3. **Each season.** Choose a crop, press Next season, watch the water move, read one line saying why. The choice clears after each season. After season 10 the player reads that season before going to the result.
4. **Result.** Water level, dry wells, village money, your money.
5. **Rewind.** The player turns on one or more rules, on the result screen.
6. **Predict.** "Your same choices, new rules. Where will the water end up?" The player's moves are replayed; the computer farmers choose again. The player must move the slider before seeing the answer.
7. **Compare.** Both futures side by side at the same scale, with the prediction marked on the "With village rules" side only (the guess was about that future). If a saved drill cannot be afforded under the new rules, say so.
8. **Try again.** Change the rules and replay, or start a new match. Changing a rule asks for a new prediction.

## Showing cause and effect

- After every season show how much each farmer lowered the water and how much rain put back, so the total adds up. `src/explain.js` computes it from `CROPS` and the rules in `src/logic.js`. If the water is already at its highest (the minimum depth), show the refill that was lost.
- One-line reasons use real numbers: "Three farmers grew paddy. The water fell 3.4 m."
- Show what each crop would earn this season using `earnings()`, and how much water it uses, on its button. A dry well shows 0 unless Drill is selected; the player still picks a crop, because Copycat copies it.
- Warn before a well goes dry, not after, from 8 m to spare: "Your well has 2 m left."
- Money is game points, not rupees. Show plain numbers labelled "money", with no currency sign.
- When a computer farmer drills, say so.
- Do not lecture or tell the player which crop is right. Show results.

## The picture

- One cross-section of the village: thin strip of sky and fields on top, ground filling the rest. The ground is the main thing on the page.
- Depth scale in metres down the side, 0 to 70. A deeper well runs off the bottom with its depth written on it. Both futures always use the same scale.
- Each season leaves a faint line on the soil where the water used to be. By season 10 the player can see the whole fall. This is the one memorable detail; keep everything else quiet.
- Wells are pipes from the surface to `wellDepth`. A dry pipe changes colour, gets a break mark and the word "Dry". Never use colour alone.
- Move the water with CSS `transform: translateY()`, about 900 ms, ease-out. Do not animate `y`, `top` or `height`.
- With `prefers-reduced-motion: reduce`, the water jumps to its new level.

| Use | Colour |
| --- | --- |
| Sky | `#DCE9E6` |
| Paddy | `#3F7D3A` |
| Topsoil | `#C9974B` |
| Deep soil | `#6B3F2A` |
| Water | `#1F6F8B` |
| Dry well, warnings | `#B3321C` |

Typeface: Mukta, falling back to `system-ui, sans-serif`. The temporary screens name Mukta but do not load it. Sentence case everywhere. No gradients, glass effects or emoji.

## Quality

- Works at 360 px wide; the water and the crop buttons are both visible without scrolling on a phone.
- Buttons at least 44 px tall, visible keyboard focus, text contrast at least 4.5:1.
- Season results go in an `aria-live="polite"` region.
- Pressing Next season quickly must never skip or double a season.
- "This is a simplified model, not a forecast" stays visible on the result and compare screens.

## Evidence we can quote

- In Andhra Pradesh, half the communities that played a crop-choice groundwater game had adopted groundwater rules two years later, against about a third of communities that did not play. The games came with a group discussion, and the author says games alone will not fix depletion. https://www.ifpri.org/blog/world-water-week-experimental-games-spark-community-cooperation-groundwater-india/
- Irrigation per hectare: paddy about 10,700 cubic metres, maize under 3,000, kharif pulses 1,500 to 2,000. https://idronline.org/article/agriculture/what-do-punjabs-farmers-need-to-shift-from-paddy-monoculture/
- Studies disagree on how well Punjab's late-sowing law worked. Do not call it a proven fix.

Our game is not the game used in that study. Never claim its results as ours.
