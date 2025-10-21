# HDB Owner Outreach CRM

## Overview

HDB Owner Outreach CRM is a specialized customer relationship management system designed for real estate professionals managing HDB (Housing Development Board) flat owner outreach. The application provides lead tracking through a visual pipeline, task management for follow-ups, and comprehensive contact management. Built as a modern SaaS productivity tool, it emphasizes clarity, consistent interaction patterns, and professional aesthetics suitable for business operations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework Stack:**
- React 18+ with TypeScript for type-safe component development
- Vite as the build tool and development server
- Wouter for lightweight client-side routing (alternative to React Router)

**State Management:**
- TanStack Query (React Query) for server state management, data fetching, and caching
- React Hook Form for form state management
- No global state library (relying on React Query's cache and React context where needed)

**UI Component System:**
- Shadcn/ui component library with the "new-york" style preset
- Radix UI primitives for accessible, unstyled component foundations
- Tailwind CSS for styling with custom design tokens
- CVA (class-variance-authority) for component variant management

**Design System:**
- Dark mode primary with light mode support
- Custom HSL-based color palette defined in CSS variables
- Inter font family for primary text, JetBrains Mono for monospace/data fields
- Elevation system using semi-transparent overlays (`--elevate-1`, `--elevate-2`)

**Key UI Patterns:**
- Kanban board with drag-and-drop for pipeline management
- Calendar view with month/week/day views for task visualization
- Dialog-based forms for creating/editing owners and tasks
- Toast notifications for user feedback
- Responsive design with mobile breakpoint at 768px

### Backend Architecture

**Server Framework:**
- Express.js running on Node.js 20+
- ES modules (type: "module" in package.json)
- Custom Vite integration for development HMR and SSR-like template handling

**API Design:**
- RESTful API endpoints under `/api` prefix
- Session-based authentication (no JWT tokens)
- Authentication middleware (`isAuthenticated`) protecting all data routes
- Structured error handling with status codes and JSON responses

**Authentication:**
- Replit Auth using OpenID Connect (OIDC) protocol
- Passport.js for authentication middleware integration
- Supports multiple OAuth providers: Google, GitHub, X (Twitter), Apple, email/password
- User session stored server-side in PostgreSQL via connect-pg-simple

**Request Flow:**
1. Client makes authenticated request with session cookie
2. Express middleware logs request/response timing and payload (truncated at 80 chars)
3. `isAuthenticated` middleware validates session and user claims
4. Route handler processes request using storage layer
5. Response sent as JSON with appropriate status codes

### Data Storage

**Database:**
- PostgreSQL (hosted on NeonDB)
- WebSocket-enabled connection via `@neondatabase/serverless` with `ws` library
- Connection pooling using pg Pool

**ORM:**
- Drizzle ORM for type-safe database operations
- Schema-first approach with TypeScript inference
- Drizzle Kit for migrations (output to `./migrations` directory)

**Schema Design:**

*Core Tables:*
- `sessions` - Session storage (required for Replit Auth)
  - sid (primary key), sess (jsonb), expire (timestamp with index)

- `users` - User profiles (required for Replit Auth)
  - id (uuid primary), email (unique), firstName, lastName, profileImageUrl
  - Upsert pattern: updates existing users on conflict

- `owners` - HDB flat owner contacts
  - Belongs to userId (foreign key with cascade delete)
  - Contact fields: name, email, phone
  - Property fields: propertyAddress, postalCode (6-digit Singapore postal code), district (auto-populated from postal code)
  - Pipeline stage tracking with enum-like varchar
  - Lead source tracking with predefined options (Referral, Cold Call, Website, Social Media, Advertisement, Walk-in, Other)
  - Referrer name tracking (required when lead source is "Referral")
  - Senior living candidate boolean flag
  - Timestamps: createdAt, updatedAt

- `tasks` - Follow-up tasks linked to owners
  - Belongs to ownerId (foreign key with cascade delete)
  - description, dueDate, isCompleted (boolean)
  - Timestamps: createdAt, updatedAt

*Relationships:*
- One user → Many owners (cascade delete)
- One owner → Many tasks (cascade delete)
- Drizzle relations defined for type-safe joins

**Data Access Layer:**
- Storage interface (`IStorage`) abstracting database operations
- `DatabaseStorage` implementation using Drizzle queries
- Row-level security through userId filtering on all queries
- Zod schemas derived from Drizzle schema for validation

**Pipeline Stages:**
Defined as const enum for type safety:
1. New Lead
2. Contacted  
3. Proposal Sent
4. Negotiating
5. Won
6. Lost

### External Dependencies

**Authentication Service:**
- Replit Auth (OpenID Connect provider)
- Discovery endpoint: `https://replit.com/oidc` (configurable via ISSUER_URL)
- Session management with 7-day TTL
- Automatic token refresh handling

**Database Service:**
- NeonDB (serverless PostgreSQL)
- Connection string via DATABASE_URL environment variable
- WebSocket support for real-time capabilities

**Third-Party Libraries:**

*Core Functionality:*
- `express-session` + `connect-pg-simple` for session storage
- `passport` + `openid-client` for OIDC authentication
- `memoizee` for caching OIDC configuration

*Frontend Data:*
- `@tanstack/react-query` for data synchronization
- `react-hook-form` for form handling
- `zod` for runtime validation
- `drizzle-zod` for schema-to-validation conversion

*UI Components (all @radix-ui):*
- Dialog, Dropdown Menu, Popover, Toast, Tooltip
- Form controls: Checkbox, Select, Radio Group, Switch, Slider
- Layout: Accordion, Tabs, Separator, Scroll Area

*Utilities:*
- `date-fns` for date manipulation
- `clsx` + `tailwind-merge` for className composition
- `cmdk` for command palette pattern
- `lucide-react` for icon system
- `react-big-calendar` + `moment` for calendar visualization
- `@types/react-big-calendar` for calendar TypeScript definitions

**Build & Development Tools:**
- `tsx` for TypeScript execution in development
- `esbuild` for server bundling in production
- Vite plugins: runtime-error-modal, cartographer (Replit devtools), dev-banner

**Environment Variables Required:**
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Session encryption key
- `REPL_ID` - Replit project identifier (for OIDC client ID)
- `REPLIT_DOMAINS` - Allowed domains for OIDC callbacks
- `ISSUER_URL` - OIDC provider URL (optional, defaults to Replit)

## Core Features

### Pipeline Management
- Visual Kanban board with six pipeline stages (New Lead, Contacted, Proposal Sent, Negotiating, Won, Lost)
- Drag-and-drop functionality for moving owners between stages
- Stage-based filtering and analytics

### Task Management
- Create follow-up tasks linked to specific owners
- Task due dates with datetime picker
- Task completion tracking (isCompleted boolean)
- Overdue task highlighting in calendar view

### Calendar View
- Month, week, and day view modes using react-big-calendar with drag-and-drop addon
- Tasks displayed on calendar with color coding:
  - Primary color: Active tasks
  - Muted color: Completed tasks (60% opacity)
  - Destructive color: Overdue tasks
- Click on tasks to navigate to owner detail page
- Quick task creation: Click on any calendar slot to create a new task
  - Opens dialog with owner selection
  - Pre-fills due date based on clicked slot
  - Validates task data before creation
- Drag-and-drop to reschedule: Drag tasks to new dates to update due dates
  - Updates task due date via PUT /api/tasks/:id
  - Shows toast notification on success
  - Invalidates cache for real-time updates
- Custom CSS styling to match application design system
- Navigation controls (previous/next/today buttons)
- Route: `/calendar`

### Postal Code to District Mapping
- Automatic district assignment based on Singapore postal codes
- Separate postal code field (6-digit Singapore postal code format)
- Property address field for street address only (postal code entered separately)
- District auto-population using first 2 digits of postal code (sector mapping)
- Comprehensive mapping covering all Singapore districts:
  - Central Area (Raffles Place, Marina, Tanjong Pagar, etc.)
  - East (Bedok, Katong, Geylang, Changi, Tampines, Pasir Ris)
  - West (Jurong, Clementi, Bukit Panjang)
  - North (Woodlands, Yishun, Sembawang, Seletar)
  - Central regions (Orchard, Novena, Bishan, Ang Mo Kio, etc.)
- Real-time auto-fill: District updates as user types postal code
- Fallback to manual entry if postal code not recognized
- Utility functions: `mapPostalCodeToDistrict()`, `extractPostalCode()`, `autoPopulateDistrict()`

### Search & Filtering
- Real-time search across owner names, emails, and phone numbers
- Debounced search input (300ms) to optimize API calls
- Multi-select filters for:
  - Pipeline stages (New Lead, Contacted, Proposal Sent, etc.)
  - Lead sources (Referral, Cold Call, Website, Social Media, Advertisement, Walk-in)
  - Tags (custom user-created tags with color indicators)
  - Districts (dynamically populated from owner records, auto-mapped from postal codes)
- Senior Living Candidate boolean filter for specialized targeting
- Filter state synchronized with frontend, applied on backend
- Tag filtering uses JOIN query with ownerTags junction table
- District filtering uses indexed lookup for efficient queries
- Unique districts endpoint (/api/owners/districts/unique) provides available district options
- Results count display with active filter badges
- Clear all filters button to reset view

### Analytics Dashboard
- Conversion rate tracking by pipeline stage
- Lead source performance analysis
- Pipeline velocity metrics (average time in stage)
- Win/loss trend analysis over time
- Interactive charts using Recharts library (line, bar, pie charts)
- Date range selector for trend analysis
- Key metrics cards (total owners, active leads, won deals, win rate)
- Route: `/analytics`

### Notes/Comments System
- Add, edit, and delete notes on owner detail pages
- Pin important notes to top of list
- Note metadata: author, timestamp (created/updated)
- Full CRUD operations with user scoping
- Notes table with ownerId and userId foreign keys

### Team Collaboration (Admin Only)
- Admin-managed user accounts with role-based access
- Team member assignment to owners
- User profile display with avatars
- Admin-only Teams page for user management (create/disable users)
- Route: `/teams` (admin only)

### Tags/Categories System
- User-scoped tag library with CRUD operations
- Color-coded tags with 8 preset colors (hex format)
- Add/remove tags from owners via TagSelector component
- Tag management dialog accessible from dashboard header
- Tag ownership verification for security
- Tag analytics tracking (owner count per tag)
- Tags displayed as colored badges on owner cards
- Database tables: tags, ownerTags (junction table)

### Referral Tracking & Analytics
- Predefined lead source options in owner form (Referral, Cold Call, Website, etc.)
- Conditional referrer name input when "Referral" is selected as lead source
- Referrer name field required when lead source is "Referral"
- Referral analytics page displaying:
  - Summary metrics: Total referrals, successful referrals, average success rate
  - Referrer performance table with columns:
    - Referrer name
    - Total leads referred
    - Won leads (successful conversions)
    - Success rate percentage
    - Most recent referral date
  - Referrers sorted by total leads (top performers first)
  - Visual badges for metrics with color coding based on performance
  - Empty state for when no referrals exist
- Route: `/referrals`
- Accessible via "Referrals" button in dashboard header navigation