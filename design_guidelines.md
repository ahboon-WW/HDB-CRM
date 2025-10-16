# Design Guidelines: HDB Owner Outreach CRM

## Design Approach

**Selected Approach:** Design System + Modern SaaS Reference  
**Justification:** This is a utility-focused, information-dense productivity tool. Drawing inspiration from Linear's clean aesthetics and Notion's data management patterns, combined with professional CRM best practices.

**Key Design Principles:**
- Clarity over decoration - every element serves a functional purpose
- Consistent interaction patterns for rapid workflow efficiency
- Information hierarchy that guides user attention to critical data
- Professional, trustworthy aesthetic suitable for business operations

---

## Core Design Elements

### A. Color Palette

**Dark Mode (Primary):**
- Background Base: `222 13% 9%` (near-black)
- Background Elevated: `222 13% 12%` (cards, modals)
- Background Subtle: `222 13% 15%` (hover states)
- Border Default: `222 10% 20%`
- Text Primary: `0 0% 95%`
- Text Secondary: `0 0% 65%`
- Text Muted: `0 0% 45%`

**Brand & Status Colors:**
- Primary (Actions/CTAs): `217 91% 60%` (confident blue)
- Success (Won deals): `142 76% 45%`
- Warning (Due tasks): `45 93% 58%`
- Danger (Lost/Overdue): `0 84% 60%`
- Info (Contacted): `200 98% 55%`

**Light Mode:**
- Background Base: `0 0% 98%`
- Background Elevated: `0 0% 100%`
- Background Subtle: `220 13% 96%`
- Border Default: `220 13% 88%`
- Text Primary: `222 13% 12%`
- Text Secondary: `222 13% 35%`

### B. Typography

**Font Families:**
- Primary: Inter (via Google Fonts CDN)
- Monospace: JetBrains Mono (for data fields, IDs)

**Type Scale:**
- Display (Dashboard Title): text-3xl, font-semibold, tracking-tight
- Heading 1 (Section Headers): text-2xl, font-semibold
- Heading 2 (Card Titles): text-lg, font-medium
- Body: text-base, font-normal
- Small (Metadata): text-sm, text-muted
- Micro (Timestamps): text-xs, text-muted, uppercase tracking-wide

### C. Layout System

**Spacing Primitives:** Consistent use of Tailwind units: 2, 4, 6, 8, 12, 16, 20, 24
- Compact spacing (form elements, cards): p-4, gap-4
- Standard sections: p-6, gap-6
- Page-level spacing: p-8, gap-8
- Major sections: py-12 or py-16

**Grid System:**
- Dashboard: Full-width layout with fixed sidebar (w-64)
- Main content: max-w-7xl mx-auto
- Kanban columns: min-w-80, flexible grid
- Forms: max-w-2xl for optimal readability

### D. Component Library

**Navigation:**
- Top bar: Fixed header, h-16, with user profile dropdown (right-aligned)
- Sidebar (optional): Collapsed on mobile, persistent on desktop, dark background
- Breadcrumbs: For deep navigation (Owner > Detail > Edit)

**Cards:**
- Default: Elevated background, rounded-lg (8px), subtle border, p-6
- Kanban cards: Compact variant with p-4, hover:shadow-lg transition, draggable cursor
- Interactive cards: hover:scale-[1.01] transform

**Forms:**
- Input fields: h-10, px-4, rounded-md, focus:ring-2 ring-primary, dark border
- Labels: text-sm font-medium mb-2, required indicator (red asterisk)
- Error states: Red border, text-sm text-danger below field
- Success states: Green checkmark icon, subtle green border
- Form groups: space-y-6 for vertical rhythm

**Buttons:**
- Primary: bg-primary text-white, rounded-md, px-4 py-2, font-medium, hover:brightness-110
- Secondary: border variant, transparent bg, hover:bg-subtle
- Danger: bg-danger for destructive actions
- Icon buttons: p-2, rounded-md, hover:bg-subtle
- Button groups: flex gap-2, justify-end for forms

**Data Display:**
- Tables: Striped rows, hover:bg-subtle, sticky header, sortable columns
- Badges: Pill-shaped status indicators (rounded-full, px-3 py-1, text-xs, font-medium)
- Pipeline stage badges: Color-coded (blue=new, yellow=contacted, green=won, red=lost)
- Avatar placeholders: Initials in colored circles (w-10 h-10)

**Kanban Pipeline:**
- Columns: Vertical flex layout, bg-subtle, rounded-lg, p-4, min-h-screen
- Column headers: Sticky top, with count badge (e.g., "New Leads (5)")
- Drop zones: Dashed border when dragging, min-h-20
- Card spacing: space-y-3 within columns

**Modals/Dialogs:**
- Overlay: backdrop-blur-sm bg-black/50
- Dialog: max-w-2xl, rounded-lg, shadow-2xl, centered
- Header: border-b, p-6, with close button (top-right)
- Footer: border-t, p-6, button group

**Task Components:**
- Task list: Checkbox + description + due date, grouped by status
- Overdue indicator: Red dot or text-danger for past dates
- Checkbox: Custom styled, rounded with smooth check animation

### E. Animations

Use sparingly for functional feedback only:
- Card drag: cursor-grabbing, slight opacity reduction (0.8) while dragging
- Form submission: Button shows spinner, disabled state
- Success toast: Slide in from top-right, auto-dismiss after 3s
- No decorative animations or page transitions

---

## Screen-Specific Guidelines

### Login Page
- Centered card (max-w-md), minimal design
- Replit Auth button: Prominent, branded colors
- Clean white/dark background, no hero image needed

### Dashboard (Kanban View)
- Full-width pipeline board with horizontal scroll on mobile
- Stage columns: Equal width initially, adjustable via drag
- Empty state: Centered illustration with "Add your first lead" CTA
- Quick stats bar above pipeline: Total leads, win rate, tasks due today

### Add/Edit Owner Form
- Two-column layout on desktop (md:grid-cols-2), single column on mobile
- Sections: Contact Info, Property Details, Lead Classification
- Autosave indicator: "Saving..." text or checkmark when done
- Cancel and Save buttons: Right-aligned, space-x-3

### Owner Detail Page
- Split layout: Profile summary (left), Activity feed (right) on desktop
- Profile card: Avatar, name, contact details, stage badge, quick actions
- Tabs: Overview, Tasks, Notes, Activity Log
- Related tasks section: Inline task creation, sortable by due date

---

## Images

**Login Page:** No hero image needed - clean, focused authentication
**Dashboard:** No hero image - functional data workspace
**Empty States:** Use simple icon illustrations (from Heroicons) for empty Kanban columns, not photos
**Owner Avatars:** Generated color-coded initials (no photos in MVP)

This CRM prioritizes **functional clarity and workflow efficiency** over visual storytelling. All design decisions support rapid data entry, clear status visibility, and intuitive task management.