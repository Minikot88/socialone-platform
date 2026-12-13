"""Canonical digest encoding for checkout quotes."""
import hashlib
import hmac
import json


def quote_digest(identity: dict) -> str:
    return hashlib.sha256(json.dumps(identity, sort_keys=True).encode()).hexdigest()


def private_quote_digest(identity: dict, *, secret: str) -> str:
    """Bind private terms without publishing a verifier for low-entropy costs."""
    if not secret:
        raise ValueError('Private quote key is required')
    key = hmac.digest(secret.encode(), b'SocialOne/cart-quote/key/v1', 'sha256')
    return hmac.new(key, json.dumps(identity, sort_keys=True).encode(), hashlib.sha256).hexdigest()
