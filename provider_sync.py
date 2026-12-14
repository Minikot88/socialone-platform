"""Local records for read-only snapshots; this module does not make network requests."""
import json
import re
from hashlib import sha256
from threading import Lock

read_lock = Lock()


def catalog_sync_available(db, provider):
    """Acquire the provider's transaction lock where the database supports it."""
    acquire = getattr(db, 'try_catalog_sync', None)
    return acquire is None or acquire(provider)


def snapshot_completeness(snapshot):
    """Pure preflight for a complete service snapshot and its source identifiers."""
    if not isinstance(snapshot, dict):
        return False, 'invalid_snapshot'
    services = snapshot.get('services')
    if not isinstance(services, list) or not services:
        return False, 'empty_snapshot'
    received = snapshot.get('received')
    if type(received) is not int or received != len(services):
        return False, 'received_mismatch'
    if snapshot.get('truncated') is not False:
        return False, 'truncated_snapshot'
    if type(snapshot.get('rejected')) is not int or snapshot['rejected'] != 0:
        return False, 'rejected_rows'
    if type(snapshot.get('duplicates')) is not int or snapshot['duplicates'] != 0:
        return False, 'duplicate_rows'
    identifiers = []
    for item in services:
        if not isinstance(item, dict):
            return False, 'invalid_service'
        identifier = item.get('service')
        if not isinstance(identifier, str) or not re.fullmatch(r'[1-9][0-9]{0,19}', identifier):
            return False, 'invalid_service_id'
        identifiers.append(identifier)
    if len(set(identifiers)) != len(identifiers):
        return False, 'duplicate_service_id'
    return True, 'complete'


def source_fingerprints(services):
    """Stable, value-only source receipts; never include credentials or raw responses."""
    return {
        item['service']: sha256(
            json.dumps(item, sort_keys=True, ensure_ascii=False).encode('utf-8')
        ).hexdigest()
        for item in services
    }


def migrate(connection):
    connection.execute('''CREATE TABLE IF NOT EXISTS provider_balance_snapshots (
        provider_id TEXT PRIMARY KEY REFERENCES providers(id),
        balance TEXT NOT NULL, currency TEXT NOT NULL,
        checked TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)''')
    for table, columns in {
        'provider_drafts': {
            'available': 'INTEGER NOT NULL DEFAULT 1',
            'review_status': "TEXT NOT NULL DEFAULT 'pending'",
            'review_note': 'TEXT', 'reviewed_by':'INTEGER REFERENCES users(id)', 'reviewed_at':'TEXT',
        },
        'provider_sync_log': {'summary':'TEXT'},
    }.items():
        existing={row['name'] for row in connection.execute(f'PRAGMA table_info({table})')}
        for name,declaration in columns.items():
            if name not in existing:
                connection.execute(f'ALTER TABLE {table} ADD COLUMN {name} {declaration}')


def sync_catalog(c, snapshot, *, rate_changes=None):
    is_complete, failure_code = snapshot_completeness(snapshot)
    if not is_complete:
        return {'new': 0, 'changed': 0, 'removed': 0, 'unchanged': 0, 'complete': False,
                'received': snapshot.get('received', 0) if isinstance(snapshot, dict) else 0,
                'duplicates': snapshot.get('duplicates', 0) if isinstance(snapshot, dict) else 0,
                'rejected': snapshot.get('rejected', 0) if isinstance(snapshot, dict) else 0,
                'failure_code': failure_code}
    current = {row['external_id']: row for row in c.execute('SELECT * FROM provider_drafts')}
    identifiers=set()
    counters={'new':0,'changed':0,'removed':0,'unchanged':0}
    for item in snapshot['services']:
        identifier=item['service']
        identifiers.add(identifier)
        previous=current.get(identifier)
        previous_payload = json.loads(previous['payload']) if previous else None
        serialized=json.dumps(item,ensure_ascii=False,sort_keys=True)
        if not previous:
            c.execute('INSERT INTO provider_drafts(external_id,name,category,payload) VALUES(?,?,?,?)',
                      (identifier,item['name'],item.get('category',''),serialized))
            counters['new']+=1
        elif not previous['available'] or previous_payload!=item:
            c.execute("""UPDATE provider_drafts SET name=?,category=?,payload=?,available=1,
                imported=CURRENT_TIMESTAMP,review_status='pending',review_note=NULL,reviewed_by=NULL,
                reviewed_at=NULL WHERE external_id=?""",(item['name'],item.get('category',''),serialized,identifier))
            counters['changed']+=1
        else:
            counters['unchanged']+=1
        if rate_changes is not None and previous_payload != item:
            keys = ('rate', 'currency', 'rate_unit', 'unit')
            before = {key: previous_payload[key] for key in keys if key in previous_payload} if previous_payload else None
            after = {key: item[key] for key in keys if key in item}
            if (before or after) and before != after:
                rate_changes[identifier] = {'previous': before, 'current': after}
    absent=[(code,) for code,draft in current.items() if draft['available'] and code not in identifiers]
    c.executemany("""UPDATE provider_drafts SET available=0,review_status='pending',review_note=NULL,
        reviewed_by=NULL,reviewed_at=NULL WHERE external_id=?""", absent)
    counters['removed']=len(absent)
    return {**counters,'complete':True,'received':snapshot['received'],
            'duplicates':snapshot['duplicates'],'rejected':snapshot['rejected']}


def store_balance(c, result):
    c.execute("""INSERT INTO provider_balance_snapshots(provider_id,balance,currency)
        VALUES('24social',?,?) ON CONFLICT(provider_id) DO UPDATE SET
        balance=excluded.balance,currency=excluded.currency,checked=CURRENT_TIMESTAMP""",
        (result['balance'],result['currency']))


def draft_rows(c, with_pricing):
    result=[]
    for row in c.execute("""SELECT external_id,name,category,imported,available,review_status,
        review_note,payload FROM provider_drafts ORDER BY external_id"""):
        item=dict(row)
        parsed=json.loads(item.pop('payload')) if with_pricing else {}
        item['fields']={name: parsed[name] for name in ('type','rate','currency','min','max',
                         'refill','cancel','description','unit','rate_unit') if name in parsed}
        result.append(item)
    return result


def is_reviewed(c, external_id):
    return c.execute("""SELECT 1 FROM provider_drafts WHERE external_id=?
        AND available=1 AND review_status='approved'""",(external_id,)).fetchone() is not None

