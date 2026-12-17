# Course Assistant — Full Stack

## Deploy to Vercel (one website, one link)

1. **GitHub:** create a repository and upload this folder (never upload `.env`).
2. **MongoDB Atlas:** create a free cluster and a database user. Under Network Access allow
   `0.0.0.0/0` (Vercel's addresses change, so use a strong database password). Copy the
   connection string and add the database name, e.g. `...mongodb.net/course-assistant`.
3. **Groq:** create an API key at console.groq.com.
4. **Vercel:** Add New Project, import the repository, keep the root directory as is, and add
   these environment variables:

   | Name | Value |
   |---|---|
   | `MONGODB_URI` | Atlas connection string |
   | `JWT_SECRET` | a long random string (40+ characters) |
   | `GROQ_API_KEY` | your Groq key |

   | `SIGNUP_CODE` | a code you give only to your students; without it anyone can register |

   Optional: `CHAT_LIMIT_PER_DAY` (per user, default 30), `CHAT_LIMIT_PER_MINUTE` (default 5),
   `SITE_LIMIT_PER_DAY` (everyone together, default 200; resets 05:30 IST),
   `GROQ_FALLBACK_MODELS` (default `openai/gpt-oss-120b,qwen/qwen3.8-27b`).
5. Deploy, then check: register, log in, ask two or three questions, refresh the chat page.
   `/api/health` should show `{"status":"ok"}`.

**Make yourself admin:** register on the site, put the Atlas connection string in your local
`backend/.env`, then run `cd backend` and `node src/scripts/setUserRole.js you@example.com admin`.

## Managing users

Admins have a **Users** page: change roles, block or unblock accounts, and reset passwords
(it shows a temporary password once). Keep two admin accounts, so one can reset the other.
People change their own password by clicking their initial in the top bar.

## Run locally

Needs Node.js 20.19 or newer (22 recommended). Copy `backend/.env.example` to `backend/.env`.

## Backend (`/backend`)

```bash
cd backend
npm install
```

Edit `.env`:
```
MONGODB_URI=mongodb://localhost:27017/course-assistant
JWT_SECRET=some_random_string
GROQ_API_KEY=your_groq_api_key
PORT=5000
```

Seed the three demo courses (DBMS, OS, Python) once:
```bash
node src/scripts/seedCourses.js
```
(This is now optional — the server auto-seeds these on startup if the
`courses` collection is empty, so you can skip straight to `npm run dev`.)

Run the server:
```bash
npm run dev
```

## Frontend (`/frontend`)

```bash
cd frontend
npm install
```

No frontend `.env` is needed: in development, `/api` is forwarded to the backend on port 5000.

Run it:
```bash
npm run dev
```

Open http://localhost:5173 — register an account, pick a course from the
dashboard, start a chat, and it'll call the Groq-powered `/api/chat` endpoint.

## What was added/fixed vs. the notes

- **Backend routes were still stubs** in the uploaded zip (returned `[]` /
  "Not implemented yet") — replaced with the real implementations.
- **Added `GET /api/conversations/:id`** — the chat page needs this to load
  the conversation header, but it wasn't in the original route list.
- **Fixed a duplicate-message bug** in `chat.js`: the original code appended
  `message` to the LLM payload a second time even though it was already in
  `recentMessages` (since the user message is saved before the messages are
  fetched) — this would have sent the latest question to Groq twice.
- **Auto-titling**: the first message in a conversation now sets its title,
  so "New chat" doesn't linger on the dashboard.
- **Frontend**: built `Login.jsx`, `Register.jsx`, `App.jsx`, `main.jsx`, and
  `api/client.js` from scratch (referenced by the notes but not included),
  plus full Vite project scaffolding (`package.json`, `vite.config.js`,
  `index.html`). `client.js` auto-attaches the JWT and redirects to `/login`
  on a 401.
- Minor `ChatPage.jsx` fixes: collision-safe temp message IDs, and a failed
  send now restores your typed text instead of silently losing it.
- **Fixed a login/logout bug**: `App.jsx` used to compute `isAuthenticated`
  once from `localStorage` on first render, so navigating client-side after
  login never picked up the new token — it just bounced back to `/login`.
  It's now real `useState`, updated directly by `Login`/`Register` (via an
  `onAuth` callback) and `Navbar` (via `onLogout`).
- **Auto-generated conversation titles**: on a conversation's first message,
  the backend asks Groq for a short 3-5 word title instead of leaving it as
  "New chat". The chat page picks up the new title immediately from the
  `/api/chat` response, no refresh needed.
- **Added `Navbar.jsx`**: shows "Course Assistant" / "Dashboard" / "Logout"
  on every authenticated page. It reads `isAuthenticated`/`onLogout` as
  props from `App`'s state rather than its own `localStorage` read, so it
  doesn't reintroduce the stale-auth bug above. Removed the now-redundant
  logout button from `Dashboard.jsx`.
- **Aligned with the frontend spec doc**: renamed the env var from
  `VITE_API_URL` to `VITE_API_BASE_URL`, added error logging to the axios
  response interceptor, and added a minimal `src/index.css` (box-sizing
  reset, base font/colors) imported from `main.jsx`.
- **Auto-seed on startup**: `index.js` now inserts the 3 default courses on
  boot if the `courses` collection is empty — no manual script needed for a
  fresh database. Course data was pulled out of `seedCourses.js` into
  `src/data/defaultCourses.js` so both share one source of truth.
- **Fixed a layout bug on the chat page**: `ChatPage` used a fixed
  `height: 100vh` for its column layout, which didn't account for the
  Navbar sitting above it — the page ran taller than the actual viewport,
  pushing the message input partially out of the interactive area (visible
  but not reliably clickable/typeable). `App` is now a proper flex column
  (Navbar at a fixed height, route content filling the rest via `flex: 1`),
  and `ChatPage` fills that space with `height: 100%` instead of assuming
  the full viewport. `html/body/#root` got explicit heights in `index.css`
  so the `100%` chain actually resolves.
- **Fixed cut-off / unformatted responses**: two separate issues.
  1. The chat model and `max_tokens` were hardcoded to `llama3-8b-8192` /
     `512`, which is why longer answers (tables, code) got cut off mid-
     sentence. Both are now env-configurable in `backend/.env`:
     `GROQ_CHAT_MODEL` (defaults to `openai/gpt-oss-20b`, matching what
     you're actually using) and `GROQ_CHAT_MAX_TOKENS` (defaults to
     `1536`). The server also logs a warning if a response still gets
     truncated, so future cutoffs are easy to spot in the backend console.
  2. The frontend rendered `message.content` as raw text, so markdown
     (`**bold**`, `| tables |`, code fences) showed up unrendered. Assistant
     messages are now rendered with `react-markdown` + `remark-gfm` (for
     table support), styled via `.md-content` rules in `index.css`. User
     messages are left as plain text since they're just questions.
- **Fixed answers bleeding across conversations**: because React Router
  reuses the same `ChatPage` component instance when you navigate between
  `/chat/:id` routes (it doesn't unmount/remount), a slow response for a
  conversation you'd already navigated away from could still land in
  whatever conversation you were looking at when it finally arrived — e.g.
  asking "what is python" in a new chat while an older DBMS answer was
  still in flight, and having that DBMS answer show up under your new
  question. `ChatPage` now tracks the currently-viewed conversation in a
  ref and discards any response that isn't for that conversation anymore.

## College platform — Phase 1: Roles & Admin Course Management

This adds `student`/`faculty`/`admin` roles and faculty/admin course CRUD,
on top of everything above, without changing how the existing student
chat/dashboard behaves.

**Backend**
- `User.role` (`student` | `faculty` | `admin`, defaults to `student`).
  **Public registration always creates a student account** — the client
  can never set its own role (that would be a privilege-escalation hole).
  To create a faculty/admin account, run:
  ```bash
  node src/scripts/setUserRole.js someone@example.com faculty
  ```
- JWT payload and login/register responses now include `role`.
- `middleware/auth.js` exports `authMiddleware` as before, plus
  `optionalAuth`, `facultyOnly`, and `adminOnly` as properties on the same
  export (so existing `require("./middleware/auth")` call sites are
  unaffected). Admins pass `facultyOnly` too, since they can do everything
  faculty can.
- `Course` gained `modules` (`[{ title, topics[] }]`), `learningObjectives`,
  `facultyId`, `status` (`draft`/`published`), `semester`, `branch`, `year`.
  The existing `syllabusPoints`/`commonMistakes`/`exampleProblems` fields
  are untouched — the AI tutor prompt in `chat.js` still reads those
  directly. `status` defaults to `"published"` at the schema level so your
  already-seeded DBMS/OS/PYTHON courses (which predate this field) keep
  showing up for students; new courses created through the UI default to
  `"draft"` unless explicitly published.
- Routes in `routes/courses.js`:
  - `GET /api/courses` — logged-in users, published courses only (unchanged
    contract for the student dashboard).
  - `GET /api/courses/mine` — faculty see their own courses; admins see
    all courses, regardless of owner.
  - `POST /api/courses` — faculty/admin only. Faculty can only create
    courses owned by themselves; admins may set `facultyId` explicitly.
  - `GET /api/courses/:id` — logged-in users, but a `draft` course 404s for anyone
    who isn't its owning faculty or an admin (404 rather than 403, so it
    doesn't reveal the course exists).
  - `PUT /api/courses/:id` / `DELETE /api/courses/:id` — faculty may only
    touch their own course; admins may touch any course.
  - Course deletion does **not** cascade to existing conversations — an
    intentional MVP simplification. `chat.js` already 404s gracefully if
    a conversation's course has been deleted.

**Frontend**
- `api/auth.js`: shared `getStoredUser`/`setAuth`/`clearAuth` helpers so
  the `user` object (including `role`) is stored consistently instead of
  just the token.
- `App.jsx` now tracks a `user` object (not just a boolean), and adds two
  role-gated routes: `/faculty/courses` (faculty or admin) and
  `/admin/courses` (admin only).
- `Navbar` shows "My Courses" for faculty/admin and "Admin" for admins,
  plus the current user's name and role.
- `pages/FacultyCourses.jsx`: list + create/edit form (code, name,
  description, branch/semester/year, status, learning objectives, modules
  with an add/remove UI, and a collapsible section for the AI-tutor
  context fields) + delete, all scoped to `GET/POST/PUT/DELETE
  /api/courses*`.
- `pages/AdminCourses.jsx` is a thin wrapper around `FacultyCourses` —
  the backend already returns *all* courses for an admin and already lets
  an admin reassign `facultyId`, so `FacultyCourses` shows an extra
  "Faculty user ID" field and an "(all courses)" heading when
  `user.role === "admin"` instead of duplicating a near-identical page.
- **Known Phase-1 limitation**: reassigning a course to a different
  faculty member requires pasting their MongoDB `_id` by hand, since
  there's no user-listing endpoint yet. A proper faculty picker
  (search by name/email) is a good candidate for Phase 2, alongside a
  `GET /api/users` admin endpoint.
