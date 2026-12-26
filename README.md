# The Cherry Bob salon

A dress-up and makeover game that runs in the browser. Cut hair, color it, do makeup and nails, pick outfits, shoes and extras, then save each look as a magazine cover in your lookbook. No scores, no timers, nothing to buy.

**Play it: https://zazzyman.github.io/cherry-bob-salon/**

## Put it on a phone's home screen

- **iPhone or iPad:** open the link in Safari, tap Share, then "Add to Home Screen".
- **Android:** open the link in Chrome, tap the three dots, then "Add to home screen".

The lookbook is saved in the browser you play in. It is not sent anywhere. On an iPhone, the home screen game keeps its own lookbook, separate from Safari's.

## How it is made

Plain HTML, CSS and JavaScript with nothing to install or build. The clients, clothes and hair are drawn by code on a canvas as cartoons, with ink outlines and simple shading added in WebGL to match the place they stand in. The nine places were modeled in code, rendered once and turned into cartoon pictures, which are in `rooms/`.

| File | What it holds |
| --- | --- |
| `index.html`, `style.css` | The page and its look |
| `game.js` | Camera, scissors, menus, undo and the lookbook |
| `data.js` | Colors, clients and themes |
| `paint.js` | Brushes, prints and fabrics |
| `body.js`, `face.js`, `hair.js`, `clothes.js`, `extras.js` | The client and everything they wear |
| `poses.js` | Poses and facial expressions |
| `magic.js` | The sweep of light, reactions and curtains |
| `stance.js` | How each client stands, turns and holds their head |
| `light.js` | The light on the client: shape, shadow, folds and glow |
| `places.js`, `soft.js`, `rooms/` | The places, and what moves in them |
| `rooms.js` | Simple painted places, used if the pictures cannot load |

To run it on a computer, open `index.html` in a browser.

The clients are made up.
