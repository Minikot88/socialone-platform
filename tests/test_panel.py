import os, sys, tempfile, threading, unittest, json, uuid
from pathlib import Path
from urllib.request import build_opener, HTTPCookieProcessor, Request
from urllib.error import HTTPError
from http.cookiejar import CookieJar
from unittest.mock import patch, MagicMock
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server

class PanelTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp=tempfile.TemporaryDirectory();server.DB=Path(cls.tmp.name)/'test.sqlite3';server.init()
        cls.http=server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler);server.PORT=cls.http.server_port
        cls.url=f'http://127.0.0.1:{server.PORT}';cls.thread=threading.Thread(target=cls.http.serve_forever,daemon=True);cls.thread.start()
    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown();cls.http.server_close();cls.thread.join();cls.tmp.cleanup()
    def client(self):return build_opener(HTTPCookieProcessor(CookieJar()))
    def call(self,op,path,data=None,csrf='',origin=None):
        headers={}
        if data is not None:headers={'Content-Type':'application/json','Origin':origin or self.url,'X-CSRF-Token':csrf}
        req=Request(self.url+'/api/'+path,data=None if data is None else json.dumps(data).encode(),headers=headers)
        try:
            with op.open(req,timeout=5) as r:return r.status,json.load(r)
        except HTTPError as r:return r.code,json.load(r)
    def customer(self):
        op=self.client(); email=uuid.uuid4().hex+'@local.test';status,result=self.call(op,'register',{'email':email,'name':'Test User','password':'TestingPass123!'});self.assertEqual(status,200);return op,result['user']['csrf']
    def admin(self):
        op=self.client();status,result=self.call(op,'login',{'email':'admin@local.test','password':server.ADMIN_PASSWORD});self.assertEqual(status,200);return op,result['user']['csrf']
    def credit(self,op,csrf,amount=20000,ref=None):return self.call(op,'topup',{'amount':amount,'request_id':ref or uuid.uuid4().hex},csrf)
    def buy(self,op,csrf,ref=None,qty=1):return self.call(op,'order',{'service_id':101,'target':'local test','quantity':qty,'request_id':ref or uuid.uuid4().hex},csrf)
    def test_00_static_assets(self):
        op=self.client()
        for path,kind in [('/', 'text/html'),('/app.js','application/javascript'),('/style.css','text/css')]:
            with op.open(self.url+path,timeout=5) as r:
                self.assertEqual(r.status,200);self.assertTrue(r.headers['Content-Type'].startswith(kind));self.assertIn("default-src 'self'",r.headers['Content-Security-Policy']);self.assertGreater(len(r.read()),0)
    def test_01_login_and_session(self):
        op=self.client();self.assertEqual(self.call(op,'login',{'email':'demo@local.test','password':'WrongPassword'})[0],401)
        self.assertEqual(self.call(op,'orders')[0],401)
        op,csrf=self.customer();self.assertEqual(self.call(op,'me')[1]['user']['role'],'customer')
        self.assertEqual(self.call(op,'logout',{},csrf)[0],200);self.assertIsNone(self.call(op,'me')[1]['user'])
    def test_02_credit_idempotency(self):
        op,csrf=self.customer();ref=uuid.uuid4().hex
        self.assertEqual(self.credit(op,csrf,10000,ref)[1]['balance'],10000)
        self.assertEqual(self.credit(op,csrf,10000,ref)[1]['balance'],10000)
        self.assertEqual(self.credit(op,csrf,10001,ref)[0],409)
        self.assertEqual(len(self.call(op,'wallet')[1]['ledger']),1)
    def test_03_order_and_refund(self):
        op,csrf=self.customer();self.credit(op,csrf);ref=uuid.uuid4().hex
        status,o=self.buy(op,csrf,ref);self.assertEqual(status,200);self.assertEqual(self.buy(op,csrf,ref)[1]['order'],o['order'])
        self.assertEqual(self.call(op,'wallet')[1]['balance'],16100)
        self.assertEqual(self.call(op,'cancel',{'order_id':o['order']},csrf)[0],200)
        self.assertEqual(self.call(op,'cancel',{'order_id':o['order']},csrf)[0],200)
        self.assertEqual(self.call(op,'wallet')[1]['balance'],20000)
    def test_04_insufficient_credit_and_invalid_input(self):
        op,csrf=self.customer();self.assertEqual(self.buy(op,csrf)[0],400);self.assertEqual(self.buy(op,csrf,qty=-1)[0],400)
        self.assertEqual(self.call(op,'orders')[1]['orders'],[])
    def test_05_customer_isolation(self):
        a,ca=self.customer();b,cb=self.customer();self.credit(a,ca);oid=self.buy(a,ca)[1]['order']
        self.assertEqual(self.call(b,'orders')[1]['orders'],[]);self.assertEqual(self.call(b,'cancel',{'order_id':oid},cb)[0],404)
        self.assertEqual(self.call(b,'admin/dashboard')[0],403)
    def test_06_csrf_and_origin(self):
        op,csrf=self.customer();self.assertEqual(self.credit(op,'bad')[0],403)
        self.assertEqual(self.call(op,'topup',{'amount':100,'request_id':uuid.uuid4().hex},csrf,origin='https://example.com')[0],403)
    def test_07_admin_transitions(self):
        op,csrf=self.customer();self.credit(op,csrf);oid=self.buy(op,csrf)[1]['order'];adm,ac=self.admin()
        self.assertEqual(self.call(adm,'admin/advance',{'order_id':oid,'expected_status':'pending'},ac)[1]['status'],'processing')
        self.assertEqual(self.call(adm,'admin/advance',{'order_id':oid,'expected_status':'pending'},ac)[0],409)
        self.assertEqual(self.call(adm,'admin/advance',{'order_id':oid,'expected_status':'processing'},ac)[1]['status'],'completed')
        self.assertEqual(self.call(op,'cancel',{'order_id':oid},csrf)[0],409)
        self.assertEqual(self.call(op,'orders')[1]['orders'][0]['status'],'completed')
    def test_08_admin_pricing(self):
        adm,ac=self.admin();op,csrf=self.customer();self.credit(op,csrf)
        try:
            self.assertEqual(self.call(adm,'admin/service',{'id':101,'price':100,'active':1},ac)[0],400)
            self.assertEqual(self.call(adm,'admin/service',{'id':101,'price':4900,'active':0},ac)[0],200)
            self.assertEqual(self.buy(op,csrf)[0],400)
            self.assertEqual(self.call(adm,'admin/service',{'id':101,'price':4900,'active':1},ac)[0],200)
            self.assertEqual(self.buy(op,csrf)[0],200);self.assertEqual(self.call(op,'wallet')[1]['balance'],15100)
        finally:self.call(adm,'admin/service',{'id':101,'price':3900,'active':1},ac)
    def test_09_provider_guard(self):
        adm,ac=self.admin()
        with patch.dict(os.environ,{'SOCIAL_API_KEY':''}):self.assertEqual(self.call(adm,'admin/provider',{'action':'services'},ac)[0],400)
        with patch.dict(os.environ,{'SOCIAL_API_KEY':'test-only','SOCIAL_API_ENABLED':'1'}),patch('server.build_opener') as mock:
            self.assertEqual(self.call(adm,'admin/provider',{'action':'add'},ac)[0],400);mock.assert_not_called()
    def test_10_provider_mock_response(self):
        adm,ac=self.admin()
        with patch.dict(os.environ,{'SOCIAL_API_KEY':'test-only','SOCIAL_API_ENABLED':'1'}),patch('server.build_opener') as mock:
            response=MagicMock(status=200);response.__enter__.return_value=response;response.read.return_value=b'{"balance":"12.50","currency":"THB"}'
            mock.return_value.open.return_value=response
            status,result=self.call(adm,'admin/provider',{'action':'balance'},ac);self.assertEqual(status,200);self.assertEqual(result['result']['balance'],'12.50')
            req=mock.return_value.open.call_args.args[0];self.assertEqual(req.full_url,server.PROVIDER_URL);self.assertIn(b'action=balance',req.data)
            response.read.return_value=b'[{"service":123,"name":"Test","rate":"1.5"}]'
            self.assertEqual(self.call(adm,'admin/provider',{'action':'services'},ac)[1]['result']['count'],1)
            response.read.return_value=b'{"error":"Invalid key"}'
            self.assertEqual(self.call(adm,'admin/provider',{'action':'balance'},ac)[0],502)
    def test_11_concurrent_no_overspend(self):
        op,csrf=self.customer();self.credit(op,csrf,3900)
        result=[]
        def task():result.append(self.buy(op,csrf)[0])
        threads=[threading.Thread(target=task) for _ in range(2)]
        for t in threads:t.start()
        for t in threads:t.join()
        self.assertEqual(sorted(result),[200,400]);self.assertEqual(self.call(op,'wallet')[1]['balance'],0)

if __name__=='__main__':unittest.main()
