from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from uuid import UUID
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.audit_log import AuditLog
from pydantic import BaseModel
from datetime import datetime

router = APIRouter(prefix="/tickets/{ticket_id}/audit", tags=["audit"])

class AuditLogResponse(BaseModel):
    id: UUID
    action: str
    field_changed: str | None
    old_value: str | None
    new_value: str | None
    created_at: datetime
    user: dict

    model_config = {"from_attributes": True}

@router.get("/", response_model=list[AuditLogResponse])
def get_audit_logs(
    ticket_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    logs = db.query(AuditLog).filter(
        AuditLog.ticket_id == ticket_id
    ).order_by(AuditLog.created_at.desc()).all()

    return [
        AuditLogResponse(
            id=log.id,
            action=log.action,
            field_changed=log.field_changed,
            old_value=log.old_value,
            new_value=log.new_value,
            created_at=log.created_at,
            user={"id": str(log.user.id), "name": log.user.name, "avatar": log.user.avatar},
        )
        for log in logs
    ]