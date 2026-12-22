# Design

A dark page with a film running behind every section. The idea comes from the bio: systems that **reason, perceive, and act**. The hero is those three words as three panels, and each word lights up while its panel moves.

## The clock
Every film runs on one clock in `src/Film.jsx` and is cut to a four second beat (12 s loops, 24 s for the cards). Films only load near the screen and only play while visible. The pause button in the top bar stops them all, and visitors who ask for reduced motion or save data get still pictures.

| Film | Section | What happens |
| --- | --- | --- |
| `hero`, `hero-sm` | Profile | a neuron fires, an eye opens and sees a runner, two hands touch |
| `cards` | Projects | one punched card per project; the project being read lights up in the sidebar |
| `walk` | Experience | a motion-capture figure walks, runs, leaps |
| `launch` | Achievements | Saturn V, three shots |
| `earth` | Close | Earth at night from the space station |

Sources and credits: `public/licenses/films.md`.

## Colour
Four papers over ink black, taken from the films. A project group always has the same paper.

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
The cut top left corner of a punched card, on project pictures and the experience card.

## Type
Albert Sans everywhere, weight 400 to 600, tight tracking on headings.

## Components
From React Bits, in `src/reactbits` with their licence.

- `FlipCard`: the experience card and the profile photo
- `FoldSend`: "Send an email". It copies the address, then opens the mail app
- `FoldText`: the name, section titles and closing line
- `PixelSwap`: project cards on hover
- `SplitFlapText`: the clock

## Adding a project
1. Add an entry to `projects` in `src/data.js` with a `slug` and a `group`, plus `name.webp` (about 1800 wide) and `name-sm.webp` (640 wide) in `public/projects`.
2. Punch its card: `sh films/build.sh cards`. It reads `src/data.js` and gives each project two seconds.
