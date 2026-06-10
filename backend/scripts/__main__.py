#!/usr/bin/env python3
"""Seed demo user. Run: python -m scripts.seed from backend directory."""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from scripts.seed import seed  # noqa: E402

if __name__ == "__main__":
    asyncio.run(seed())
