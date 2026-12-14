# Block Puzzle

An 8×8 block puzzle game for the browser and Android. Drag pieces onto the board, fill complete rows or columns to clear them, and chain clears into combos for a higher score. Written in plain JavaScript with an HTML5 canvas (no framework) and packaged for Android with [Capacitor](https://capacitorjs.com).

<p align="center">
  <img src="docs/menu.jpg" alt="Main menu" width="240">
  &nbsp;&nbsp;
  <img src="docs/gameplay.jpg" alt="Gameplay" width="240">
</p>

## Features

- 8×8 board, three pieces per round; a new set appears once all three are placed
- Clearing full rows and columns at the same time
- Combo system: consecutive clears raise the score multiplier
- Particle, firework and floating score effects
- Four block themes: Nature, Elemental, Gemstone and Exotic
- High score and in-progress game saved in `localStorage` (continue where you left off)
- Mouse and touch input
- Android app via Capacitor

## Scoring

| Action | Points |
|---|---|
| Placing a piece | 1 point per block |
| Clearing a line | 10 points per row/column |
| Combo | each consecutive clear adds ×0.5 to the multiplier (×1, ×1.5, ×2, …) |

## Running in the browser

Requires [Node.js](https://nodejs.org).

```bash
npm install
npm start
```

Then open <http://localhost:5173>. The game files live in `www/`, so any static file server works as well.

## Building the Android app

Requires Android Studio (Android SDK + JDK).

```bash
npm install
npx cap sync android
npx cap open android
```

Build and run from Android Studio, or from the command line:

```bash
cd android
./gradlew assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/`.

## Project structure

```
www/
├── index.html            # Menus and canvas
├── style.css
├── assets/blocks/        # Block textures for each theme
└── src/
    ├── main.js           # Entry point, menus, theme selection
    ├── game.js           # Game loop, scoring, combos, save/load
    ├── board.js          # 8×8 grid and line detection
    ├── pieces.js         # Piece shapes
    ├── pieceGenerator.js # Picks pieces for each round
    ├── renderer.js       # Canvas drawing and effects
    ├── input.js          # Mouse and touch drag handling
    ├── themes.js         # Theme definitions
    ├── imageLoader.js    # Texture preloading
    ├── config.js         # Layout and gameplay constants
    └── migrateStorage.js # Moves saves from old storage keys
android/                  # Capacitor Android project
server.js                 # Minimal static dev server
capacitor.config.json
```

## Note

The in-game text is in Turkish.
