"""FastAPI dependency injection utilities."""

from fastapi import Header, HTTPException, status
from typing import Optional


async def get_request_id(x_request_id: Optional[str] = Header(default=None)) -> str:
    """Extract or generate a request ID for tracing."""
    import uuid
    return x_request_id or str(uuid.uuid4())


async def require_auth_header(authorization: Optional[str] = Header(default=None)) -> str:
    """Require a Bearer token in the Authorization header."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return authorization.removeprefix("Bearer ").strip()
