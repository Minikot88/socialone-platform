"""Server-side permissions for local staff and immutable owners."""
import json

DELEGABLE = {
    'users': 'จัดการบัญชีและระดับสมาชิก',
    'catalog': 'จัดการบริการและราคา',
    'orders': 'จัดการคำสั่งซื้อและเติมซ้ำ',
    'finance': 'ดูธุรกรรมและจัดการคูปอง',
    'provider': 'อ่านข้อมูลและจัดการ Provider',
    'support': 'จัดการคำร้อง ประกาศ และ FAQ',
    'publish': 'ตรวจและอนุมัติการเผยแพร่',
    'reports': 'ดูและส่งออกรายงานสรุป',
    'security': 'ดูเหตุการณ์ความปลอดภัย',
}
OWNER_ONLY = {'roles', 'backup'}
ADMIN_HUBS = {'admin/dashboard', 'admin/operations'}
ADMIN_READ={'admin/game-catalog':'catalog','admin/game-provider':'provider','admin/game-orders':'orders'}
ADMIN_ACTIONS = {
    'admin/game-fixture':'catalog', 'admin/game-price':'finance', 'admin/game-publish':'roles',
    'admin/game-provider':'provider', 'admin/game-existing-status':'roles', 'admin/game-v2-status':'roles',
    'admin/game-metadata':'catalog', 'admin/game-image':'roles',
    'admin/game-finalize':'orders', 'admin/game-live-intent':'roles',
    'admin/user': 'users',
    'admin/catalog': 'catalog',
    'admin/service': 'catalog',
    'admin/advance': 'orders',
    'admin/coupon': 'finance',
    'admin/wallet-adjust': 'finance',
    'admin/provider': 'provider',
    'admin/settings': 'provider',
    'admin/announcement': 'support',
    'admin/faq': 'support',
    'admin/ticket': 'support',
    'admin/backup': 'backup',
    'admin/role': 'roles',
    'admin/draft-review': 'roles',
    'admin/live-order': 'roles',
    'admin/role-assignment': 'roles',
}


def migrate(connection):
    statements = (
        '''CREATE TABLE IF NOT EXISTS staff_roles (
            id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE)''',
        '''CREATE TABLE IF NOT EXISTS permissions (
            code TEXT PRIMARY KEY, label TEXT NOT NULL)''',
        '''CREATE TABLE IF NOT EXISTS role_permissions (
            role_id INTEGER NOT NULL REFERENCES staff_roles(id) ON DELETE CASCADE,
            permission TEXT NOT NULL REFERENCES permissions(code),
            PRIMARY KEY(role_id, permission))''',
        '''CREATE TABLE IF NOT EXISTS role_assignments (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            role_id INTEGER NOT NULL REFERENCES staff_roles(id) ON DELETE RESTRICT)''',
    )
    for statement in statements:
        connection.execute(statement)
    connection.executemany("INSERT OR IGNORE INTO permissions VALUES(?,?)", DELEGABLE.items())


def identity(connection, record):
    user = dict(record)
    user['is_owner'] = user['role'] == 'admin'
    assigned = connection.execute(
        '''SELECT r.id,r.name FROM role_assignments a JOIN staff_roles r ON r.id=a.role_id
           WHERE a.user_id=?''', (user['id'],)).fetchone()
    if user['is_owner']:
        user['permissions'] = sorted(set(DELEGABLE) | OWNER_ONLY)
        user['staff_role'] = 'Owner'
    elif assigned:
        user['role'] = 'admin'
        user['staff_role'] = assigned['name']
        user['permissions'] = [row[0] for row in connection.execute(
            'SELECT permission FROM role_permissions WHERE role_id=? ORDER BY permission', (assigned['id'],))]
    else:
        user['permissions'] = []
        user['staff_role'] = None
    return user


def can(user, permission):
    return permission in user['permissions']


def authorize_admin(user, method, resource, api):
    if user['role'] != 'admin':
        raise api.ApiError(403, 'ต้องใช้สิทธิ์ผู้ดูแลระบบ')
    if method == 'GET' and resource in ADMIN_HUBS:
        return
    permission = (ADMIN_ACTIONS if method=='POST' else ADMIN_READ).get(resource)
    if not permission:
        raise api.ApiError(404, 'ไม่พบ API')
    if not can(user, permission):
        raise api.ApiError(403, 'บัญชีนี้ไม่มีสิทธิ์สำหรับฟังก์ชันนี้')


def role_data(connection, api):
    return {
        'roles': [{
            'id': row['id'], 'name': row['name'],
            'permissions': [item[0] for item in connection.execute(
                'SELECT permission FROM role_permissions WHERE role_id=? ORDER BY permission', (row['id'],))],
        } for row in connection.execute('SELECT id,name FROM staff_roles ORDER BY name')],
        'permissions': api.rows(connection, 'SELECT code,label FROM permissions ORDER BY code'),
        'assignments': api.rows(connection, '''
            SELECT u.id,u.email,u.name,u.suspended,a.role_id FROM users u
            LEFT JOIN role_assignments a ON a.user_id=u.id
            WHERE u.role='customer' ORDER BY u.email'''),
    }


def change_role(connection, data, api):
    role_id = data.get('id')
    if role_id is not None:
        role_id = api.integer(role_id,1,2**31-1,'บทบาท')
    if data.get('delete') is True:
        if not role_id:
            raise api.ApiError(400,'ระบุบทบาท')
        try:
            removed = connection.execute('DELETE FROM staff_roles WHERE id=?',(role_id,)).rowcount
        except api.sqlite3.IntegrityError:
            raise api.ApiError(409,'นำบทบาทออกจากบัญชีที่ใช้งานก่อนลบ')
        if not removed:
            raise api.ApiError(404,'ไม่พบบทบาท')
        return role_id, 'role_delete'
    name = api.string(data.get('name'),2,60,'ชื่อบทบาท')
    if name.casefold() in ('owner','admin','customer'):
        raise api.ApiError(400,'ชื่อบทบาทนี้สงวนไว้')
    permissions = data.get('permissions')
    if (not isinstance(permissions,list) or not permissions or len(permissions)>len(DELEGABLE)
            or any(not isinstance(p,str) or p not in DELEGABLE for p in permissions)
            or len(set(permissions)) != len(permissions)):
        raise api.ApiError(400,'เลือกสิทธิ์ที่มอบหมายได้อย่างน้อยหนึ่งสิทธิ์')
    try:
        if role_id is None:
            role_id = connection.execute('INSERT INTO staff_roles(name) VALUES(?)',(name,)).lastrowid
        elif not connection.execute('UPDATE staff_roles SET name=? WHERE id=?',(name,role_id)).rowcount:
            raise api.ApiError(404,'ไม่พบบทบาท')
    except api.sqlite3.IntegrityError:
        raise api.ApiError(409,'มีชื่อบทบาทนี้แล้ว')
    connection.execute('DELETE FROM role_permissions WHERE role_id=?',(role_id,))
    connection.executemany('INSERT INTO role_permissions VALUES(?,?)',
                           [(role_id,permission) for permission in permissions])
    return role_id, 'role_save'


def assign_role(connection, data, api):
    user_id = api.integer(data.get('id'),1,2**31-1,'บัญชี')
    role_id = data.get('role_id')
    target = connection.execute('SELECT role,suspended FROM users WHERE id=?',(user_id,)).fetchone()
    if not target or target['role']!='customer':
        raise api.ApiError(404,'ไม่พบบัญชีที่มอบหมายบทบาทได้')
    if role_id is None:
        connection.execute('DELETE FROM role_assignments WHERE user_id=?',(user_id,))
    else:
        role_id = api.integer(role_id,1,2**31-1,'บทบาท')
        if target['suspended']:
            raise api.ApiError(409,'เปิดบัญชีก่อนมอบหมายบทบาท')
        if not connection.execute('SELECT 1 FROM staff_roles WHERE id=?',(role_id,)).fetchone():
            raise api.ApiError(404,'ไม่พบบทบาท')
        connection.execute('''INSERT INTO role_assignments VALUES(?,?)
            ON CONFLICT(user_id) DO UPDATE SET role_id=excluded.role_id''',(user_id,role_id))
    return json.dumps({'user': user_id, 'role': role_id})

