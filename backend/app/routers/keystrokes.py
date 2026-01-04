from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app import database, schemas, security, models
from app.services import keystroke_service

router = APIRouter(prefix="/keystrokes", tags=["Keylogging"])

allow_operator = security.RoleChecker(["Admin", "Operator"])


@router.post("/", response_model=schemas.KeystrokeResponse, status_code=status.HTTP_201_CREATED)
async def submit_keystrokes(
    keystroke_data: schemas.KeystrokeCreate,
    db: AsyncSession = Depends(database.get_db),
):
    
    return await keystroke_service.create_keystroke(db, keystroke_data)


@router.get("/{agent_id}", response_model=List[schemas.KeystrokeResponse])
async def get_agent_keystrokes(
    agent_id: str,
    current_user: models.User = Depends(allow_operator),
    db: AsyncSession = Depends(database.get_db),
):
    return await keystroke_service.get_keystrokes_by_agent(db, agent_id)

@router.get("/", response_model=List[schemas.KeystrokeResponse])
async def get_all_keystrokes(
    current_user: models.User = Depends(allow_operator),
    db: AsyncSession = Depends(database.get_db),
):
    return await keystroke_service.get_all_keystrokes(db)


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_keystroke_entry(
    id: str,
    current_user: models.User = Depends(allow_operator),
    db: AsyncSession = Depends(database.get_db),
):
    # Operator can clean logs
    success = await keystroke_service.delete_keystroke(db, id)
    if not success:
         raise HTTPException(status_code=404, detail="Entry not found")
    return None
