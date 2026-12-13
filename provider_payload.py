"""Validate the 24Social response before exposing or storing draft fields."""
from decimal import Decimal
import re


def decimal_text(value):
    if isinstance(value,bool) or not isinstance(value,(str,int,Decimal)):
        raise ValueError('invalid amount')
    if isinstance(value,Decimal):
        if not value.is_finite() or value.adjusted()>17 or value.as_tuple().exponent < -16:
            raise ValueError('invalid amount')
        text=format(value,'f')
    else:
        text=str(value)
    if not re.fullmatch(r'\d{1,18}(?:\.\d{1,16})?',text):
        raise ValueError('invalid amount')
    return text


def digits(value):
    if isinstance(value,bool) or not isinstance(value,(str,int)):
        raise ValueError('invalid integer')
    value=str(value)
    if not re.fullmatch(r'[0-9]{1,20}',value):
        raise ValueError('invalid integer')
    return str(int(value))


def text_value(value, key, limit):
    if not isinstance(value,str) or not value.strip():
        raise ValueError('invalid text')
    return value.strip().replace(key,'[REDACTED]')[:limit]


def currency_code(value):
    if not isinstance(value,str) or not re.fullmatch('[A-Za-z]{3}',value):
        raise ValueError('invalid currency')
    return value.upper()


def numeric_without_secret(value, key, parser):
    normalized = parser(value)
    if key in str(value) or key in normalized:
        raise ValueError('sensitive numeric field')
    return normalized


def validate(action, payload, key):
    if action == 'status':
        if not isinstance(payload, dict):
            raise ValueError('invalid status')
        result = {'status': text_value(payload.get('status'), key, 80)}
        for field in ('charge',):
            if field in payload:
                result[field] = numeric_without_secret(payload[field], key, decimal_text)
        for field in ('start_count', 'remains'):
            if field in payload and payload[field] is not None:
                result[field] = numeric_without_secret(payload[field], key, digits)
        if 'currency' in payload:
            result['currency'] = currency_code(payload['currency'])
            if key in result['currency']:
                raise ValueError('sensitive currency field')
        result['known_state'] = result['status'] in ('Pending','In progress','Processing','Completed','Partial','Canceled','Cancelled')
        return result
    if action=='balance':
        if not isinstance(payload,dict):
            raise ValueError('invalid balance')
        currency=currency_code(payload.get('currency'))
        if key in currency or key in str(payload.get('currency')):
            raise ValueError('sensitive currency field')
        return {'balance':numeric_without_secret(payload.get('balance'),key,decimal_text),'currency':currency}
    if not isinstance(payload,list):
        raise ValueError('invalid services')
    unique = {}
    rejected = duplicates = 0
    for row in payload[:20000]:
        try:
            if not isinstance(row,dict):
                raise ValueError('invalid service')
            code=numeric_without_secret(row.get('service'),key,digits)
            if code == '0':
                raise ValueError('invalid service id')
            confirmed={'service':code,'name':text_value(row.get('name'),key,300)}
            for field in ('type','category','description','unit','rate_unit'):
                if field in row:
                    confirmed[field]=text_value(row[field],key,300)
            if 'currency' in row:
                currency=currency_code(row['currency'])
                if key in currency or key in str(row['currency']):
                    raise ValueError('sensitive currency field')
                confirmed['currency']=currency
            if 'rate' in row:
                confirmed['rate']=numeric_without_secret(row['rate'],key,decimal_text)
            for field in ('min','max'):
                if field in row:
                    confirmed[field]=numeric_without_secret(row[field],key,digits)
            if 'min' in confirmed and 'max' in confirmed and int(confirmed['min'])>int(confirmed['max']):
                raise ValueError('invalid service limits')
            for field in ('refill','cancel'):
                if field in row:
                    value=row[field]
                    if type(value) is not bool:
                        raise ValueError('invalid capability')
                    confirmed[field]=value
        except ValueError:
            rejected+=1
            continue
        if code in unique:
            duplicates+=1
        unique[code]=confirmed
    if payload and not unique:
        raise ValueError('no valid services')
    return {'count':len(unique),'services':list(unique.values()),'duplicates':duplicates,
            'rejected':rejected,'received':len(payload),'truncated':len(payload)>20000}

