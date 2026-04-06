# Project Manager API

A production-ready RESTful API for project and task management built with Node.js, Express, SQLite (via Drizzle ORM), and JWT authentication.

## Prerequisites

- Node.js 20+
- npm 9+

## Setup

```bash
npm install
npm run migrate
npm run seed
npm run dev
```

The server starts at `http://localhost:3000`.

## Seed Credentials

| Role   | Email                  | Password  |
|--------|------------------------|-----------|
| admin  | admin@example.com      | admin123  |
| member | alice@example.com      | alice123  |
| member | bob@example.com        | bob12345  |

## Environment Variables

Copy `.env.example` to `.env` and adjust as needed:

```
PORT=3000
JWT_SECRET=change_this_in_production
JWT_EXPIRES_IN=7d
DB_PATH=./database.sqlite
NODE_ENV=development
```

## Running Tests

```bash
npm test
```

---

## API Reference

All endpoints are prefixed with `/api/v1`.

### Health Check

```bash
curl http://localhost:3000/health
```

---

### Auth (Public)

#### Register
```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"secret123"}'
```

#### Login
```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}'
```

#### Refresh Token
```bash
curl -X POST http://localhost:3000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"token":"<your_jwt_token>"}'
```

---

### Users (JWT Required)

#### Get My Profile
```bash
curl http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer <token>"
```

#### Update My Profile
```bash
curl -X PATCH http://localhost:3000/api/v1/users/me \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"New Name"}'
```

#### List Users (Admin Only)
```bash
curl "http://localhost:3000/api/v1/users?search=alice&page=1&limit=20" \
  -H "Authorization: Bearer <admin_token>"
```

#### Get User by ID
```bash
curl http://localhost:3000/api/v1/users/<userId> \
  -H "Authorization: Bearer <token>"
```

---

### Projects (JWT Required)

#### List My Projects
```bash
curl http://localhost:3000/api/v1/projects \
  -H "Authorization: Bearer <token>"
```

#### Create Project
```bash
curl -X POST http://localhost:3000/api/v1/projects \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"My Project","description":"Description","color":"#6366F1","deadline":"2025-12-31T00:00:00Z"}'
```

#### Get Project Detail
```bash
curl http://localhost:3000/api/v1/projects/<projectId> \
  -H "Authorization: Bearer <token>"
```

#### Update Project
```bash
curl -X PATCH http://localhost:3000/api/v1/projects/<projectId> \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Updated Name","status":"completed"}'
```

#### Archive Project (soft delete)
```bash
curl -X DELETE http://localhost:3000/api/v1/projects/<projectId> \
  -H "Authorization: Bearer <token>"
```

#### Add Member
```bash
curl -X POST http://localhost:3000/api/v1/projects/<projectId>/members \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"userId":"<userId>","role":"member"}'
```

#### Remove Member
```bash
curl -X DELETE http://localhost:3000/api/v1/projects/<projectId>/members/<userId> \
  -H "Authorization: Bearer <token>"
```

---

### Tasks (JWT + Project Membership Required)

#### List Tasks
```bash
curl "http://localhost:3000/api/v1/projects/<projectId>/tasks?status=in_progress&priority=high&sortBy=dueDate&order=asc&page=1&limit=20" \
  -H "Authorization: Bearer <token>"
```

#### Create Task
```bash
curl -X POST http://localhost:3000/api/v1/projects/<projectId>/tasks \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"title":"New Task","description":"Details","priority":"high","status":"todo","tags":["frontend"],"estimatedHours":4}'
```

#### Get Task Detail
```bash
curl http://localhost:3000/api/v1/tasks/<taskId> \
  -H "Authorization: Bearer <token>"
```

#### Update Task
```bash
curl -X PATCH http://localhost:3000/api/v1/tasks/<taskId> \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Updated","priority":"critical","tags":["backend"]}'
```

#### Update Task Status
```bash
curl -X PATCH http://localhost:3000/api/v1/tasks/<taskId>/status \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"status":"in_progress"}'
```

Valid statuses: `backlog`, `todo`, `in_progress`, `review`, `done`

#### Reorder Task
```bash
curl -X PATCH http://localhost:3000/api/v1/tasks/<taskId>/reorder \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"position":2}'
```

#### Delete Task
```bash
curl -X DELETE http://localhost:3000/api/v1/tasks/<taskId> \
  -H "Authorization: Bearer <token>"
```

---

### Subtasks

#### Create Subtask
```bash
curl -X POST http://localhost:3000/api/v1/tasks/<taskId>/subtasks \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Write unit tests"}'
```

#### Update Subtask
```bash
curl -X PATCH http://localhost:3000/api/v1/tasks/<taskId>/subtasks/<subtaskId> \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"done":true}'
```

#### Delete Subtask
```bash
curl -X DELETE http://localhost:3000/api/v1/tasks/<taskId>/subtasks/<subtaskId> \
  -H "Authorization: Bearer <token>"
```

---

### Comments

#### List Comments
```bash
curl http://localhost:3000/api/v1/tasks/<taskId>/comments \
  -H "Authorization: Bearer <token>"
```

#### Create Comment
```bash
curl -X POST http://localhost:3000/api/v1/tasks/<taskId>/comments \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"content":"Great progress on this task!"}'
```

#### Update Comment (author only)
```bash
curl -X PATCH http://localhost:3000/api/v1/comments/<commentId> \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"content":"Updated comment"}'
```

#### Delete Comment (author or project manager)
```bash
curl -X DELETE http://localhost:3000/api/v1/comments/<commentId> \
  -H "Authorization: Bearer <token>"
```

---

### Dashboard

```bash
curl http://localhost:3000/api/v1/dashboard \
  -H "Authorization: Bearer <token>"
```

Response:
```json
{
  "success": true,
  "data": {
    "totalProjects": 2,
    "activeTasks": 6,
    "overdueTasks": 1,
    "completedThisWeek": 1,
    "tasksByStatus": {
      "backlog": 2,
      "todo": 2,
      "in_progress": 2,
      "review": 1,
      "done": 1
    },
    "myTasks": [...]
  }
}
```

---

## Response Format

### Success
```json
{ "success": true, "data": { ... } }
```

### Paginated
```json
{
  "success": true,
  "data": [...],
  "pagination": { "total": 50, "page": 1, "limit": 20, "pages": 3 }
}
```

### Error
```json
{ "success": false, "message": "Error description", "errors": [...] }
```
