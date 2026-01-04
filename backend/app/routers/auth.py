from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession

from app import database, schemas, security
from app.services import auth_service
from app.config import setting

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/token", response_model=schemas.Token)
async def login_for_access_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(database.get_db),
):
    user = await auth_service.get_user_by_username(db, form_data.username)

    if not user or not security.password_verify(
        form_data.password, user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token_expires = timedelta(minutes=setting.access_token_expire_minutes)

    token_data = {
        "sub": user.username,
        "role": user.role.name if user.role else "Unknown",
    }

    access_token = await security.create_token(
        data=token_data, expire_delta=access_token_expires
    )

    return {"access_token": access_token, "token_type": "bearer"}
