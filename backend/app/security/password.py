"""
Password hashing utilities using bcrypt directly (compatible with bcrypt 4.x/5.x).
"""

import bcrypt


def hash_password(password: str) -> str:
    """Hash a plaintext password using bcrypt."""
    secret = password.encode("utf-8")[:72]
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(secret, salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plaintext password against a bcrypt hash."""
    if not plain_password or not hashed_password:
        return False
    try:
        secret = plain_password.encode("utf-8")[:72]
        return bcrypt.checkpw(secret, hashed_password.encode("utf-8"))
    except Exception:
        return False
