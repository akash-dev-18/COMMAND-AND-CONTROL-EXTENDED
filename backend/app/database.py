from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase


from app.config import setting


class Base(DeclarativeBase):
    pass


engine = create_async_engine(
    setting.database_url,
    echo=False,
    pool_size=20,  # max connection
    max_overflow=10,  # extra temp connection
    pool_recycle=3600,  # refreses every 1 hr
)

AsyncLocalSession = async_sessionmaker(bind=engine, expire_on_commit=False)


async def get_db():
    async with AsyncLocalSession() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
