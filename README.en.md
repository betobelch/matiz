<div align="center">

# Matiz

**Build an accessible color system: OKLCH scales, WCAG and APCA contrast, light and dark tokens, and export to code and Figma.**

![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Storybook](https://img.shields.io/badge/Storybook-FF4785?style=flat-square&logo=storybook&logoColor=white)
[![CI](https://github.com/betobelch/matiz/actions/workflows/ci.yml/badge.svg)](https://github.com/betobelch/matiz/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

[🇧🇷 Português](README.md) · 🇺🇸 English

</div>

![Matiz in use: the base color and the curve change, the preview follows, then dark mode, the contrast matrix and the export window](docs/matiz.gif)

**[Open Matiz](https://any.bittracos.workers.dev/demos/matiz/)**: it runs entirely in the browser, no sign-up. The interface is in Portuguese ("matiz" means hue).

## The problem

A brand usually comes with one or two colors. An interface needs dozens: backgrounds, borders, text, error and success states, all in light and dark. Picking them one by one leads to uneven shades, hard-to-read text, and a green and a red that some people can't tell apart. And the result still has to reach both the code and Figma unchanged.

## The solution

- **11-shade scales** from a color in HEX, RGB, HSL or OKLCH, with a lightness curve, saturation at the ends, hue rotation and manual adjustment of any shade.
- **WCAG 2.2 and APCA contrast** in a matrix with every pair of shades, plus recommended pairs for each use.
- **Color blindness:** four simulations over the whole screen, and a warning when two state colors look alike.
- **Preview** on three screens (dashboard, product and phone), light and dark. Click any part to see its tokens.
- **28 semantic tokens** chosen automatically, which you can change in each mode.
- **Export** to CSS, Tailwind CSS 4, W3C Design Tokens, Figma variables, SCSS and TypeScript. There is one sample of each in [examples/](examples).
- **Colors from an image:** 3 to 6 colors from a logo or photo. The image never leaves the browser.
- **Unlimited undo and redo**, saved palettes, a link that carries the palette, and keyboard shortcuts (press `?`).

## Technologies

- **React 19** and strict **TypeScript**, with **Vite 8**.
- **Zustand** for state, with a custom history that groups a whole drag into one step.
- **Web Workers** for the contrast matrix and image reading.
- **Vitest**, **Testing Library**, **Playwright**, **axe** and **Storybook**.

### Architecture

```text
packages/cor/      pure calculations: no React, no DOM, no dependencies
  src/             conversions, gamut, scale, contrast, color blindness, tokens, extraction
src/
  estado/          palette, history and preferences
  features/        scales, contrast, preview, tokens, export, extraction, workspace
  ui/              interface components, with Storybook stories
e2e/               browser tests against the production build
examples/          files exported by the tool itself
```

The palette stores only the person's choices. Scales and tokens are always computed from it, so undoing, opening a link and loading a saved palette all follow the same path. The preview gets its colors through CSS variables, without recreating components during a drag.

### Why OKLCH

In HSL, a yellow and a blue with the same "lightness" look very different in brightness. In OKLCH, equal lightness looks equal at any hue. That is why a single curve works for every scale, and shade 500 of one color has a similar weight to shade 500 of another.

### Why APCA as well as WCAG

WCAG 2.2 is the reference used in regulations and audits, so it decides whether a pair passes. Its formula, however, overestimates contrast between dark colors. APCA takes into account which color is the text and which is the background, and helps make better choices in dark mode. It is not part of a standard yet: here it serves as a second opinion.

### Decisions

- **The base color does not change.** The scale passes exactly through the brand color, at its closest shade. This can be turned off.
- **A color that does not fit in sRGB** loses saturation, keeping its hue and almost all of its lightness, and the screen says so. The Display P3 version can be included in the CSS.
- **State colors are also separated by lightness**, so they stay distinct in all three dichromacies.
- **The tool is neutral.** The only color in the interface is the primary being edited, so nothing skews your judgment.

## Running it

Requires Node.js 22 or later.

```bash
git clone https://github.com/betobelch/matiz.git
cd matiz
npm install
npm run dev
```

| Command                                | What it does                                  |
| -------------------------------------- | --------------------------------------------- |
| `npm test`                             | Tests for the calculations and the interface  |
| `npm run test:cobertura`               | The same tests, with coverage                 |
| `npm run build && npm run e2e`         | Tests in Chrome, against the production build |
| `npm run lint` and `npm run typecheck` | ESLint, Prettier and types                    |
| `npm run storybook`                    | Isolated components                           |
| `npm run exemplos`                     | Regenerates `examples/`                       |
| `npm run medir`                        | Measures dragging the controls                |

The build is static and works at the root of a domain or in a subfolder. The security policy is in `public/_headers`.

## Results

- **135 tests** for the calculations and the interface, with **81% statement coverage**, and **21 end-to-end tests**, with axe in both light and dark themes.
- **Conversions** checked against the culori library on 2,000 colors, and **APCA** against the official `apca-w3` package on 5,000 pairs.
- **Recommended pairs** meet WCAG in both modes for 1,500 primary colors.
- **Exports** checked with the Tailwind, Sass and strict-mode TypeScript compilers and the official W3C Design Tokens schema.

Dragging the controls for 3 seconds, with React measured by the React Profiler:

| Scenario                     | CPU       | Frames per second | Frame p95 (ms) | React, median (ms) | React, p95 (ms) |
| ---------------------------- | --------- | ----------------- | -------------- | ------------------ | --------------- |
| Base color hue, preview open | normal    | 174.7             | 5.7            | 0.9                | 1.7             |
| Curve point, preview open    | normal    | 179.3             | 5.7            | 0.4                | 0.7             |
| Base color hue, matrix open  | normal    | 115.6             | 16.8           | 1.5                | 2.8             |
| Base color hue, preview open | 4x slower | 36.1              | 94.4           | 9.9                | 16.0            |
| Curve point, preview open    | 4x slower | 51.7              | 88.9           | 5.2                | 12.6            |
| Base color hue, matrix open  | 4x slower | 38.9              | 111.2          | 9.2                | 13.1            |

Measured on December 26, 2026, on a laptop with a Core i5-11400H and Chrome 159. Frames come from the production build; React times come from an identical build with the Profiler on. With the CPU four times slower, dragging drops below 60 frames per second.

## Limitations

- **The Figma file has not been imported into Figma.** It follows the variables API format and its structure is tested, but importing it requires the API or a plugin.
- The color blindness simulations represent the complete absence of one cone type. Most color-blind people have a milder form.
- The distance that decides whether two colors look alike (0.08 in OKLab) is this project's choice, not a standard.
- With no color perception (achromatopsia), state colors may look alike. The tool warns you; use an icon or text as well.
- Saved palettes stay in that browser only.
- The interface is in Portuguese.

**Next versions:** Figma plugin, typography and spacing scales, and collaborative editing.

## References

- [CSS Color Module Level 4](https://www.w3.org/TR/css-color-4/): conversions and gamut mapping
- [Oklab](https://bottosson.github.io/posts/oklab/), by Björn Ottosson
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/): relative luminance and contrast ratio
- [apca-w3](https://github.com/Myndex/apca-w3): APCA 0.0.98G-4g
- [Machado, Oliveira and Fernandes (2009)](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html): protanopia, deuteranopia and tritanopia
- Fritsch and Carlson (1980), _Monotone Piecewise Cubic Interpolation_: the lightness curve
- [Design Tokens Format Module 2025.10](https://www.designtokens.org/tr/2025.10/format/)
- [Figma variables API](https://developers.figma.com/docs/rest-api/variables-endpoints/)

## License

[MIT](LICENSE). The preview screens use fictional brands and data.

---

Made by **Roberto Belchior** · [Bit & Traço](https://any.bittracos.workers.dev)
