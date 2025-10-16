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
  - Property fields: flatType, address, blockNumber, interests
  - Pipeline stage tracking with enum-like varchar
  - Lead source tracking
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