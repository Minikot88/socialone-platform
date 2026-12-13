"""Omise TEST adapter. HTTP credentials and charge IDs are restricted to TEST."""
import base64
import hashlib
import hmac
import re
from datetime import UTC, datetime
from pathlib import Path
from typing import Any, Protocol

import httpx

METHODS = {
    'promptpay': 'PromptPay QR',
    'mobile_banking_scb': 'SCB EASY',
    'mobile_banking_kbank': 'K PLUS',
    'shopeepay_jumpapp': 'ShopeePay',
}
ACCOUNT_ID = re.compile(r'account_test_[a-z0-9]+')
CHARGE_ID = re.compile(r'chrg_test_[a-z0-9]+')
EVENT_ID = re.compile(r'evnt_test_[a-z0-9]+')


class PaymentVerificationError(ValueError):
    pass


class TestPaymentProvider(Protocol):
    def verify_merchant(self, merchant: str) -> None: ...
    def create_charge(self, *, reference: str, amount: int, method: str,
                      return_uri: str, expires_at: datetime) -> dict[str, Any]: ...
    def retrieve_charge(self, charge_id: str) -> dict[str, Any]: ...
    def refund_charge(self, charge_id: str, amount: int) -> None: ...
    def close(self) -> None: ...


def verify_signature(raw: bytes, timestamp: str, signatures: str, secret_b64: str, *, now: int):
    try:
        secret = base64.b64decode(secret_b64, validate=True)
        valid_time = bool(re.fullmatch(r'[0-9]{1,12}', timestamp)) and abs(now - int(timestamp)) <= 300
    except (ValueError, TypeError):
        return False
    if not secret or not valid_time or len(raw) > 65536 or len(signatures) > 256:
        return False
    expected = hmac.new(secret, timestamp.encode() + b'.' + raw, hashlib.sha256).hexdigest()
    return any(re.fullmatch(r'[0-9a-f]{64}', signature.strip()) and hmac.compare_digest(expected, signature.strip())
               for signature in signatures.split(','))


def verify_paid_charge(charge, *, reference: str, amount: int):
    if not isinstance(charge, dict):
        raise PaymentVerificationError('Invalid charge')
    metadata = charge.get('metadata')
    if (charge.get('object') != 'charge' or not isinstance(charge.get('id'), str)
            or not re.fullmatch(r'chrg_test_[a-z0-9]+', charge['id']) or charge.get('livemode') is not False
            or charge.get('paid') is not True or charge.get('status') != 'successful'
            or type(charge.get('refunded_amount')) is not int or charge['refunded_amount'] != 0
            or any(charge.get(flag) is True for flag in ('reversed', 'voided', 'expired'))
            or type(charge.get('amount')) is not int or charge['amount'] != amount
            or str(charge.get('currency', '')).upper() != 'THB'
            or not isinstance(metadata, dict) or metadata.get('socialone_reference') != reference):
        raise PaymentVerificationError('Charge not eligible for test settlement')
    return charge['id']


class OmiseSandbox:
    def __init__(self, key_file: Path, *, transport=None):
        key = key_file.read_text(encoding='utf-8-sig').strip()
        if not re.fullmatch(r'skey_test_[A-Za-z0-9]+', key):
            raise PaymentVerificationError('Only a separate Omise TEST secret file is accepted')
        self.client = httpx.Client(base_url='https://api.omise.co', auth=(key, ''), transport=transport,
                                   timeout=8, follow_redirects=False, trust_env=False,
                                   headers={'Omise-Version': '2019-05-29'})

    def _request(self, method: str, path: str, data: dict[str, str] | None = None) -> dict[str, Any]:
        try:
            response = self.client.request(method, path, data=data)
            if response.status_code not in (200, 201) or len(response.content) > 131072:
                raise PaymentVerificationError('Sandbox API request failed')
            body = response.json()
        except (httpx.HTTPError, ValueError) as error:
            raise PaymentVerificationError('Sandbox API request failed') from error
        if not isinstance(body, dict):
            raise PaymentVerificationError('Sandbox API returned invalid data')
        return body

    def verify_merchant(self, merchant: str) -> None:
        account = self._request('GET', '/account')
        if (not ACCOUNT_ID.fullmatch(merchant) or account.get('object') != 'account'
                or account.get('livemode') is not False or account.get('id') != merchant):
            raise PaymentVerificationError('Sandbox merchant mismatch')

    def create_charge(self, *, reference: str, amount: int, method: str,
                      return_uri: str, expires_at: datetime) -> dict[str, Any]:
        if method not in METHODS or type(amount) is not int or not 2000 <= amount <= 1000000:
            raise PaymentVerificationError('Invalid TEST deposit')
        data = {
            'amount': str(amount),
            'currency': 'thb',
            'source[type]': method,
            'metadata[socialone_reference]': reference,
        }
        if method == 'promptpay':
            data['expires_at'] = expires_at.astimezone(UTC).strftime('%Y-%m-%dT%H:%M:%SZ')
        else:
            data['return_uri'] = return_uri
        return self._request('POST', '/charges', data)

    def retrieve_charge(self, charge_id: str) -> dict[str, Any]:
        if not CHARGE_ID.fullmatch(charge_id):
            raise PaymentVerificationError('Explicit TEST charge ID required')
        data = self._request('GET', '/charges/' + charge_id)
        if data.get('livemode') is not False or data.get('id') != charge_id:
            raise PaymentVerificationError('Sandbox charge identity mismatch')
        return data

    def refund_charge(self, charge_id: str, amount: int) -> None:
        if not CHARGE_ID.fullmatch(charge_id) or type(amount) is not int or amount <= 0:
            raise PaymentVerificationError('Explicit TEST charge and amount required')
        result = self._request('POST', f'/charges/{charge_id}/refunds', {'amount': str(amount)})
        if (result.get('object') != 'refund' or result.get('charge') != charge_id
                or result.get('livemode') is not False or type(result.get('amount')) is not int
                or result['amount'] != amount or str(result.get('currency', '')).upper() != 'THB'
                or not re.fullmatch(r'rfnd_test_[a-z0-9]+', str(result.get('id', '')))):
            raise PaymentVerificationError('Sandbox refund identity mismatch')

    def close(self) -> None:
        self.client.close()
