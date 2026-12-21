"""24TERM provider contracts. The public integration transport is read-only."""
from decimal import Decimal, InvalidOperation
from http.client import HTTPSConnection, HTTPException
import json
import os
import re
import ssl
from pathlib import Path
from threading import Lock
from time import monotonic, sleep
from urllib.parse import parse_qs, urlencode, urlsplit

HOST = '24term.in.th'
ERRORS = {
    'VALIDATION_ERROR':400, 'PROVIDER_NOT_SUPPORTED':400, 'UNAUTHORIZED':401,
    'INSUFFICIENT_BALANCE':402, 'DEBIT_FAILED':402, 'PRODUCT_NOT_FOUND':404,
    'PACKAGE_NOT_FOUND':404, 'ORDER_NOT_FOUND':404, 'NOT_FOUND':404,
    'DUPLICATE_REFERENCE':409, 'TOPUP_REJECTED':422, 'PAYLOAD_TOO_LARGE':413,
    'RATE_LIMITED':429, 'INTERNAL_ERROR':500, 'TOPUP_ERROR':502, 'PROVIDER_UNAVAILABLE':503,
}
CAPABILITIES = {'catalog': True, 'detail': True, 'balance': True, 'status': True,
                'multi_status_v2': True, 'legacy_catalog': True, 'submit': False, 'refund_reconciliation': True,
                'cancel': False, 'refill': False, 'inputs': ['uid']}
STATES = {'paid':'paid','pending':'pending','success':'success','canceled':'canceled'}
V2_STATES = {'Pending':'pending','In progress':'pending','Processing':'paid',
             'Completed':'success','Canceled':'canceled'}


class ProviderError(Exception):
    def __init__(self, code, status=502, details=None):
        super().__init__(code)
        self.code, self.status = code, status
        self.details = details


def enabled():
    return read_opted_in() and has_key()


def read_opted_in():
    return os.environ.get('SOCIALONE_24TERM_ENABLED','').lower() in ('1','true')


def status_poll_opted_in():
    return os.environ.get('SOCIALONE_24TERM_STATUS_POLL_ENABLED') == '1'


def has_key():
    return bool(key_value())


def key_value():
    path = os.environ.get('SOCIALONE_24TERM_API_KEY_FILE')
    if path:
        try:
            value = Path(path).read_text(encoding='utf-8-sig').strip()
        except (OSError, UnicodeError):
            return ''
        # Never send a file of unknown provenance/format to this provider.
        return value if re.fullmatch(r'24t_[0-9a-fA-F]{60}', value) else ''
    return (os.environ.get('SOCIALONE_24TERM_API_KEY') or os.environ.get('TERM24_API_KEY','')).strip()


def text(value, size):
    if not isinstance(value,str) or not value.strip() or len(value)>size:
        raise ProviderError('INVALID_RESPONSE')
    return value.strip()


def identifier(value, numeric=False):
    if type(value) is int:
        value=str(value)
    pattern=r'[0-9]{1,40}' if numeric else r'[A-Za-z0-9_.:-]{1,80}'
    if not isinstance(value,str) or not re.fullmatch(pattern,value):
        raise ProviderError('INVALID_RESPONSE')
    return value


def decimal_text(value):
    try:
        if isinstance(value,bool) or not re.fullmatch(r'[0-9]{1,14}(?:\.[0-9]{1,12})?',str(value)):
            raise ValueError()
        amount=Decimal(str(value))
        return format(amount,'f')
    except (InvalidOperation,ValueError):
        raise ProviderError('INVALID_AMOUNT') from None


def image_url(value):
    if not isinstance(value,str) or len(value)>1000:
        return None
    try:
        parsed=urlsplit(value)
    except ValueError:
        return None
    if parsed.scheme=='https' and parsed.netloc in ('24term.in.th','cdn.24term.in.th') and not parsed.query and not parsed.fragment:
        return value
    return None


def product(row):
    if not isinstance(row,dict):
        raise ProviderError('INVALID_RESPONSE')
    description=row.get('description','')
    if not isinstance(description,str):
        description=''
    popular=row.get('popular')
    if popular is not None and type(popular) is not bool:
        raise ProviderError('INVALID_RESPONSE')
    return {'popular':popular,
            'min_price':decimal_text(row['min_price']) if row.get('min_price') is not None else None,
            'code':identifier(row.get('product_code')),'name':text(row.get('name'),250),
            'description':description[:5000],'image':image_url(row.get('image')),
            'kind':text(row.get('product_type'),40)}


def catalog_products(rows):
    """Validate and normalize a provider product listing once for all readers."""
    if not isinstance(rows,list):
        raise ProviderError('INVALID_RESPONSE')
    products={}
    for raw in rows:
        game=product(raw)
        if game['code'] in products:
            raise ProviderError('DUPLICATE_PRODUCT')
        products[game['code']]=game
    return products


def package(row):
    if not isinstance(row,dict):
        raise ProviderError('INVALID_RESPONSE')
    return {'id':identifier(row.get('package_id'),True),'name':text(row.get('name'),250),
            'cost':decimal_text(row.get('price'))}


def wallet(row):
    if not isinstance(row,dict) or row.get('currency')!='THB':
        raise ProviderError('INVALID_CURRENCY')
    return {'balance':decimal_text(row.get('balance')),'currency':'THB'}


def order_state(row, states=STATES):
    if not isinstance(row,dict) or not isinstance(row.get('status'),str) or row['status'] not in states:
        raise ProviderError('UNKNOWN_ORDER_STATE')
    fields={}
    for key in ('product_code','package_id'):
        if row.get(key) is not None:
            fields[key]=identifier(row[key],key=='package_id')
    for key in ('uid','game_name','package_name','reference','failure_reason','created_at'):
        if isinstance(row.get(key),str):
            fields[key]=row[key]
    raw_id=row.get('id') if row.get('id') is not None else row.get('order_id')
    fields['id']=identifier(raw_id,True)
    if row.get('id') is not None and row.get('order_id') is not None and identifier(row['order_id'],True)!=fields['id']:
        raise ProviderError('ORDER_ID_MISMATCH')
    fields['order_id']=fields['id']
    fields['provider_status']=row['status']
    fields['status']=states[row['status']]
    fields['price']=decimal_text(row['price']) if row.get('price') is not None else None
    refunded=row.get('refunded')
    if refunded is not None and type(refunded) is not bool:
        raise ProviderError('INVALID_RESPONSE')
    fields['refunded']=refunded
    return fields


def envelope(status, row):
    if (not isinstance(row,dict) or type(row.get('success')) is not bool
            or type(row.get('statusCode')) is not int or row['statusCode']!=status
            or not isinstance(row.get('code'),str) or not row['code']):
        raise ProviderError('INVALID_RESPONSE')
    # The published catalog/balance samples omit message. Accept that omission
    # while checking the documented type whenever a message is provided.
    if 'message' in row and not isinstance(row['message'],str):
        raise ProviderError('INVALID_RESPONSE')
    if not row['success'] or not 200<=status<300:
        code=row['code']
        raise ProviderError(code if ERRORS.get(code)==status else 'UNKNOWN_UPSTREAM_ERROR',
                            status,row.get('data'))
    if row['code']!='OK' or 'data' not in row:
        raise ProviderError('INVALID_RESPONSE')
    return row['data']


def legacy_envelope(status, row):
    if status==429:
        raise ProviderError('RATE_LIMITED',429)
    if (not isinstance(row,dict) or type(row.get('statusCode')) is not int or row['statusCode']!=status
            or not isinstance(row.get('message'),str) or not isinstance(row.get('timestamp'),str)
            or not 200<=status<300 or 'data' not in row):
        raise ProviderError('INVALID_LEGACY_RESPONSE',status)
    return row['data']


_throttle=Lock()
_next={}
_failures=0
_open_until=0.0


def request_rate(legacy=False):
    limit=50 if legacy else 1200
    setting='SOCIALONE_24TERM_LEGACY_REQUESTS_PER_MINUTE' if legacy else 'SOCIALONE_24TERM_REQUESTS_PER_MINUTE'
    try:
        return max(1,min(limit,int(os.environ.get(setting,'50' if legacy else '60'))))
    except ValueError:
        raise ProviderError('INVALID_CONFIGURATION',503) from None


def acquire_slot(path):
    # One process shares the authenticated per-IP budget across all calls
    # and credentials. Legacy has its own documented per-IP budget.
    legacy=path.startswith('/products')
    with _throttle:
        now=monotonic()
        if now<_open_until:
            raise ProviderError('CIRCUIT_OPEN',503)
        due=max(now,_next.get(legacy,0))
        _next[legacy]=due+60/request_rate(legacy)
    sleep(max(0,due-monotonic()))
    with _throttle:
        if monotonic()<_open_until:
            raise ProviderError('CIRCUIT_OPEN',503)


def record_network_outcome(status):
    global _failures,_open_until
    with _throttle:
        if status==429:
            _open_until=monotonic()+30
        elif status>=500:
            _failures+=1
            if _failures>=3:
                _open_until=monotonic()+min(180,15*2**min(_failures-3,4))
        else:
            _failures=0


def read_transport(method,path,headers,body):
    if method=='POST' and path=='/api/v2':
        fields=parse_qs(body or '')
        if fields.get('action') not in (['services'],['balance'],['status']):
            raise ProviderError('LIVE_WRITE_DISABLED',409)
    elif method!='GET':
        raise ProviderError('LIVE_WRITE_DISABLED',409)
    acquire_slot(path)
    if os.environ.get('SOCIALONE_V4_HTTPX') == '1':
        import httpx

        from app.providers.http_transport import read_json
        try:
            status, payload = read_json(method, 'https://' + HOST + path, headers, body, parse_float=str)
        except (httpx.HTTPError, ValueError, TimeoutError) as error:
            record_network_outcome(503)
            raise ProviderError(
                'UPSTREAM_TIMEOUT' if isinstance(error, (httpx.TimeoutException, TimeoutError))
                else 'UPSTREAM_UNAVAILABLE'
            ) from None
        if 300 <= status < 400:
            raise ProviderError('REDIRECT_REJECTED')
        record_network_outcome(status)
        if status == 429:
            raise ProviderError('RATE_LIMITED', 429)
        return status, payload
    connection=HTTPSConnection(HOST,timeout=8,context=ssl.create_default_context())
    try:
        connection.connect()
        connection.sock.settimeout(30)
        connection.request(method,path,body=body,headers=headers)
        response=connection.getresponse()
        if response.status == 429:
            record_network_outcome(429)
            raise ProviderError('RATE_LIMITED', 429)
        if 300<=response.status<400:
            raise ProviderError('REDIRECT_REJECTED')
        raw=response.read(5_000_001)
        if len(raw)>5_000_000:
            raise ProviderError('INVALID_RESPONSE')
        payload=json.loads(raw,parse_float=str)
        record_network_outcome(response.status)
        return response.status,payload
    except (OSError,ValueError,HTTPException) as error:
        record_network_outcome(503)
        raise ProviderError('UPSTREAM_TIMEOUT' if isinstance(error,TimeoutError) else 'UPSTREAM_UNAVAILABLE') from None
    finally:
        connection.close()


class Term24ReadOnly:
    def request(self, path, action=None, legacy=False):
        catalog_prefix='/products' if legacy else '/api/v1/products'
        if legacy:
            if not read_opted_in():
                raise ProviderError('LIVE_READ_DISABLED',409)
        elif not enabled():
            raise ProviderError('LIVE_READ_DISABLED',409)
        key=key_value()
        headers={'Accept':'application/json'}
        if action is None:
            valid_catalog=path==catalog_prefix or re.fullmatch(
                re.escape(catalog_prefix)+r'/detail\?product_code=[A-Za-z0-9_.%:-]{1,240}',path)
            valid_read=not legacy and (path=='/api/v1/balance' or re.fullmatch(r'/api/v1/order/[0-9]{1,40}',path))
            if not (valid_catalog or valid_read):
                raise ProviderError('UNSUPPORTED_ACTION',400)
            if not legacy:
                scheme=os.environ.get('SOCIALONE_24TERM_AUTH','x-api-key').lower()
                if scheme=='bearer':
                    headers['Authorization']='Bearer '+key
                elif scheme=='x-api-key':
                    headers['X-API-Key']=key
                else:
                    raise ProviderError('INVALID_CONFIGURATION',503)
            status,response=read_transport('GET',path,headers,None)
        else:
            action_name=action.get('action')
            keys={'services': {'action'},'balance': {'action'},'status':{'action','order','orders'}}
            if legacy or path!='/api/v2' or action_name not in keys or set(action)-keys[action_name]:
                raise ProviderError('UNSUPPORTED_ACTION',400)
            body=urlencode({'action':action_name,**action,'key':key})
            headers['Content-Type']='application/x-www-form-urlencoded'
            status,response=read_transport('POST','/api/v2',headers,body)
        if key and key in json.dumps(response,ensure_ascii=False):
            raise ProviderError('SENSITIVE_RESPONSE')
        if legacy:
            return legacy_envelope(status,response)
        if action is not None:
            return v2_response(status,response)
        return envelope(status,response)

    def detail(self, code, legacy=False):
        identifier(code)
        prefix='/products' if legacy else '/api/v1/products'
        detail=self.request(prefix+'/detail?'+urlencode({'product_code':code}),legacy=legacy)
        if not isinstance(detail,dict) or not isinstance(detail.get('product_detail'),list):
            raise ProviderError('INVALID_RESPONSE')
        confirmed=product(detail.get('product'))
        if confirmed['code']!=code or confirmed['kind']=='cashcard':
            raise ProviderError('PRODUCT_MISMATCH')
        packages=[package(row) for row in detail['product_detail']]
        if len({item['id'] for item in packages})!=len(packages):
            raise ProviderError('DUPLICATE_PACKAGE')
        return {**confirmed,'packages':packages}

    def listed_product(self, code, legacy=False):
        """Return one normalized game only when the current listing marks it as top-up."""
        identifier(code)
        products=catalog_products(self.request('/products' if legacy else '/api/v1/products',legacy=legacy))
        game=products.get(code)
        if game is None:
            raise ProviderError('PRODUCT_NOT_AVAILABLE',409)
        if game['kind']!='gtopup':
            raise ProviderError('PRODUCT_NOT_ORDERABLE',409)
        return game

    def catalog(self, legacy=False):
        products=catalog_products(self.request('/products' if legacy else '/api/v1/products',legacy=legacy))
        games=[]
        for game in products.values():
            if game['kind']=='cashcard':
                continue
            detail=self.detail(game['code'],legacy)
            games.append({**detail,
                'popular':game['popular'] if detail['popular'] is None else detail['popular'],
                'min_price':game['min_price'] if detail['min_price'] is None else detail['min_price']})
        return games

    def balance(self, v2=False):
        return wallet(self.request('/api/v2',{'action':'balance'}) if v2 else self.request('/api/v1/balance'))

    def status(self, order_id):
        identifier(order_id,True)
        result=self.request('/api/v1/order/'+order_id)
        if not isinstance(result,dict):
            raise ProviderError('INVALID_RESPONSE')
        state=order_state(result.get('order'))
        if state['id']!=order_id:
            raise ProviderError('ORDER_ID_MISMATCH')
        return state

    def compatibility(self, action, ids=()):
        if action=='services':
            result=self.request('/api/v2',{'action':'services'})
            if not isinstance(result,list):
                raise ProviderError('INVALID_RESPONSE')
            rows={}
            for item in result:
                if not isinstance(item,dict) or item.get('type')!='Package' or str(item.get('min'))!='1' or str(item.get('max'))!='1':
                    raise ProviderError('INVALID_RESPONSE')
                service=identifier(item.get('service'),True)
                if service in rows:
                    raise ProviderError('DUPLICATE_SERVICE')
                if any(item.get(flag,False) is not False for flag in ('dripfeed','refill','cancel')):
                    raise ProviderError('INVALID_RESPONSE')
                rows[service]={'service':service,'name':text(item.get('name'),250),
                               'category':text(item.get('category'),250),'rate':decimal_text(item.get('rate')),
                               'type':'Package','min':'1','max':'1',
                               **{flag:False for flag in ('dripfeed','refill','cancel')}}
            return list(rows.values())
        if action=='balance':
            return self.balance(True)
        if action!='status' or not 1<=len(ids)<=100:
            raise ProviderError('UNSUPPORTED_ACTION',400)
        ids=[identifier(value,True) for value in ids]
        if len(set(ids))!=len(ids):
            raise ProviderError('VALIDATION_ERROR',400)
        result=self.request('/api/v2',{'action':'status',**({'order':ids[0]} if len(ids)==1 else {'orders':','.join(ids)})})
        if not isinstance(result,dict):
            raise ProviderError('INVALID_RESPONSE')
        items={ids[0]:result} if len(ids)==1 else result
        statuses={}
        for order_id in ids:
            item=items.get(order_id)
            if isinstance(item,dict) and 'error' in item:
                statuses[order_id]={'error':'ORDER_NOT_FOUND'}
                continue
            if not isinstance(item,dict) or item.get('status') not in V2_STATES or item.get('currency')!='THB':
                raise ProviderError('INVALID_RESPONSE')
            statuses[order_id]={'status':V2_STATES[item['status']],
                                'provider_status':item['status'],'charge':decimal_text(item.get('charge')),
                                'currency':'THB',
                                **{field:identifier(item[field],True) for field in ('start_count','remains') if field in item}}
        return statuses


def v2_response(status, row):
    if (isinstance(row,dict) and 'error' in row) or not 200<=status<300:
        raise ProviderError('V2_ERROR',status)
    return row


def topup_payload(code, package_id, uid, reference):
    # Catalog IDs are opaque. The write documentation specifies numeric strings.
    numeric=r'[0-9]{1,40}'
    if (not isinstance(code,str) or not re.fullmatch(numeric,code)
            or not isinstance(package_id,str) or not re.fullmatch(numeric,package_id)
            or not isinstance(uid,str) or not re.fullmatch(r'[!-~]{1,50}',uid)
            or not isinstance(reference,str) or not re.fullmatch(r'[A-Za-z0-9_.:-]{1,100}',reference)):
        raise ProviderError('VALIDATION_ERROR',400)
    return {'product_code':code,'package_id':package_id,'uid':uid,'reference':reference}


def topup_result(status, row, expected):
    # Parse errors that carry an existing order as well as successful submissions.
    code='OK'
    try:
        result=envelope(status,row)
    except ProviderError as error:
        if error.code not in ('DUPLICATE_REFERENCE','TOPUP_ERROR','TOPUP_REJECTED'):
            raise
        code=error.code
        result=error.details
        if not isinstance(result,dict) or not isinstance(result.get('order'),dict):
            raise
    state=order_state(result.get('order') if isinstance(result,dict) else None)
    if any(state.get(key)!=expected[key] for key in ('product_code','package_id','uid','reference')):
        raise ProviderError('ORDER_IDENTITY_MISMATCH')
    if state['price'] is None:
        raise ProviderError('INVALID_RESPONSE')
    return {'code':code,'order':state}


def v2_add_payload(service, uid):
    if not isinstance(uid,str) or not re.fullmatch(r'[!-~]{1,50}',uid):
        raise ProviderError('VALIDATION_ERROR',400)
    return {'action':'add','service':identifier(service,True),'link':uid}


def v2_add_result(status, row):
    result=v2_response(status,row)
    if not isinstance(result,dict):
        raise ProviderError('INVALID_RESPONSE')
    return {'order':identifier(result.get('order'),True)}
