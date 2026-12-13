"""Coverage of the provider contract and application paths that use it."""
import os
from contextlib import ExitStack
from functools import partial
from unittest import TestCase
from unittest.mock import patch
from uuid import uuid4

import httpx
import test_game_topup

import game_topup
import server
import term24


class ExpandedProviderContract(TestCase):
    def test_bearer_auth_and_catalog_metadata(self):
        source={**test_game_topup.GAME,'popular':True,'min_price':'12.50'}
        routes={'/api/v1/products':[source],'/api/v1/products/detail?product_code=0-GAME':test_game_topup.DETAIL}
        with patch.dict(os.environ,{**test_game_topup.SETTINGS,'SOCIALONE_24TERM_AUTH':'bearer'}), \
                patch('term24.read_transport') as network:
            network.side_effect=lambda method,path,headers,body:test_game_topup.envelope(routes[path])
            catalog=term24.Term24ReadOnly().catalog()
            self.assertEqual((catalog[0]['code'],catalog[0]['popular'],catalog[0]['min_price']),('0-GAME',True,'12.50'))
            self.assertEqual(len(network.call_args_list),2)
            for call in network.call_args_list:
                headers=call.args[2]
                self.assertEqual(headers['Authorization'],'Bearer contract-fixture-key')
                self.assertNotIn('X-API-Key',headers)

    def test_legacy_catalog_auth_and_envelope(self):
        responses=[[test_game_topup.GAME],test_game_topup.DETAIL]
        with patch.dict(os.environ,test_game_topup.SETTINGS),patch('term24.read_transport') as network:
            network.side_effect=[(200,{'statusCode':200,'message':'OK','data':body,'timestamp':'2026-01-01T00:00:00Z'})
                                 for body in responses]
            game,=term24.Term24ReadOnly().catalog(legacy=True)
            self.assertEqual(game['packages'][0]['id'],'0042')
            self.assertEqual([request.args[1] for request in network.call_args_list],
                             ['/products','/products/detail?product_code=0-GAME'])
            self.assertTrue(all(request.args[2]=={'Accept':'application/json'} for request in network.call_args_list))
        with self.assertRaisesRegex(term24.ProviderError,'INVALID_LEGACY_RESPONSE'):
            term24.legacy_envelope(200,{'statusCode':200,'message':'OK','data':[]})

    def test_v1_topup_contract(self):
        expected=term24.topup_payload('001','0042','player-1','checkout:3')
        order={**expected,'id':123,'order_id':'123','price':'2.004','refunded':None,'status':'pending'}
        for code,status,state in [('OK',200,'pending'),('DUPLICATE_REFERENCE',409,'success'),
                                  ('TOPUP_ERROR',502,'paid'),('TOPUP_REJECTED',422,'canceled')]:
            with self.subTest(code=code):
                envelope={'success':code=='OK','code':code,'message':'Fixture','statusCode':status,
                          'data':{'order':{**order,'status':state}}}
                parsed=term24.topup_result(status,envelope,expected)
                self.assertEqual((parsed['code'],parsed['order']['status'],parsed['order']['price']),(code,state,'2.004'))
                self.assertIsNone(parsed['order']['refunded'])
        with self.assertRaisesRegex(term24.ProviderError,'ORDER_IDENTITY_MISMATCH'):
            term24.topup_result(*test_game_topup.envelope({'order':{**order,'uid':'other'}}),expected)
        with self.assertRaisesRegex(term24.ProviderError,'VALIDATION_ERROR'):
            term24.topup_payload('COD-M','0042','player-1','checkout:3')

    def test_v2_add_and_unsupported_stay_off_network(self):
        self.assertEqual(term24.v2_add_payload('01','player-1'),{'action':'add','service':'01','link':'player-1'})
        self.assertEqual(term24.v2_add_result(200,{'order':123}),{'order':'123'})
        with self.assertRaisesRegex(term24.ProviderError,'V2_ERROR'):
            term24.v2_add_result(200,{'error':'fixture rejection'})
        with patch('term24.HTTPSConnection') as connector:
            for action in ('add','refill','refill_status','cancel','status&action=add'):
                with self.subTest(action=action), self.assertRaisesRegex(term24.ProviderError,'LIVE_WRITE_DISABLED'):
                    term24.read_transport('POST','/api/v2',{},'action='+action)
            with self.assertRaisesRegex(term24.ProviderError,'LIVE_WRITE_DISABLED'):
                term24.read_transport('POST','/api/v1/topup',{},'{}')
            connector.assert_not_called()

    def test_v2_single_status_and_order_bounds(self):
        with patch.dict(os.environ,test_game_topup.SETTINGS),patch('term24.read_transport') as network:
            network.return_value=(200,{'status':'Processing','charge':'12.90','start_count':'0','remains':'0','currency':'THB'})
            adapter=term24.Term24ReadOnly()
            self.assertEqual(adapter.compatibility('status',['0001'])['0001']['status'],'paid')
            self.assertIn('order=0001',network.call_args.args[3])
            network.reset_mock()
            for ids in ([],['0001','0001'],[str(i) for i in range(101)]):
                with self.assertRaises(term24.ProviderError):
                    adapter.compatibility('status',ids)
            network.assert_not_called()

    def test_future_errors_envelope_and_refund_shape(self):
        for row in ({'success':True,'code':'OK','statusCode':200,'data':{} ,'message':[]},
                    {'success':True,'code':'UNAUTHORIZED','statusCode':200,'data':{}},
                    {'success':True,'code':'OK','statusCode':200}):
            with self.assertRaisesRegex(term24.ProviderError,'INVALID_RESPONSE'):
                term24.envelope(200,row)
        with self.assertRaisesRegex(term24.ProviderError,'UNKNOWN_UPSTREAM_ERROR'):
            term24.envelope(403,{'success':False,'statusCode':403,'code':'FUTURE'})
        with self.assertRaisesRegex(term24.ProviderError,'INVALID_RESPONSE'):
            term24.order_state({'id':19,'status':'canceled','refunded':'true'})

    def test_local_circuit_breaker_and_configurable_budgets(self):
        with ExitStack() as stack:
            for field,value in (('_failures',0),('_open_until',0),('_next',{})):
                stack.enter_context(patch.object(term24,field,value))
            clock=stack.enter_context(patch('term24.monotonic',return_value=1000))
            stack.enter_context(patch('term24.sleep'))
            stack.enter_context(patch.dict(os.environ,{'SOCIALONE_24TERM_REQUESTS_PER_MINUTE':'9999',
                                                        'SOCIALONE_24TERM_LEGACY_REQUESTS_PER_MINUTE':'9999'}))
            self.assertEqual((term24.request_rate(),term24.request_rate(True)),(1200,50))
            for _ in range(3):
                term24.record_network_outcome(503)
            with self.assertRaisesRegex(term24.ProviderError,'CIRCUIT_OPEN'):
                term24.acquire_slot('/api/v1/products')
            clock.return_value=1020
            term24.acquire_slot('/api/v1/products')
            term24.record_network_outcome(429)
            with self.assertRaisesRegex(term24.ProviderError,'CIRCUIT_OPEN'):
                term24.acquire_slot('/products')

    def test_non_json_rate_limit_opens_existing_circuit(self):
        from app.providers import http_transport

        for mode in ('1', '0'):
            with self.subTest(httpx=mode == '1'), ExitStack() as stack:
                stack.enter_context(patch.dict(os.environ, {'SOCIALONE_V4_HTTPX': mode}))
                stack.enter_context(patch.multiple(term24, _failures=0, _open_until=0, _next={}))
                clock = stack.enter_context(patch.object(term24, 'monotonic', return_value=1000))
                stack.enter_context(patch.object(term24, 'sleep'))
                calls = []

                def respond(request):
                    calls.append(request.method)
                    return httpx.Response(429, content=b'<html>fixture limit</html>')

                transport = httpx.MockTransport(respond)
                stack.enter_context(patch.object(http_transport, 'read_json', partial(http_transport.read_json, transport=transport)))
                connection = stack.enter_context(patch.object(term24, 'HTTPSConnection'))
                response = connection.return_value.getresponse.return_value
                response.status = 429
                response.read.return_value = b'<html>fixture limit</html>'

                with self.assertRaises(term24.ProviderError) as limited:
                    term24.read_transport('GET', '/api/v1/products', {}, None)
                self.assertEqual((limited.exception.code, limited.exception.status), ('RATE_LIMITED', 429))
                self.assertEqual(term24._open_until, 1030)
                clock.return_value = 1029
                with self.assertRaisesRegex(term24.ProviderError, 'CIRCUIT_OPEN'):
                    term24.read_transport('GET', '/api/v1/products', {}, None)
                clock.return_value = 1030
                term24.acquire_slot('/api/v1/products')
                self.assertEqual(calls, ['GET'] if mode == '1' else [])
                self.assertEqual(connection.call_count, int(mode == '0'))
                response.read.assert_not_called()

    def test_httpx_read_transport_preserves_non_rate_limit_json(self):
        from app.providers import http_transport

        responses = iter([httpx.Response(503, json={'code': 'PROVIDER_UNAVAILABLE'}),
                          httpx.Response(200, content=b'<html>invalid fixture</html>')])
        transport = httpx.MockTransport(lambda request: next(responses))
        with patch.dict(os.environ, {'SOCIALONE_V4_HTTPX': '1'}), \
                patch.object(term24, 'acquire_slot'), patch.object(term24, 'record_network_outcome'), \
                patch.object(http_transport, 'read_json', partial(http_transport.read_json, transport=transport)):
            result = term24.read_transport('GET', '/api/v1/products', {}, None)
            self.assertEqual(result, (503, {'code': 'PROVIDER_UNAVAILABLE'}))
            with self.assertRaisesRegex(term24.ProviderError, 'UPSTREAM_UNAVAILABLE'):
                term24.read_transport('GET', '/api/v1/products', {}, None)


class GameAcceptance(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.panel=test_game_topup.test_panel.PanelTests()
        cls.panel.setUpClass()
        cls.addClassCleanup(cls.panel.tearDownClass)

    def test_coupon_price_floor_checkout_and_historical_quote(self):
        owner,oa=self.panel.admin()
        buyer,ba=self.panel.customer()
        post=self.panel.call
        status,pack=post(owner,'admin/game-fixture',{'code':uuid4().hex,'external_id':'1',
            'game_name':'Coupon fixture','name':'Pack','cost':'10.005','description':'Local only'},oa)
        self.assertEqual(status,200)
        pid=pack['id']
        self.assertEqual(post(owner,'admin/game-price',{'id':pid,'amount':1500,'minimum_profit':100,'promotion':1120},oa)[0],200)
        self.assertEqual(post(owner,'admin/game-publish',{'id':pid,'publish':1,'note':'Synthetic fixture approved'},oa)[0],200)
        data={'package_id':pid,'coupon':'demo5','uid':'0004','reference':uuid4().hex,'expected_total':1101}
        self.assertEqual(post(buyer,'game-quote',data,ba)[1]['total'],1101)
        self.panel.credit(buyer,ba,3000)
        status,order=post(buyer,'game-order',data,ba)
        self.assertEqual(status,200,order)
        order_id=order['id']
        self.assertEqual(post(owner,'admin/game-price',{'id':pid,'amount':1900,'promotion':''},oa)[0],200)
        self.assertEqual(post(buyer,'game-order',data,ba)[1]['id'],order_id)
        self.assertEqual(post(buyer,'wallet')[1]['balance'],1899)
        self.assertEqual(post(buyer,f'game-order-detail?id={order_id}')[1]['order']['coupon'],'DEMO5')
        self.assertEqual(post(buyer,'game-quote',dict(data,coupon='INVALID'),ba)[0],400)

    def test_schedule_incremental_image_review_and_data_isolation(self):
        owner,oa=self.panel.admin()
        buyer,ba=self.panel.customer()
        call=self.panel.call
        first={**test_game_topup.GAME,'popular':True,'min_price':'12.50'}
        second={**test_game_topup.GAME,'product_code':'second-game'}
        details={x['product_code']:{'product':x,'product_detail':test_game_topup.DETAIL['product_detail']} for x in (first,second)}
        url=first['image']
        with patch.dict(os.environ,{**test_game_topup.SETTINGS,'SOCIALONE_24TERM_SYNC_MINUTES':'30'}), \
                patch('term24.read_transport') as network:
            def response(method,path,*_):
                self.assertEqual(method,'GET')
                return test_game_topup.envelope([first,second] if '?' not in path else details[path.split('=')[-1]])
            network.side_effect=response
            game_topup.scheduled_sync(server)
            self.assertEqual(network.call_count,3)
            game_topup.scheduled_sync(server)
            self.assertEqual(network.call_count,3)
            records=call(owner,'admin/game-catalog')[1]
            game=next(x for x in records['games'] if x['popular'])
            pack=next(x for x in records['packages'] if x['game_id']==game['id'])
            self.assertIsNone(game['approved_image'])
            self.assertEqual(call(buyer,'admin/game-image',{'id':game['id'],'approve':1,'note':'Synthetic rights evidence'},ba)[0],403)
            self.assertEqual(call(owner,'admin/game-image',{'id':game['id'],'approve':1,'note':'Synthetic rights evidence'},oa)[0],200)
            self.assertEqual(call(owner,'admin/game-metadata',{'id':game['id'],'category':'Action'},oa)[0],200)
            self.assertEqual(call(owner,'admin/game-price',{'id':pack['id'],'amount':1600},oa)[0],200)
            self.assertEqual(call(owner,'admin/game-publish',{'id':pack['id'],'publish':1,'note':'Synthetic rights evidence'},oa)[0],200)
            public=next(x for x in call(buyer,'game-store')[1]['games'] if x['id']==game['id'])
            self.assertEqual((public['image'],public['category']),(url,'Action'))
            self.assertNotIn('min_price',public)
            details[first['product_code']]['product']={**first,'image':'https://cdn.24term.in.th/changed.webp'}
            self.assertEqual(call(owner,'admin/game-provider',{'action':'incremental','code':first['product_code']},oa)[0],200)
            self.assertIsNone(next(x for x in call(buyer,'game-store')[1]['games'] if x['id']==game['id'])['image'])
            self.assertEqual(next(x for x in call(owner,'admin/game-provider')[1]['counts'] if x['source']=='live')['games'],2)
