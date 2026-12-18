---
version: alpha
name: "Naufal Ananta Portfolio — Twilight Forge"
description: "Narrative Scrollytelling + Editorial Monograph on Pure Black Obsidian with Forged Katana accents (Deep Forge Orange, Molten Orange, Twilight Violet, Forged Gold), N9 edge-aligned navigation, and Ft5 statement footer."
colors:
  primary: "#F5F5F7"
  primary-hover: "#FFFFFF"
  secondary: "#A1A1AA"
  ink-muted: "#71717A"
  paper: "#050506"
  surface-1: "#0B0B0E"
  surface-2: "#141418"
  accent: "#C2410C"
  accent-mid: "#EA580C"
  accent-bright: "#FACC15"
  accent-purple: "#A855F7"
  accent-soft: "#230F07"
  heat-1: "#3B1D63"
  heat-2: "#9A3412"
typography:
  h1-hero:
    fontFamily: "Space Grotesk"
    fontSize: 4.75rem
    fontWeight: 600
    lineHeight: 1.0
    letterSpacing: "-0.04em"
  h2-statement:
    fontFamily: "Space Grotesk"
    fontSize: 3rem
    fontWeight: 600
    lineHeight: 1.06
    letterSpacing: "-0.025em"
  h2-section:
    fontFamily: "Space Grotesk"
    fontSize: 2.25rem
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  h3-card:
    fontFamily: "Space Grotesk"
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  stat-lg:
    fontFamily: "Space Grotesk"
    fontSize: 1.875rem
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  body-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.65
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.6
  ui-label:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 0.75rem
    fontWeight: 600
    lineHeight: 1.2
  mono-sm:
    fontFamily: "IBM Plex Mono"
    fontSize: 0.75rem
    fontWeight: 500
    lineHeight: 1.4
    fontFeature: '"tnum" 1'
  mono-xs:
    fontFamily: "IBM Plex Mono"
    fontSize: 0.6875rem
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "0.06em"
    fontFeature: '"tnum" 1'
rounded:
  none: 0px
  cell: 1.5px
  sm: 4px
  md: 6px
  pill: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  container-x-mobile: 20px
  lg: 24px
  xl: 32px
  container-x-desktop: 40px
  nav-height: 60px
  section-y-mobile: 96px
  section-y-desktop: 128px
  container-max: 1152px
components:
  page-canvas:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
  section-monograph:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.secondary}"
    padding: "{spacing.section-y-desktop}"
  navbar:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    height: "{spacing.nav-height}"
    padding: "{spacing.container-x-desktop}"
  brand-monogram:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.primary}"
    typography: "{typography.mono-xs}"
    rounded: "{rounded.sm}"
    size: 24px
  brand-monogram-hover:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.accent-bright}"
    typography: "{typography.mono-xs}"
    rounded: "{rounded.sm}"
    size: 24px
  nav-link:
    textColor: "{colors.secondary}"
    typography: "{typography.ui-label}"
    padding: "{spacing.xs}"
  nav-link-active:
    textColor: "{colors.primary}"
    typography: "{typography.ui-label}"
    padding: "{spacing.xs}"
  nav-mode-toggle:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.secondary}"
    typography: "{typography.mono-xs}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
  nav-mode-toggle-hover:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    typography: "{typography.mono-xs}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.paper}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  button-secondary:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.primary}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  button-secondary-hover:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.primary}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  hud-scrubber:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.accent-bright}"
    typography: "{typography.mono-xs}"
    height: 48px
    padding: "{spacing.container-x-desktop}"
  glass-plate:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.primary}"
    rounded: "{rounded.none}"
    padding: "{spacing.xl}"
  protocol-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.secondary}"
    rounded: "{rounded.none}"
    padding: "{spacing.xl}"
  domain-tab:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.secondary}"
    typography: "{typography.mono-xs}"
    rounded: "{rounded.sm}"
    padding: "{spacing.sm}"
  domain-tab-active:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-bright}"
    typography: "{typography.mono-xs}"
    rounded: "{rounded.sm}"
    padding: "{spacing.sm}"
  accent-forge-badge:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.primary}"
    typography: "{typography.mono-xs}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  diagram-trace-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.accent-purple}"
    typography: "{typography.mono-xs}"
  meta-caption:
    textColor: "{colors.ink-muted}"
    typography: "{typography.mono-xs}"
  heatmap-cell-l1:
    backgroundColor: "{colors.heat-1}"
    rounded: "{rounded.cell}"
    size: 8.5px
  heatmap-cell-l2:
    backgroundColor: "{colors.heat-2}"
    rounded: "{rounded.cell}"
    size: 8.5px
  heatmap-cell-l3:
    backgroundColor: "{colors.accent-mid}"
    rounded: "{rounded.cell}"
    size: 8.5px
  heatmap-cell-l4:
    backgroundColor: "{colors.accent-bright}"
    rounded: "{rounded.cell}"
    size: 8.5px
  scrollbar-thumb:
    backgroundColor: "{colors.surface-2}"
    rounded: "{rounded.pill}"
    width: 6px
---

## Overview

**Twilight Forge** is the visual identity and design system for **Naufal Ananta's** personal engineering portfolio (`naufalananta.software`). Built with Next.js 16, React 19, Tailwind CSS v4 (`@theme inline`), Lenis smooth scrolling, and Three.js / React Three Fiber, the site fuses two disciplined paradigms defined in its Hallmark header:

- **Macrostructure:** *Narrative Scrollytelling + Editorial Monograph* — opens with a full-viewport HiDPI Canvas 3-act katana scrollytelling sequence (`KATANA.SEQ 000 / 120`), then transitions seamlessly into a restrained, Swiss-editorial engineering dossier covering shipped systems, IEEE publication benchmarks, stack architecture, career timeline, GitHub contribution telemetry, and direct contact.
- **Dual Experience Architecture (`PortfolioShell.tsx`):** Defaults to `"editorial"` mode (`ScrollTelemetryHero`) for instant readability and hiring-manager scanning, with an opt-in `"3d"` mode (`WorldExperience` interactive Three.js R34 Circuit) accessible via the navbar mode toggle or footer colophon launcher.
- **Aesthetic Ethos:** Pure black obsidian surfaces paired with surgical hairline rules, unboxed tabular metrics, vector technical blueprints, and restrained **Forged Katana** heat accents (twilight violet, deep forge orange, molten orange, and forged gold). Zero generic neon glow, zero decorative card clutter, and zero emoji.

## Colors

All normative CSS custom properties are defined on `:root` in `src/app/globals.css`. The palette intentionally separates neutral obsidian architecture (~92% of viewport area) from calibrated thermal forge accents (~8% signal budget).

### Obsidian Surfaces & Ink

| Token | CSS Variable | Hex / RGBA | Role |
| --- | --- | --- | --- |
| `paper` | `--paper` | `#050506` | Primary Pure Black Obsidian page ground, protocol card fill, heatmap stage |
| `surface-1` | `--surface-1` | `#0B0B0E` | Alternating editorial monograph bands (`About`, `GithubSection`), monogram box, secondary button ground |
| `surface-2` | `--surface-2` | `#141418` | Elevated hover surface for `.btn-secondary:hover` and interactive plate fills |
| `primary` | `--ink-primary` | `#F5F5F7` | Titanium white primary ink for headings, metrics, active links, and `.btn-primary` fill (18.8:1 vs `#050506`) |
| `primary-hover` | — | `#FFFFFF` | Pure white fill for `.btn-primary:hover` (20.1:1 vs `#050506`) |
| `secondary` | `--ink-secondary` | `#A1A1AA` | Zinc-400 body copy, inactive nav links, secondary prose (7.9:1 vs `#050506`, 7.6:1 vs `#0B0B0E`) |
| `ink-muted` | `--ink-muted` | `#71717A` | Zinc-500 monospace eyebrows, years, figure indices, colophon metadata (4.21:1 vs `#050506` — see WCAG note below) |

### Translucent Glass & Hairline Rules (CSS-only Alpha Tokens)

| CSS Variable | Value | Usage |
| --- | --- | --- |
| `--surface-glass` | `rgba(5, 5, 6, 0.86)` | Fixed navbar (`header`) and `.hud-glass` overlay with `backdrop-filter: blur(14px)` |
| `--border-subtle` | `rgba(255, 255, 255, 0.08)` | `.section-rule`, diagram borders, table rows, card hairlines |
| `--border-strong` | `rgba(255, 255, 255, 0.18)` | `.btn-secondary`, `.hud-glass`, brand `NA` monogram frame, scrollbar thumb |
| `--glass-specular` | `rgba(255, 255, 255, 0.07)` | `inset 0 1px 0` top edge sheen on `.hud-glass`, `.glass-plate`, and `.btn-secondary` |
| `--accent-soft` | `rgba(194, 65, 12, 0.16)` | Active domain filter tab background (composited over `#050506` as `#230F07` in YAML front matter) |
| `--accent-line` | `rgba(234, 88, 12, 0.56)` | Hover accent border on `.btn-secondary` & monogram, Contact email underline |

### Forged Katana Accent & Heatmap Ramp

- **`accent` (`--accent: #C2410C`):** Deep Forge Orange — warm thermal base for active tab tint and badge fills (`#F5F5F7` text achieves 4.65:1 WCAG AA).
- **`accent-mid` (`--accent-mid: #EA580C`):** Molten Orange — scrollbar hover, IEEE dossier top border accent, SVG architecture active trace, scrubber track midpoint, and GitHub heatmap level 3 (`--heat-3`).
- **`accent-bright` (`--accent-bright: #FACC15`):** Forged Gold — primary focus-visible outline (`2px solid`), active navbar 2px bottom indicator bar, active domain tab text, key benchmark highlights (`+45.9% PEAK gRPC`), SVG data nodes, and GitHub heatmap level 4 (`--heat-4`). Achieves 13.7:1 vs `#050506` and 12.1:1 vs `#230F07`.
- **`accent-purple` (`--accent-purple: #A855F7`):** Twilight Violet — secondary architectural diagram traces, REST baseline curve in `GrpcTufteChart`, and scrubber sequence start gradient (`#7C3AED` → `#EA580C` → `#FACC15`). Achieves 5.29:1 vs `#050506`.
- **GitHub Contribution Ramp:** `--heat-0: rgba(255, 255, 255, 0.045)`, `heat-1: #3B1D63`, `heat-2: #9A3412`, `heat-3: #EA580C`, `heat-4: #FACC15`.

### Accessibility & Contrast Notes (WCAG AA Audit)

- All primary interactive pairs (`button-primary`, `button-secondary`, `domain-tab-active`, `nav-link`, `glass-plate`, `hud-scrubber`, `diagram-trace-secondary`) exceed WCAG AA (`>= 4.5:1`), with most exceeding AAA (`>= 7:1`).
- **Known Audit Note 1 (`--ink-muted: #71717A`):** On `#050506` this yields `4.21:1` (and `4.07:1` on `#0B0B0E`), slightly below strict `4.5:1` AA for `10px–11px` mono labels. Reserve `--ink-muted` strictly for non-essential supplementary captions, or nudge to `#787882` (`4.65:1`) / `#82828C` (`5.33:1`) if strict WCAG AA compliance is required on small metadata.
- **Known Audit Note 2 (`::selection`):** Currently `background: var(--accent-mid)` (`#EA580C`) with `color: var(--ink-primary)` (`#F5F5F7`) yields `3.45:1`; switching selection text to `--paper` (`#050506`) raises contrast to `5.45:1`.

## Typography

Three Google Fonts loaded via `next/font/google` in `src/app/layout.tsx` with `display: "swap"` and mapped into Tailwind v4 `@theme inline`:

1. **Display — `Space Grotesk` (`--font-space-grotesk`, weights 500, 600, 700; `.font-display`):**
   - Strictly upright (`font-style: normal`; italics are prohibited).
   - Tight negative tracking (`-0.04em` on hero display, `-0.02em` to `-0.025em` on section and card headings) gives headlines machined precision.
   - Hero H1 scales fluidly via `clamp(2.65rem, 5.4vw, 4.75rem)` with `line-height: 1.0`.
   - Also drives oversized tabular proof numbers (`stat-lg`: `1.875rem / 30px`, `font-semibold`).
2. **Body & UI — `Plus Jakarta Sans` (`--font-jakarta`, weights 400, 500, 600, 700; default `body`):**
   - Clean humanist geometric sans for editorial paragraphs, case study narratives, navigation links, and button labels.
   - Prose measure is constrained to `62ch–65ch` (`max-w-3xl` / `max-w-xl`) with `1.6–1.65` line height and `-webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility`.
3. **Technical Monospace — `IBM Plex Mono` (`--font-plex-mono`, weights 400, 500, 600; `.font-mono-tech`):**
   - Always enforces `font-variant-numeric: tabular-nums` (`"tnum" 1`) so live scrubber frames (`KATANA.SEQ 000 / 120`), EMVCo TLV wire specs (`T01 L02`), timeline years, and benchmark figures never jitter horizontally.
   - Used for chapter eyebrows (`01 · PRODUCTION SUITE · 2026`), figure captions (`FIG 01`, `FIG 02`), tech stack delimiters (`NestJS / gRPC / Protobuf`), and compact domain tabs.

## Layout

The site follows an editorial vertical monograph rhythm inside a crisp max-width container (`max-w-6xl` = `1152px`), using horizontal gutters of `20px` on mobile (`px-5`) and `40px` on desktop (`md:px-10`).

- **Fixed Top Bar (N9 Edge-aligned):** `60px` height (`h-[60px]`), `z-50`, edge-aligned brand monogram on the left, single-line 5-item nav centered on `md+`, and max 2 right controls (mode toggle + primary Resume CTA), collapsing cleanly into a full-width obsidian drawer below `md`.
- **Section Cadence & Tonal Alternation:**
  1. `ScrollTelemetryHero` (or `WorldExperience` in 3D mode): Sticky `100dvh` HiDPI canvas over a multi-act scroll runway with a fixed `48px` bottom telemetry scrubber bar.
  2. `Projects` (`#work`, `--paper` `#050506`, `py-24 md:py-32`): Asymmetric flagship row (5/7 split with `LondriTopologyDiagram`) followed by a paired 7/5 split (`GrpcTufteChart` inside `.glass-plate` + `QrisWireSpec` inside a bordered obsidian card).
  3. `About` (`#about`, `--surface-1` `#0B0B0E`, `py-24 md:py-32`): 12-column editorial split pairing thesis/discipline prose with an IEEE publication dossier & academic proof block.
  4. `TechStack` (`#stack`, `--paper` `#050506`, `py-24 md:py-32`): Header with right-aligned domain filter tabs; default `Overview` renders a compact 5-column scannable matrix (`lg:grid-cols-5`) eliminating vertical scrolling walls, switching to a 2-column detailed usage view per domain.
  5. `Timeline` (`#journey`, `--paper` `#050506`, `py-24 md:py-32`): Minimalist typographic career log separated by 1px `--border-subtle` hairlines.
  6. `GithubSection` (`#opensource`, `--surface-1` `#0B0B0E`, `py-20 md:py-24`): 5/7 split pairing 2x2 oversized tabular proof numbers with a horizontally scrollable 52-week Twilight Forge contribution heatmap.
  7. `Contact` (`#contact`, `--paper` `#050506`, `pt-24 md:pt-32 pb-14`): Ft5 Statement Footer with bold display availability heading, underlined email link, one-click `Copy Email` button, single-row channel index, and colophon with the `Play 3D R34 Circuit` launcher.

## Elevation & Depth

Depth is architectural and optical rather than drop-shadow heavy:

- **Tonal Ground Separation:** Sections alternate strictly between `#050506` (`--paper`) and `#0B0B0E` (`--surface-1`) separated by `1px solid var(--border-subtle)` (`.section-rule`).
- **Optical Specular Sheen:** Elevated panels (`.glass-plate`, `.hud-glass`, `.btn-secondary`) use a razor-thin `inset 0 1px 0 rgba(255, 255, 255, 0.07)` top highlight to suggest brushed obsidian glass catching overhead light without artificial outer drop shadows.
- **Glass Plate Gradient (`.glass-plate`):** Subtle vertical sheen `linear-gradient(180deg, rgba(255, 255, 255, 0.028) 0%, rgba(11, 11, 14, 0.96) 100%)` over `1px solid var(--border-subtle)`.
- **Frosted HUD Overlay (`.hud-glass`):** `rgba(5, 5, 6, 0.86)` with `backdrop-filter: blur(14px)` and `1px solid var(--border-strong)`, reserved strictly for floating viewport overlays (navbar, katana scrubber bar, 3D HUD).
- **Motion Restraint:** Smooth inertial scrolling via Lenis (`SmoothScrollProvider`), micro-interactions bounded to `120–150ms ease`, tactile press feedback `translateY(1px) scale(0.985)`, and a global `@media (prefers-reduced-motion: reduce)` kill-switch setting animation/transition durations to `0.01ms`.

## Shapes

Geometry is sharply architectural to reinforce precision engineering and katana metallurgy:

- **`0px` (`none`):** Primary architectural plates (`.glass-plate`), case study cards, diagram viewports, IEEE dossier blocks, and heatmap containers. Sharp 90-degree corners create clean editorial grids aligned to 1px hairlines.
- **`1.5px` (`cell`):** GitHub contribution heatmap squares (`8.5px × 8.5px`) for crisp micro-legibility across 365+ cells.
- **`4px` (`sm` / `--radius-sm`):** Compact structural controls — brand `NA` monogram (`24px × 24px`) and `TechStack` domain selector tabs.
- **`6px` (`md` / `--radius-md`):** Primary interactive buttons (`.btn-primary`, `.btn-secondary`), navbar mode switcher, and mobile drawer toggle.
- **`999px` (`pill`):** Custom 6px WebKit scrollbar thumb only. Pill buttons and oversized `16px–24px` card radii are intentionally avoided.

## Components

- **Primary & Secondary Actions (`button-primary`, `button-secondary`):**
  - `button-primary` uses inverted high-contrast titanium ink (`#F5F5F7`) with `#050506` text (`rounded-md: 6px`), brightening to `#FFFFFF` with a subtle forged-gold `1px` ring (`rgba(250, 204, 21, 0.45)`) on hover. Reserve for at most 1–2 focal CTAs per viewport (`Resume`, `Live Demo`).
  - `button-secondary` sits on `rgba(11, 11, 14, 0.82)` with `--border-strong` and top specular sheen; hovering shifts background to `--surface-2` (`#141418`) and border to `--accent-line`.
  - Both share `2px solid var(--accent-bright)` (`#FACC15`) with `2px` offset for `:focus-visible`.
- **N9 Edge-Aligned Navbar (`navbar`, `brand-monogram`, `nav-link`, `nav-mode-toggle`):**
  - Tracks active section via `IntersectionObserver` (`rootMargin: "-30% 0px -60% 0px"`), rendering a flush `2px` `#FACC15` bar aligned to the bottom hairline border.
  - Icons use Lucide React (`14px` / `h-3.5 w-3.5`) paired with text labels; icon-only chrome is limited to the mobile drawer button with explicit `aria-label` and `aria-expanded`.
- **Editorial Data Visualizations (`LondriTopologyDiagram`, `GrpcTufteChart`, `QrisWireSpec`):**
  - Custom inline SVGs and tabular wire specs using monochrome grids (`rgba(255,255,255,0.05–0.16)`), `#FACC15` for primary benchmark curves/nodes, `#A855F7` for comparative baselines, and `#EA580C` for threshold markers (`100 KB HoL`). Every chart includes a monospace `FIG XX` caption and semantic `role="img"` + `aria-label`.
- **Domain Filter Tabs (`domain-tab`, `domain-tab-active`):**
  - Built with `role="tablist"` / `role="tab"` + `aria-selected`. Active state applies `--accent-soft` fill, `--accent-line` border, and `--accent-bright` mono text.
- **GitHub Contribution Heatmap (`heatmap-cell-l1` through `heatmap-cell-l4`):**
  - 7-row `grid-flow-col` grid with `2px` gaps inside a flat `#050506` frame on a `#0B0B0E` band, mapping activity levels 0–4 across the Twilight Forge indigo→rust→molten→gold ramp.
- **Ft5 Statement Footer (`Contact.tsx`):**
  - Lead availability statement in `Space Grotesk` (`h2-statement`), underlined clickable email (`decoration-[var(--accent-line)] decoration-2 underline-offset-8`), accessible `aria-live="polite"` copy button, horizontal mono channel links with diagonal `ArrowUpRight` micro-shift, and colophon.

## Do's and Don'ts

### Do

- **Do** keep ~90%+ of every section in obsidian neutrals (`#050506`, `#0B0B0E`, `#F5F5F7`, `#A1A1AA`) and spend Forged Katana accents (`#FACC15`, `#EA580C`, `#A855F7`) strictly on active indicators, focus rings, data highlights, and subtle thermal borders.
- **Do** alternate section backgrounds (`--paper` vs `--surface-1`) with `1px` `.section-rule` dividers instead of stacking boxed cards inside cards.
- **Do** use `IBM Plex Mono` with `tabular-nums` (`.font-mono-tech`) for all indices, timestamps, frame counters, wire formats, and metric labels.
- **Do** pair crisp Lucide SVG icons (`12px–16px`) with concise text labels and preserve `2px solid #FACC15` `:focus-visible` outlines on every interactive element.
- **Do** keep `Projects`, `About`, `TechStack`, `Timeline`, and `GithubSection` grounded in verifiable artifacts (inline SVG architecture diagrams, Tufte throughput curves, wire-level specs, and real contribution snapshots).

### Don't

- **Don't** add heavy neon outer glows (`box-shadow: 0 0 40px ...`), multi-stop rainbow gradients on text/buttons, or generic SaaS blobs — Twilight Forge derives richness from optical obsidian glass and surgical heat lines.
- **Don't** apply large rounded corners (`rounded-xl`, `rounded-2xl`, `rounded-full`) to cards, diagrams, or primary CTA buttons; keep architectural plates sharp (`0px`) and controls tight (`4px–6px`).
- **Don't** italicize `Space Grotesk` headings or place more than two right-hand actions in the fixed N9 navbar.
- **Don't** use emojis as UI icons, category markers, or status badges; use Lucide vector icons or tabular mono text (`01 ·`, `FIG 02`).
- **Don't** break `prefers-reduced-motion` or trap users inside the optional 3D Circuit mode without an immediate one-click switch back to Editorial Scrollytelling.
