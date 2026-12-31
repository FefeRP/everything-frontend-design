# EFD - Everything Frontend Design

**v1.9.0** · Claude Code skills marketplace · [Leer en castellano](README.md)

EFD is a set of Claude Code skills for building websites and interfaces with a character of their own, not templates.
It gathers what was learned on real websites into one plugin, organised **by technique**:
- cinematic scroll with video or frames;
- AI images and video, with a budget before anything is spent;
- transparent layers and depth without 3D;
- reveals and transitions;
- hand-built interface components (liquid glass, spring physics, carousels…);
- 3D only when it is needed;
- a map that zooms down to the building;
- and rules learned on shipped sites.

One master skill, **EFD**, runs the whole site:
1. it takes the brief;
2. it chooses a style direction for that client;
3. it finds the idea of the site;
4. it hands each part to the right skill;
5. it builds the site, checks it with screenshots and has it reviewed in rounds until it no longer looks generic.

The skills are written in Spanish; they work with requests in any language.

> It used to be called **the-new-era-websites** (master skill `new-era`, keyword "NEW ERA"). See
> [Coming from NEW ERA](#coming-from-new-era).

## Requirements
- A recent **Claude Code** (with the `/plugin` command).
- For the skill scripts:
  - **Node 20** or later;
  - **ffmpeg** on the PATH, or its path in the `FFMPEG` and `FFPROBE` variables.
- For the generated sites: **npm**. The screenshot checks use Chrome or Chromium with `playwright-core`.

No account or key is needed to use it. Skills that would use paid AI image or video services show you a budget first and
wait for your yes; they never spend on their own.

## Install
Inside Claude Code, type:

```
/plugin marketplace add FefeRP/everything-frontend-design
/plugin install everything-frontend-design@everything-frontend-design
```

Restart Claude Code (or type `/reload-plugins`) and check with `/plugin` that `everything-frontend-design` is enabled.

The same from the terminal:

```
claude plugin marketplace add FefeRP/everything-frontend-design
claude plugin install everything-frontend-design@everything-frontend-design
```

- **Update:** `/plugin marketplace update everything-frontend-design`. From the terminal:
  `claude plugin marketplace update everything-frontend-design` and
  `claude plugin update everything-frontend-design@everything-frontend-design`.
- **From a local copy:** `git clone https://github.com/FefeRP/everything-frontend-design.git`, then
  `/plugin marketplace add ./everything-frontend-design` and the same `/plugin install` line.
- **Try it without installing:** `claude --plugin-dir everything-frontend-design/plugins/everything-frontend-design`.

## Use: the "EFD" keyword
Start your request with **`EFD:`** (or use the `/efd` command). Say what the business is, what the product is, and what
you already have (photos, logo, copy):

```
EFD: landing page for a limited-edition watch; I have 4 product photos and the logo; I want it to turn as you scroll
```

The master skill goes through these steps in order:
1. the brief;
2. the style direction, written down in `DESIGN.md`;
3. the idea and signature of the site;
4. the optional modules it needs, each with its reason in `BRIEF.md`:
   - 3D and WebGL;
   - AI video;
   - immersive scroll;
   - AI images;
   - component library;
   - place and map;
5. the assets, with their cost;
6. the build;
7. review in rounds;
8. delivery, with the list of skills it really loaded.

For a **single effect** (a carousel, a reveal, frames on scroll) you do not need "EFD": just ask for it and Claude
loads that technique's skill.

## Skills
They are invoked as `everything-frontend-design:<skill>`.

| Layer | Skill | What for |
|---|---|---|
| Direction | `efd` | The master skill: the whole site, from brief to delivery |
| Interface | `componentes-interactivos` | Build and adapt components by hand. It has guides for liquid glass, spring physics and how to adapt a component to a brand, plus dependency-free engines (springs, glass lens, flip card, orbital carousel, a diagonal product line-up you can drag to rotate, 3D reviews, a scroll indicator and a liquid segmented control) |
| Interface | `biblioteca-componentes` | Find a ready-made component in your own catalogue, with licence and author, and adapt it |
| Motion | `revelados-y-transiciones` | Image reveals, curtains between sections, 2D zoom, line-by-line headlines, View Transitions |
| Motion | `rastro-cursor` | Photos that follow the mouse |
| Motion | `lente-revelado` | Lens under the cursor (x-ray, inside view) and before/after |
| Depth | `parallax-capas` | Layers at different speeds, shadow as a layer, layered backgrounds that change per scene |
| Image | `pedir-assets-ia` | Plan for AI images and video: which medium for each element, cost before generating, prompts and review |
| Image | `fotos-producto-ia` | Your real product in new scenes without distorting it |
| Image | `recursos-imagen-ia` | Consistent batches: objects with transparent backgrounds, brand icons, textures, backgrounds |
| Image | `capas-alfa` | Transparent backgrounds in images and video, without Python or a GPU, and text behind the subject |
| Video | `video-ia-para-scroll` | Ask for the AI clip a website needs (model, prompt, first and last frame) and review it |
| Video | `scroll-frames` | Frames or video that advance with the scroll. Video mode supports speed segments, text over the video, a clean ending and optional sound; long sequences support chapters with an index and labels that follow the object |
| Video | `seguir-pantalla` | Put real content on a screen that appears in a video |
| Video | `video-desde-html` | Turn HTML, CSS and JS into video (social posts, loops, transparent layers) |
| 3D | `escena-3d-gltf` | A 3D model the visitor turns or configures |
| 3D | `envase-giratorio` | A can or bottle that turns without 3D |
| Place | `mapa-zoom-ubicacion` | From the city map to the building as you scroll |

## Works best with design skills
EFD brings the technique, the assets and the checks. Fine design decisions come from the design skills you have
installed:
- **Visual direction:** `frontend-design`, [`taste-skill`](https://github.com/Leonxlnx/taste-skill) and `impeccable`.
- **Palettes, fonts and UX guidance:** `ui-ux-pro-max`.
- **Detail and interaction:** `emil-design-eng`, `animate` and `apple-design`.
- **Copy, typography and credibility** (so it looks like an established company): `taste-copywriting` (from
  `taste-skill`), `better-writing`, `better-typography`, `better-layout` (spacing and grouping) and `better-ui` (radii, shadows,
  icons) from [jakubkrehel/skills](https://github.com/jakubkrehel/skills)
  and `cro` from [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills). They go with the
  master skill's finishing checklist (footer, 404, Spanish legal pages, favicon, share preview).
- **Library APIs and the web platform:** [`find-docs`](https://github.com/upstash/context7) and
  [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance).

EFD loads them with the Skill tool at each phase and says which ones it used. None is required, but the result is
clearly better with them.

## Coming from NEW ERA
In 1.5.0 the marketplace was renamed. It used to be called `the-new-era-websites`.

| Before | Now |
|---|---|
| Marketplace and plugin `the-new-era-websites` | `everything-frontend-design` |
| Master skill `new-era` | `efd` |
| Keyword `NEW ERA:` and command `/new-era` | `EFD:` and `/efd` |
| Skills `the-new-era-websites:<skill>` | `everything-frontend-design:<skill>` |

"NEW ERA:", `/new-era`, "WEB PREMIUM:" and `/web-premium` keep working as aliases until 2.0.

To switch to the new name:

```
/plugin uninstall the-new-era-websites@the-new-era-websites
/plugin marketplace remove the-new-era-websites
/plugin marketplace add FefeRP/everything-frontend-design
/plugin install everything-frontend-design@everything-frontend-design
```

## Licence
Code and text: [MIT](LICENSE). Third-party ideas that were adapted and rewritten are listed in [CREDITOS.md](CREDITOS.md).
