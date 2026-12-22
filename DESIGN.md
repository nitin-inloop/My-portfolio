# Design

Dark, alive, one typeface. The banner is the idea: two hands reaching for a crystal orb.

## Colour
Sampled from the hands artwork (`public/art/hands.webp`).

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#000000` | page |
| `--panel` / `--raise` / `--raise-2` | `#0c0e0f` / `#15181a` / `#1e2225` | surfaces, lightest on top |
| `--text` / `--text-2` | `#f3f6f4` / `#a9b2ad` | text, secondary text |
| `--green` | `#46e05f` | the one accent: live, new, focus, active |
| `--peri` | `#9a8cff` | the orb and glow edges only |

## Type
Albert Sans everywhere, weight 400 to 600, tight tracking on headings.

## Components
From React Bits, in `src/reactbits` with their licence. Each shader is wrapped in `Fx.jsx`: it loads near the screen and leaves a still image behind when WebGL is missing.

- Banner: `DitherVeil` over the hands, `CrystalizedBall` as the orb, `SplitFlapText` clock
- Projects: `BorderGlow` cards with `PixelSwap` on hover, laid out like a component library
- Achievements: `HoloCard` over crystal artwork (`public/art/award-*.webp`)
- Close: `MetallicPaint` wordmark

## Adding a project
Add an entry to `projects` in `src/data.js` with a `slug` and a `group`, plus `name.webp` (about 1800 wide) and `name-sm.webp` (640 wide) in `public/projects`.
