from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, timedelta, timezone
from sqlalchemy import select, func

from app import database, schemas, security, models
from app.services import auth_service

router = APIRouter(prefix="/users", tags=["Users Management"])

allow_admin = security.RoleChecker(["Admin"])


@router.post(
    "/", response_model=schemas.UserResponse, status_code=status.HTTP_201_CREATED
)
async def create_new_user(
    user: schemas.UserCreate,
    current_user: models.User = Depends(security.PermissionChecker("user:manage")),
    db: AsyncSession = Depends(database.get_db),
):
    try:
        return await auth_service.create_user(db, user)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/active-count")
async def get_active_user_count(
    current_user: models.User = Depends(security.PermissionChecker("user:manage")),
    db: AsyncSession = Depends(database.get_db),
):
    # Active in last 5 minutes
    limit = datetime.now(timezone.utc) - timedelta(minutes=5)
    stmt = select(func.count()).select_from(models.User).where(models.User.last_active >= limit)
    result = await db.execute(stmt)
    return {"count": result.scalar()}


@router.get("/", response_model=List[schemas.UserResponse])
async def read_users(
    offset: int = 0,
    limit: int = 100,
    current_user: models.User = Depends(security.PermissionChecker("user:manage")),
    db: AsyncSession = Depends(database.get_db),
):
    return await auth_service.get_all_users(db, offset, limit)


@router.get("/me", response_model=schemas.UserResponse)
async def read_users_me(current_user: models.User = Depends(security.get_current_user)):
    return current_user


@router.get("/{user_id}", response_model=schemas.UserResponse)
async def read_user_by_id(
    user_id: str,
    current_user: models.User = Depends(security.PermissionChecker("user:manage")),
    db: AsyncSession = Depends(database.get_db),
):
    user = await auth_service.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/{user_id}", response_model=schemas.UserResponse)
async def update_user(
    user_id: str,
    user_data: schemas.UserUpdate,
    current_user: models.User = Depends(security.PermissionChecker("user:manage")),
    db: AsyncSession = Depends(database.get_db),
):
    try:
        updated_user = await auth_service.update_user(db, user_id, user_data)
        if not updated_user:
            raise HTTPException(status_code=404, detail="User not found")
        return updated_user
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_user(
    user_id: str,
    current_user: models.User = Depends(security.PermissionChecker("user:manage")),
    db: AsyncSession = Depends(database.get_db),
):
    success = await auth_service.delete_user(db, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return None
