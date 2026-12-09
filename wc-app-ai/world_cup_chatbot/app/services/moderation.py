import re
from fastapi import HTTPException


# Server-side guardrails. These are intentionally conservative and should be
# complemented by provider-side safety controls for generated responses.
_BLOCKED_PATTERNS = [
    re.compile(r"\b(?:fuck|fucking|shit|bitch|asshole|bastard|cunt)\b", re.IGNORECASE),
    re.compile(r"\b(?:kill yourself|go die|you should die)\b", re.IGNORECASE),
    re.compile(
        r"\b(?:i will|i'm going to|im going to)\s+(?:kill|hurt|attack)\s+(?:you|them|him|her)\b",
        re.IGNORECASE,
    ),
]


def validate_user_message(message: str) -> str:
    cleaned = (message or "").strip()

    if not cleaned:
        raise HTTPException(status_code=422, detail="Message cannot be empty.")

    if len(cleaned) > 2000:
        raise HTTPException(status_code=422, detail="Message exceeds the 2,000-character limit.")

    if any(pattern.search(cleaned) for pattern in _BLOCKED_PATTERNS):
        raise HTTPException(
            status_code=422,
            detail="Please keep the conversation respectful and focused on football.",
        )

    return cleaned
