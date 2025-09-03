# Mini Task Tracker (Next.js + Node.js)

A minimal, end-to-end Task Tracker built with Next.js. It persists tasks to a simple local JSON file (no DB) and provides a small API for creating, listing, updating (toggle), and deleting tasks. Filters and search persist in the URL.

## How to Run

- Prerequisites: Node.js 18+ and npm
- Steps:
  1. Install dependencies: `npm install`
  2. Start dev server: `npm run dev`
  3. Open: http://localhost:3000

Build and start in production:

```
npm run build
npm start
```

## Features

- Create tasks: title (required, <= 100 chars) and description (optional)
- List tasks with created date/time and status
- Filter: All / Active / Completed
- Search: case-insensitive across title and description
- Toggle: mark as done/undone
- Delete: remove a task
- State persistence: filter and search stored in URL query params
- Feedback: visible success messages and clear error messages
- Accessibility: labels, focus states, keyboard-usable core actions

## API

Base: `/api/tasks`

- `GET /api/tasks?status=all|active|completed&q=...` – List tasks
- `POST /api/tasks` – Create task
  - Body: `{ title: string, description?: string }`
  - 201 Created → `{ task }`
  - 400 on validation error → `{ error }`
- `PATCH /api/tasks/:id` – Update (toggle done or edit fields)
  - Body: any of `{ done?: boolean, title?: string, description?: string }`
  - 200 OK → `{ task }`, 400 invalid input, 404 not found
- `DELETE /api/tasks/:id` – Delete a task
  - 204 No Content or 404 Not Found

All data is kept in-memory per server session (see `lib/tasksStore.js`).

## Trade-offs & Shortcuts

- JSON file store: persists during runtime to `data/tasks.json`; suitable for the timebox but not for multi-instance deployments.
- Minimal styling: simple, responsive layout focused on clarity and usability.
- Client fetches on the main page; no SSR/ISR to keep code small.
- Optimistic updates for toggle/delete are basic; fall back to refetch.

## What I’d Improve Next

- Add editing for title/description inline.
- Add unit tests for API routes (e.g., create/validation/toggle/delete).
- Persist data to a lightweight file (stretch) during runtime.
- Extract UI components (TaskItem, Filters, CreateForm) for reusability and testability.
- Add loading indicators per-action (disable controls while pending).
- Improve accessibility further (focus management on errors, toasts with close button).

## Project Structure

- `pages/index.js` – Main UI
- `pages/api/tasks/` – API routes (list/create at `index.js`, item ops at `[id].js`)
- `lib/tasksStore.js` – In-memory task store
- `lib/validation.js` – Validation helpers
- `styles/globals.css` – Global styles

## Notes

- Status and search are encoded in the URL to preserve state across refreshes.
- Server responds with appropriate HTTP codes and clear error payloads.
