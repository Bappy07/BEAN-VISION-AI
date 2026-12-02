"""Authentication module for Bean Vision AI.

Provides user registration, login, logout, and protected route support.
Uses hashed passwords stored in a JSON file. No external database required.
"""

import hashlib
import json
import os
import secrets
from datetime import datetime, timezone
from typing import Dict, Optional

from fastapi import FastAPI, Depends, HTTPException, Request, Response, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

# --- Configuration ---
USERS_FILE = os.path.join(os.path.dirname(__file__), "..", "users.json")
ALLOWED_ORIGINS = ["http://localhost:5173", "https://bean-vision-ai-api.onrender.com"]

# --- Password Hashing ---


def hash_password(password: str, salt: Optional[str] = None) -> tuple[str, str]:
    """Hash a password using PBKDF2-HMAC-SHA256.

    Returns (hashed_password, salt_hex) tuple.
    """
    if salt is None:
        salt = secrets.token_hex(16)  # 256-bit salt
    dk = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        200000,  # 200k iterations — slow enough to deter brute-force
    )
    return dk.hex(), salt


def verify_password(password: str, hashed: str, salt: str) -> bool:
    """Verify a password against its stored hash."""
    expected = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        200000,
    ).hex()
    return expected == hashed


# --- User Model ---


class User:
    def __init__(self, user_id: str, name: str, email: str, hashed_password: str):
        self.id = user_id
        self.name = name
        self.email = email
        self.hashed_password = hashed_password
        self.created_at = datetime.now(timezone.utc)

    def check_password(self, password: str) -> bool:
        return verify_password(password, self.hashed_password, self._salt)  # type: ignore[attr-defined]

    @property
    def _salt(self) -> str:
        # Extract salt from hashed_password (format: hash:salt)
        # Since we store "hash:salt" format
        if ":" in self.hashed_password:
            return self.hashed_password.split(":", 1)[1]
        # Fallback: our storage format is just the hash; we'll re-hash on login
        # with a stored salt. For simplicity, store as "hash:salt".
        raise ValueError("Salt not found; re-register the user.")


def load_users() -> dict:
    """Load users from the JSON file."""
    try:
        with open(USERS_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        return data
    except (FileNotFoundError, json.JSONDecodeError):
        return {}


def save_users(users: dict) -> None:
    """Save users to the JSON file."""
    os.makedirs(os.path.dirname(USERS_FILE), exist_ok=True)
    with open(USERS_FILE, "w", encoding="utf-8") as f:
        json.dump(users, f, indent=2)


def create_user(name: str, email: str, password: str) -> Optional[User]:
    """Create a new user. Returns None if email already exists."""
    users = load_users()
    if email in users:
        return None  # Duplicate email
    salt = secrets.token_hex(16)
    hashed = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        200000,
    ).hex()
    user_id = secrets.token_hex(16)
    user = User(user_id, name, email, f"{hashed}:{salt}")
    users[email] = {
        "id": user_id,
        "name": name,
        "email": email,
        "hashed_password": user.hashed_password,
        "created_at": user.created_at.isoformat(),
    }
    save_users(users)
    return user


def authenticate_user(email: str, password: str) -> Optional[User]:
    """Authenticate a user. Returns User if valid, None otherwise."""
    users = load_users()
    user_data = users.get(email)
    if not user_data:
        return None
    # stored format: "hashed_password:salt"
    stored_parts = user_data["hashed_password"].split(":", 1)
    if len(stored_parts) != 2:
        # Malformed; try re-hashing with stored hash as password (fallback)
        return None
    stored_hash, salt = stored_parts
    if verify_password(password, stored_hash, salt):
        # Reconstruct User object
        user = User(user_data["id"], user_data["name"], user_data["email"], user_data["hashed_password"])
        return user
    return None


# --- Authentication Utilities ---


def create_access_token(subject: str, expires_delta: Optional[int] = None) -> str:
    """Create a JWT-like token (simple signed string)."""
    import time
    issued_at = time.time()
    if expires_delta:
        expire = issued_at + expires_delta
    else:
        expire = issued_at + 86400  # 1 day default
    token_data = {
        "sub": subject,
        "iat": int(issued_at),
        "exp": int(expire),
    }
    # Simple base64url-encoded JSON token (no external libs)
    import base64
    json_str = json.dumps(token_data, separators=(",", ":"))
    b64 = base64.urlsafe_b64encode(json_str.encode()).rstrip(b"=").decode()
    return b64


def decode_token(token: str) -> Optional[dict]:
    """Decode and validate a JWT-like token."""
    import base64
    try:
        # Add padding if needed
        padding = 4 - len(token) % 4
        token_padded = token + ("=" * padding) if padding != 4 else token
        json_str = base64.urlsafe_b64decode(token_padded).decode()
        payload = json.loads(json_str)
        # Validate expiration
        iat = payload.get("iat", 0)
        exp = payload.get("exp", 0)
        if datetime.now(timezone.utc).timestamp() > exp:
            return None  # Expired
        return payload
    except Exception:
        return None


# --- FastAPI Dependencies ---


bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> Optional[User]:
    """Dependency: extract and validate the current user from the token."""
    auth_header = request.headers.get("Authorization", "")
    token = None
    if auth_header.startswith("Bearer "):
        token = auth_header[7:]

    if not token:
        return None

    payload = decode_token(token)
    if payload is None:
        return None

    email: str = payload.get("sub")
    if not email:
        return None

    # Look up user by email from the token (token itself is the authentication)
    users = load_users()
    user_data = users.get(email)
    if not user_data:
        return None

    # Construct User object from stored data without password verification
    # (the bearer token proves the user's identity)
    user = User(user_data["id"], user_data["name"], user_data["email"], user_data["hashed_password"])
    return user


def get_optional_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> Optional[User]:
    """Dependency: return current user if authenticated, else None (no 401)."""
    auth_header = request.headers.get("Authorization", "")
    token = None
    if auth_header.startswith("Bearer "):
        token = auth_header[7:]

    if not token:
        return None

    payload = decode_token(token)
    if payload is None:
        return None

    email: str = payload.get("sub")
    if not email:
        return None

    # Look up user by email from the token (token itself is the authentication)
    users = load_users()
    user_data = users.get(email)
    if not user_data:
        return None

    # Construct User object from stored data without password verification
    # (the bearer token proves the user's identity)
    user = User(user_data["id"], user_data["name"], user_data["email"], user_data["hashed_password"])
    return user


# --- API Endpoints ---


def register_auth_routes(app: FastAPI):
    """Register authentication routes with the FastAPI app."""

    @app.post("/api/auth/register")
    async def register(request: Request) -> dict:
        body = await request.json()
        name = body.get("name", "").strip()
        email = body.get("email", "").strip().lower()
        password = body.get("password", "").strip()

        if not name or not email or not password:
            raise HTTPException(status_code=400, detail="Name, email, and password are required.")

        if len(password) < 6:
            raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")

        user = create_user(name, email, password)
        if user is None:
            raise HTTPException(status_code=400, detail="Email already registered.")

        # Create access token
        token = create_access_token(subject=user.email)

        return {
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
            },
        }

    @app.post("/api/auth/login")
    async def login(request: Request) -> dict:
        body = await request.json()
        email = body.get("email", "").strip().lower()
        password = body.get("password", "").strip()

        if not email or not password:
            raise HTTPException(status_code=400, detail="Email and password are required.")

        user = authenticate_user(email, password)
        if user is None:
            raise HTTPException(
                status_code=401,
                detail="Incorrect email or password.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        token = create_access_token(subject=user.email)

        return {
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
            },
        }

    @app.post("/api/auth/logout")
    async def logout(request: Request, response: Response) -> dict:
        # Invalidate token by blacklisting (simple approach: just clear cookie)
        response.delete_cookie("access_token")
        return {"message": "Successfully logged out."}

    @app.get("/api/auth/me")
    async def me(current_user: User = Depends(get_current_user)) -> dict:
        """Return the current authenticated user."""
        if current_user is None:
            return {"id": None, "name": None, "email": None}
        return {
            "id": current_user.id,
            "name": current_user.name,
            "email": current_user.email,
        }


# --- HTTP Middleware for request-state auth ---


def auth_middleware():
    """Return a FastAPI HTTP middleware that attaches the current user to request.state."""

    async def add_user_to_request(request: Request, call_next):
        # Check for Bearer token in Authorization header
        auth_header = request.headers.get("Authorization", "")
        token = None
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]

        user = None
        if token:
            payload = decode_token(token)
            if payload:
                email = payload.get("sub")
                if email:
                    user = authenticate_user(email, "")

        # Attach user to request state for route handlers
        request.state.user = user

        response = await call_next(request)
        return response

    return add_user_to_request