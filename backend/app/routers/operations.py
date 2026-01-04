from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app import database, schemas, security, models

from app.services import operations_service, agent_service

router = APIRouter(prefix="/operations", tags=["Operations & Tasking"])

allow_operator = security.RoleChecker(["Admin", "Operator"])


@router.post(
    "/command",
    response_model=schemas.CommandResponse,
    status_code=status.HTTP_201_CREATED,
)
async def issue_command(
    cmd_data: schemas.CommandCreate,
    current_user: models.User = Depends(security.PermissionChecker("command:create")),
    db: AsyncSession = Depends(database.get_db),
):

    try:
        command = await operations_service.create_command(db, cmd_data, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

    # WebSocket Check
    if agent_service.manager.is_connected(cmd_data.agent_id):
        import json
        payload = json.dumps({"cmd": command.cmd, "id": command.id})
        await agent_service.manager.send_command(cmd_data.agent_id, payload)

    return command


@router.get("/agent/{agent_id}/pending", response_model=List[schemas.CommandResponse])
async def get_pending_tasks(agent_id: str, db: AsyncSession = Depends(database.get_db)):

    await agent_service.update_heartbeat(db, agent_id)
    return await operations_service.get_pending_commands(db, agent_id)


@router.post("/result/{command_id}", response_model=schemas.CommandResponse)
async def submit_result(
    command_id: str,
    result_data: schemas.CommandUpdate,
    db: AsyncSession = Depends(database.get_db),
):
    updated_cmd = await operations_service.update_command_result(
        db, command_id, result_data.output, result_data.status
    )
    if not updated_cmd:
        raise HTTPException(status_code=404, detail="Command not found")
    return updated_cmd


@router.get("/agent/{agent_id}/history", response_model=List[schemas.CommandResponse])
async def get_agent_command_history(
    agent_id: str,
    limit: int = 50,
    current_user: models.User = Depends(security.PermissionChecker("command:view")),
    db: AsyncSession = Depends(database.get_db),
):
    return await operations_service.get_agent_history(db, agent_id, limit)


@router.get("/command/{command_id}", response_model=schemas.CommandResponse)
async def get_single_command(
    command_id: str,
    current_user: models.User = Depends(security.PermissionChecker("command:view")),
    db: AsyncSession = Depends(database.get_db),
):
    cmd = await operations_service.get_command_by_id(db, command_id)
    if not cmd:
        raise HTTPException(status_code=404, detail="Command not found")
    return cmd


@router.delete("/command/{command_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_command(
    command_id: str,
    current_user: models.User = Depends(allow_operator),
    db: AsyncSession = Depends(database.get_db),
):
    success = await operations_service.delete_command(db, command_id)
    if not success:
        raise HTTPException(status_code=404, detail="Command not found")
    return None


@router.get("/", response_model=List[schemas.CommandResponse])
async def get_global_history(
    limit: int = 100,
    current_user: models.User = Depends(allow_operator),
    db: AsyncSession = Depends(database.get_db),
):
    return await operations_service.get_all_commands(db, limit)
