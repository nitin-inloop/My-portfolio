# Design

A dark page that is always moving behind the words. The idea comes from the bio: systems that **reason, perceive, and act**. The hero is those three words as three panels, and each word lights up while its panel moves. The page ends on the quote, drawn as a walk from what is into what could be.

## The clock
Everything runs on one clock in `src/Film.jsx`, on a four second beat. The pause button in the top bar stops it all, and visitors who ask for reduced motion or save data get still pictures.

| Section | Made with | What happens |
| --- | --- | --- |
| Profile | film `hero`, `hero-sm` | a neuron fires, an eye opens and sees a runner, two hands touch |
| Projects | `src/Drawer.jsx`, CSS 3D | a card index, one card per project, lit by the colours of the screenshot in front |
| Experience | film `walk` | a motion-capture figure walks, runs, leaps |
| Achievements | `src/Dust.jsx`, WebGL | each real logo leaves its tile as dust and is rebuilt large; the pointer scatters it |
| Close | `src/Crossing.jsx`, WebGL | a figure walks from land drawn in line into dust that settles as they arrive; the pointer settles it early |

`src/gl.js` runs both WebGL scenes: built when near, drawn only while on screen, thinned out on slow machines, and replaced by a picture where WebGL is missing. Film sources and credits: `films/` and `public/licenses/films.md`.

## Colour
Four papers over ink black. A project group always has the same paper.

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#08070a` | page |
| `--panel` / `--raise` / `--raise-2` | `#121015` / `#1b181f` / `#28242e` | surfaces, lightest on top |
| `--text` / `--text-2` | `#f3f1ec` / `#b0abb5` | text, secondary text |
| `--lilac` | `#b7a6f6` | Agents, focus, the lit word |
| `--bone` | `#e9e0c9` | Products |
| `--mint` | `#7fe79f` | Open source, live |
| `--sky` | `#9cc7ff` | Models |
| `--ink` | `#15101f` | text on paper |

## Shape
A file card with a tab: cut at the top left, sloped at the right. Used for the drawer, the project folder with its Preview and Code tabs, the cards that lead to the next project, and the experience card.

## Type
Albert Sans everywhere, weight 400 to 600, tight tracking on headings.

## Components
From React Bits, in `src/reactbits` with their licence.

- `FlipCard`: the experience card and the profile photo
- `FoldSend`: "Send an email". It copies the address, then opens the mail app
- `FoldText`: the name, section and project titles, ranks and closing line
- `PixelSwap`: project cards on hover, in the grid view
- `SplitFlapText`: the clock

## Adding a project
1. Add an entry to `projects` in `src/data.js` with a `slug` and a `group`, plus `name.webp` (about 1800 wide) and `name-sm.webp` (640 wide) in `public/projects`.
2. Run `python3 films/glow.py` to give it its light. It reads the small screenshot and rewrites `src/glow.json`.

## Adding an achievement
Add an entry to `achievements` in `src/data.js` with a 320 px square logo in `public/achievements`, and a 512 px version with a transparent background under the same name in `public/dust`. That one is what the dust is made from.
