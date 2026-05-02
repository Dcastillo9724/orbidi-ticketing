from pydantic import BaseModel
from datetime import datetime
from uuid import UUID
from app.models.ticket import TicketStatus, TicketPriority
from app.schemas.user import UserResponse

class TicketBase(BaseModel):
    title: str
    description: str | None = None
    priority: TicketPriority = TicketPriority.MEDIUM

class TicketCreate(TicketBase):
    assignee_id: UUID | None = None

class TicketUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    status: TicketStatus | None = None
    priority: TicketPriority | None = None
    assignee_id: UUID | None = None

class TicketResponse(TicketBase):
    id: UUID
    ticket_number: int
    status: TicketStatus
    author_id: UUID
    assignee_id: UUID | None
    author: UserResponse
    assignee: UserResponse | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}