from typing import List, Optional, Annotated
from datetime import datetime
from pydantic import BaseModel, Field, StringConstraints, ConfigDict, field_validator
from app.models import TaskStatus


UsernameType = Annotated[
    str,
    StringConstraints(min_length=3, max_length=20, pattern=r"^[a-zA-Z0-9_]+$"),
    Field(description="Unique handle for the operator"),
]


PasswordType = Annotated[
    str, StringConstraints(min_length=6), Field(description="Strong password required")
]


CommandTextType = Annotated[
    str,
    StringConstraints(min_length=1, strip_whitespace=True),
    Field(description="Shell command to execute"),
]


IDType = Annotated[str, Field(description="UUID String")]


# permission schema
class PermissionBase(BaseModel):
    name: str
    slug: Annotated[str, StringConstraints(pattern=r"^[a-z]+:[a-z_]+$")]
    description: Optional[str] = None


class PermissionCreate(PermissionBase):
    pass


class PermissionResponse(PermissionBase):
    id: IDType

    model_config = ConfigDict(from_attributes=True)


# role schema
class RoleBase(BaseModel):
    name: Annotated[str, StringConstraints(min_length=2)]
    description: Optional[str] = None


class RoleCreate(RoleBase):
    permission_ids: List[str] = []

    @field_validator("permission_ids")
    @classmethod
    def check_permissions_not_Empty(cls, v):
        if v is None:
            return []
        return v


class RoleResponse(RoleBase):
    id: IDType
    permissions: List[PermissionResponse] = []

    model_config = ConfigDict(from_attributes=True)


# user schemas
class UserBase(BaseModel):

    username: UsernameType
    is_active: bool = True


class UserCreate(UserBase):
    password: PasswordType
    role_id: str


class UserUpdate(BaseModel):
    username: Optional[UsernameType] = None
    password: Optional[PasswordType] = None
    role_id: Optional[str] = None
    is_active: Optional[bool] = None


class UserResponse(UserBase):
    id: IDType
    role: RoleResponse

    model_config = ConfigDict(from_attributes=True)


# agent schemas
class AgentBase(BaseModel):
    os: str
    hostname: Optional[str] = None
    username: Optional[str] = None


class AgentCreate(AgentBase):
    id: str
    pass


class AgentResponse(AgentBase):
    id: IDType
    last_seen: datetime
    is_alive: bool
    ip_address: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


# commands schemas
class CommandCreate(BaseModel):
    agent_id: str
    cmd: CommandTextType  # Validated Command


class CommandUpdate(BaseModel):
    output: Optional[str] = None
    status: str


class CommandResponse(BaseModel):
    id: IDType
    agent_id: str
    user_id: str
    cmd: str
    output: Optional[str] = None
    status: TaskStatus
    timestamp: datetime

    model_config = ConfigDict(from_attributes=True)

    @field_validator("output")
    @classmethod
    def truncate_large_output(cls, v):
        if v and len(v) > 2000:
            return v[:2000] + "\n\n[... Output Truncated (Too Large) ...]"
        return v


# loot schemas
class LootCreate(BaseModel):
    agent_id: str
    command_id: Optional[str] = None
    filename: str
    local_path: str
    file_type: str


class LootResponse(LootCreate):
    id: IDType
    timestamp: datetime
    model_config = ConfigDict(from_attributes=True)


# keylogstreoke schemas
class KeystrokeCreate(BaseModel):
    agent_id: str
    window_title: str
    content: str


class KeystrokeResponse(KeystrokeCreate):
    id: IDType
    timestamp: datetime
    model_config = ConfigDict(from_attributes=True)


# token schemas
class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    username: Optional[str] = None
