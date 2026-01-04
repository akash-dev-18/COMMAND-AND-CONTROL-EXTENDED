from typing import Optional
from datetime import datetime, timedelta, timezone
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from pwdlib import PasswordHash
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import setting
from app import database, models

oauth2scheme = OAuth2PasswordBearer(tokenUrl="/auth/token")

password_hash = PasswordHash.recommended()


def password_hasher(plain_pass: str) -> str:
    return password_hash.hash(plain_pass)


def password_verify(plain_password: str, hashed_pass: str) -> bool:
    return password_hash.verify(plain_password, hashed_pass)


async def create_token(data: dict, expire_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expire_delta:
        expire = datetime.now(timezone.utc) + expire_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(
            minutes=setting.access_token_expire_minutes
        )

    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, setting.secret_key, algorithm=setting.algorithm)
    return encoded_jwt


async def get_current_user(
    token: str = Depends(oauth2scheme), db: AsyncSession = Depends(database.get_db)
):
    credential_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, setting.secret_key, algorithms=[setting.algorithm])
        username: str = payload.get("sub")
        if username is None:
            raise credential_exception
    except JWTError:
        raise credential_exception

    #  to avoid circular dependency loop
    from app.services import auth_service

    user = await auth_service.get_user_by_username(db, username)

    if user is None:
        raise credential_exception

    # Update last_active
    user.last_active = datetime.now(timezone.utc)
    await db.commit() # This might be too frequent, but fine for low traffic C2
    
    return user


class RoleChecker:
    def __init__(self, allowed_roles: list[str]):
        self.allowed_roles = allowed_roles

    def __call__(self, user: models.User = Depends(get_current_user)):
        # Check if role exists and matches
        if not user.role or user.role.name not in self.allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions"
            )
        return user


class PermissionChecker:
    def __init__(self, required_permission: str):
        self.required_permission = required_permission

    def __call__(self, user: models.User = Depends(get_current_user)):
        if not user.role:
            print(f"[AUTH DEBUG] User {user.username} has NO role assigned.")
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="No role assigned"
            )
        
        # Admin bypass
        if user.role.name == "Admin":
            return user
            
        # Check permissions
        try:
            user_perms = [p.slug for p in user.role.permissions]
        except Exception as e:
            print(f"[AUTH DEBUG] Error accessing permissions: {e}")
            user_perms = []

        if self.required_permission not in user_perms:
             print(f"[AUTH DEBUG] Denied {user.username} (Role: {user.role.name}, Perms: {user_perms}). Needed: {self.required_permission}")
             raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail=f"Missing permission: {self.required_permission}"
            )
        return user
