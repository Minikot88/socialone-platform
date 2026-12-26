from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL
import os
name='socialone_r2_rehearsal'
url=URL.create('postgresql+psycopg',username='socialone_migrator',password=os.environ['QA_PG_PASS'],host='127.0.0.1',port=55433,database='postgres')
e=create_engine(url,isolation_level='AUTOCOMMIT')
with e.connect() as c:
 assert c.scalar(text('select current_database()'))=='postgres'
 assert url.host=='127.0.0.1' and url.port==55433
 assert c.scalar(text('select inet_server_port()'))==5432
 assert c.scalar(text("select 1 from pg_database where datname=:n"),{'n':name})==1
 c.execute(text('select pg_terminate_backend(pid) from pg_stat_activity where datname=:n and pid <> pg_backend_pid()'),{'n':name})
 c.exec_driver_sql(f'DROP DATABASE {name}')
 c.exec_driver_sql(f'CREATE DATABASE {name}')
print({'reset_database':name,'port':55433})
e.dispose()

