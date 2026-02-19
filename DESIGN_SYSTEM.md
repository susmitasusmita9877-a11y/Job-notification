# KodNest Premium Build System

Design system for a serious B2C product. One mind, no visual drift.

---

## Design philosophy

- **Calm, intentional, coherent, confident**
- Not flashy, not loud, not playful, not hackathon-style
- No gradients, no glassmorphism, no neon colors, no animation noise

---

## Color system

| Role       | Token / usage        | Value    |
|-----------|----------------------|----------|
| Background| `--color-bg`         | `#F7F6F3` (off-white) |
| Primary text | `--color-text`   | `#111111` |
| Accent    | `--color-accent`     | `#8B0000` (deep red) |
| Success   | `--color-success`    | Muted green |
| Warning   | `--color-warning`    | Muted amber |

Use **maximum 4 colors** across the system. Borders and inputs use the same palette (no extra colors).

---

## Typography

- **Headings:** Serif (Lora), large, confident, generous spacing
- **Body:** Sans-serif (Source Sans 3), 16–18px, line-height 1.6–1.8
- **Text blocks:** Max width **720px**
- No decorative fonts, no random sizes

---

## Spacing scale

Only these values: **8px, 16px, 24px, 40px, 64px**

| Token       | Value |
|------------|-------|
| `--space-xs` | 8px  |
| `--space-sm` | 16px |
| `--space-md` | 24px |
| `--space-lg` | 40px |
| `--space-xl` | 64px |

Never use random spacing (e.g. 13px, 27px). Whitespace is part of the design.

---

## Global layout structure

Every page follows this order:

1. **Top Bar** — Project name (left) · Progress Step X / Y (center) · Status badge: Not Started / In Progress / Shipped (right)
2. **Context Header** — One large serif headline, one-line subtext, clear purpose, no hype
3. **Primary Workspace (70%)** — Main product interaction; clean cards, predictable components
4. **Secondary Panel (30%)** — Step explanation, copyable prompt box, actions (Copy, Build in Lovable, It Worked, Error, Add Screenshot)
5. **Proof Footer** — Checklist: □ UI Built □ Logic Working □ Test Passed □ Deployed (each requires user proof)

---

## Components

- **Primary button:** Solid deep red (`--color-accent`). Secondary: outlined, same radius.
- **Hover & radius:** Same effect and border radius everywhere (`--radius: 6px`).
- **Inputs:** Clean borders, no heavy shadows, clear focus state (accent border).
- **Cards:** Subtle border, no drop shadows, balanced padding.

---

## Interaction

- **Transitions:** 150–200ms, ease-in-out. No bounce, no parallax.

---

## Error & empty states

- **Errors:** Explain what went wrong and how to fix it. Never blame the user.
- **Empty states:** Provide the next action. Never feel dead.

---

## File structure

```
design-system/
  index.css      ← Entry (imports all)
  tokens.css     ← Colors, type, spacing, radii, transition
  base.css       ← Reset, typography, focus
  components.css ← Buttons, inputs, cards, badges, proof items, state messages
  layout.css     ← Top bar, context header, workspace, panel, proof footer
```

Link the system with:  
`<link rel="stylesheet" href="design-system/index.css">`
