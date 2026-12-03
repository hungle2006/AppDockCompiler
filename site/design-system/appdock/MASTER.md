# AppDock UI — release 6.0

The product is a small application library with a firmware workspace and an installable web shell. The implementation uses plain HTML, CSS and ES modules.

## Design direction

A light mineral canvas, an ink navigation rail, and a contrasting orange primary action. This is a utility interface: short headings, explicit actions, no promotional slogans or fabricated application counts.

The user requested UI/UX Pro Max. Guidance was read from `nextlevelbuilder/ui-ux-pro-max-skill`, commit `eceaaca451febd5d6928f7edde90809ad20d7831`, particularly `.claude/skills/ui-ux-pro-max/SKILL.md`, `references/quick-reference.md` and `references/pro-rules.md`. The design-system search was run for the product direction. Its landing-page pattern did not fit this application, so that pattern was not used. Applicable guidance: semantic design tokens, contrast, 4/8px spacing rhythm, consistent SVG family, touch spacing, keyboard focus, and responsive reflow. The final palette and typography below are product-specific decisions, validated in the implemented pages.

## Tokens

| Role | Light | Dark |
| --- | --- | --- |
| Canvas | #F3F4F0 | #101B21 |
| Surface | #FFFFFF | #19282F |
| Text | #18262E | #EDF3EE |
| Secondary text | #58666D | #AFC0C4 |
| Primary action | #ED6A32 | #FF9461 |
| Text on primary action | #15232B | #15232B |
| Links | #2856B6 | #A1C2FF |
| Navigation | #15232B | #0C161C |
| Control border | #7E8C94 | #77909A |

Representative contrast ratios: light body text 15.49:1 on white; secondary text 5.94:1 on white and 5.38:1 on canvas; primary action text 5.13:1; dark body text 13.46:1; dark secondary text 8.05:1; dark primary action text 7.39:1. Disabled states are visually distinct and remain disabled semantically.

Font: self-hosted Manrope variable, Latin and Vietnamese subsets, `font-display: swap`. Code retains a system monospace stack. Body text is 14–16px; labels are 12–13px; small metadata is 10–12px. Mobile text inputs use 16px. Headings follow a clear h1/h2/h3 structure.

Spacing: 4, 8, 12, 16, 20, 24, 32, 40 and 48px. Desktop content gutter 40px; tablet 24px; phone 16px. Surface padding 24px desktop / 20px phone. Adjacent controls use 8–12px gaps and touch controls are at least 44px tall. Navigation and dialog controls retain visible focus rings.

Icons: Phosphor regular 2.1.1, local SVG sprite, with equivalent meanings across all pages. Icons next to text are decorative; icon-only controls have accessible names. Font and icon licenses are retained under `site/licenses`.

## Pages

- Library: a single heading, two real quick-access cards, search and filters, and a concise empty state. Cards and administration dialogs use the same control system.
- Firmware: library/configuration split on desktop, stacked on phones. Full program information, preflight details and post-flash Firebase pairing remain accessible through disclosure controls. Configuration, upload-mode values, confirmations and firmware logic are retained.
- Firmware administration: the editor remains dark for code; fields, board choices, dialogs and destructive actions follow the shared theme tokens.
- Installation: the same navigation and colors, with explicit Android, iOS and desktop instructions and the existing browser installation flow.
- ESP Light pairing: consistent forms and USB status. Pairing security information and hardware limitations remain available.
- HTML runner: a compact back control and shared typography; the sandboxed application content is unchanged.

## Behavior

At widths below 1024px the rail becomes an inert, off-canvas drawer. Opening it moves focus into the drawer; Tab stays within it; Escape restores focus to the menu control. A four-item bottom navigation reserves content space and safe-area clearance. Keyboard scroll padding keeps focused controls clear of the bottom bar.

Themes share one preference across the library, firmware, installation and pairing screens. Reduced-motion preferences suppress decorative transitions. The service worker caches the shared design assets, icons and fonts; API responses remain outside the cache.
