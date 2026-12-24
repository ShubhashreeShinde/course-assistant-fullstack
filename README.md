# Course Assistant

An AI tutor for college courses. Teachers add a course's syllabus, modules and common mistakes, and students ask questions in a chat that stays on that course. Admins manage users.

**Live demo:** <add (https://course-assistant-fullstack.vercel.app/login)>

## Features

- **Course-specific AI tutor.** Each answer is generated with the course's syllabus, modules, learning objectives and common mistakes in the prompt, plus the last 10 messages for context.
- **Three roles.** Students chat. Faculty also create and edit their own courses (draft or published). Admins manage every course and user.
- **Admin tools.** Change roles, block or unblock accounts, and reset passwords. Changes take effect on the user's next request.
- **Guardrails.** The tutor refuses off-topic requests, ignores attempts to change its role, and points students in distress to help.
- **Usage limits.** Per-user (per minute and per day) and site-wide daily limits protect the free AI quota.
- **Model fallback.** If the main Groq model is rate-limited or unavailable, the server tries backup models.
- **Responsive UI.** Works on phones, with a chat drawer, markdown rendering and copy buttons.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, React Router, Axios, react-markdown |
| Backend | Node.js, Express |
| Database | MongoDB Atlas, Mongoose |
| AI | Groq API (`openai/gpt-oss-20b` by default, with fallbacks) |
| Auth | JWT, bcrypt |
| Hosting | Vercel (static frontend and serverless API in one project) |

## How it works

```
Browser (React)  --/api-->  Express API (Vercel function)  -->  MongoDB Atlas
                                      |
                                      +-->  Groq (AI model)
```

1. The browser sends the question to `POST /api/chat` with a JWT.
2. The server checks the login, chat ownership, course visibility and usage limits.
3. It builds a system prompt from the course, adds recent messages, and calls Groq.
4. The question and answer are saved, and the answer is returned.

Only the backend holds the database and AI credentials. The browser never sees them.

## Project structure

```
api/index.js          Vercel entry point for the backend
vercel.json           Build, routing and security headers
backend/src/
  app.js              Express app and middleware order
  routes/             auth, courses, conversations, chat, admin
  models/             User, Course, Conversation, Message, Usage
  middleware/auth.js  JWT check and role guards
  utils/              Rate limiter, course visibility rule
  scripts/            Set a user's role, seed courses and demo data
frontend/src/
  pages/              One file per screen
  components/         Navbar, chat list, auth form, teacher guide
  api/                Axios client and stored-login helpers
```

## Security notes

- Passwords are stored as bcrypt hashes, never in plain text.
- Role is never accepted from the sign-up request. Everyone starts as a student.
- Every chat and conversation query is filtered by the logged-in user's id.
- The database is checked on every request, so blocking a user or resetting a password signs out old sessions.
- Input is limited in size, and only plain text is accepted for login fields.
- Optional sign-up code limits who can register.

This is a student project and has not had a professional security audit.

## Run locally

Requires Node.js 20.19 or newer and a MongoDB database (a free Atlas cluster works).

```bash
git clone https://github.com/ShubhashreeShinde/course-assistant-fullstack.git
cd course-assistant-fullstack
```

**Backend**

```bash
cd backend
npm install
cp .env.example .env     # then fill in your own values
npm run dev
```

**Frontend** (in a second terminal)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and register. The first run adds three default courses (DBMS, OS, Python).

### Environment variables (`backend/.env`)

| Name | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string, including the database name |
| `JWT_SECRET` | Long random string (at least 32 characters) |
| `GROQ_API_KEY` | Key from console.groq.com |
| `SIGNUP_CODE` | Optional. If set, sign-up requires this code |
| `CHAT_LIMIT_PER_MINUTE` | Optional, default 5 per user |
| `CHAT_LIMIT_PER_DAY` | Optional, default 30 per user |
| `SITE_LIMIT_PER_DAY` | Optional, default 200 questions for everyone |
| `GROQ_CHAT_MODEL` | Optional, main model |
| `GROQ_FALLBACK_MODELS` | Optional, comma-separated backup models |

Never commit `.env`.

### Admin and demo accounts

```bash
cd backend
node src/scripts/setUserRole.js you@example.com admin
node src/scripts/seedDemo.js <a-password-of-your-choice>   # optional demo teachers, students and courses
```

## Deploy to Vercel

1. Push the repository to GitHub.
2. In MongoDB Atlas, create a free cluster and a database user. Under Network Access allow `0.0.0.0/0`, because Vercel's addresses change, so use a strong database password.
3. In Vercel, import the repository, keep the root directory, and add `MONGODB_URI`, `JWT_SECRET`, `GROQ_API_KEY` and optionally `SIGNUP_CODE`.
4. Deploy, then open `/api/health`. It should return `{"status":"ok"}`.

`vercel.json` builds the React app into static files and runs Express as a serverless function, so both share one address and no CORS setup is needed.

## API overview

| Method and path | Access |
| --- | --- |
| `POST /api/auth/register`, `POST /api/auth/login` | Public |
| `POST /api/auth/password` | Logged in |
| `GET /api/courses`, `GET /api/courses/:id` | Logged in (drafts: owner and admin only) |
| `POST`, `PUT`, `DELETE /api/courses` | Faculty and admin (own courses for faculty) |
| `GET`, `POST`, `DELETE /api/conversations` | Logged in (own chats only) |
| `POST /api/chat` | Logged in, rate limited |
| `GET /api/admin/users`, `PATCH /api/admin/users/:id`, `POST /api/admin/users/:id/reset-password` | Admin |

## Known limitations and next steps

- Login tokens are kept in `localStorage`. HttpOnly cookies would be safer.
- No email verification or email-based password reset.
- Course details are sent to the model on every question. Retrieval (RAG) over uploaded notes would scale better.
- No automated tests yet.
- Messages have no index on `conversationId`, which matters as data grows.
- Deleting a course leaves its old conversations in the database.
