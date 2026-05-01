from pydantic import BaseModel
from datetime import datetime
from uuid import UUID

class NotificationResponse(BaseModel):
    id: UUID
    message: str
    is_read: bool
    ticket_id: UUID | None
    created_at: datetime

    model_config = {"from_attributes": True}