# Game screen and village (Ansh)

These components only draw what they are given. All numbers come from `src/logic.js`, and the
season messages come from `src/explain.js`.

## Joining it to App.jsx

`GameScreen` replaces the temporary `Season` component. It uses the same reducer actions.
This was tested in `App.jsx` with a full 10-season match.

```jsx
import { GameScreen } from './components/index.js'

if (phase === 'season') {
  return (
    <GameScreen
      history={history}
      crop={game.crop}
      drill={game.drill}
      onCrop={(crop) => dispatch({ type: 'pick', crop })}
      onDrill={() => dispatch({ type: 'drill' })}
      onNext={(season) => dispatch({ type: 'next', season })}
      onFinish={() => dispatch({ type: 'finish' })}
    />
  )
}
```

`Village` can replace the temporary `Picture` on the predict and result screens. It takes the
same `history` and `guess`, always shows 0 to 70 m, and fills its parent, so give that a height:

```jsx
import { Village } from './components/index.js'

<div style={{ height: 260 }}>
  <Village history={after} guess={prediction} compact />
</div>
```

`compact` hides the depth scale and name tags, for two villages side by side.
Styles load by themselves from `src/styles.css`.

## Please check, because these touch shared decisions

- **New package:** the 3D village needs `three`. It is added to `package.json` on this branch.
  It loads separately (about 150 kB zipped), so the first screen is not slowed down.
- **Look:** it differs from `docs/DESIGN.md`: 3D instead of a flat picture, and more colours.
  The rules on scale, past water lines, dry wells, plain money and reduced motion are followed.
- **Punjabi crop names** in `gameInfo.js` need checking by someone who reads Punjabi.

## Seeing it on its own

Run `npm run dev`, then open

- `/src/components/preview/index.html` to play on the real logic
- `/src/components/preview/index.html?lab` to change the numbers by hand

## How it looks, and why

The model is an Indian school wall chart: a cutaway of the ground, inked and printed in a few
flat colours. Soil layers use the patterns geology charts use (dots for sand, dashes for clay).
The aeroplane and football on the roofs are real: Punjab's houses have sculpted water tanks.
Crops are seed packets, and the red cloth is a *bahi-khata* account book.

- `village3d/models.js` builds every object and draws the soil
- `village3d/world.js` places them, moves them and turns the camera
- `village3d/print.js` adds the ink lines and paper grain
- `VillageFlat.jsx` is the 2D version, used when a device has no WebGL
