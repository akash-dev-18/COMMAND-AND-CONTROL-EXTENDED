from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import selectinload


from app import database, models, security
from app.routers import auth, users, rbac, agents, operations, loot, keystrokes


@asynccontextmanager
async def lifespan(app: FastAPI):

    async with database.engine.begin() as conn:
        await conn.run_sync(database.Base.metadata.create_all)

    print("[-] Database Tables Checked/Created.")

    async with database.AsyncLocalSession() as db:
        try:

            stmt = select(models.Role).where(models.Role.name == "Admin").options(selectinload(models.Role.permissions))
            result = await db.execute(stmt)
            admin_role = result.scalar_one_or_none()

            if not admin_role:
                print("[-] Admin Role not found. Creating...")

                admin_role = models.Role(
                    id="admin", name="Admin", description="Super Administrator"
                )
                db.add(admin_role)
                await db.commit()

            

            stmt = select(models.Role).where(models.Role.name == "Admin").options(selectinload(models.Role.permissions))
            result = await db.execute(stmt)
            admin_role = result.scalar_one()


            permissions_list = [
                {"name": "View Agents", "slug": "agent:view", "description": "Can view agent list"},
                {"name": "Delete Agents", "slug": "agent:delete", "description": "Can kill/delete agents"},
                {"name": "Create Commands", "slug": "command:create", "description": "Can issue commands"},
                {"name": "View Commands", "slug": "command:view", "description": "Can view audit logs"},
                {"name": "View Loot", "slug": "loot:view", "description": "Can view and download loot"},
                {"name": "Delete Loot", "slug": "loot:delete", "description": "Can delete loot files"},
                {"name": "Manage Users", "slug": "user:manage", "description": "Can add/remove users"},
                {"name": "Manage Roles", "slug": "role:manage", "description": "Can manage roles and permissions"},
                {"name": "View Keystrokes", "slug": "keystroke:view", "description": "Can view keylogs"},
                {"name": "Delete Keystrokes", "slug": "keystroke:delete", "description": "Can delete keylogs"},
                {"name": "View Screenshots", "slug": "screenshot:view", "description": "Can view screenshots"},
            ]
            
            created_perms = []
            for p in permissions_list:
                stmt_p = select(models.Permission).where(models.Permission.slug == p["slug"])
                res_p = await db.execute(stmt_p)
                perm = res_p.scalar_one_or_none()
                if not perm:
                    perm = models.Permission(name=p["name"], slug=p["slug"], description=p["description"])
                    db.add(perm)
                created_perms.append(perm)
            
            # Update permissions
            admin_role.permissions = created_perms
            
            await db.commit()
            print("[-] Default Permissions Seeded and Assigned to Admin.") 
  

            stmt_user = select(models.User).where(models.User.username == "admin")
            result_user = await db.execute(stmt_user)
            admin_user = result_user.scalar_one_or_none()

            if not admin_user:
                print("[-] Admin User not found. Creating...")
                hashed_pw = security.password_hasher("admin123")
                new_user = models.User(
                    username="admin",
                    hashed_password=hashed_pw,
                    role_id=admin_role.id,
                    is_active=True,
                )
                db.add(new_user)
                await db.commit()
                print("[-] Admin User Created. Login: admin / admin123")
            else:
                print("[-] Admin User already exists.")

        except Exception as e:
            print(f"Error {e}")

            pass

    yield
    print("[-] Server Shutting Down...")


app = FastAPI(
    title="C2 Framework API",
    description="Advanced Command & Control Backend",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth.router)
app.include_router(users.router)
app.include_router(rbac.router)
app.include_router(agents.router)
app.include_router(operations.router)
app.include_router(loot.router)
app.include_router(keystrokes.router)

app.include_router(keystrokes.router)


app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/")
async def root():
    return {"system": "C2 Framework", "status": "Online", "docs_url": "/docs"}
