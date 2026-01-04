from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app import database, schemas, security, models
from app.services import rbac_service

router = APIRouter(prefix="/rbac", tags=["RBAC Management"])

allow_admin = security.RoleChecker(["Admin"])


@router.post(
    "/roles", response_model=schemas.RoleResponse, status_code=status.HTTP_201_CREATED
)
async def create_role(
    role: schemas.RoleCreate,
    current_user: models.User = Depends(security.PermissionChecker("role:manage")),
    db: AsyncSession = Depends(database.get_db),
):
    return await rbac_service.create_role(db, role)


@router.get("/roles", response_model=List[schemas.RoleResponse])
async def get_roles(
    current_user: models.User = Depends(security.PermissionChecker("role:manage")),
    db: AsyncSession = Depends(database.get_db),
):
    return await rbac_service.get_roles(db)


@router.get("/roles/{role_id}", response_model=schemas.RoleResponse)
async def get_single_role(
    role_id: str,
    current_user: models.User = Depends(security.PermissionChecker("role:manage")),
    db: AsyncSession = Depends(database.get_db),
):
    role = await rbac_service.get_role_by_id(db, role_id)
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    return role


@router.put("/roles/{role_id}", response_model=schemas.RoleResponse)
async def update_existing_role(
    role_id: str,
    role_data: schemas.RoleCreate,
    current_user: models.User = Depends(security.PermissionChecker("role:manage")),
    db: AsyncSession = Depends(database.get_db),
):
    updated_role = await rbac_service.update_role(db, role_id, role_data)
    if not updated_role:
        raise HTTPException(status_code=404, detail="Role not found")
    return updated_role


@router.delete("/roles/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_existing_role(
    role_id: str,
    current_user: models.User = Depends(security.PermissionChecker("role:manage")),
    db: AsyncSession = Depends(database.get_db),
):
    try:
        success = await rbac_service.delete_role(db, role_id)
        if not success:
            raise HTTPException(status_code=404, detail="Role not found")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return None


@router.post("/permissions", response_model=schemas.PermissionResponse)
async def create_permission(
    perm: schemas.PermissionCreate,
    current_user: models.User = Depends(allow_admin),
    db: AsyncSession = Depends(database.get_db),
):
    try:
        return await rbac_service.create_permission(db, perm)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/permissions", response_model=List[schemas.PermissionResponse])
async def list_permissions(
    current_user: models.User = Depends(allow_admin),
    db: AsyncSession = Depends(database.get_db),
):
    return await rbac_service.get_permissions(db)
