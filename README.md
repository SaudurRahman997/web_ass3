# PropCRM — Lead Management System

A full-stack real estate CRM built with **Next.js 14**, **MongoDB**, **NextAuth**, and **Tailwind CSS**.

## Features
- 🔐 Authentication (signup/login with bcrypt + JWT)
- 👥 Role-Based Access Control (Admin / Agent)
- 📋 Full Lead CRUD (Create, Read, Update, Delete)
- 🔥 Automatic Lead Scoring (High / Medium / Low)
- 🎨 Dark theme UI with polished design

---

## ⚡ Quick Start

### Step 1 — Prerequisites

Install these on your machine if not already installed:
- [Node.js v18+](https://nodejs.org) — check with `node -v`
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) — or use [MongoDB Atlas](https://cloud.mongodb.com) (free cloud)

### Step 2 — Open in VS Code

```bash
# Open the project folder in VS Code terminal
cd crm-app
```

### Step 3 — Install dependencies

```bash
npm install
```

### Step 4 — Configure environment

The `.env.local` file is already created with defaults. If using **MongoDB Atlas**, update the URI:

```env
# .env.local
MONGODB_URI=mongodb://localhost:27017/crm_app   # local MongoDB
# or for Atlas:
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/crm_app

NEXTAUTH_SECRET=your-super-secret-key-change-this-in-production-min-32-chars
NEXTAUTH_URL=http://localhost:3000
```

### Step 5 — Seed demo data (optional but recommended)

```bash
node scripts/seed.js
```

This creates:
- **Admin:** admin@demo.com / admin123
- **Agent:** agent@demo.com / agent123
- 8 sample leads with varying budgets

### Step 6 — Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 🏗 Project Structure

```
crm-app/
├── app/
│   ├── (auth)/
│   │   ├── login/         # Login page
│   │   └── signup/        # Signup page
│   ├── dashboard/
│   │   ├── page.tsx       # Dashboard home (stats)
│   │   └── leads/
│   │       ├── page.tsx       # Lead list
│   │       ├── new/page.tsx   # Create lead
│   │       └── [id]/page.tsx  # View/edit lead
│   ├── api/
│   │   ├── auth/[...nextauth]/  # NextAuth
│   │   ├── leads/               # Lead CRUD API
│   │   └── users/               # User API
│   ├── layout.tsx
│   └── globals.css
├── components/
│   └── Sidebar.tsx
├── lib/
│   ├── auth.ts        # NextAuth config
│   ├── db.ts          # MongoDB connection
│   └── scoring.ts     # Lead scoring logic
├── models/
│   ├── User.ts        # User model (bcrypt pre-save)
│   └── Lead.ts        # Lead model (auto-scoring)
├── types/
│   └── index.ts
├── scripts/
│   └── seed.js        # Demo data seeder
└── .env.local
```

---

## 🔑 Role Permissions

| Action            | Admin | Agent         |
|-------------------|-------|---------------|
| View all leads    | ✅    | ❌ (own only) |
| Create leads      | ✅    | ✅            |
| Edit leads        | ✅    | ✅ (own only) |
| Delete leads      | ✅    | ❌            |
| Assign leads      | ✅    | ❌            |
| View users list   | ✅    | ❌            |

---

## 📊 Lead Scoring Rules

| Budget         | Priority | Score |
|----------------|----------|-------|
| > $20,000,000  | 🔥 High  | 90    |
| $10M – $20M    | ⚡ Medium | 60    |
| < $10,000,000  | 📋 Low   | 20    |

Scoring is computed **automatically** in the Mongoose middleware (`models/Lead.ts`) on every create or budget update — no manual input needed.

---

## 🛠 Tech Stack

| Layer      | Technology              |
|------------|-------------------------|
| Framework  | Next.js 14 (App Router) |
| Database   | MongoDB + Mongoose      |
| Auth       | NextAuth v4 + bcryptjs  |
| Styling    | Tailwind CSS            |
| Language   | TypeScript              |
