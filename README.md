# EduStack

A full-stack application for students to organize courses, subjects, and documents. Built with **FastAPI**, **React + MUI**, and **PostgreSQL**, all running in Docker.

## Quick Start

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose installed

### Run the app

```bash
docker compose up --build
```

Once all three containers are running:

| Service  | URL                          |
|----------|------------------------------|
| Frontend | http://localhost:5173         |
| Backend  | http://localhost:8000         |
| API Docs | http://localhost:8000/docs    |

### First steps

1. Open http://localhost:5173
2. Click **Sign up** to create an account
3. Create a course, add subjects, and upload documents

### Stop the app

```bash
docker compose down
```

To also remove the database volume (deletes all data):

```bash
docker compose down -v
```

## Project Structure

```
├── docker-compose.yml          # Orchestrates all services
├── backend/                    # FastAPI application
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py             # App entrypoint, CORS, routers
│       ├── config.py           # Environment-based settings
│       ├── database.py         # SQLAlchemy engine and session
│       ├── dependencies.py     # Auth dependency (get_current_user)
│       ├── models/             # SQLAlchemy ORM models
│       ├── schemas/            # Pydantic request/response schemas
│       ├── routers/            # API route handlers
│       └── utils/              # JWT and password utilities
└── frontend/                   # React + Vite application
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── api/client.ts       # Axios instance with auth interceptor
        ├── context/            # React auth context
        ├── components/         # Reusable UI components
        └── pages/              # Route page components
```

## API Endpoints

### Auth
- `POST /api/auth/register` — Create account
- `POST /api/auth/login` — Get JWT token
- `GET  /api/auth/me` — Current user info

### Courses
- `GET    /api/courses/` — List user's courses
- `POST   /api/courses/` — Create course
- `GET    /api/courses/{id}` — Get course
- `PUT    /api/courses/{id}` — Update course
- `DELETE /api/courses/{id}` — Delete course

### Subjects
- `GET    /api/subjects/?course_id={id}` — List subjects
- `POST   /api/subjects/` — Create subject
- `GET    /api/subjects/{id}` — Get subject
- `PUT    /api/subjects/{id}` — Update subject
- `DELETE /api/subjects/{id}` — Delete subject

### Documents
- `GET    /api/documents/?subject_id={id}` — List documents
- `POST   /api/documents/` — Upload document (multipart)
- `GET    /api/documents/{id}/download` — Download file
- `DELETE /api/documents/{id}` — Delete document

## Tech Stack

- **Backend**: Python 3.11, FastAPI, SQLAlchemy, PostgreSQL
- **Frontend**: React 18, TypeScript, Vite, Material UI 6
- **Auth**: JWT (python-jose) + bcrypt password hashing
- **Infrastructure**: Docker Compose
