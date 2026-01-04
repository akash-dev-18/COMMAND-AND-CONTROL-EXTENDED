from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app import models, schemas, security


async def create_user(db: AsyncSession, user: schemas.UserCreate) -> models.User:
    existing_user = await get_user_by_username(db, user.username)
    if existing_user:
        raise ValueError(f"Username '{user.username}' is already taken.")

    stmt = select(models.Role).where(models.Role.id == user.role_id)
    result = await db.execute(stmt)
    role = result.scalar_one_or_none()

    if not role:
        raise ValueError(f"Role with ID '{user.role_id}' not found.")

    hashed_password = security.password_hasher(user.password)

    db_user = models.User(
        username=user.username,
        hashed_password=hashed_password,
        role_id=user.role_id,
        is_active=True,
    )

    db.add(db_user)
    await db.commit()

    return await get_user_by_id(db, db_user.id)


async def get_user_by_username(
    db: AsyncSession, username: str
) -> Optional[models.User]:
    stmt = (
        select(models.User)
        .where(models.User.username == username)
        .options(selectinload(models.User.role).selectinload(models.Role.permissions))
    )
    result = await db.execute(stmt)
    return result.scalar_one_or_none()


async def get_user_by_id(db: AsyncSession, user_id: str) -> Optional[models.User]:
    stmt = (
        select(models.User).where(models.User.id == user_id)

        .options(selectinload(models.User.role).selectinload(models.Role.permissions))
    )
    result = await db.execute(stmt)
    return result.scalar_one_or_none()


async def get_all_users(
    db: AsyncSession, offset: int = 0, limit: int = 100
) -> List[models.User]:
    stmt = (
        select(models.User)
    
        .options(selectinload(models.User.role).selectinload(models.Role.permissions))
        .offset(offset)
        .limit(limit)
    )
    result = await db.execute(stmt)
    return result.scalars().all()


async def update_user(db: AsyncSession, user_id: str, user_update: schemas.UserUpdate) -> models.User:
    db_user = await get_user_by_id(db, user_id)
    if not db_user:
        return None
    
    # Update fields if provided
    if user_update.username:
        # Check uniqueness if changed
        if user_update.username != db_user.username:
            existing = await get_user_by_username(db, user_update.username)
            if existing:
                raise ValueError("Username already taken")
            db_user.username = user_update.username
            
    if user_update.password and len(user_update.password) > 0:
        db_user.hashed_password = security.password_hasher(user_update.password)
        
    if user_update.role_id:
        db_user.role_id = user_update.role_id
        
    await db.commit()
    await db.refresh(db_user)
    return db_user

async def delete_user(db: AsyncSession, user_id: str) -> bool:
    stmt = select(models.User).where(models.User.id == user_id)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        return False

    await db.delete(user)
    await db.commit()
    return True
