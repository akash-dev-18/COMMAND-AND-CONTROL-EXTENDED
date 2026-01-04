from typing import List
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    WebSocket,
    WebSocketDisconnect,
    Request,
)
from sqlalchemy.ext.asyncio import AsyncSession

from app import database, schemas, security, models
from app.services import agent_service

router = APIRouter(prefix="/agents", tags=["Agents Management"])

allow_operator = security.RoleChecker(["Admin", "Operator"])
allow_admin = security.RoleChecker(["Admin"])


@router.post("/checkin", response_model=schemas.AgentResponse)
async def agent_checkin(
    agent_data: schemas.AgentCreate,
    request: Request,
    db: AsyncSession = Depends(database.get_db),
):
    client_ip = request.client.host
    return await agent_service.register_agent(db, agent_data, client_ip)


@router.websocket("/ws/{agent_id}")
async def websocket_endpoint(websocket: WebSocket, agent_id: str, db: AsyncSession = Depends(database.get_db)):
    await agent_service.manager.connect(websocket, agent_id)
    try:
        while True:
            # We expect JSON messages now
            data = await websocket.receive_json()
            await agent_service.process_agent_message(db, agent_id, data)
    except WebSocketDisconnect:
        agent_service.manager.disconnect(agent_id)
    except Exception as e:
        print(f"WS Error for {agent_id}: {e}")
        agent_service.manager.disconnect(agent_id)


@router.get("/", response_model=List[schemas.AgentResponse])
async def get_all_agents(
    current_user: models.User = Depends(security.PermissionChecker("agent:view")),
    db: AsyncSession = Depends(database.get_db),
):
    return await agent_service.get_all_agents(db)


@router.get("/{agent_id}", response_model=schemas.AgentResponse)
@router.get("/{agent_id}", response_model=schemas.AgentResponse)
async def get_agent_details(
    agent_id: str,
    current_user: models.User = Depends(security.PermissionChecker("agent:view")),
    db: AsyncSession = Depends(database.get_db),
):
    agent = await agent_service.get_agent_by_id(db, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.delete("/{agent_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_agent(
    agent_id: str,
    current_user: models.User = Depends(security.PermissionChecker("agent:delete")),
    db: AsyncSession = Depends(database.get_db),
):
    success = await agent_service.delete_agent(db, agent_id)
    if not success:
        raise HTTPException(status_code=404, detail="Agent not found")
    return None
