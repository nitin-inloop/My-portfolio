# Design

A dark page that is always moving behind the words. The idea comes from the bio: systems that **reason, perceive, and act**. The hero is those three words as three panels, and each word lights up while its panel moves. The page ends on the quote, drawn as a walk from what is into what could be.

## The clock
Everything runs on one clock in `src/Film.jsx`, on a four second beat. The pause button in the top bar stops it all, and visitors who ask for reduced motion or save data get still pictures.

| Section | Made with | What happens |
| --- | --- | --- |
| Profile | film `verbs`, `verbs-sm` | a neuron fires, an eye opens and sees a runner, a robot arm stacks its last block |
| Projects | `src/Shelf.jsx`, `src/Book.jsx`, CSS 3D | a shelf of books, one always turned to show its cover, the screenshot; opened, it is a book with pages that turn. On a phone the books lie in a pile |
| Experience | `src/Experience.jsx`, `src/Walker.jsx`, canvas | a time line, every strip as long as the job was, with the degree running under all of them; a figure walks to the one being read, and the line at its feet leads down to the card. On a phone the jobs are a list |
| Achievements | `src/Dust.jsx`, WebGL | each real logo leaves its tile as dust and is rebuilt large; the pointer scatters it |
| Close | `src/Crossing.jsx`, WebGL | a figure walks from land drawn in line into dust that settles as they arrive; the pointer settles it early |

`src/gl.js` runs both WebGL scenes: built when near, drawn only while on screen, thinned out on slow machines, and replaced by a picture where WebGL is missing. Film sources and credits: `films/` and `public/licenses/films.md`.

## Loading
`npm run build` writes the finished page into `index.html` (`prerender` in `vite.config.js`), styles included, so the first screen needs only that file, one font and one picture. `src/later.jsx` fetches the code of each section once the browser is idle, or at the first touch, and wakes them one after another. The film starts after that, over a still of its own first frame.

- `App` and `Hero` must not redraw from above: a sleeping section that is touched gets thrown away and drawn again.
- What a section shows first must be the same in the build and in the browser. Dates, the clock, screen width and saved settings come in afterwards, in an effect or through `useMedia`.
- Every picture has a `width` and a `height`.
- Browsers keep pictures and films for 30 days (`vercel.json`), so a changed one needs a new file name.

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
Books: cloth spines with two rules and the main tool as the mark at the foot, cream pages, a cover in the group's colour. Loose cards in the grid are cut at the top left.

## Type
Albert Sans everywhere (`src/fonts`, cut down to the letters and weights in use), weight 400 to 600, tight tracking on headings. Small on purpose: text 15 px, small text 13 to 14 px, section titles 28 to 34 px, the name up to 40 px, the quote up to 32 px. Only the rank in Achievements is larger. The page is 900 px wide with its margins, the content 852 px.

## Components
From React Bits, in `src/reactbits` with their licence.

- `FlipCard`: the experience card and the profile photo
- `FoldSend`: "Send an email". It copies the address, then opens the mail app
- `FoldText`: the name, section titles, ranks and closing line. Cut down, and folded in CSS instead of GSAP
- `PixelSwap`: project cards on hover, in the grid view
- `SplitFlapText`: the clock

## Adding a project
1. Add an entry to `projects` in `src/data.js` with a `slug` and a `group`, plus `name.webp` (about 1800 wide), `name-md.webp` (1080) and `name-sm.webp` (640) in `public/projects`.
2. In `src/Shelf.jsx` a book takes its cloth from its group (`CLOTH`) and its size from its place (`WIDE`, `TALL`); add a value if there are more than twelve.
3. Run `python3 films/glow.py` to give it its light. It reads the small screenshot and rewrites `src/glow.json`.

## Adding a job
Add an entry to `experience` in `src/data.js`. The strip is read from `years` (`Mar 2026 – Present`). It needs a start and an end.

## Adding an achievement
Add an entry to `achievements` in `src/data.js` with a 176 px square logo in `public/achievements`, and a 512 px version with a transparent background under the same name in `public/dust`. That one is what the dust is made from.
