---
name: EduTrack AI
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#444651'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#757682'
  outline-variant: '#c5c5d3'
  surface-tint: '#4059aa'
  primary: '#00236f'
  on-primary: '#ffffff'
  primary-container: '#1e3a8a'
  on-primary-container: '#90a8ff'
  inverse-primary: '#b6c4ff'
  secondary: '#0051d5'
  on-secondary: '#ffffff'
  secondary-container: '#316bf3'
  on-secondary-container: '#fefcff'
  tertiary: '#0d0097'
  on-tertiary: '#ffffff'
  tertiary-container: '#2724b8'
  on-tertiary-container: '#a1a4ff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dce1ff'
  primary-fixed-dim: '#b6c4ff'
  on-primary-fixed: '#00164e'
  on-primary-fixed-variant: '#264191'
  secondary-fixed: '#dbe1ff'
  secondary-fixed-dim: '#b4c5ff'
  on-secondary-fixed: '#00174b'
  on-secondary-fixed-variant: '#003ea8'
  tertiary-fixed: '#e1e0ff'
  tertiary-fixed-dim: '#c0c1ff'
  on-tertiary-fixed: '#07006c'
  on-tertiary-fixed-variant: '#2f2ebe'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 10px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.04em
  data-display:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.03em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style
The design system establishes a high-trust, focused, and proactive academic management experience. Combining high-utility data density with modern editorial clarity, it balances academic authority against encouraging, non-punitive guidance. 

The aesthetic is Modern Functional with deliberate Soft-Tech influences: crisp white floating cards, surgical micro-borders, deep trustworthy indigos, and vivid semantic signals for early intervention metrics. The interface instills calm focus, structured transparency, and urgency without anxiety—shifting students from passive tracking to actionable academic self-direction.

## Colors
The palette leverages deep academic blue for grounding hierarchy and structure, paired with an energetic electric blue to guide interactions and forward navigation. A distinctive indigo-violet tone is dedicated exclusively to AI-assisted predictions, synthetic diagnostics, and predictive recommendations.

### Semantic Status & Risk System
- **Low Risk (Safe / Target Met):** Emerald (`#10B981`) paired with light mint surfaces (`#ECFDF5`).
- **Medium Risk (Attention Needed):** Amber (`#F59E0B`) paired with soft gold surfaces (`#FFFBEB`).
- **High Risk (Early Warning / Critical):** Rose (`#EF4444`) paired with light blush surfaces (`#FEF2F2`).
- **AI Synthesis & Predictive Insight:** Violet-Indigo (`#6366F1`) paired with ethereal periwinkle surfaces (`#EEF2FF`).

### Neutral Hierarchy
- **Canvas Base:** `#F8FAFC`
- **Surface (Cards, Bottom Sheets):** `#FFFFFF`
- **Surface Subtle:** `#F1F5F9`
- **Border Default:** `#E2E8F0`
- **Border Focus / Active:** `#CBD5E1`
- **Text Primary:** `#0F172A`
- **Text Secondary:** `#475569`
- **Text Muted / Tertiary:** `#94A3B8`

## Typography
Plus Jakarta Sans provides high clarity and approachable geometric structure for headings, summaries, and narrative coaching copy. Inter serves as the precise operational engine for numerical grade summaries, timeline dates, tabular charts, tags, and small-scale risk indicators. 

Numbers and metrics must always render with tabular lining numerals (`tnum`) enabled to prevent horizontal shifting across live data updates and score rings.

## Layout & Spacing
The layout relies on a mobile-first fluid single-column structure designed for thumb-reach ergonomics, with dynamic multi-column expansion for larger viewport tiers.

- **Mobile (<640px):** Single vertical flow with a fixed 16px (`1rem`) canvas margin and 16px gutter spacing between nested modules. Bottom content preserves an 80px safe area clearance above the floating bar.
- **Tablet (640px - 1024px):** 6-column grid with 24px outer margins and 16px gutters. Dashboard modules split into a primary 4-column feed (tasks, performance metrics) and a 2-column contextual sidebar (AI risk alerts, calendar).
- **Desktop (>1024px):** 12-column grid constrained to a maximum width of 1280px with 32px gutters and auto-centered layout margins.

## Elevation & Depth
Depth is created through clean, high-luminance surface separation using crisp low-contrast outlines and atmospheric ambient drop shadows rather than heavy layering.

- **Level 0 (Canvas):** Pure `#F8FAFC`.
- **Level 1 (Card & Module Surfaces):** Pure `#FFFFFF` resting on canvas, bound by a 1px border (`#E2E8F0`) and backed by a tinted ambient shadow: `box-shadow: 0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.02)`.
- **Level 2 (Active Cards & Dropdowns):** Subtle elevated surface with a diffused shadow: `box-shadow: 0 4px 6px -1px rgba(15, 23, 42, 0.06), 0 2px 4px -2px rgba(15, 23, 42, 0.04)`.
- **Level 3 (Modals & Bottom Navigation Bars):** Floating elements utilizing high diffusion and border reinforcement: `box-shadow: 0 10px 15px -3px rgba(15, 23, 42, 0.08), 0 4px 6px -4px rgba(15, 23, 42, 0.03)` with a semi-opaque backdrop blur of `backdrop-filter: blur(12px)`.
- **Level 4 (Critical Early Warning Banners):** Micro-offset with high-salience colored ambient halos: `box-shadow: 0 4px 14px 0 rgba(239, 68, 68, 0.15)`.

## Shapes
A unified rounded geometry balances technical precision with friendly usability. Standard containers and interactive cards feature 16px (`rounded-lg`) corner radii to maintain soft boundaries on high-density mobile viewports. Micro-elements like chips, badges, status indicators, and icon wrappers utilize full circular or pill styling (`rounded-full`) to immediately differentiate metadata from layout structures.

## Components

### Buttons
- **Primary:** Solid `#1E3A8A` or `#2563EB` fill with white text, 12px vertical padding, 10px corner radius, and subtle active state compression (`scale(0.98)`).
- **Secondary:** Surface `#FFFFFF`, 1px outline of `#E2E8F0`, text `#1E3A8A`. Hover/Active background shifts to `#F8FAFC`.
- **AI Action Button:** Subtle gradient transition from `#2563EB` to `#6366F1` with white text, featuring an inline 16px sparkle or predictive icon.

### Risk Alert Badges
- Pill-shaped (`rounded-full`) inline elements with 4px vertical by 10px horizontal padding.
- Employs light status container tints (`#FEF2F2` for High Risk, `#FFFBEB` for Medium Risk, `#ECFDF5` for Low Risk) housing dark, high-contrast text (`#991B1B`, `#92400E`, `#065F46`).
- Prefixed with a 6px solid colored circular indicator dot.

### AI Insight Callout Cards
- Distinct surface treatment featuring an ultra-subtle border stroke in `#C7D2FE` paired with a background tint of `#F5F7FF`.
- Left-aligned vertical 3px accent bar in `#6366F1`.
- Contains a bold header paired with predictive diagnostic text and a direct shortcut button (e.g., "Schedule Tutoring" or "Review Quiz 2 Deficits").

### Score Progress Rings & Bars
- **Circular Indicators:** Used for overall GPA and cumulative completion. Track width is 6px to 8px with a muted `#E2E8F0` track base and active stroke tinted strictly according to the risk status of that specific course.
- **Linear Progress Bars:** 6px track height, fully rounded caps, displaying projected score thresholds via small dotted target ticks at target score intervals.

### Task Checklist Items
- Minimum 48px target height for touch accessibility.
- Checkbox uses a 20px rounded square (`rounded-md`) with 1.5px border (`#CBD5E1`). On completion, fills with `#10B981` and applies a clean strike-through and text attenuation (`#94A3B8`) to the task label.
- Trailing risk impact tag (e.g., "+4% Final Grade Impact").

### Navigation Bars
- **Bottom Navigation Bar:** Floating dock positioned 12px above bottom screen margin with 16px horizontal margins. Constructed with `#FFFFFF` at 92% opacity, `backdrop-filter: blur(16px)`, rounded to 24px, and framed by a 1px `#E2E8F0` border.
- Four core destinations: 
  1. **Overview (Dashboard)**
  2. **Courses (Learning & Grades)**
  3. **Predictions (AI Risk & Forecasting)**
  4. **Tasks (Checklist & Schedule)**
- Active tab displays a solid `#2563EB` icon with a subtle 4px dot below; inactive tabs render in `#64748B`.