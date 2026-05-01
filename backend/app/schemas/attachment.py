from pydantic import BaseModel
from datetime import datetime
from uuid import UUID

class AttachmentResponse(BaseModel):
    id: UUID
    filename: str
    file_size: int
    content_type: str
    ticket_id: UUID
    uploaded_by: UUID
    created_at: datetime

    model_config = {"from_attributes": True}