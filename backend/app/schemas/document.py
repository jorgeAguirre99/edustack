from datetime import datetime
from pydantic import BaseModel


class DocumentResponse(BaseModel):
    id: int
    filename: str
    original_filename: str
    file_size: int
    content_type: str
    subject_id: int
    user_id: int
    uploaded_at: datetime

    model_config = {"from_attributes": True}
