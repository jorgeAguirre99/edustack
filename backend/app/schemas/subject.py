from datetime import datetime
from pydantic import BaseModel


class SubjectCreate(BaseModel):
    name: str
    description: str = ""
    course_id: int


class SubjectUpdate(BaseModel):
    name: str | None = None
    description: str | None = None


class SubjectResponse(BaseModel):
    id: int
    name: str
    description: str
    course_id: int
    created_at: datetime
    document_count: int = 0

    model_config = {"from_attributes": True}
