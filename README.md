# First Hand

A free web app that teaches Texas Hold'em to complete beginners: 8 lessons, 4 drills, and a practice table with a coach. Play chips only. No accounts, server, tracking or outside requests.

## Run it

Open `index.html` in a browser. There is nothing to install or build.

## Files

- `js/content.js`: all lesson text, quizzes, glossary and opponent personalities. Start here to change wording.
- `js/engine.js`: the rules (hand ranking, betting, side pots).
- `js/strategy.js`: starting hand tiers, win estimates, coach advice and computer players.
- `js/app.js`: pages and interaction.
- `styles.css`: the look, in light and dark.
- `tests/run.sh`: tests for the rules and strategy. Run after changing either. Works on macOS as is, or anywhere with Node.

## Put it online

It is a folder of static files, so any static host works, including the free plans of GitHub Pages, Cloudflare Pages and Netlify. Upload `index.html`, `styles.css` and the `js` folder.

## Limits

- The coach uses beginner rules of thumb and rough win estimates against typical hands. It is not a perfect-play solver, and its starting hand chart is deliberately cautious.
- Progress is stored in the browser, so it does not follow a person to another device.
