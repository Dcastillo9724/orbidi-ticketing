from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.ticket import Ticket
from app.models.comment import Comment
from app.models.notification import Notification
from app.models.audit_log import AuditLog
from app.schemas.comment import CommentCreate, CommentResponse

router = APIRouter(prefix="/tickets/{ticket_id}/comments", tags=["comments"])

@router.get("/", response_model=list[CommentResponse])
def get_comments(
    ticket_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket no encontrado")
    return db.query(Comment).filter(Comment.ticket_id == ticket_id).order_by(Comment.created_at.asc()).all()

@router.post("/", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
def create_comment(
    ticket_id: UUID,
    comment_in: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket no encontrado")

    comment = Comment(
        content=comment_in.content,
        ticket_id=ticket_id,
        author_id=current_user.id,
    )
    db.add(comment)

    # Auditoría
    audit = AuditLog(
        ticket_id=ticket_id,
        user_id=current_user.id,
        action=f"Comentario añadido: \"{comment_in.content[:50]}{'...' if len(comment_in.content) > 50 else ''}\"",
    )
    db.add(audit)

    # Notificaciones
    notified_users = set()
    for user_id in [ticket.author_id, ticket.assignee_id]:
        if user_id and user_id != current_user.id and user_id not in notified_users:
            notification = Notification(
                user_id=user_id,
                message=f"{current_user.name} comentó en el ticket: {ticket.title}",
                ticket_id=ticket_id,
            )
            db.add(notification)
            notified_users.add(user_id)

    db.commit()
    db.refresh(comment)
    return comment

@router.delete("/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_comment(
    ticket_id: UUID,
    comment_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    comment = db.query(Comment).filter(
        Comment.id == comment_id,
        Comment.ticket_id == ticket_id
    ).first()
    if not comment:
        raise HTTPException(status_code=404, detail="Comentario no encontrado")
    if comment.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="Solo el autor puede eliminar el comentario")

    # Auditoría
    audit = AuditLog(
        ticket_id=ticket_id,
        user_id=current_user.id,
        action=f"Comentario eliminado: \"{comment.content[:50]}{'...' if len(comment.content) > 50 else ''}\"",
    )
    db.add(audit)

    db.delete(comment)
    db.commit()