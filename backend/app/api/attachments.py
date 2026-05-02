import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from uuid import UUID
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.ticket import Ticket
from app.models.attachment import Attachment
from app.models.audit_log import AuditLog
from app.schemas.attachment import AttachmentResponse

router = APIRouter(prefix="/tickets/{ticket_id}/attachments", tags=["attachments"])

MAX_FILE_SIZE = 10 * 1024 * 1024
UPLOAD_DIR = "uploads"

@router.get("/", response_model=list[AttachmentResponse])
def get_attachments(
    ticket_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket no encontrado")
    return db.query(Attachment).filter(Attachment.ticket_id == ticket_id).all()


@router.post("/", response_model=AttachmentResponse, status_code=status.HTTP_201_CREATED)
async def upload_attachment(
    ticket_id: UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket no encontrado")

    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="El archivo supera el límite de 10 MB")

    ext = os.path.splitext(file.filename)[1]
    unique_filename = f"{uuid.uuid4()}{ext}"
    ticket_dir = os.path.join(UPLOAD_DIR, str(ticket_id))
    os.makedirs(ticket_dir, exist_ok=True)
    file_path = os.path.join(ticket_dir, unique_filename)

    with open(file_path, "wb") as f:
        f.write(content)

    attachment = Attachment(
        filename=file.filename,
        file_path=file_path,
        file_size=len(content),
        content_type=file.content_type,
        ticket_id=ticket_id,
        uploaded_by=current_user.id,
    )
    db.add(attachment)

    audit = AuditLog(
        ticket_id=ticket_id,
        user_id=current_user.id,
        action=f"Archivo adjuntado: \"{file.filename}\"",
    )
    db.add(audit)

    db.commit()
    db.refresh(attachment)
    return attachment


@router.get("/{attachment_id}/download")
def download_attachment(
    ticket_id: UUID,
    attachment_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    attachment = db.query(Attachment).filter(
        Attachment.id == attachment_id,
        Attachment.ticket_id == ticket_id,
    ).first()
    if not attachment:
        raise HTTPException(status_code=404, detail="Adjunto no encontrado")
    if not os.path.exists(attachment.file_path):
        raise HTTPException(status_code=404, detail="Archivo no encontrado en disco")

    return FileResponse(
        path=attachment.file_path,
        filename=attachment.filename,
        media_type=attachment.content_type,
    )


@router.delete("/{attachment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_attachment(
    ticket_id: UUID,
    attachment_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    attachment = db.query(Attachment).filter(
        Attachment.id == attachment_id,
        Attachment.ticket_id == ticket_id,
    ).first()
    if not attachment:
        raise HTTPException(status_code=404, detail="Adjunto no encontrado")
    if attachment.uploaded_by != current_user.id:
        raise HTTPException(status_code=403, detail="No tienes permiso para eliminar este adjunto")

    audit = AuditLog(
        ticket_id=ticket_id,
        user_id=current_user.id,
        action=f"Archivo eliminado: \"{attachment.filename}\"",
    )
    db.add(audit)

    if os.path.exists(attachment.file_path):
        os.remove(attachment.file_path)

    db.delete(attachment)
    db.commit()