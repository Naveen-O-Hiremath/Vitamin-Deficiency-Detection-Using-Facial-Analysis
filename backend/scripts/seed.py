"""Seed demo user for development."""
import asyncio
import uuid

from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.core.security import get_password_hash
from app.models import User

DEMO_EMAIL = "demo@example.com"
DEMO_PASSWORD = "demo12345"


async def seed():
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(User).where(User.email == DEMO_EMAIL))
        if result.scalar_one_or_none():
            print(f"Demo user already exists: {DEMO_EMAIL}")
            return
        user = User(
            id=uuid.uuid4(),
            email=DEMO_EMAIL,
            hashed_password=get_password_hash(DEMO_PASSWORD),
            full_name="Demo User",
        )
        db.add(user)
        await db.commit()
        print(f"Created demo user: {DEMO_EMAIL} / {DEMO_PASSWORD}")


if __name__ == "__main__":
    asyncio.run(seed())
