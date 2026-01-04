import asyncio
from app import database, models, security
from sqlalchemy import select

async def main():
    async with database.AsyncLocalSession() as db:
        print("[*] Checking Database for Admin User...")
        stmt = select(models.User).where(models.User.username == "admin")
        result = await db.execute(stmt)
        user = result.scalar_one_or_none()
        
        if not user:
            print("[-] Admin user NOT found!")
        else:
            print(f"[+] Admin user found: {user.username}")
            print(f"    - Role ID: {user.role_id}")
            print(f"    - Hashed Password: {user.hashed_password}")
            
            is_valid = security.password_verify("admin123", user.hashed_password)
            print(f"    - Password 'admin123' valid? {is_valid}")
            
            if not is_valid:
                print("[-] Password mismatch. Resetting to 'admin123'...")
                user.hashed_password = security.password_hasher("admin123")
                await db.commit()
                print("[+] Password reset to 'admin123'.")

if __name__ == "__main__":
    asyncio.run(main())
