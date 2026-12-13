"""Local regression tests for permissions and provider contract."""
from decimal import Decimal
import json
import os
import ssl
import unittest
from unittest.mock import MagicMock, patch

import server
import provider_payload
import test_panel


class RoleTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client=test_panel.PanelTests()
        cls.client.setUpClass()
        cls.addClassCleanup(cls.client.tearDownClass)

    def test_role_assignment_data_scope_and_revocation(self):
        call=self.client.call
        owner,oc=self.client.admin()
        staff,sc=self.client.customer()
        other,cc=self.client.customer()
        uid=call(staff,'me')[1]['user']['id']
        self.client.credit(other,cc,5000)
        order= self.client.buy(other,cc)[1]['order']
        role={'name':'Support Test','permissions':['support']}
        self.assertEqual(call(staff,'admin/role',role,sc)[0],403)
        self.assertEqual(call(owner,'admin/role',dict(role,permissions=['roles']),oc)[0],400)
        code,result=call(owner,'admin/role',role,oc)
        self.assertEqual(code,200)
        rid=result['id']
        self.assertEqual(call(owner,'admin/role-assignment',{'id':uid,'role_id':rid},oc)[0],200)
        login=call(staff,'me')[1]['user']
        self.assertEqual(login['role'],'admin')
        self.assertEqual(login['permissions'],['support'])
        self.assertFalse(login['is_owner'])
        self.assertEqual(call(staff,'admin/announcement',{'title':'Local notice','message':'Local text'},sc)[0],200)
        for route,data in [('admin/role',role),('admin/backup',{}),('admin/settings',{'provider_allowed':1}),
                           ('admin/advance',{'order_id':order,'expected_status':'pending'}),
                           ('order-action',{'order_id':order,'action':'refund'})]:
            self.assertEqual(call(staff,route,data,sc)[0],403,route)
        self.assertEqual(call(staff,f'order-detail?id={order}')[0],404)
        ops=call(staff,'admin/operations')[1]
        self.assertIsNone(ops['role_data'])
        for key in ('users','ledger','audit','drafts','sync','prices'):
            self.assertEqual(ops[key],[],key)
        dash=call(staff,'admin/dashboard')[1]
        self.assertEqual(dash['orders'],[])
        self.assertEqual(dash['services'],[])
        self.assertNotIn('revenue',dash['stats'])
        self.assertEqual(call(owner,'admin/role',{'id':rid,'delete':True},oc)[0],409)
        self.assertEqual(call(owner,'admin/role',{'id':rid,'name':'Fulfillment Test','permissions':['orders']},oc)[0],200)
        self.assertEqual(call(staff,'admin/announcement',{'title':'Local notice','message':'Local text'},sc)[0],403)
        self.assertEqual(call(staff,'admin/advance',{'order_id':order,'expected_status':'pending'},sc)[0],200)
        self.assertEqual(call(staff,f'order-detail?id={order}')[0],200)
        self.assertEqual(call(owner,'admin/role-assignment',{'id':uid,'role_id':None},oc)[0],200)
        self.assertEqual(call(staff,'me')[1]['user']['role'],'customer')
        self.assertEqual(call(staff,'admin/dashboard')[0],403)
        self.assertEqual(call(owner,'admin/role',{'id':rid,'delete':True},oc)[0],200)
        audit=call(owner,'admin/operations')[1]['audit']
        for expected in ('role_save','role_assignment','role_delete'):
            self.assertIn(expected,[row['action'] for row in audit])

    def test_mock_timeout_and_controlled_retry(self):
        customer,csrf=self.client.customer()
        call=self.client.call
        self.client.credit(customer,csrf,5000)
        data={'service_id':101,'quantity':1,'expected_total':3900,
              'targets':['https://example.test/local'],'request_id':'mock-timeout-test-01'}
        with patch('server.MockProvider.create_orders',side_effect=TimeoutError):
            self.assertEqual(call(customer,'mock-orders',data,csrf)[0],504)
        self.assertEqual(call(customer,'orders')[1]['orders'],[])
        self.assertEqual(call(customer,'wallet')[1]['balance'],5000)
        self.assertEqual(call(customer,'mock-orders',data,csrf)[0],200)
        self.assertEqual(call(customer,'wallet')[1]['balance'],1100)

    def test_demo_disabled_session_and_local_owner(self):
        owner,csrf=self.client.admin()
        self.assertTrue(self.client.call(owner,'me')[1]['demo_enabled'])
        with patch.dict(os.environ,{'SOCIALONE_DEMO':'0'}):
            state=self.client.call(owner,'me')[1]
            self.assertFalse(state['demo_enabled'])
            self.assertIsNone(state['user'])
            session=self.client.client()
            self.assertEqual(self.client.call(session,'login',
                 {'email':'admin@local.test','password':server.ADMIN_PASSWORD})[0],401)
            server.create_owner('private-owner@local.test','LocalOwnerOnly4321!')
            status,body=self.client.call(session,'login',
                 {'email':'private-owner@local.test','password':'LocalOwnerOnly4321!'})
            self.assertEqual(status,200)
            self.assertTrue(body['user']['is_owner'])


class ProviderContractTests(unittest.TestCase):
    def test_decimal_currency_and_duplicate_policy(self):
        result=provider_payload.validate('services', [
            {'service':'001','name':'First','rate':Decimal('0.00001234')},
            {'service':1,'name':'Second fixture-secret','rate':Decimal('0.00001235'),'currency':'thb'},
            {'service':2,'name':'Reversed limits','min':10,'max':1},
        ], 'fixture-secret')
        self.assertEqual(result['services'],[{'service':'1','name':'Second [REDACTED]',
                         'currency':'THB','rate':'0.00001235'}])
        self.assertEqual((result['duplicates'],result['rejected'],result['received']),(1,1,3))
        self.assertEqual(provider_payload.validate('balance',
            {'balance':Decimal('100.00000100'),'currency':'usd'},'private'),
            {'balance':'100.00000100','currency':'USD'})
        for value in ('NaN','-1',{},True,'1234567890123456789'):
            with self.subTest(value=value), self.assertRaises(ValueError):
                provider_payload.validate('balance',{'currency':'THB','balance':value},'private')
        with self.assertRaises(ValueError):
            provider_payload.validate('balance',{'currency':'THB-test','balance':1},'private')

    def test_verified_tls_timeout_and_sanitized_error(self):
        with patch.dict(os.environ,{'SOCIAL_API_ENABLED':'1','SOCIAL_API_KEY':'fixture-secret'}):
            with patch('server.build_opener') as opener:
                response=MagicMock(status=200)
                response.__enter__.return_value=response
                response.read.return_value=b'{"balance":17.00001001,"currency":"THB"}'
                opener.return_value.open.return_value=response
                self.assertEqual(server.provider_read('balance')['balance'],'17.00001001')
                tls,redirect=opener.call_args.args
                self.assertTrue(tls._context.check_hostname)
                self.assertEqual(tls._context.verify_mode,ssl.CERT_REQUIRED)
                self.assertIsNone(redirect.redirect_request(None,None,None,None,None,None))
                self.assertEqual(opener.return_value.open.call_args.kwargs['timeout'],15)
                self.assertEqual(opener.return_value.open.call_args.args[0].full_url,server.PROVIDER_URL)
                opener.return_value.open.side_effect=TimeoutError('fixture-secret')
                with self.assertRaises(server.ApiError) as caught:
                    server.provider_read('balance')
                self.assertEqual(caught.exception.code,504)
                self.assertNotIn('fixture-secret',caught.exception.message)
                opener.return_value.open.side_effect=None
                response.read.return_value=b'{"error":"fixture-secret"}'
                with self.assertRaises(server.ApiError) as caught:
                    server.provider_read('services')
                self.assertNotIn('fixture-secret',caught.exception.message)


class DraftUpdateTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client=test_panel.PanelTests()
        cls.client.setUpClass()
        cls.addClassCleanup(cls.client.tearDownClass)

    def test_draft_upsert_keeps_orderable_catalog_separate(self):
        owner,csrf=self.client.admin()
        opts={'action':'services','import_drafts':True}
        with patch.dict(os.environ,{'SOCIAL_API_ENABLED':'1','SOCIAL_API_KEY':'fixture-secret'}), \
                patch('server.socialone.limits.accept',return_value=True),patch('server.build_opener') as opener:
            response=MagicMock(status=200)
            response.__enter__.return_value=response
            opener.return_value.open.return_value=response
            for name in ('Before','After'):
                response.read.return_value=json.dumps([{'service':'0456','name':name,'rate':'0.002'}]).encode()
                status,result=self.client.call(owner,'admin/provider',opts,csrf)
                self.assertEqual(status,200)
                self.assertTrue(result['sync']['complete'])
                self.assertEqual(result['sync']['new' if name=='Before' else 'changed'],1)
                # Normalize duplicate IDs for diagnostics, but never accept the response as a catalog.
                response.read.return_value=json.dumps([{'service':'0456','name':'Conflict A','rate':'0.001'},
                    {'service':456,'name':'Conflict B','rate':'0.003'}]).encode()
                checked=provider_payload.validate('services',json.loads(response.read.return_value),'fixture-secret')
                self.assertEqual(checked['duplicates'],1)
                self.assertEqual(self.client.call(owner,'admin/provider',{'action':'services'},csrf)[0],502)
                self.assertEqual(self.client.call(owner,'admin/provider',opts,csrf)[0],502)
                with server.db() as c:
                    saved=c.execute("SELECT name,payload FROM provider_drafts WHERE external_id='456'").fetchone()
                    self.assertEqual((saved['name'],json.loads(saved['payload'])['rate']),(name,'0.002'))
            result=self.client.call(owner,'admin/operations')[1]
            self.assertEqual([(d['external_id'],d['name']) for d in result['drafts']],[('456','After')])
            self.assertNotIn(456,[s['id'] for s in self.client.call(owner,'services')[1]['services']])
            with server.db() as c:
                stored=json.loads(c.execute('SELECT payload FROM provider_drafts WHERE external_id=?',('456',)).fetchone()[0])
                self.assertEqual(stored['rate'],'0.002')

