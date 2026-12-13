import os
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import uuid

import server
import test_panel


class SocialOneTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = test_panel.PanelTests()
        cls.client.setUpClass()
        cls.addClassCleanup(cls.client.tearDownClass)

    def order_data(self, user, csrf, targets=None):
        data = {'service_id':101,'quantity':1,'coupon':'DEMO5'}
        status, quote = self.client.call(user,'quote',data,csrf)
        self.assertEqual(status,200)
        self.assertEqual(quote['total'],3705)
        targets = targets or ['https://example.test/one','https://example.test/two']
        return dict(data,targets=targets,expected_total=quote['total']*len(targets),
                    request_id=uuid.uuid4().hex)

    def test_batch_is_atomic_idempotent_and_isolated(self):
        user, csrf = self.client.customer()
        self.client.credit(user,csrf,4000)
        data = self.order_data(user,csrf)
        self.assertEqual(self.client.call(user,'mock-orders',data,csrf)[0],400)
        self.assertEqual(self.client.call(user,'orders')[1]['orders'],[])
        self.client.credit(user,csrf,5000)
        self.assertEqual(self.client.call(user,'mock-orders',dict(data,expected_total=100),csrf)[0],409)
        status, result = self.client.call(user,'mock-orders',data,csrf)
        self.assertEqual(status,200)
        self.assertEqual(len(result['orders']),2)
        self.assertEqual(self.client.call(user,'mock-orders',data,csrf)[1],result)
        self.assertEqual(self.client.call(user,'wallet')[1]['balance'],1590)
        other,oc = self.client.customer()
        order = result['orders'][0]
        self.assertEqual(self.client.call(other,f'order-detail?id={order}')[0],404)
        status_queue='&'.join(f'id={item}' for item in result['orders'])
        status,result_statuses=self.client.call(user,f'mock-status?{status_queue}')
        self.assertEqual(status,200)
        self.assertEqual(result_statuses['statuses'],{str(item):'pending' for item in result['orders']})
        self.assertEqual(self.client.call(other,f'mock-status?{status_queue}')[0],404)
        self.assertEqual(self.client.call(other,'order-action',{'order_id':order,'action':'refill'},oc)[0],404)
        self.assertEqual(self.client.call(user,'mock-orders',dict(data,targets=['missing-scheme']),csrf)[0],400)

    def test_finance_and_refill_lifecycle(self):
        user, csrf = self.client.customer()
        admin, ac = self.client.admin()
        payment = {'amount':10000,'channel':'demo-wallet','request_id':uuid.uuid4().hex}
        for _ in range(2): self.assertEqual(self.client.call(user,'payment',payment,csrf)[0],200)
        self.assertEqual(self.client.call(user,'payment',dict(payment,channel='demo-transfer'),csrf)[0],409)
        data = self.order_data(user,csrf,['https://example.test/test'])
        status, result = self.client.call(user,'mock-orders',data,csrf)
        self.assertEqual(status,200)
        oid = result['orders'][0]
        for stage in ('pending','processing'):
            self.assertEqual(self.client.call(admin,'admin/advance',{'order_id':oid,'expected_status':stage},ac)[0],200)
        self.assertEqual(self.client.call(user,'order-action',{'order_id':oid,'action':'refill'},csrf)[0],200)
        self.assertEqual(self.client.call(admin,'order-action',{'order_id':oid,'action':'complete-refill'},ac)[0],200)
        self.assertEqual(self.client.call(user,'order-action',{'order_id':oid,'action':'refund'},csrf)[0],403)
        for _ in range(2):
            self.assertEqual(self.client.call(admin,'order-action',{'order_id':oid,'action':'refund'},ac)[0],200)
        self.assertEqual(self.client.call(user,'wallet')[1]['balance'],10000)
        detail = self.client.call(user,f'order-detail?id={oid}')[1]
        self.assertEqual([x['status'] for x in detail['events']],['pending','processing','completed','refunded'])
        self.assertEqual(detail['refills'][0]['status'],'completed')

    def test_account_suspend_support_and_checkin(self):
        customer,cc = self.client.customer()
        admin,ac = self.client.admin()
        uid = self.client.call(customer,'me')[1]['user']['id']
        ticket = self.client.call(customer,'ticket',{'subject':'A test','message':'Need help'},cc)[1]['id']
        self.assertEqual(self.client.call(admin,'admin/ticket',{'id':ticket,'reply':'Test reply'},ac)[0],200)
        self.assertEqual(self.client.call(customer,'portal')[1]['tickets'][0]['reply'],'Test reply')
        self.assertTrue(self.client.call(customer,'checkin',{},cc)[1]['recorded'])
        self.assertFalse(self.client.call(customer,'checkin',{},cc)[1]['recorded'])
        self.assertEqual(self.client.call(admin,'admin/user',{'id':uid,'suspended':1,'membership':'plus'},ac)[0],200)
        self.assertEqual(self.client.call(customer,'portal')[0],401)

    def test_provider_draft_and_opt_in(self):
        admin,ac = self.client.admin()
        from unittest.mock import MagicMock
        with patch.dict(os.environ,{'SOCIAL_API_KEY':'fixture-credential','SOCIAL_API_ENABLED':'0'}), patch('server.build_opener') as opener:
            self.assertEqual(self.client.call(admin,'admin/provider',{'action':'services'},ac)[0],400)
            opener.assert_not_called()
        with patch.dict(os.environ,{'SOCIAL_API_KEY':'fixture-credential','SOCIAL_API_ENABLED':'1'}), patch('server.build_opener') as opener:
            response=MagicMock()
            response.__enter__.return_value=response
            response.status=200
            response.read.return_value=b'[{"service":70001,"name":"fixture-credential","category":"Test"}]'
            opener.return_value.open.return_value=response
            status, result=self.client.call(admin,'admin/provider',{'action':'services','import_drafts':True},ac)
            self.assertEqual(status,200)
            self.assertEqual(result['result']['services'][0]['name'],'[REDACTED]')
            self.assertEqual(self.client.call(admin,'admin/operations')[1]['drafts'][0]['external_id'],'70001')
            catalog=self.client.call(admin,'services')[1]['services']
            self.assertNotIn(70001,[s['id'] for s in catalog])
            opener.return_value.open.side_effect=TimeoutError
            self.assertEqual(self.client.call(admin,'admin/provider',{'action':'balance'},ac)[0],504)

    def test_catalog_markup_referral_and_hidden_cost(self):
        customer,cc = self.client.customer()
        admin,ac = self.client.admin()
        referral = self.client.call(customer,'portal')[1]['referral_code']
        new = self.client.client()
        status,_ = self.client.call(new,'register',{'email':f'{uuid.uuid4().hex}@local.test',
            'name':'Referral test','password':'ReferralDemo123!', 'referral':referral})
        self.assertEqual(status,200)
        self.assertEqual(self.client.call(customer,'portal')[1]['referred'],1)
        service = {'name':'New mock service','platform':'Test','category':'Test','description':'Demo',
            'unit':'แพ็กเกจ','cost':1000,'pricing_mode':'markup','markup':2500,
            'minimum':2,'maximum':10,'active':1,'refill':1,'cancel':0}
        status,_=self.client.call(admin,'admin/catalog',service,ac)
        self.assertEqual(status,200)
        row=next(r for r in self.client.call(customer,'services')[1]['services'] if r['name']==service['name'])
        self.assertEqual(row['price'],1250)
        self.assertNotIn('cost',row)
        self.assertEqual(self.client.call(customer,'quote',{'service_id':row['id'],'quantity':1},cc)[0],400)

    def test_admin_backup_and_provider_switch(self):
        customer,cc = self.client.customer()
        admin,ac = self.client.admin()
        self.assertEqual(self.client.call(customer,'admin/backup',{},cc)[0],403)
        with TemporaryDirectory() as tmp, patch.object(server,'ROOT',Path(tmp)):
            status, output=self.client.call(admin,'admin/backup',{},ac)
            self.assertEqual(status,200)
            self.assertTrue((Path(tmp)/output['backup']).is_file())
        self.assertEqual(self.client.call(admin,'admin/settings',{'provider_allowed':0},ac)[0],200)
        try:
            with patch.dict(os.environ,{'SOCIAL_API_ENABLED':'1','SOCIAL_API_KEY':'fixture-only'}), patch('server.build_opener') as network:
                self.assertEqual(self.client.call(admin,'admin/provider',{'action':'balance'},ac)[0],400)
                network.assert_not_called()
        finally:
            self.assertEqual(self.client.call(admin,'admin/settings',{'provider_allowed':1},ac)[0],200)

    def test_legacy_copy_migrates_twice(self):
        with TemporaryDirectory() as tmp:
            dbpath=Path(tmp)/'legacy.sqlite3'
            legacy=Path(__file__).resolve().parents[1]/'backups'/'baseline'/'panel.sqlite3'
            if not legacy.exists():
                self.skipTest('Local snapshot not shipped with source')
            import contextlib
            with contextlib.closing(sqlite3.connect(legacy.as_uri()+'?mode=ro',uri=True)) as source:
                with contextlib.closing(sqlite3.connect(dbpath)) as target:
                    source.backup(target)
                old=source.execute('SELECT count(*),sum(balance) FROM users').fetchone()
            with patch.object(server,'DB',dbpath):
                server.init()
                server.init()
                with server.db() as c:
                    self.assertEqual(tuple(c.execute('SELECT count(*),sum(balance) FROM users').fetchone()),old)
                    self.assertEqual(c.execute('PRAGMA quick_check').fetchone()[0],'ok')
                    self.assertEqual(c.execute('PRAGMA foreign_key_check').fetchall(),[])
                    self.assertEqual(c.execute('PRAGMA user_version').fetchone()[0],7)
                    self.assertEqual(c.execute('SELECT count(*),sum(balance) FROM wallets').fetchone()[:],old)
                    self.assertEqual(c.execute('SELECT count(*) FROM order_items').fetchone()[0],
                                     c.execute('SELECT count(*) FROM orders').fetchone()[0])
                    self.assertEqual(c.execute('SELECT count(*) FROM providers').fetchone()[0],3)


