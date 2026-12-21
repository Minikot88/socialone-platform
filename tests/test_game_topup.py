import os
import uuid
from concurrent.futures import ThreadPoolExecutor
from time import time
from unittest import TestCase
from unittest.mock import patch
from urllib.parse import parse_qs

import test_panel

import game_topup
import server
import term24


def envelope(data):
    return 200,{'success':True,'statusCode':200,'code':'OK','data':data}


GAME={'product_code':'0-GAME','name':'Fixture game','description':'Example','product_type':'gtopup',
      'image':'https://cdn.24term.in.th/fixture.webp'}
DETAIL={'product':GAME,'product_detail':[{'package_id':'0042','name':'Fixture pack','price':'12.50'}]}
SETTINGS={'SOCIALONE_24TERM_ENABLED':'true','SOCIALONE_24TERM_API_KEY':'contract-fixture-key'}


class GameTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.panel=test_panel.PanelTests()
        cls.panel.setUpClass()
        cls.addClassCleanup(cls.panel.tearDownClass)

    def fixture(self,owner,auth):
        code=uuid.uuid4().hex
        status,body=self.panel.call(owner,'admin/game-fixture',{'code':code,'external_id':'0001',
            'game_name':'Local Test Game','name':'Local Test Pack','cost':'3.00','description':'Synthetic only'},auth)
        self.assertEqual(status,200,body)
        return body['id']

    def sell(self,owner,auth,pid,amount=950):
        call=self.panel.call
        self.assertEqual(call(owner,'admin/game-price',{'id':pid,'amount':amount,'mode':'fixed'},auth)[0],200)
        self.assertEqual(call(owner,'admin/game-publish',{'id':pid,'publish':1,'note':'Synthetic test data reviewed'},auth)[0],200)

    def test_mock_checkout_atomic_ownership_and_refund(self):
        owner,oa=self.panel.admin()
        buyer,ba=self.panel.customer()
        stranger,_=self.panel.customer()
        call=self.panel.call
        pid=self.fixture(owner,oa)
        self.assertEqual(call(buyer,'admin/game-price',{'id':pid,'amount':950},ba)[0],403)
        self.assertFalse(any(p['id']==pid for g in call(buyer,'game-store')[1]['games'] for p in g['packages']))
        self.sell(owner,oa,pid)
        self.panel.credit(buyer,ba,1500)
        data={'package_id':pid,'uid':'000012','reference':uuid.uuid4().hex,'expected_total':950}
        self.assertEqual(call(buyer,'game-order',dict(data,mode='LIVE'),ba)[0],403)
        self.assertEqual(call(buyer,'game-order',dict(data,uid='bad uid'),ba)[0],400)
        self.assertEqual(call(buyer,'game-order',dict(data,expected_total=1),ba)[0],409)
        with ThreadPoolExecutor(max_workers=2) as pool:
            replies=list(pool.map(lambda _:call(buyer,'game-order',data,ba),range(2)))
        self.assertEqual([status for status,_ in replies],[200,200])
        self.assertEqual(replies[0][1]['id'],replies[1][1]['id'])
        oid=replies[0][1]['id']
        self.assertEqual(call(buyer,'wallet')[1]['balance'],550)
        self.assertEqual(call(buyer,'game-order',dict(data,reference=uuid.uuid4().hex),ba)[0],400)
        self.assertEqual(call(stranger,f'game-order-detail?id={oid}')[0],404)
        self.assertEqual(call(buyer,f'game-order-detail?id={oid}')[1]['order']['uid'],'000012')
        for _ in range(2):
            self.assertEqual(call(owner,'admin/game-finalize',{'id':oid,'status':'canceled'},oa)[0],200)
        self.assertEqual(call(buyer,'wallet')[1]['balance'],1500)

    def test_sync_publish_price_change_live_hold_and_observed_refund(self):
        owner,oa=self.panel.admin()
        buyer,_=self.panel.customer()
        call=self.panel.call
        with patch.dict(os.environ,SETTINGS), patch('term24.read_transport') as transport:
            def serve(method,path,headers,body):
                self.assertEqual(method,'GET')
                self.assertEqual(headers['X-API-Key'],'contract-fixture-key')
                if path=='/api/v1/products': return envelope([GAME])
                if path.startswith('/api/v1/products/detail'): return envelope(DETAIL)
                if path=='/api/v1/balance': return envelope({'balance':'50.2510','currency':'THB'})
                self.fail(path)
            transport.side_effect=serve
            for _ in range(2):
                self.assertEqual(call(owner,'admin/game-provider',{'action':'sync'},oa)[1]['result'],
                                 {'games':1,'packages':1})
            state=call(owner,'admin/game-catalog')[1]
            pkg=next(row for row in state['packages'] if row['source']=='live')
            self.assertEqual(pkg['external_id'],'0042')
            self.assertEqual(pkg['image_url'],GAME['image'])
            self.assertEqual(pkg['published'],0)
            self.sell(owner,oa,pkg['id'],1500)
            empty_paths=[]
            def empty_detail(method,path,headers,body):
                empty_paths.append(path)
                if path=='/api/v1/products': return envelope([GAME])
                return envelope({**DETAIL,'product_detail':[]})
            with patch('term24.read_transport',side_effect=empty_detail):
                for action in ('sync','incremental'):
                    response=call(owner,'admin/game-provider',{'action':action,'code':GAME['product_code']},oa)
                    self.assertEqual(response[0],502,response)
                    kept=next(p for p in call(owner,'admin/game-catalog')[1]['packages'] if p['id']==pkg['id'])
                    self.assertEqual((kept['available'],kept['published'],kept['cost']),(1,1,'12.50'))
                empty_paths.clear()
                unavailable=call(owner,'admin/game-live-intent',{'package_id':pkg['id'],'uid':'0007',
                                      'cap':'12.50','reason':'Fixture scope only'},oa)
                self.assertEqual(unavailable[0],409,unavailable)
                self.assertEqual(empty_paths,['/api/v1/products',
                    '/api/v1/products/detail?product_code=0-GAME'])
            another_game=dict(GAME,product_code='2-GAME')
            missing_paths=[]
            def missing_game(method,path,headers,body):
                missing_paths.append(path)
                if path=='/api/v1/products': return envelope([another_game])
                return envelope(dict(DETAIL,product=another_game))
            with patch('term24.read_transport',side_effect=missing_game):
                response=call(owner,'admin/game-provider',{'action':'sync'},oa)
                self.assertEqual(response[0],502,response)
                after=call(owner,'admin/game-catalog')[1]['packages']
                self.assertEqual([p['id'] for p in after if p['source']=='live'],[pkg['id']])
                self.assertEqual(next(p['published'] for p in after if p['id']==pkg['id']),1)
                missing_paths.clear()
                unavailable=call(owner,'admin/game-live-intent',{'package_id':pkg['id'],'uid':'0007',
                                      'cap':'12.50','reason':'Fixture scope only'},oa)
                self.assertEqual(unavailable[0],409,unavailable)
                self.assertEqual(missing_paths,['/api/v1/products'])
            live_paths=[]
            def fresh_live_reads(method,path,headers,body):
                live_paths.append(path)
                if path=='/api/v1/products': return envelope([GAME,another_game])
                if path=='/api/v1/products/detail?product_code=0-GAME': return envelope(DETAIL)
                if path=='/api/v1/balance': return envelope({'balance':'50.2510','currency':'THB'})
                self.fail(f'Unexpected live preflight read: {path}')
            transport.side_effect=fresh_live_reads
            self.assertEqual(call(owner,'admin/game-live-intent',{'package_id':pkg['id'],'uid':'0007',
                             'cap':'10','reason':'Fixture only, small cap'},oa)[0],409)
            request={'package_id':pkg['id'],'uid':'0007','cap':'12.50','reason':'Fixture scope only'}
            status,hold=call(owner,'admin/game-live-intent',request,oa)
            self.assertEqual(status,200)
            self.assertEqual(live_paths,['/api/v1/products',
                '/api/v1/products/detail?product_code=0-GAME','/api/v1/balance'])
            self.assertFalse(hold['dispatched'])
            self.assertEqual(call(owner,'admin/game-live-intent',request,oa)[1]['id'],hold['id'])
            self.assertEqual(call(owner,'admin/game-provider',{'action':'balance'},oa)[0],200)
            balance=call(owner,'admin/game-provider')[1]['balance'][0]
            self.assertEqual(balance['balance'],'50.2510')
            with patch.dict(os.environ,{'SOCIALONE_24TERM_LOW_BALANCE_THB':'60'}):
                self.assertTrue(call(owner,'admin/game-provider')[1]['warnings']['low_funds'])
            self.assertFalse(call(owner,'admin/game-provider')[1]['warnings']['catalog_stale'])
            self.assertEqual(call(buyer,'wallet')[1]['balance'],0)
            original={'id':'71','status':'paid','product_code':GAME['product_code'],'package_id':'0042',
                      'uid':'0007','price':'12.50','refunded':False}
            cargs={'provider_order_id':'71','reason':'Authorized fixture order','follow':True}
            transport.side_effect=None
            transport.return_value=envelope({'order':original})
            self.assertTrue(call(owner,'admin/game-existing-status',cargs,oa)[1]['tracked'])
            transport.return_value=envelope({'order':dict(original,status='pending')})
            self.assertTrue(game_topup.poll_once(server,int(time())+25))
            self.assertFalse(game_topup.poll_once(server,int(time())+25))
            transport.return_value=envelope({'order':dict(original,status='canceled',refunded=True)})
            self.assertTrue(game_topup.poll_once(server,int(time())+52))
            for _ in range(2):
                self.assertEqual(call(owner,'admin/game-existing-status',cargs,oa)[0],200)
            self.assertEqual({x['kind']:x['amount'] for x in call(owner,'admin/game-orders')[1]['provider_ledger']},
                             {'debit':'12.50','refund':'12.50'})
            # A single status lookup may discover an order only after it has
            # already been canceled. Preserve the provider debit/refund pair.
            terminal={'id':'72','status':'canceled','product_code':GAME['product_code'],
                      'package_id':'0042','uid':'0008','price':'12.50','refunded':True}
            transport.return_value=envelope({'order':terminal})
            self.assertTrue(call(owner,'admin/game-existing-status',
                                 {'provider_order_id':'72','reason':'Fixture terminal observation'},oa)[1]['tracked'])
            admin_orders=call(owner,'admin/game-orders')[1]
            observed=next(row for row in admin_orders['orders'] if row['provider_order_id']=='72')
            self.assertEqual({x['kind']:x['amount'] for x in admin_orders['provider_ledger']
                              if x['order_id']==observed['id']}, {'debit':'12.50','refund':'12.50'})
            self.assertTrue(call(owner,'admin/game-existing-status',
                                 {'provider_order_id':'72','reason':'Fixture repeated terminal observation'},oa)[1]['tracked'])
            repeated=call(owner,'admin/game-orders')[1]
            self.assertEqual(sum(x['order_id']==observed['id'] for x in repeated['provider_ledger']),2)
            unrefunded={'id':'73','status':'canceled','product_code':GAME['product_code'],
                        'package_id':'0042','uid':'0009','price':'12.50','refunded':False}
            transport.return_value=envelope({'order':unrefunded})
            self.assertTrue(call(owner,'admin/game-existing-status',
                                 {'provider_order_id':'73','reason':'Fixture refund not confirmed'},oa)[1]['tracked'])
            finance=call(owner,'admin/game-orders')[1]
            unrefunded_order=next(row for row in finance['orders'] if row['provider_order_id']=='73')
            self.assertEqual([x['kind'] for x in finance['provider_ledger']
                              if x['order_id']==unrefunded_order['id']],['debit'])
            self.assertTrue(any(x['id']==unrefunded_order['id'] and x['reason']=='refund_unconfirmed'
                                for x in finance['discrepancies']))
            # A provider's refunded flag is not enough when its reported
            # charge differs from the debit already recorded for the order.
            mismatch_paid={'id':'74','status':'paid','product_code':GAME['product_code'],
                          'package_id':'0042','uid':'0010','price':'12.50','refunded':False}
            transport.return_value=envelope({'order':mismatch_paid})
            self.assertTrue(call(owner,'admin/game-existing-status',
                                 {'provider_order_id':'74','reason':'Fixture paid observation'},oa)[1]['tracked'])
            mismatch_canceled=dict(mismatch_paid,status='canceled',price='13.00',refunded=True)
            transport.return_value=envelope({'order':mismatch_canceled})
            self.assertTrue(call(owner,'admin/game-existing-status',
                                 {'provider_order_id':'74','reason':'Fixture refund amount mismatch'},oa)[1]['tracked'])
            finance=call(owner,'admin/game-orders')[1]
            mismatch_order=next(row for row in finance['orders'] if row['provider_order_id']=='74')
            self.assertEqual({x['kind']:x['amount'] for x in finance['provider_ledger']
                              if x['order_id']==mismatch_order['id']}, {'debit':'12.50'})
            self.assertTrue(any(x['id']==mismatch_order['id'] and x['reason']=='refund_amount_mismatch'
                                and x['expected']=='12.50' and x['actual']=='13.00'
                                for x in finance['discrepancies']))
            transport.return_value=envelope({'product':GAME,'product_detail':[dict(DETAIL['product_detail'][0],price='13.00')]})
            transport.side_effect=lambda method,path,*args: envelope([GAME]) if path=='/api/v1/products' else transport.return_value
            self.assertEqual(call(owner,'admin/game-provider',{'action':'sync'},oa)[0],200)
            self.assertFalse(any(p['id']==pkg['id'] for g in call(buyer,'game-store')[1]['games'] for p in g['packages']))
            transport.side_effect=lambda *args:envelope([])
            self.assertEqual(call(owner,'admin/game-provider',{'action':'sync'},oa)[0],502)
            self.assertEqual(next(p for p in call(owner,'admin/game-catalog')[1]['packages'] if p['id']==pkg['id'])['cost'],'13.00')


class TermContractTests(TestCase):
    def test_listed_product_rejects_cashcard_before_detail(self):
        paths=[]
        def read(method,path,headers,body):
            paths.append(path)
            return envelope([dict(GAME,product_type='cashcard')])
        with patch.dict(os.environ,SETTINGS),patch('term24.read_transport',side_effect=read):
            with self.assertRaises(term24.ProviderError) as rejected:
                term24.Term24ReadOnly().listed_product(GAME['product_code'])
        self.assertEqual(rejected.exception.code,'PRODUCT_NOT_ORDERABLE')
        self.assertEqual(paths,['/api/v1/products'])

    def test_error_codes_and_rejected_shapes(self):
        for code,http in term24.ERRORS.items():
            with self.subTest(code=code), self.assertRaises(term24.ProviderError) as failure:
                term24.envelope(http,{'success':False,'statusCode':http,'code':code})
            self.assertEqual(failure.exception.code,code)
        for data in ('x',{}, {'success':True,'statusCode':201}):
            with self.assertRaises(term24.ProviderError):
                term24.envelope(200,data)
        for currency in ('USD',None):
            with self.assertRaises(term24.ProviderError):
                term24.wallet({'balance':'3','currency':currency})
        with self.assertRaises(term24.ProviderError):
            term24.order_state({'id':None,'status':'pending'})

    def test_transport_checks_tls_redirect_timeout_and_secret(self):
        import ssl
        with patch('term24.HTTPSConnection') as connector, patch('term24.sleep'):
            upstream=connector.return_value.getresponse.return_value
            upstream.status=302
            with self.assertRaises(term24.ProviderError) as rejected:
                term24.read_transport('GET','/api/v1/products',{},None)
            self.assertEqual(rejected.exception.code,'REDIRECT_REJECTED')
            self.assertEqual(connector.call_args.args[0],term24.HOST)
            context=connector.call_args.kwargs['context']
            self.assertTrue(context.check_hostname)
            self.assertEqual(context.verify_mode,ssl.CERT_REQUIRED)
            connector.return_value.connect.side_effect=TimeoutError('fixture private')
            with self.assertRaises(term24.ProviderError) as timeout:
                term24.read_transport('GET','/api/v1/products',{},None)
            self.assertEqual(timeout.exception.code,'UPSTREAM_TIMEOUT')
        with patch.dict(os.environ,SETTINGS),patch('term24.read_transport',
            return_value=envelope({'balance':'1.00','currency':'THB','echo':'contract-fixture-key'})):
            with self.assertRaises(term24.ProviderError) as reflected:
                term24.Term24ReadOnly().balance()
            self.assertEqual(reflected.exception.code,'SENSITIVE_RESPONSE')

    def test_v2_read_actions_and_security_boundary(self):
        with patch.dict(os.environ,SETTINGS),patch('term24.read_transport') as transport:
            transport.return_value=(200,{'balance':'9.00','currency':'THB'})
            adapter=term24.Term24ReadOnly()
            self.assertEqual(adapter.compatibility('balance')['balance'],'9.00')
            args=transport.call_args.args
            self.assertEqual(args[:2],('POST','/api/v2'))
            self.assertNotIn('X-API-Key',args[2])
            self.assertEqual(parse_qs(args[3])['action'],['balance'])
            transport.return_value=(200,{'001':{'status':'Completed','charge':'3.00','currency':'THB'},
                                        '002':{'error':'missing'}})
            self.assertEqual(adapter.compatibility('status',['001','002'])['001']['status'],'success')
            transport.return_value=(200,[{'service':'0001','type':'Package','name':'Sample',
                                          'category':'Game','rate':'4.90','min':'1','max':'1'}])
            self.assertEqual(adapter.compatibility('services')[0]['service'],'0001')
            transport.reset_mock()
            with self.assertRaises(term24.ProviderError):
                adapter.compatibility('add')
            with self.assertRaises(term24.ProviderError):
                adapter.request('/admin')
            transport.assert_not_called()
