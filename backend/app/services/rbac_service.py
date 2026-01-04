from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import Optional, List

from app import models, schemas


async def get_permissions(
    db: AsyncSession, offset: int = 0, limit: int = 100
) -> List[models.Permission]:
    result = await db.execute(select(models.Permission).offset(offset).limit(limit))
    return result.scalars().all()


async def get_permission_by_slug(
    db: AsyncSession, slug: str
) -> Optional[models.Permission]:
    result = await db.execute(
        select(models.Permission).where(models.Permission.slug == slug)
    )
    return result.scalar_one_or_none()


async def create_permission(db: AsyncSession, permission: schemas.PermissionCreate):
    exst_permission = await get_permission_by_slug(db, permission.slug)

    if exst_permission:
        raise ValueError(f"Permission with slug '{permission.slug}' already exists.")

    new_permission = models.Permission(
        name=permission.name, slug=permission.slug, description=permission.description
    )
    db.add(new_permission)
    await db.commit()
    await db.refresh(new_permission)
    return new_permission


async def create_role(db: AsyncSession, role_data: schemas.RoleCreate) -> models.Role:
    new_role = models.Role(
        name=role_data.name,
        description=role_data.description,
    )

    if role_data.permission_ids:
        stmt = select(models.Permission).where(
            models.Permission.id.in_(role_data.permission_ids)
        )
        result = await db.execute(stmt)
        permissions_fetched = result.scalars().all()
        new_role.permissions = permissions_fetched

    db.add(new_role)
    await db.commit()
    return await get_role_by_id(db, new_role.id)


async def get_roles(db: AsyncSession) -> List[models.Role]:
    result = await db.execute(
        select(models.Role).options(selectinload(models.Role.permissions))
    )
    return result.scalars().all()


async def get_role_by_id(db: AsyncSession, id: str) -> Optional[models.Role]:
    stmt = (
        select(models.Role)
        .where(models.Role.id == id)
        .options(selectinload(models.Role.permissions))
    )
    result = await db.execute(stmt)
    return result.scalar_one_or_none()


async def update_role(
    db: AsyncSession, role_id: str, role_update: schemas.RoleCreate
) -> Optional[models.Role]:

    stmt = (
        select(models.Role)
        .where(models.Role.id == role_id)
        .options(selectinload(models.Role.permissions))
    )
    result = await db.execute(stmt)
    old_role = result.scalar_one_or_none()

    if not old_role:
        return None

    old_role.name = role_update.name
    old_role.description = role_update.description

    if role_update.permission_ids is not None:
        stmt_perms = select(models.Permission).where(
            models.Permission.id.in_(role_update.permission_ids)
        )
        perms_result = await db.execute(stmt_perms)
        new_permissions = perms_result.scalars().all()
        old_role.permissions = new_permissions

    await db.commit()
    await db.refresh(old_role)
    return old_role


async def delete_role(db: AsyncSession, role_id: str):
    stmt = select(models.Role).where(models.Role.id == role_id).options(selectinload(models.Role.users))
    result = await db.execute(stmt)
    role = result.scalar_one_or_none()

    if not role:
        return False
        
    if role.users:
        raise ValueError("Cannot delete role with assigned users.")

    await db.delete(role)
    await db.commit()
    return True
