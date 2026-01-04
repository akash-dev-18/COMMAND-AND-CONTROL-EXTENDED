import os
import shutil
from pathlib import Path
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import UploadFile

from app import models, schemas

LOOT_DIR = Path("static/loot")
LOOT_DIR.mkdir(parents=True, exist_ok=True)


async def save_loot_file(
    db: AsyncSession, file: UploadFile, agent_id: str, command_id: str = None
) -> models.Loot:
    
    # 1. Save file to disk
    file_location = LOOT_DIR / f"{agent_id}_{file.filename}"
    
    with open(file_location, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # 2. Save metadata to DB
    db_loot = models.Loot(
        agent_id=agent_id,
        command_id=command_id,
        filename=file.filename,
        local_path=str(file_location),
        file_type=file.content_type or "unknown",
    )
    
    db.add(db_loot)
    await db.commit()
    await db.refresh(db_loot)
    return db_loot


async def get_all_loot(db: AsyncSession):
    result = await db.execute(select(models.Loot))
    return result.scalars().all()


async def get_loot_by_id(db: AsyncSession, loot_id: str):
    result = await db.execute(select(models.Loot).where(models.Loot.id == loot_id))
    return result.scalar_one_or_none()

async def delete_loot(db: AsyncSession, loot_id: str) -> bool:
    loot = await get_loot_by_id(db, loot_id)
    if not loot:
        return False

    # Delete file from disk
    if loot.local_path and os.path.exists(loot.local_path):
        try:
            os.remove(loot.local_path)
        except OSError:
            pass 
            
    await db.delete(loot)
    await db.commit()
    return True
