from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from uuid import UUID
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.ticket import Ticket, TicketStatus, TicketPriority
from app.models.notification import Notification
from app.models.audit_log import AuditLog
from app.schemas.ticket import TicketCreate, TicketUpdate, TicketResponse

router = APIRouter(prefix="/tickets", tags=["tickets"])

FIELD_LABELS = {
    "status": "estado",
    "priority": "prioridad",
    "assignee_id": "asignado",
    "title": "título",
    "description": "descripción",
}

STATUS_LABELS = {
    "open": "Abierto",
    "in_progress": "En progreso",
    "in_review": "En revisión",
    "closed": "Cerrado",
}

PRIORITY_LABELS = {
    "low": "Baja",
    "medium": "Media",
    "high": "Alta",
    "critical": "Crítica",
}

STATUS_DISPLAY = {
    "open": "Abierto",
    "in_progress": "En progreso",
    "in_review": "En revisión",
    "closed": "Cerrado",
}

PRIORITY_DISPLAY = {
    "low": "Baja",
    "medium": "Media",
    "high": "Alta",
    "critical": "Crítica",
}

def format_value(field: str, value: any, db: Session) -> str:
    if value is None:
        return "Sin asignar"
    if field == "status":
        return STATUS_LABELS.get(str(value), str(value))
    if field == "priority":
        return PRIORITY_LABELS.get(str(value), str(value))
    if field == "assignee_id":
        user = db.query(User).filter(User.id == value).first()
        return user.name if user else str(value)
    return str(value)


@router.get("/meta/options")
def get_ticket_options(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return {
        "statuses": [
            {"value": s.value, "label": STATUS_DISPLAY.get(s.value, s.value)}
            for s in TicketStatus
        ],
        "priorities": [
            {"value": p.value, "label": PRIORITY_DISPLAY.get(p.value, p.value)}
            for p in TicketPriority
        ],
    }


@router.get("/", response_model=list[TicketResponse])
def get_tickets(
    status: str | None = None,
    priority: str | None = None,
    assignee_id: UUID | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Ticket)
    if status:
        query = query.filter(Ticket.status == status)
    if priority:
        query = query.filter(Ticket.priority == priority)
    if assignee_id:
        query = query.filter(Ticket.assignee_id == assignee_id)
    return query.order_by(Ticket.created_at.desc()).all()


@router.post("/", response_model=TicketResponse, status_code=status.HTTP_201_CREATED)
def create_ticket(
    ticket_in: TicketCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Generar número secuencial
    max_number = db.query(func.max(Ticket.ticket_number)).scalar() or 0
    
    ticket = Ticket(
        **ticket_in.model_dump(),
        author_id=current_user.id,
        ticket_number=max_number + 1,
    )
    db.add(ticket)
    db.flush()

    audit = AuditLog(
        ticket_id=ticket.id,
        user_id=current_user.id,
        action="Ticket creado",
    )
    db.add(audit)
    db.commit()
    db.refresh(ticket)
    return ticket


@router.get("/{ticket_id}", response_model=TicketResponse)
def get_ticket(
    ticket_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket no encontrado")
    return ticket


@router.patch("/{ticket_id}", response_model=TicketResponse)
def update_ticket(
    ticket_id: UUID,
    ticket_in: TicketUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket no encontrado")

    update_data = ticket_in.model_dump(exclude_unset=True)

    for field, new_value in update_data.items():
        old_value = getattr(ticket, field)

        if str(old_value) == str(new_value):
            continue

        audit = AuditLog(
            ticket_id=ticket.id,
            user_id=current_user.id,
            action="Campo actualizado",
            field_changed=FIELD_LABELS.get(field, field),
            old_value=format_value(field, old_value, db),
            new_value=format_value(field, new_value, db),
        )
        db.add(audit)

        if field == "assignee_id" and new_value:
            notification = Notification(
                user_id=new_value,
                message=f"Se te ha asignado el ticket: {ticket.title}",
                ticket_id=ticket.id,
            )
            db.add(notification)

        if field == "status":
            notified = set()
            for user_id in [ticket.author_id, ticket.assignee_id]:
                if user_id and user_id not in notified:
                    notification = Notification(
                        user_id=user_id,
                        message=f"El ticket '{ticket.title}' cambió a: {STATUS_LABELS.get(new_value, new_value)}",
                        ticket_id=ticket.id,
                    )
                    db.add(notification)
                    notified.add(user_id)

        setattr(ticket, field, new_value)

    db.commit()
    db.refresh(ticket)
    return ticket


@router.delete("/{ticket_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_ticket(
    ticket_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket no encontrado")
    if ticket.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="Solo el autor puede eliminar el ticket")
    db.delete(ticket)
    db.commit()