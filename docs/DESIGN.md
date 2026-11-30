# CoRE Design System & Website Guidelines

> **Project:** CoRE (Center of Research and Excellence) Platform  
> **Design direction:** Clean, linear, and quietly confident — inspired by the clarity and usability of Notion.  
> **Typography:** JetBrains Mono

## 1. Design principles

1. **Content first:** Keep pages focused on projects, events, people, and research. Use clear headings and concise copy instead of decorative filler.
2. **Quiet interfaces:** Favor open space, fine dividers, restrained surfaces, and consistent alignment. Avoid gradients, glow effects, heavy shadows, and unnecessary decoration.
3. **Predictable structure:** Use familiar navigation, readable page hierarchy, and consistent component behavior throughout the site.
4. **Responsive by default:** Make layouts work from 360px mobile screens upward. Keep controls comfortable to tap and content easy to scan at every width.
5. **Accessible interaction:** Preserve visible focus, sufficient contrast, semantic structure, and reduced-motion preferences.

## 2. Color system

Use the neutral palette below as the complete visual foundation. Apply colors through semantic roles rather than choosing arbitrary values in individual components.

### Neutral palette

| Name | HEX | Name | HEX |
|---|---|---|---|
| Absolute Black | `#000000` | Neutral Grey | `#858585` |
| Obsidian | `#050505` | Silver | `#A3A3A3` |
| Carbon | `#101010` | Aluminium | `#BDBDBD` |
| Graphite | `#1A1A1A` | Platinum | `#D4D4D4` |
| Charcoal | `#292929` | Mist | `#E8E8E8` |
| Gunmetal | `#404040` | Off-White | `#F5F5F5` |
| Slate | `#666666` | Pure White | `#FFFFFF` |

### Semantic roles

| Role | Dark — Obsidian | Light — Swiss Editorial |
|---|---|---|
| Background | `#050505` | `#FFFFFF` |
| Secondary background | `#101010` | `#F5F5F5` |
| Card | `#1A1A1A` | `#F0F0F0` |
| Elevated surface | `#242424` | `#E8E8E8` |
| Primary text | `#FFFFFF` | `#050505` |
| Secondary text | `#BDBDBD` | `#404040` |
| Tertiary text | `#A3A3A3` | `#666666` |
| Dividers | `#292929` | `#D4D4D4` |
| Borders | `#404040` | `#BDBDBD` |

Use the theme roles consistently across the site. Keep surfaces flat; use a subtle border or divider to establish hierarchy rather than a shadow. The light theme's card and elevated surface values are `#F0F0F0` and `#E8E8E8` respectively.

## 3. Typography

Use **JetBrains Mono** throughout the interface, including headings, body copy, labels, and controls. Provide a monospace fallback if the font cannot load. Keep the typographic hierarchy clear through size, weight, and spacing rather than mixing typefaces or relying on all-caps text.

| Element | Desktop | Mobile | Weight | Line height |
|---|---:|---:|---:|---:|
| Display | `2.5rem` / 40px | `2rem` / 32px | 600–700 | 1.15 |
| Heading 1 | `2rem` / 32px | `1.75rem` / 28px | 600 | 1.25 |
| Heading 2 | `1.5rem` / 24px | `1.25rem` / 20px | 600 | 1.3 |
| Heading 3 | `1.125rem` / 18px | `1rem` / 16px | 600 | 1.4 |
| Body | `0.9375rem` / 15px | `0.9375rem` / 15px | 400 | 1.6 |
| Small / metadata | `0.8125rem` / 13px | `0.8125rem` / 13px | 400–500 | 1.5 |

Keep paragraphs comfortably readable and limit long-form text to a moderate line length. Use weight sparingly so that headings and actions remain distinct.

## 4. Layout and spacing

- Use a consistent spacing scale based on 4px: `4`, `8`, `12`, `16`, `24`, `32`, `48`, and `64px`.
- Align page titles, section content, and navigation to a shared content grid.
- Keep the main reading column focused; allow wider layouts for project galleries and dashboards only when the content benefits from them.
- Prefer simple columns and responsive grids. Collapse multi-column layouts to one column on narrow screens without changing content order.
- Use generous page-level whitespace and compact, consistent spacing within related controls and groups.
- Separate sections with whitespace and a 1px divider; do not box every group of content.

## 5. Components and interaction patterns

### Navigation

Use a compact, predictable navigation with clear current-page indication. On mobile, keep primary navigation easy to reach and avoid overcrowding the header. Use text labels for essential destinations.

### Buttons and links

- **Primary action:** High-contrast text on a theme-appropriate neutral surface, with a clear label and restrained border treatment.
- **Secondary action:** Plain text or an outlined button; use only when it is visually distinct from the primary action.
- **Links:** Underline on hover and retain a visible keyboard focus indicator. Do not rely on color alone to identify links.
- Provide a minimum 44 × 44px interactive target on touch screens.
- Use consistent hover, pressed, disabled, and focus states; do not use glow or scaling effects.

### Cards and lists

Use cards only when content needs grouping or a distinct action. Keep cards flat, with a subtle border or surface contrast, and use consistent padding. For lists, prefer clean rows with aligned labels, metadata, and dividers.

- **Project:** Title, concise summary, relevant technology labels, and clear links to the live project or repository when available.
- **Event:** Title, date, status, concise details, and a registration action when registration is available.
- Keep metadata secondary to the title and primary content. Avoid decorative badges that do not communicate useful information.

### Forms

Use plainly labeled fields with a visible border and a clear focus state. Keep validation messages adjacent to the relevant field and explain how to resolve an error. Disabled and required states must be communicated in text as well as visually.

### Empty and loading states

Explain what is missing and provide a useful next action where possible. Loading placeholders should match the final content's layout and must not flash or animate excessively.

## 6. Motion

Motion should provide feedback, not decoration. Use brief transitions for state changes and avoid parallax, looping animation, large movement, or animated page transitions. Respect system motion preferences:

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

## 7. Accessibility

Target WCAG 2.1 AA. Maintain at least 4.5:1 contrast for normal text and 3:1 for large text and meaningful interface graphics. Check each semantic text/surface pairing in both themes.

- Use semantic landmarks and a logical heading order, with one page-level `<h1>`.
- Make all functionality keyboard-accessible and provide a visible focus indicator.
- Give informative images meaningful alternative text; use empty alternative text for decorative images.
- Do not use color as the only way to communicate status, errors, or selection.
- Give form controls persistent, programmatic labels and associate errors with their fields.
- Support zoom and reflow on small screens without hiding content or requiring horizontal scrolling.
