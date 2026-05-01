from pydantic import BaseModel
from datetime import datetime
from uuid import UUID
from app.schemas.user import UserResponse

class CommentCreate(BaseModel):
    content: str

class CommentResponse(BaseModel):
    id: UUID
    content: str
    ticket_id: UUID
    author_id: UUID
    author: UserResponse
    created_at: datetime

    model_config = {"from_attributes": True}