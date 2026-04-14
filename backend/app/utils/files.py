import os
import uuid
from pathlib import Path

from fastapi import UploadFile

from app.config import settings


def save_upload_file(upload_file: UploadFile) -> tuple[str, str, int]:
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    ext = Path(upload_file.filename).suffix if upload_file.filename else ""
    stored_name = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(settings.UPLOAD_DIR, stored_name)
    contents = upload_file.file.read()
    with open(file_path, "wb") as f:
        f.write(contents)
    return stored_name, file_path, len(contents)


def delete_file(file_path: str) -> None:
    try:
        os.remove(file_path)
    except FileNotFoundError:
        pass
