import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app.config import settings
import app.models  # noqa: F401
from app.routers import auth, courses, subjects, documents, quizzes

Base.metadata.create_all(bind=engine)

app = FastAPI(title="EduStack API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
app.include_router(courses.router, prefix="/api/courses", tags=["Courses"])
app.include_router(subjects.router, prefix="/api/subjects", tags=["Subjects"])
app.include_router(documents.router, prefix="/api/documents", tags=["Documents"])
app.include_router(quizzes.router, prefix="/api/quizzes", tags=["Quizzes"])


@app.on_event("startup")
def on_startup():
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)


@app.get("/api/health")
def health_check():
    return {"status": "ok"}
