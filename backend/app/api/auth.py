import httpx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.core.security import create_access_token
from app.models.user import User
from app.schemas.user import UserResponse
from pydantic import BaseModel

router = APIRouter(prefix="/auth", tags=["auth"])

GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo"

class GoogleCallbackRequest(BaseModel):
    code: str
    redirect_uri: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

@router.post("/google/callback", response_model=TokenResponse)
async def google_callback(payload: GoogleCallbackRequest, db: Session = Depends(get_db)):
    # 1. Intercambiar el código por un access token de Google
    async with httpx.AsyncClient() as client:
        token_response = await client.post(GOOGLE_TOKEN_URL, data={
            "code": payload.code,
            "client_id": settings.GOOGLE_CLIENT_ID,
            "client_secret": settings.GOOGLE_CLIENT_SECRET,
            "redirect_uri": payload.redirect_uri,
            "grant_type": "authorization_code",
        })

    if token_response.status_code != 200:
        raise HTTPException(status_code=400, detail="Error al obtener token de Google")

    google_token = token_response.json()["access_token"]

    # 2. Obtener información del usuario desde Google
    async with httpx.AsyncClient() as client:
        userinfo_response = await client.get(
            GOOGLE_USERINFO_URL,
            headers={"Authorization": f"Bearer {google_token}"}
        )

    if userinfo_response.status_code != 200:
        raise HTTPException(status_code=400, detail="Error al obtener info del usuario")

    userinfo = userinfo_response.json()

    # 3. Buscar o crear el usuario en nuestra BD
    user = db.query(User).filter(User.email == userinfo["email"]).first()
    if not user:
        user = User(
            email=userinfo["email"],
            name=userinfo["name"],
            avatar=userinfo.get("picture"),
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    # 4. Emitir nuestro propio JWT
    access_token = create_access_token(data={"sub": user.email})

    return TokenResponse(access_token=access_token, user=UserResponse.model_validate(user))