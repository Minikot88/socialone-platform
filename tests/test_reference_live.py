"""Read-only Provider snapshot and test-finance integration tests."""
import json
import os
import unittest
import uuid
from unittest.mock import MagicMock, patch
import server
import test_panel


class ReferenceLiveTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client=test_panel.PanelTests()
        cls.client.setUpClass()
        cls.addClassCleanup(cls.client.tearDownClass)

    def test_provider_sync_review_balance_and_stale_removal(self):
        call=self.client.call
        owner,csrf=self.client.admin()
        customer,_=self.client.customer()
        options={'action':'services','import_drafts':True}
        consent={'SOCIAL_API_ENABLED':'1','SOCIAL_API_KEY':'contract-fixture-secret'}
        with patch.dict(os.environ,consent),patch('server.socialone.limits.accept',return_value=True), \
             patch('server.build_opener') as opener:
            response=MagicMock(status=200)
            response.__enter__.return_value=response
            opener.return_value.open.return_value=response
            def sync(rows):
                response.read.return_value=json.dumps(rows).encode()
                status,result=call(owner,'admin/provider',options,csrf)
                self.assertEqual(status,200,result)
                return result['sync']
            first={'service':731,'name':'Permitted fixture','category':'Consulting','type':'Default',
                   'rate':'0.00000013','currency':'USD','min':'5','max':'100','refill':True,'cancel':False}
            second={'service':732,'name':'Secondary fixture','rate':'0.47'}
            self.assertEqual(sync([first,second])['new'],2)
            self.assertEqual(sync([first,second])['unchanged'],2)
            before=call(owner,'admin/operations')[1]['drafts']
            for invalid in ([dict(first,rate='4.99'),{'service':None,'name':'invalid'}],[]):
                response.read.return_value=json.dumps(invalid).encode()
                self.assertEqual(call(owner,'admin/provider',options,csrf)[0],502)
                self.assertEqual(call(owner,'admin/operations')[1]['drafts'],before)
                with server.db() as db:
                    last=db.execute("SELECT outcome,summary FROM provider_sync_log WHERE action='services' ORDER BY id DESC LIMIT 1").fetchone()
                    self.assertEqual(last['outcome'],'read_failed')
                    self.assertEqual(json.loads(last['summary']),{'origin':'manual','http_status':502})
            service={'external_id':'731','platform':'Demo','category':'Consulting','name':'Test listing',
                'description':'Local review example','unit':'item','cost':100,'price':300,'minimum':1,'maximum':5,
                'active':1,'refill':0,'cancel':0}
            self.assertEqual(call(owner,'admin/catalog',service,csrf)[0],409)
            self.assertEqual(call(owner,'admin/draft-review',{'external_id':'731','decision':'approved',
                                  'note':'Fixture evidence verified'},csrf)[0],200)
            self.assertEqual(call(owner,'admin/catalog',service,csrf)[0],200)
            listing=next(s for s in call(customer,'services')[1]['services'] if s['name']=='Test listing')
            self.assertNotIn('external_id',listing)
            self.assertEqual(sync([dict(first,rate='0.00000014')])['changed'],1)
            drafts=call(owner,'admin/operations')[1]['drafts']
            self.assertEqual([d['review_status'] for d in drafts],['pending','pending'])
            self.assertEqual([d['available'] for d in drafts],[1,0])
            self.assertEqual(drafts[0]['fields']['rate'],'0.00000014')
            self.assertNotIn('Test listing',[s['name'] for s in call(customer,'services')[1]['services']])
            response.read.return_value=b'{"balance":25.01234567,"currency":"USD"}'
            self.assertEqual(call(owner,'admin/provider',{'action':'balance'},csrf)[0],200)
            state=call(owner,'admin/operations')[1]
            self.assertEqual(state['provider_balance']['balance'],'25.01234567')
            self.assertEqual(state['provider_balance']['currency'],'USD')
            self.assertTrue(state['provider_sync_completed'])
            self.assertNotIn('provider_balance',call(customer,'wallet')[1])
            self.assertEqual(call(customer,'wallet')[1]['balance'],0)
            opener.return_value.open.side_effect=TimeoutError('contract-fixture-secret')
            self.assertEqual(call(owner,'admin/provider',{'action':'balance'},csrf)[0],504)
            self.assertEqual(call(owner,'admin/operations')[1]['provider_balance']['balance'],'25.01234567')

    def test_test_wallet_adjustments_and_live_gate(self):
        call=self.client.call
        owner,ac=self.client.admin()
        buyer,bc=self.client.customer()
        uid=call(buyer,'me')[1]['user']['id']
        data={'customer_id':uid,'amount':5000,'reason':'Local fixture adjustment','request_id':uuid.uuid4().hex}
        self.assertEqual(call(buyer,'admin/wallet-adjust',data,bc)[0],403)
        self.assertEqual(call(owner,'admin/wallet-adjust',data,ac)[0],200)
        self.assertTrue(call(owner,'admin/wallet-adjust',data,ac)[1]['duplicate'])
        self.assertEqual(call(owner,'admin/wallet-adjust',dict(data,amount=100),ac)[0],409)
        self.assertEqual(call(owner,'admin/wallet-adjust',dict(data,amount=-6000,request_id=uuid.uuid4().hex),ac)[0],400)
        self.assertEqual(call(buyer,'wallet')[1]['balance'],5000)
        self.assertEqual([x['kind'] for x in call(buyer,'wallet')[1]['ledger']],['test_adjustment'])
        with patch('server.build_opener') as network:
            self.assertEqual(call(owner,'admin/live-order',{'confirmed':True,'budget':100},ac)[0],403)
            self.assertEqual(call(buyer,'mock-orders',{'mode':'LIVE'},bc)[0],400)
            self.assertEqual(call(owner,'admin/provider',{'action':'add'},ac)[0],400)
            network.assert_not_called()
        self.assertEqual(call(buyer,'orders')[1]['orders'],[])

    def test_fixed_markup_minimum_and_historical_snapshot(self):
        call=self.client.call
        owner,ac=self.client.admin()
        buyer,bc=self.client.customer()
        self.client.credit(buyer,bc,10000)
        service={'platform':'Demo','category':'Pricing','name':'Floor fixture','description':'Local', 'unit':'item',
                 'cost':500,'fixed_markup':500,'pricing_mode':'fixed_markup','minimum_price':980,
                 'minimum':1,'maximum':10,'active':1,'refill':0,'cancel':1}
        self.assertEqual(call(owner,'admin/catalog',service,ac)[0],200)
        sid=next(s['id'] for s in call(buyer,'services')[1]['services'] if s['name']=='Floor fixture')
        data={'service_id':sid,'quantity':1,'coupon':'DEMO5'}
        self.assertEqual(call(buyer,'quote',data,bc)[1]['total'],980)
        order=dict(data,expected_total=980,request_id=uuid.uuid4().hex,targets=['https://example.test/demo'])
        self.assertEqual(call(buyer,'mock-orders',order,bc)[0],200)
        self.assertEqual(call(owner,'admin/catalog',dict(service,id=sid,fixed_markup=600),ac)[0],200)
        self.assertEqual(call(buyer,'orders')[1]['orders'][0]['total'],980)
        self.assertEqual(call(buyer,'quote',data,bc)[1]['total'],1045)

