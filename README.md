# TeamFlow — Team Task Manager

A production-ready, full-stack task management application featuring Kanban boards, JWT authentication, role-based project access, and real-time drag-and-drop task tracking.

![Dashboard](https://via.placeholder.com/1200x600/0f172a/7c3aed?text=TeamFlow+Dashboard)

---

## ✨ Features

- 🔐 **JWT Authentication** — Secure register/login with bcrypt password hashing
- 📋 **Kanban Board** — Drag-and-drop task management across 4 status columns
- 👥 **Role-Based Access** — Project ADMIN and MEMBER roles with granular permissions
- 📊 **Dashboard** — Live stats: tasks by status, overdue list, recent activity
- 🎯 **Task Priorities** — LOW / MEDIUM / HIGH / URGENT with color-coded badges
- 📅 **Due Date Tracking** — Overdue highlighting and warnings
- 🚀 **Production-Ready** — Railway (backend) + Vercel (frontend) deployment

---

## 🛠️ Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Frontend | React | 18.3.x |
| Build Tool | Vite | 5.2.x |
| Styling | Tailwind CSS | 3.4.x |
| Routing | React Router | 6.23.x |
| Drag & Drop | @dnd-kit/core | 6.1.x |
| HTTP Client | Axios | 1.7.x |
| Backend | Node.js + Express | 4.19.x |
| ORM | Prisma | 5.14.x |
| Database | PostgreSQL | 15+ |
| Auth | JWT (jsonwebtoken) | 9.0.x |
| Hashing | bcryptjs | 2.4.x |
| Validation | express-validator | 7.1.x |

---

## 📁 Project Structure

```
fw3/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # Database schema
│   │   └── seed.js            # Seed script
│   ├── src/
│   │   ├── controllers/       # Request handlers
│   │   ├── middleware/        # Auth, role, validation
│   │   ├── routes/            # Express routers
│   │   ├── utils/             # JWT, error helpers
│   │   └── server.js          # App entry point
│   ├── .env.example
│   ├── Procfile
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── api/               # Axios + per-resource modules
    │   ├── components/        # Reusable UI components
    │   ├── context/           # AuthContext
    │   ├── hooks/             # Custom data hooks
    │   └── pages/             # Route-level pages
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── package.json
```

---

## 🚀 Local Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 15+ running locally (or use Railway)

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd fw3

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment

```bash
# Backend
cd backend
cp .env.example .env
```

Edit `backend/.env`:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/teamflow"
JWT_SECRET="super-secret-key-change-me"
JWT_EXPIRES_IN="7d"
PORT=5000
FRONTEND_URL="http://localhost:5173"
```

```bash
# Frontend (optional for local dev — Vite proxies to localhost:5000)
cd frontend
cp .env.example .env
# No changes needed for local dev
```

### 3. Set Up Database

```bash
cd backend

# Run migrations
npx prisma migrate dev --name init

# Generate Prisma client
npx prisma generate

# Seed demo data
npm run seed
```

### 4. Start Development Servers

```bash
# Terminal 1 — Backend
cd backend
npm run dev   # Runs on http://localhost:5000

# Terminal 2 — Frontend
cd frontend
npm run dev   # Runs on http://localhost:5173
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🌐 Demo Account

| Role | Email | Password |
|------|-------|---------|
| Admin | admin@demo.com | admin123 |
| Member | member@demo.com | member123 |

---

## 📖 API Documentation

All endpoints return: `{ success: boolean, message: string, data?: any, errors?: any[] }`

### Auth (`/api/auth`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /register | ❌ | Register new user |
| POST | /login | ❌ | Login + get JWT |
| GET | /me | ✅ | Get current user |

### Projects (`/api/projects`)

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | / | ✅ | Member | List user's projects |
| POST | / | ✅ | Any | Create project |
| GET | /:id | ✅ | Member | Get project + members |
| PATCH | /:id | ✅ | Admin | Update project |
| DELETE | /:id | ✅ | Admin | Delete project |
| POST | /:id/members | ✅ | Admin | Add member |
| DELETE | /:id/members/:userId | ✅ | Admin | Remove member |

### Tasks (`/api/tasks`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | /project/:projectId | ✅ | List tasks (supports ?status=&priority=&assigneeId=&overdue=true) |
| POST | /project/:projectId | ✅ | Create task |
| GET | /:id | ✅ | Get single task |
| PATCH | /:id | ✅ | Update task (assignee or admin) |
| DELETE | /:id | ✅ | Delete task (admin only) |

### Dashboard (`/api/dashboard`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | / | ✅ | Get stats: projects, tasksByStatus, overdueTasks, recentTasks |

---

## 🚢 Deployment

### Backend → Railway

1. Push code to GitHub
2. Create new Railway project → **Deploy from GitHub**
3. Add **PostgreSQL** plugin from Railway marketplace
4. Set environment variables in Railway dashboard:
   ```
   DATABASE_URL=<auto-set by Railway PostgreSQL>
   JWT_SECRET=<strong-random-secret>
   JWT_EXPIRES_IN=7d
   PORT=5000
   FRONTEND_URL=https://your-app.vercel.app
   NODE_ENV=production
   ```
5. Add start command: `node src/server.js`
6. After deploy, run migrations:
   ```bash
   railway run npx prisma migrate deploy
   railway run npm run seed
   ```

### Frontend → Vercel

1. Push frontend to GitHub (or same repo)
2. Import project in [Vercel](https://vercel.com)
3. Set **Root Directory** to `frontend`
4. Set environment variable:
   ```
   VITE_API_URL=https://your-backend.railway.app/api
   ```
5. Build command: `npm run build`
6. Output directory: `dist`
7. Deploy!

---

## 🔒 Security Notes

- Passwords are never returned in API responses
- All protected routes verify JWT before processing
- Users can only access projects they are members of
- Task assignees must be project members
- Role checks enforced at middleware level for all admin-only operations
- CORS configured with origin whitelist
- Secrets loaded via dotenv — never hardcoded

---

## 📝 License

MIT
