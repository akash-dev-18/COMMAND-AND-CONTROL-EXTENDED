import enum
import uuid
from sqlalchemy import (
    Integer,
    String,
    ForeignKey,
    DateTime,
    func,
    Text,
    Boolean,
    Table,
    Enum,
    Column,
)
from sqlalchemy.orm import mapped_column, Mapped, relationship
from typing import List, Optional
from datetime import datetime
from app.database import Base


class TaskStatus(str, enum.Enum):
    EXECUTED = "executed"
    STOP = "stop"
    ERROR = "error"
    Error = "Error" # Support legacy/bad data
    PENDING = "Pending"
    RECEIVED = "Received"
    COMPLETED = "Completed"  
    FAILED = "Failed"


role_permissions = Table(
    "role_permissions",
    Base.metadata,
    Column("role_id", String, ForeignKey("roles.id"), primary_key=True),
    Column("permission_id", String, ForeignKey("permissions.id"), primary_key=True),
)


class User(Base):
    __tablename__ = "users"
    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    username: Mapped[str] = mapped_column(index=True, unique=True)
    hashed_password: Mapped[str] = mapped_column()

    is_active: Mapped[bool] = mapped_column(default=True)
    last_active: Mapped[Optional[datetime]] = mapped_column(server_default=func.now())

    role_id: Mapped[str] = mapped_column(ForeignKey("roles.id"))

    role: Mapped["Role"] = relationship(back_populates="users")
    commands: Mapped[List["Command"]] = relationship(back_populates="user")


class Role(Base):
    __tablename__ = "roles"
    id: Mapped[str] = mapped_column(
        primary_key=True, index=True, default=lambda: str(uuid.uuid4())
    )
    name: Mapped[str] = mapped_column(unique=True)
    description: Mapped[Optional[str]] = mapped_column()

    permissions: Mapped[List["Permission"]] = relationship(
        secondary=role_permissions, back_populates="roles"
    )

    users: Mapped[List["User"]] = relationship(back_populates="role")


class Permission(Base):
    __tablename__ = "permissions"
    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    name: Mapped[str] = mapped_column(unique=True)
    slug: Mapped[str] = mapped_column(unique=True)
    description: Mapped[Optional[str]] = mapped_column()

    roles: Mapped[List["Role"]] = relationship(
        secondary=role_permissions, back_populates="permissions"
    )


class Agent(Base):
    __tablename__ = "agents"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )

    ip_address: Mapped[str] = mapped_column(String)
    os: Mapped[str] = mapped_column(String)
    hostname: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    username: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    last_seen: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )
    is_alive: Mapped[bool] = mapped_column(Boolean, default=True)

    # Relationships
    commands: Mapped[List["Command"]] = relationship(back_populates="agent", cascade="all, delete-orphan")
    loot: Mapped[List["Loot"]] = relationship(back_populates="agent", cascade="all, delete-orphan")
    keystrokes: Mapped[List["Keystroke"]] = relationship(back_populates="agent", cascade="all, delete-orphan")


class Command(Base):
    __tablename__ = "commands"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )

    agent_id: Mapped[str] = mapped_column(ForeignKey("agents.id"))
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"))

    cmd: Mapped[str] = mapped_column(String)
    output: Mapped[Optional[str]] = mapped_column(Text)
    status: Mapped[TaskStatus] = mapped_column(
        Enum(TaskStatus), default=TaskStatus.PENDING
    )
    timestamp: Mapped[datetime] = mapped_column(server_default=func.now())

    agent: Mapped["Agent"] = relationship(back_populates="commands")
    user: Mapped["User"] = relationship(back_populates="commands")
    loot_files: Mapped[List["Loot"]] = relationship(back_populates="command_ref")


class Loot(Base):
    __tablename__ = "loot"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )

    agent_id: Mapped[str] = mapped_column(ForeignKey("agents.id"))
    command_id: Mapped[Optional[str]] = mapped_column(ForeignKey("commands.id"))

    filename: Mapped[str] = mapped_column(String)
    local_path: Mapped[str] = mapped_column(String)
    file_type: Mapped[str] = mapped_column(String)
    timestamp: Mapped[datetime] = mapped_column(server_default=func.now())

    agent: Mapped["Agent"] = relationship(back_populates="loot")
    command_ref: Mapped["Command"] = relationship(back_populates="loot_files")


class Keystroke(Base):
    __tablename__ = "keystrokes"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    agent_id: Mapped[str] = mapped_column(ForeignKey("agents.id"))

    window_title: Mapped[str] = mapped_column(String)
    content: Mapped[str] = mapped_column(Text)
    timestamp: Mapped[datetime] = mapped_column(server_default=func.now())

    agent: Mapped["Agent"] = relationship(back_populates="keystrokes")
