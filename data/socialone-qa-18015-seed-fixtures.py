from sqlalchemy import create_engine, text
from argon2 import PasswordHasher
import os
url=os.environ['QA_DB_URL']
e=create_engine(url)
with e.begin() as c:
 db=c.execute(text('select current_database()')).scalar_one()
 assert db=='socialone_r2_rehearsal', db
 for t in ['users','services','ledger']:
  n=c.execute(text(f'select count(*) from {t}')).scalar_one()
  assert n==0, (t,n)
 ph=PasswordHasher()
 customer=c.execute(text("insert into users(email,name,password,role,balance) values (:e,:n,:p,'customer',25000) returning id"), {'e':'demo@local.test','n':'Demo Customer','p':ph.hash('LocalDemo123!')}).scalar_one()
 c.execute(text("insert into ledger(user_id,kind,amount,reference) values (:u,'demo_credit',25000,'initial')"), {'u':customer})
 c.execute(text("insert into users(email,name,password,role,balance) values ('admin@local.test','Local Admin',:p,'admin',0)"), {'p':ph.hash('LocalAdmin123!')})
 items=[(101,'Social Profile Review','Consulting','Synthetic isolated QA fixture',2500,3900),(102,'Content Audit','Content','Synthetic isolated QA fixture',4000,5900),(103,'Campaign Planning','Marketing','Synthetic isolated QA fixture',7000,9900),(104,'Analytics Report','Analytics','Synthetic isolated QA fixture',3500,4900)]
 for i in items:
  c.execute(text('insert into services(id,name,category,description,cost,price,active) values (:id,:name,:cat,:d,:cost,:price,1)'),dict(zip(['id','name','cat','d','cost','price'],i)))
 print({'database':db,'fixture_users':2,'fixture_services':4,'fixture_ledger':1,'tag':'synthetic QA only'})