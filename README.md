# HDB Owner Outreach CRM

A specialized CRM web application for managing HDB flat owner outreach, tracking leads from initial contact to signed deals. Built with React, Node.js/Express, PostgreSQL, and Replit Auth.

## 🚀 Features

### Core Functionality

- **User Authentication**: Secure login using Replit Auth (supports Google, GitHub, X, Apple, and email/password)
- **Lead Management**: Create, update, and view HDB owner profiles with comprehensive contact details
- **Visual Pipeline**: Kanban-style board with drag-and-drop functionality to track deal stages
- **Task Management**: Create follow-up reminders with due dates, linked to specific owner profiles
- **Data Persistence**: All data stored securely in PostgreSQL database (NeonDB)

### Pipeline Stages

1. **New Lead** - Newly acquired leads
2. **Contacted** - Initial contact made
3. **Proposal Sent** - Proposal delivered to owner
4. **Negotiating** - Active negotiations
5. **Won** - Deal closed successfully
6. **Lost** - Deal did not proceed

## 🛠 Technology Stack

### Frontend
- **React** - UI framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling and design system
- **Wouter** - Client-side routing
- **TanStack Query** - Data fetching and caching
- **React Hook Form** - Form management
- **Zod** - Schema validation
- **Shadcn/ui** - UI component library
- **Lucide React** - Icons

### Backend
- **Node.js** - Runtime environment
- **Express** - Web framework
- **PostgreSQL (NeonDB)** - Database
- **Drizzle ORM** - Database ORM
- **Replit Auth (OpenID Connect)** - Authentication
- **Passport.js** - Authentication middleware

## 📦 Setup Instructions

### Prerequisites
- Node.js 20+ installed
- Replit account (for authentication)
- PostgreSQL database provisioned

### Installation

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Set up environment variables**:
   The following environment variables are automatically configured in Replit:
   - `DATABASE_URL` - PostgreSQL connection string
   - `SESSION_SECRET` - Session encryption key
   - `REPL_ID` - Replit application ID
   - `REPLIT_DOMAINS` - Allowed domains for authentication

3. **Push database schema**:
   ```bash
   npm run db:push
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```

   The application will be available at the Replit preview URL (typically `https://<repl-name>.<username>.repl.co`)

## 📁 Project Structure

```
.
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Page components
│   │   ├── hooks/         # Custom React hooks
│   │   ├── lib/           # Utility functions
│   │   └── index.css      # Global styles
│   └── index.html         # HTML entry point
│
├── server/                # Backend Express application
│   ├── db.ts              # Database connection
│   ├── replitAuth.ts      # Authentication setup
│   ├── storage.ts         # Data access layer
│   ├── routes.ts          # API endpoints
│   └── index.ts           # Server entry point
│
├── shared/                # Shared code between frontend and backend
│   └── schema.ts          # Database schema and types
│
└── README.md              # This file
```

## 🔒 Security

- All API endpoints are protected with authentication middleware
- Database queries are scoped to the logged-in user
- Input validation using Zod schemas
- Session-based authentication with secure cookies
- HTTPS enforced in production

## 🎨 Design System

The application follows a modern, professional design with:
- **Inter** font family for clean typography
- **JetBrains Mono** for monospace text (IDs, technical data)
- Consistent spacing and layout patterns
- Responsive design for mobile and desktop
- Dark mode support (automatically follows system preference)
- Accessible color contrasts and interactive elements

## 📊 Database Schema

### Users Table
- `id` - Unique identifier
- `email` - User email
- `firstName` - First name
- `lastName` - Last name
- `profileImageUrl` - Profile picture URL
- `createdAt`, `updatedAt` - Timestamps

### Owners Table
- `id` - Unique identifier
- `userId` - Reference to user
- `name` - Owner name
- `phone` - Contact phone
- `email` - Contact email
- `propertyAddress` - HDB property address
- `leadSource` - How the lead was acquired
- `pipelineStage` - Current deal stage
- `isSeniorLivingCandidate` - Senior living flag
- `createdAt`, `updatedAt` - Timestamps

### Tasks Table
- `id` - Unique identifier
- `ownerId` - Reference to owner
- `description` - Task description
- `dueDate` - Task due date
- `isCompleted` - Completion status
- `createdAt`, `updatedAt` - Timestamps

## 🔌 API Endpoints

### Authentication
- `GET /api/login` - Initiate login flow
- `GET /api/logout` - Log out user
- `GET /api/callback` - OAuth callback
- `GET /api/auth/user` - Get current user

### Owners
- `GET /api/owners` - Get all owners for user
- `GET /api/owners/:id` - Get owner by ID with tasks
- `POST /api/owners` - Create new owner
- `PUT /api/owners/:id` - Update owner

### Tasks
- `POST /api/tasks` - Create new task
- `PUT /api/tasks/:id` - Update task

## 🚦 Usage Guide

### Adding a New Owner
1. Click "Add Owner" button in the dashboard header
2. Fill in the owner details (name, contact info, property address)
3. Select the initial pipeline stage
4. Mark if they're a senior living candidate
5. Click "Create Owner"

### Managing the Pipeline
1. View all owners organized by pipeline stage in the Kanban board
2. Drag and drop owner cards between stages to update their status
3. Click on an owner card to view detailed information

### Creating Follow-Up Tasks
1. Click "Task" button on an owner card, OR
2. Navigate to owner detail page and click "Add Task"
3. Enter task description and due date
4. Task will appear in the owner's detail page
5. Check the checkbox to mark tasks as complete

### Viewing Owner Details
1. Click on an owner's name from the Kanban board
2. View comprehensive owner information
3. See all associated tasks (pending and completed)
4. Edit owner information or add new tasks

## 🎯 Key Features Explained

### Drag-and-Drop Pipeline
The Kanban board supports native HTML5 drag-and-drop:
- Drag owner cards between stages
- Visual feedback during drag operations
- Automatic stage update on drop
- Real-time UI updates

### Task Overdue Indicators
- Tasks display due dates with time
- Overdue tasks are highlighted in red
- Badge indicators for overdue status
- Separate sections for pending and completed tasks

### Real-Time Statistics
Dashboard displays:
- Total number of owners
- Active leads count
- Won deals count
- Win rate percentage

## 🔄 Data Flow

1. **User logs in** via Replit Auth
2. **User profile** is created/updated in database
3. **Owner data** is fetched and displayed in Kanban board
4. **Pipeline updates** trigger database writes and cache invalidation
5. **Tasks** are linked to owners and updated independently
6. **All queries** are scoped to the authenticated user

## 🐛 Troubleshooting

### Database Issues
If you encounter database errors:
```bash
npm run db:push --force
```

### Authentication Issues
- Ensure `REPLIT_DOMAINS` includes your preview URL
- Check that `SESSION_SECRET` is set
- Clear browser cookies and try again

### Build Issues
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

## 🚀 Future Enhancements

Potential features for future iterations:
- **Notes Section**: Add notes to owner profiles for call summaries and meeting notes
- **Advanced Filtering**: Search and filter owners by various criteria
- **Email Integration**: Automated follow-up reminders and notifications
- **Analytics Dashboard**: Conversion metrics and pipeline visualization charts
- **Property Management System (PMS) Integration**: Automated data sync with external systems
- **Export Functionality**: Export owner data and reports
- **Mobile App**: Native mobile application for on-the-go access

## 📝 License

This project is built for personal CRM use. All rights reserved.

## 🙏 Acknowledgments

- Built with [Replit](https://replit.com)
- UI components from [shadcn/ui](https://ui.shadcn.com)
- Icons from [Lucide](https://lucide.dev)

---

**Need Help?** Check the inline code comments for implementation details or refer to the documentation for the frameworks and libraries used.
