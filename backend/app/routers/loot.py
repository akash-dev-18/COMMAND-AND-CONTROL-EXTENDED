from typing import List, Annotated
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app import database, schemas, security, models
from app.services import loot_service

router = APIRouter(prefix="/loot", tags=["Loot & Exfiltration"])

allow_operator = security.RoleChecker(["Admin", "Operator"])

@router.post("/", response_model=schemas.LootResponse, status_code=status.HTTP_201_CREATED)
async def upload_loot(
    agent_id: Annotated[str, Form()],
    file: UploadFile = File(...),
    command_id: Annotated[str, Form()] = None,
    db: AsyncSession = Depends(database.get_db),
):
  
    
    return await loot_service.save_loot_file(db, file, agent_id, command_id)


@router.get("/", response_model=List[schemas.LootResponse])
async def list_loot(
    current_user: models.User = Depends(security.PermissionChecker("loot:view")),
    db: AsyncSession = Depends(database.get_db),
):
    return await loot_service.get_all_loot(db)


@router.get("/{loot_id}/download")
async def download_loot(
    loot_id: str,
    current_user: models.User = Depends(security.PermissionChecker("loot:view")),
    db: AsyncSession = Depends(database.get_db),
):
    loot = await loot_service.get_loot_by_id(db, loot_id)
    if not loot:
        raise HTTPException(status_code=404, detail="Loot file not found")
    
    # Remove leading slash if present to make it a relative path
    file_path = loot.local_path.lstrip("/")
    return FileResponse(file_path, filename=loot.filename)


@router.post("/upload", status_code=201)
async def upload_loot_base64(
    data: dict,
    db: AsyncSession = Depends(database.get_db)
):
    """Accept base64 encoded file from agent"""
    import base64
    import uuid
    import os
    from datetime import datetime, timezone
    
    agent_id = data.get("agent_id")
    filename = data.get("filename")
    b64_data = data.get("data")
    file_type = data.get("file_type", "application/octet-stream")
    
    if not all([agent_id, filename, b64_data]):
        raise HTTPException(status_code=400, detail="Missing required fields")
    
    try:
        # Decode base64
        file_bytes = base64.b64decode(b64_data)
        
        # Save to disk
        loot_dir = "static/loot"
        os.makedirs(loot_dir, exist_ok=True)
        
        unique_name = f"{uuid.uuid4().hex}_{filename}"
        file_path = os.path.join(loot_dir, unique_name)
        
        with open(file_path, "wb") as f:
            f.write(file_bytes)
        
        # Create DB entry
        loot = models.Loot(
            agent_id=agent_id,
            filename=filename,
            local_path=f"/static/loot/{unique_name}",
            file_type=file_type,
            timestamp=datetime.now(timezone.utc)
        )
        db.add(loot)
        await db.commit()
        await db.refresh(loot)
        
        return {"status": "success", "loot_id": loot.id, "filename": filename}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{loot_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_loot_file(
    loot_id: str,
    current_user: models.User = Depends(security.PermissionChecker("loot:delete")), 
    db: AsyncSession = Depends(database.get_db),
):
    success = await loot_service.delete_loot(db, loot_id)
    if not success:
        raise HTTPException(status_code=404, detail="Loot not found")
    return None
