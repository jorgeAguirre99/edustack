from datetime import datetime
from pydantic import BaseModel


class CourseCreate(BaseModel):
    name: str
    description: str = ""


class CourseUpdate(BaseModel):
    name: str | None = None
    description: str | None = None


class CourseResponse(BaseModel):
    id: int
    name: str
    description: str
    user_id: int
    created_at: datetime
    subject_count: int = 0

    model_config = {"from_attributes": True}
