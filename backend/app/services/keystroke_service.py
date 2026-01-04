from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app import models, schemas

async def create_keystroke(
    db: AsyncSession, keystroke_data: schemas.KeystrokeCreate
) -> models.Keystroke:
    

    
    db_keystroke = models.Keystroke(**keystroke_data.model_dump())
    db.add(db_keystroke)
    await db.commit()
    await db.refresh(db_keystroke)
    return db_keystroke

async def get_keystrokes_by_agent(db: AsyncSession, agent_id: str):
    result = await db.execute(
        select(models.Keystroke)
        .where(models.Keystroke.agent_id == agent_id)
        .order_by(models.Keystroke.timestamp.desc())
    )
    return result.scalars().all()

async def get_all_keystrokes(db: AsyncSession):
     result = await db.execute(select(models.Keystroke).order_by(models.Keystroke.timestamp.desc()))
     return result.scalars().all()

async def delete_keystroke(db: AsyncSession, id: str) -> bool:
    result = await db.execute(select(models.Keystroke).where(models.Keystroke.id == id))
    ks = result.scalar_one_or_none()
    if ks:
        await db.delete(ks)
        await db.commit()
        return True
    return False
