# Local Setup

## V4 Compose บน Windows

เปิด [หน้าร้านหลัก](http://localhost:8000/) ด้วย Docker Desktop Linux engine, PowerShell 7 และบัญชี Windows ที่เปิด DPAPI เดิมได้ ใช้ `start-local.bat` เพื่อเปิดเบราว์เซอร์ หรือใช้คำสั่งเหล่านี้จากโฟลเดอร์โปรเจกต์

```powershell
pwsh -NoProfile -File start-local.ps1 -NoBrowser
pwsh -NoProfile -File scripts/main-local.ps1 -Action Health
pwsh -NoProfile -File scripts/main-local.ps1 -Action Status
```

| พอร์ต | บทบาท | ขอบเขต |
|---|---|---|
| 8000 | หน้าร้านหลัก `socialone-v4` | NGINX ฟัง 127.0.0.1 เท่านั้น หน้าแรก / ผ่าน Vue SSR ลิงก์ภายใน /v4/{locale}/ และ FastAPI /api/v1/ อยู่ origin เดียวกัน ใช้ PostgreSQL ที่กู้และอัปเกรดบน volume แยก |
| 18014 | [รุ่นก่อนหน้า](http://127.0.0.1:18014/v4/) `socialone-v4-test` | เก็บ Image กับ volume เดิมสำหรับย้อนกลับ ห้ามใช้งานคู่ขนานเพื่อบันทึกรายการใหม่ ชื่อ -Test เป็นชื่อเก่า |
| 18015 | [QA](http://127.0.0.1:18015/v4/) | ใช้เฉพาะ socialone_r2_rehearsal ที่ 127.0.0.1 พอร์ต 55433 ต้องตรวจ identity และปิด Provider/Payment ก่อนทดสอบเขียน |

ห้ามใช้ `docker compose up` โดยตรงกับโปรไฟล์เหล่านี้ ตัวเปิดหลักเลือก `compose.yaml` และ `compose.local8000.yaml` พร้อม DPAPI โปรไฟล์เดิม ตัวเปิด QA ใช้ DPAPI แยกโดยไม่เปลี่ยนรหัสหน้าร้าน ห้ามแสดง config แบบขยายที่มีความลับ การเปิดประจำวันใช้ Resume กับ container ที่มีอยู่ ส่วน Activate ใช้หลังตรวจฐานเดิมและ QA แล้วเท่านั้น

## การสำรองและย้อนกลับ

1. ตรวจสุขภาพทั้งสามระบบด้วย `pwsh -NoProfile -File scripts/main-local.ps1 -Action Verify` และ `-Action Health` ตรวจ Image และพอร์ตด้วย `-Action Status`
2. ปิดรับการเปลี่ยนแปลงจากผู้ใช้ก่อนสลับ สำรองฐานหลักด้วย `pwsh -NoProfile -File scripts/compose-v4-local.ps1 -Action Backup` เก็บค่าที่คำสั่งคืนไว้กับชุดสำรอง ส่วน `-Test` ใช้สำรองฐานเก่าเท่านั้น
3. ทั้งสองฐานแยกกันตั้งแต่เวลาสำรอง ไม่มี replication หากเกิดรายการใหม่ให้เทียบและกระทบยอดก่อนเปิดรับการเขียนบน 18014 ห้ามนำ dump เก่าทับข้อมูลปัจจุบัน
4. `pwsh -NoProfile -File scripts/main-local.ps1 -Action Rollback` ตรวจ 18014 แล้วหยุดเฉพาะ NGINX, Beat, worker, renderer และ backend ของ 8000 ยังเก็บ Redis, PostgreSQL และ volume ทั้งสองฝั่งไว้ ใช้ URL รุ่นก่อนหน้าชั่วคราว โดยไม่มี redirect อัตโนมัติ
5. เมื่อพร้อมใช้ `-Action Activate` และ `-Action Health` ตรวจอีกครั้ง คำสั่ง Prepare และ Migrate ใช้เฉพาะการนำเข้า snapshot ตรวจ hash ลง volume ว่างครั้งแรก ห้ามรันซ้ำกับ volume เดิม

### สำรองและตรวจไฟล์ภาพที่อัปโหลด

คำสั่ง `Backup` เก็บชุดใหม่ใน `SocialOne/private-backups` ภายใต้ Local AppData และไม่ทับชุดเดิม เมื่อ backend ใช้ volume `media-assets` ที่ `/var/lib/socialone/media` สคริปต์จะอ่าน volume แบบ read-only จาก container ชั่วคราวที่ปิดเครือข่าย เทียบชื่อ ขนาด และ SHA-256 ของไฟล์ก่อนและหลัง `pg_dump` และตรวจว่าทุกรายการ `/api/v1/media/…` ใน `media_assets` ของ dump มีไฟล์อยู่ในชุดสำรอง หากข้อมูลสื่อเปลี่ยนระหว่างสองรอบหรือมีไฟล์ขาด คำสั่งจะไม่รับรองชุดสำรอง ให้เก็บ dump, `media.zip` และ `backup-manifest.json` ไว้ด้วยกัน พร้อม SHA-256 ของ manifest ที่คำสั่งคืนมา

สำหรับ Native QA ใช้ custom-format dump ของ `socialone_r2_rehearsal` และ SHA-256 จาก snapshot ที่ตรงกับ `data/media` เก็บ snapshot และรวบรวมไฟล์ในช่วงที่ QA ไม่มีงานเขียน `-NativeMedia` รับเฉพาะ dump ที่ระบุไว้และไม่เชื่อมต่อ PostgreSQL

```powershell
pwsh -NoProfile -File scripts/compose-v4-local.ps1 -Action Backup -NativeMedia -DumpPath $qaDump -DumpSha256 $qaDumpSha256
pwsh -NoProfile -File scripts/compose-v4-local.ps1 -Action RestoreCheck -ManifestPath $manifest -ManifestSha256 $manifestSha256
```

ถ้า Compose รุ่นเดิมไม่มี volume สื่อ สคริปต์จะคืน path และ SHA-256 ของ dump เมื่อไม่พบรายการอ้างอิงภาพใน dump ตรวจชุดเดิมได้ด้วย `-Action RestoreCheck -DumpPath $dump -DumpSha256 $dumpSha256` ใช้ `pg_restore.exe` ใน `.local-tools/v4-postgres/pgsql/bin/` สำหรับอ่าน catalog และข้อมูล `media_assets` แบบออฟไลน์

`RestoreCheck` ตรวจ SHA-256 ของชุดสำรอง แตกไฟล์ภาพลงโฟลเดอร์ชั่วคราวที่สร้างใหม่ เทียบ hash ของไฟล์ที่แตกและรายการที่อ้างถึงจาก dump แล้วลบพื้นที่ชั่วคราว การตรวจนี้ครอบคลุมความครบถ้วนของไฟล์สื่อและรายการอ้างอิงใน dump การกู้ PostgreSQL ทั้งฐาน การกระทบยอด การเปิดแอป และ RPO/RTO ใช้การซ้อมกู้แยกภายใต้ QA lock

## ข้อมูลและการตรวจรับ

`pwsh -NoProfile -File scripts/main-local.ps1 -Action Sync` อ่านแค็ตตาล็อกและตรวจยอดจากผู้ให้บริการด้วย secret mount เฉพาะ backend บันทึกผลนำเข้าในฐานหลักโดยไม่ส่งคำสั่งซื้อ รายการที่รอตรวจยังขายไม่ได้และข้อมูลตัวอย่างมีป้ายแยก ห้ามเปิดเงินจริง โฆษณา การติดตามภายนอกหรือ indexing

```powershell
pwsh -NoProfile -File scripts/qa-local.ps1 -Action Health
pwsh -NoProfile -File scripts/qa-local.ps1 -Action Regression -RunId "qa-regression-$(Get-Date -Format yyyyMMddHHmmss)"
pwsh -NoProfile -File scripts/qa-local.ps1 -Action Browser -RunId "qa-browser-$(Get-Date -Format yyyyMMddHHmmss)"
backend/.venv/Scripts/python.exe -B tests/e2e/main_readonly.py "guest-$(Get-Date -Format yyyyMMddHHmmss)"
```

ทำงาน QA ที่เขียนข้อมูลทีละชุด ใช้รหัสรอบใหม่ทุกครั้ง การตรวจบน 8000 จำกัด GET และ HEAD ไม่มีการกดส่งฟอร์ม ล็อกอินหรือเปิดการชำระเงินจริง ระบบเดิม SQLite แยกออกไปด้วย `start-local.bat -Legacy` ที่ 8014 หากจำเป็นเท่านั้น ห้ามกำหนดพอร์ตหลัก พอร์ตย้อนกลับ หรือ QA ให้ระบบเดิม

### สำรองและซ้อมกู้ฐาน QA รุ่น 0025

รอให้ชุดทดสอบที่เขียนข้อมูลจบก่อน ทำงานจากโฟลเดอร์หลักด้วย PowerShell 7 บนเครื่องเดิม คำสั่งนี้ใช้ DPAPI ของ QA และเก็บสำเนาใหม่ในโฟลเดอร์ส่วนตัว `SocialOne/private-backups` ที่มีอยู่แล้วภายใต้ Local AppData ของผู้ใช้ Windows รองรับตำแหน่ง LocalCache ของแพ็กเกจ Codex ที่ตรวจพาธแล้ว

```powershell
$receipt = "reports/private/qa-snapshot-$([guid]::NewGuid().ToString('N')).log"
$identity = pwsh -NoProfile -File scripts/qa-local.ps1 -Action Health | Select-Object -Last 1 | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or $identity.http_port -ne 18015 -or $identity.port -ne 55433 -or
    $identity.database -ne 'socialone_r2_rehearsal' -or $identity.revision -ne '0025_affiliate_interests' -or
    $identity.provider_enabled -or $identity.payment_enabled) { throw 'Unexpected QA runtime' }
pwsh -NoProfile -File scripts/qa-local.ps1 -Action Snapshot | Out-File -Encoding utf8 -NoClobber -FilePath $receipt
if ($LASTEXITCODE -ne 0) { throw 'QA snapshot failed' }
backend/.venv/Scripts/python.exe -B scripts/verify_qa_snapshot.py $receipt
if ($LASTEXITCODE -ne 0) { throw 'Offline QA restore failed' }
```

เก็บใบรับรองและไฟล์สำรองไว้คู่กัน ตัวตรวจจะเทียบ SHA-256 ชื่อฐาน รุ่น และจำนวนแถว ก่อนสรุปผลการกู้ใน PostgreSQL ชั่วคราวที่ปิด TCP และ Docker network ใช้อิมเมจที่ตรึงไว้ในเครื่อง ตรวจผลต่างบัญชี สิทธิ์ของแอป และโครงสร้าง Affiliate ด้วย การตรวจนี้ครอบคลุมการกู้ฐาน QA เท่านั้น การย้อนกลับทั้งแอปยังต้องทวนอิมเมจ การเชื่อมต่อ และขั้นตอนใช้งานจริงแยกต่างหาก

## บันทึกอ้างอิงระบบก่อนสลับ

ข้อความด้านล่างเป็นประวัติการพัฒนาเท่านั้น ให้ใช้คำสั่งด้านบนแทนตัวอย่างเปิดระบบ ตั้งค่าคีย์และทดสอบแบบเดิมที่ใช้ 18014 ข้อมูล Demo และคำสั่ง Setup ในบันทึกเก่าไม่ใช้กับฐานปัจจุบัน

## บัญชี Local

เลือก **Demo ลูกค้า** หรือ **Demo Admin** บนหน้า Login. หากต้องการใช้บัญชีเฉพาะของบอสบน Local ให้ปิด Demo ตั้งแต่เริ่มโปรเซสและสร้าง Owner ด้วยรหัสผ่านที่ป้อนใน Terminal

```powershell
Set-Location 'D:\git\socialone-platform'
$env:SOCIALONE_DEMO = '0'
py -3 server.py --create-owner 'owner@local.test'
.\start-local.bat -Restart
```

ถ้าไม่มีคำสั่ง py ให้ใช้ Python ที่ติดตั้งจริง. บัญชีที่สร้างแล้วเข้าสู่ Admin ได้ด้วยบัญชี Owner ใหม่. เปิดโหมด Demo เฉพาะการทดลองบนเครื่อง. ใช้ `py -3 backup-local.py` หรือปุ่ม **สำรองฐานข้อมูล** ในเมนูจัดการระบบของ Owner


## เปิดระบบและตรวจ Health

จาก PowerShell: Set-Location D:\git\socialone-platform แล้วรัน .\start-local.bat ซึ่งตรวจ Health และเปิด Browser. หากมี instance เดิมให้ใช้ .\start-local.bat -Restart. [การป้อนคีย์ 24TERM แบบอ่านอย่างเดียว](24TERM_API_INTEGRATION.md)


## Marketplace V4 Test และการอ่าน Provider จริง

เริ่ม Marketplace candidate ที่เตรียมและ migrate แล้ว:

```powershell
Set-Location 'D:\git\socialone-platform'
.\scripts\compose-v4-local.ps1 -Action Start -Test
.\scripts\health-v4-local.ps1 -Port 18014 -OpenBrowser
```

หากชุด Test เดิมอยู่ที่ revision 0001 ให้สำรองก่อน แล้วรัน Build, Upgrade และ Restart สำหรับ Test ตามลำดับ Upgrade เพิ่ม revision 0002_marketplace และ grant ให้แอป ใช้ตารางเดิมสำหรับผู้ใช้และ Ledger ควบคู่กับตารางร้านใหม่ Admin ใช้เมนู “จัดการร้านและเนื้อหา” เพื่อสร้างสินค้า เพิ่มรหัสสังเคราะห์ และเผยแพร่ ส่วนลูกค้าใช้ “ร้านรหัสเกม” และ “สินค้าของฉัน”

กุญแจส่งมอบเข้ารหัสเก็บด้วย Windows DPAPI ใน data/v4-config แยกตาม Compose project. เก็บสำเนากุญแจผ่านช่องทางที่เจ้าของควบคุมเมื่อสำรองฐานที่มีรหัสสินค้า การซ้อมกู้ฐานก่อน migration ไม่ได้ยืนยันการกู้รหัสที่เข้ารหัสหลัง migration

Compose Test ปิด Provider ทั้งสอง และ network ของ Backend เป็น private. การตรวจบัญชี Provider จาก Windows host ใช้สคริปต์ด้านล่างเฉพาะเมื่อเจ้าของเปิดสิทธิ์อ่าน ให้ป้อน key ใน PowerShell เองผ่าน secure prompt ในเซสชัน Local:

```powershell
Set-Location 'D:\git\socialone-platform'
$env:PYTHONPATH = (Get-Location).Path + ';' + (Join-Path (Get-Location) 'backend')
$marketProvider = '24term' # หรือ '24social'
$marketKeyVariable = if ($marketProvider -eq '24term') { 'SOCIALONE_24TERM_API_KEY' } else { 'SOCIAL_API_KEY' }
$marketFlagVariable = if ($marketProvider -eq '24term') { 'SOCIALONE_24TERM_ENABLED' } else { 'SOCIAL_API_ENABLED' }
$marketSecret = Read-Host "API key สำหรับ $marketProvider" -AsSecureString
$marketSecretPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($marketSecret)
try {
    [Environment]::SetEnvironmentVariable($marketKeyVariable, [Runtime.InteropServices.Marshal]::PtrToStringBSTR($marketSecretPointer), 'Process')
    [Environment]::SetEnvironmentVariable($marketFlagVariable, '1', 'Process')
    & '.\backend\.venv\Scripts\python.exe' -X utf8 '.\scripts\read-provider-local.py' $marketProvider
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($marketSecretPointer)
    $marketSecret.Dispose()
    [Environment]::SetEnvironmentVariable($marketKeyVariable, $null, 'Process')
    [Environment]::SetEnvironmentVariable($marketFlagVariable, $null, 'Process')
}
```

สคริปต์สรุปจำนวนรายการและยืนยันการอ่าน balance โดยปิดจำนวนเงิน ไม่บันทึก key และไม่เขียนฐานข้อมูล การนำเข้าจริงและตรวจ Draft ต้องทำแยกผ่าน Admin provider routes บน Local runtime ที่ตั้ง key และมี egress ที่อนุญาต คงการตรวจ compliance/pricing ก่อน Publish และใช้ Test Wallet ต่อไป

ชุด Marketplace E2E ที่เขียนข้อมูลใช้ได้เฉพาะ QA 18015

```powershell
$env:SOCIALONE_CONFIRM_MARKETPLACE_TEST = '1'
& '.\backend\.venv\Scripts\python.exe' -X utf8 '.\tests\e2e\v4_marketplace.py'
Remove-Item Env:SOCIALONE_CONFIRM_MARKETPLACE_TEST
```

## Live Read-Only 24term — 10 ธันวาคม 2569

Key ใน `apikry.md` ยืนยันรูปแบบ 24term แล้ว ไฟล์อยู่ใน .gitignore และถูกตัดออกจาก Docker build context. เริ่ม candidate โดยใช้ secret mount (ไม่เก็บ Key ใน environment/image):

```powershell
$env:PATH += ';C:\Users\root-kot\AppData\Local\Programs\DockerDesktop\resources\bin'
.\scripts\compose-v4-local.ps1 -Action Start -Test -LiveReadOnly24Term
```

ใช้ `-LiveReadOnly24Term` กับ Build/Restart ด้วยเพื่อรักษา configuration. เปิด `/v4/admin-market` ด้วยบัญชี Local Admin เพื่อดู Balance จริง, counts, sync log และ Manual Sync. Manual Sync ส่ง Celery job; กดรีเฟรชเพื่อตรวจ outcome. Worker ตรวจ Scheduled Sync ทุก 5 นาที โดย interval ขั้นต่ำของแค็ตตาล็อกตั้ง 60 นาที. ราคาเปลี่ยนจะถอนแพ็กเกจเป็น draft เพื่อทบทวนราคาใหม่ตาม domain rule เดิม. ไม่มี live purchase task.

นำเข้าข้อมูลจริงด้วยคำสั่ง (อ่าน API และเขียนเฉพาะ PostgreSQL Local):

```powershell
docker exec socialone-v4-test-backend-1 python -m app.providers.sync_local
```

Key เดียวนี้ไม่ใช้กับ 24Social. ต้องมี Key ของ 24Social ที่ยืนยันได้แยกต่างหาก. ทดสอบสถานะ order จริงเมื่อมี order ID ที่บัญชีมีสิทธิ์เท่านั้น; ไม่เดา ID.

## การตั้งค่า Provider ปัจจุบัน — 10 ธันวาคม 2569 (แทน path รอบก่อน)

ไฟล์ Key ที่เจ้าของอนุญาต: `apikey-24term.md` สำหรับ 24term และ `aptkey-24Social.md` สำหรับ 24Social (สะกด aptkey ตามไฟล์จริง). ทั้งคู่เป็น secret file, ไม่ commit และไม่เข้า image. ใช้ flags ทั้งสองเพื่อรักษา mounts:

```powershell
$env:PATH += ';C:\Users\root-kot\AppData\Local\Programs\DockerDesktop\resources\bin'
.\scripts\compose-v4-local.ps1 -Action Start -Test -LiveReadOnly24Term -LiveReadOnly24Social
```

Build/Restart/Upgrade ใช้ flags เดียวกัน. ไม่ต้องกรอก Key ใน UI หรือส่ง Key ผ่าน chat. Admin Center `/v4/admin-market` ดูข้อมูล Provider, Sync และปรับราคาแพ็กเกจเป็น %/บาทได้. 24Social แสดงข้อมูล API จริงใน Draft เพื่อ review ก่อนเผยแพร่; ไม่มี live order submission. Worker มี schedule 24Social hourly และ 24term guarded interval 60 นาที. Manual queue success กับ completed sync แยกดูจาก log. เคยพบ RestoreCheck ไม่รู้จัก migration ใหม่; ปรับให้รองรับ 0003/0004 และตรวจ checkout/refund differences เพิ่มแล้ว.

Customer cart อยู่หน้า `/v4/shop`; การตรวจราคาไม่จองสินค้าไว้จนกว่าจะยืนยัน. Checkout ตรวจ stock/ราคาใหม่และส่งมอบ atomically; ถ้าสินค้าหมดจะไม่หักเครดิต. ขอคืนเครดิตผ่าน `/v4/purchases` และ Admin ตรวจตาม warranty snapshot. รหัสส่งมอบแล้วไม่กลับ stock หลัง refund. ตั้งค่าการแจ้งเตือนที่ `/v4/notifications`; บทสนทนาและ order link ที่ `/v4/help`.


## Phase 01–07 Local operations เพิ่มเติม

- Social Scheduled Sync ใช้ `-SocialSyncSeconds 3600` เป็นค่าเริ่มต้นใน compose launcher. ใช้ `-Test -LiveReadOnly24Term -LiveReadOnly24Social` ร่วมกับ Build/Start/Restart เพื่อรักษา Secret Mount ทั้งสอง. ไม่ใส่ Key ใน command line, environment, Frontend หรือ log.
- Local setting `provider_allowed` ปิดการอ่าน Social สำหรับ typed API, Manual Sync และ worker ด้วย. ค่า `read_enabled` บน Admin สะท้อนทั้ง runtime opt-in และ DB switch. ปิดแล้วไม่มี outbound provider call ตาม regression tests.
- Admin review แต่ละ Social offer ต้องตรวจ unit/currency/type/eligibility และใส่หลักฐานจริงก่อน publish. หน่วยราคา1,000ของ offer1399 ที่ตรวจแล้วไม่ใช้เป็นข้อสรุปแทนการตรวจทุก offer. Admin เลือก Markup เองได้; checkout เป็น Mock-only เสมอ.
- Order Status ต้องระบุ existing order ID ที่บัญชีมีสิทธิ์ พร้อมยืนยันใน Admin. ไม่ enumerate ID, ไม่ส่ง add/refill/cancel ไป Provider. เกมที่ใช้เครดิตจริงยังต้องอนุมัติรายการ/ต้นทุนแยกต่างหาก.
- Account อยู่ที่ `/v4/account`, ปฏิทิน `/v4/events`, Cart มีพักสต็อก5นาทีโดยไม่หัก Test Wallet. Repeat hold ไม่ต่ออายุ; เปลี่ยนตะกร้าจะ release และ checkout ยังตรวจ quote/price ใหม่.
- `scripts/test-v4-local.ps1 -IncludePostgres` ใช้เฉพาะ isolated rehearsal ที่ตั้ง `SOCIALONE_REHEARSAL=1` และ URL ของฐานทดสอบแล้ว. รัน backend/full business modules พร้อม coverage85, Pyright, Bandit, Ruff, ESLint, Vitest และ Vue build. ห้ามชี้ write tests ไปฐาน Candidate หรือฐานต้นฉบับ.
- `scripts/report-v4-coverage.py` อ่าน `reports/private/v4-phases-full-coverage.json` ที่สร้างด้วย latest full suite แล้วแสดง Financial mapping/denominator อย่างเปิดเผย. ผล85%รวมไม่ใช่หลักฐานว่า Financial branches95%ผ่าน.
- รายงานรอบล่าสุดอยู่ท้าย V4_EXECUTION_REPORT.md. ใช้ TASK_REGISTER.md / PROJECT_STATUS.md เดิมและ Master V4 เท่านั้น; Final Master ยัง HOLD ส่วนพอร์ตหลักใช้เกณฑ์สลับระบบที่ระบุไว้ด้านบน


## Development / Fixture isolation หลัง Redesign

- Development storefront คือ Docker project `socialone-v4-test`, URL18014, PostgreSQLภายใน container เดิม. Test Wallet ยังใช้ได้ แต่ไม่แสดงสินค้า/ข่าว Fixture เป็นข้อมูลจริง.
- V4 Browser/write E2E ใช้ **อีก PostgreSQL instance** ที่ `127.0.0.1:55433`, database `socialone_r2_rehearsal`, application role `socialone_app`, และ API loopback `18015` เท่านั้น. `app.publication.fixture_mode()` กับ `backend/tests/conftest.py` ตรวจ host, port, database, role และ `SOCIALONE_REHEARSAL=1`/`SOCIALONE_FIXTURES=1`; การตั้ง flags บน Compose DB หรือการใช้ 55432 ไม่ผ่าน guard นี้. Header `X-SocialOne-Fixtures` ทำให้ UIแสดงป้าย TEST FIXTURES ชัดเจน.
- หลังยืนยันว่า rehearsal DB เป็น synthetic และตั้ง URL/password ผ่าน process environment หรือ Secret Mount ที่อนุมัติแล้ว ให้ใช้ `python scripts/test-v4-browser-local.py v4_commerce`, `v4_customer_care`, `v4_customer_portal`, `v4_marketplace`, `v4_calendar` หรือ `international_flow`. Harness ปิด Provider network flags, เปิด API/notification workerเฉพาะ rehearsal และปิด server18015เมื่อจบ. ไม่ใช้ E2E writer กับ18014อีก. พอร์ต 55432 ที่ปรากฏใน financial/restore checks เป็น workflow แยกและไม่ใช่ฐานของ Browser fixture harness นี้.
- `scripts/run-customer-care-tests.ps1` เป็นอีก workflow แบบ disposable สำหรับ backend `test_care_policy.py`: สร้าง PostgreSQL ชั่วคราวที่55445 และใช้ TestClient port18045 ก่อนหยุดและลบเฉพาะ run directory ที่สคริปต์สร้าง. ผลชุดนี้ไม่แทน Browser/API E2E บนคู่พอร์ต 55433/18015.
- `tests/e2e/redesign_acceptance.py` และ `redesign_admin_panels.py` กำหนดให้ล็อกอินเฉพาะ QA 18015; ไม่สร้างสินค้า/ข่าว/คำสั่งซื้อ. Screenshot index: reports/private/redesign-browser/index.html.
- Migration0007 archiveข้อมูลก่อนเพิ่ม publication boundary พร้อมเก็บ previous state ใน publication_quarantine. ไม่ลบประวัติ/Stock/Ledger. สินค้าใหม่ต้องยืนยันสิทธิ์จำหน่าย; ข่าวต้องมีแหล่งข้อมูลที่ตรวจสอบแล้วและยืนยันว่าไม่ใช่ Fixture. ข้อมูลที่มาจาก Test ไม่เปลี่ยนเป็นสินค้าจริงโดยการติ๊กช่องเดียว.
- Asset Library อยู่ในแท็บ Admin ร้าน/เนื้อหา: metadataจากAPIเป็น pending; อนุมัติเฉพาะเมื่อมีหลักฐานสิทธิ์จริง. ปัจจุบันรองรับURL24term/CDNและใช้coverที่อนุมัติแล้ว; upload/transcode/other hosts ยังไม่ครบ. ไม่มีภาพทางการสมมติ.
- Payment primitives ที่ app/providers/payment_sandbox.py เป็น Omise TEST-only read transport + HMAC/charge verification. ยังไม่มี Merchant Test Credential, payment intents/webhook settlement integration หรือ Sandbox acceptance; ไม่ใช่ระบบรับเงินจริง และไม่สร้างQRจำลอง. TESTและLIVE credentials/ledgerต้องแยกก่อนพัฒนา LIVE ต่อ.
# International public rendering — Local only, 10 December 2026

The existing Compose project now includes a private Vue SSR renderer. Use `/v4/th/` for the default public storefront; the other 13 locale prefixes are translation previews. `/v4/` and compatible old public URLs redirect to Thai. Every Local HTML/API response remains `noindex`; no sitemap is submitted and no tracking is enabled.

`Build` now builds backend, NGINX and renderer. `Start` brings up the existing project; `Restart` also refreshes the renderer. The health script verifies both PostgreSQL API readiness and the public SSR response. Apply additive revision `0008_international` with the existing `Upgrade -Test` action before starting this source against an older schema. Keep the existing database and volumes.

Continue using the two existing provider files through separate read-only Secret Mounts: `apikey-24term.md` and `aptkey-24Social.md`. Do not paste their values into commands, browser forms, environment variables or reports. The renderer has no provider secrets and does not forward customer cookies to its anonymous snapshot API.

The SEO & Languages workspace stores versioned translation drafts, review states, published overlays and public redirects. Thai is the only locale marked published. Preview language packs do not imply complete business-content translation or availability of payment services in other countries. The translation coverage receipt is resource-only; see the latest execution report for remaining work.

## Social Media Catalog ใน V4

- ลูกค้าเปิด `/v4/th/services` ส่วนผู้ดูแลเปิด `/v4/th/admin-market` แล้วเลือก **Providers & Pricing**. ใช้สิทธิ์ `catalog` สำหรับแก้ไขและกำหนดราคาขาย ใช้สิทธิ์ `publish` สำหรับอนุมัติและเผยแพร่ โดยใช้บัญชีแยกจากผู้แก้ไข ใช้สิทธิ์ `provider` สำหรับเซิร์ฟเวอร์อ่าน 24Social ตามการตั้งค่า Read-Only เดิม
- บันทึกชื่อและรายละเอียดสำหรับลูกค้า ราคาขายเป็นบาท และจำนวนหน่วยที่ราคานั้นครอบคลุม จากนั้นใส่ลิงก์ข้อกำหนดของแพลตฟอร์มกับหลักฐานวิธีส่งมอบและหน่วยราคาเพื่อขอ **Approved**. การกด **Published** เป็นอีกขั้นตอนหนึ่ง. การเปลี่ยนราคาขายต้องเผยแพร่ราคาใหม่ การเปลี่ยนรายละเอียด หน่วย เงื่อนไขต้นทาง หรือการถอนรายการจากฟีดต้องผ่านการตรวจใหม่
- **Restricted** ใช้สำหรับรายการที่ติดข้อกำหนดหรือเข้าข่ายปั่นยอดและรายการทดสอบ. **Disabled** ใช้เมื่อต้องการพักรายการ. หน้าแค็ตตาล็อกแสดงเฉพาะรายการ **Published** ที่ยังพร้อมในฟีด ราคาต้นทุนและประวัติราคาอยู่ใน Admin ส่วน Provider Balance ใช้สิทธิ์ Provider
- Apply Alembic `head` ซึ่งรวม `0010_social_catalog` แล้วใช้ขั้นตอนให้สิทธิ์แอปเดิม. การจำลองคำสั่งซื้อใช้ `/v4/th/service-simulation` ผ่านฐาน `socialone_restore_v4` ที่ `127.0.0.1:55432` พร้อม `SOCIALONE_REHEARSAL=1` และ `SOCIALONE_FIXTURES=1`. แค็ตตาล็อกปกติเป็นหน้าดูข้อมูลและยังไม่มีการส่งคำสั่งซื้อจริง

## Customer Portal

- เปิด `/v4/th/dashboard` หลังเข้าสู่ระบบ เรียกดูประวัติและดาวน์โหลด CSV จากตัวกรองที่ใช้ในหน้าได้ วันที่ในตัวกรองยึดเวลาไทยและเวลาที่ส่งออกเป็น UTC
- ใช้ Alembic `head` และให้สิทธิ์ runtime ตามขั้นตอนเดิมก่อนเปิดแอป ชุด migration นี้รวม `0011_customer_portal` สำหรับ session identifiers และลิงก์กู้รหัสผ่าน
- สำหรับ native V4 ให้ตั้ง `SOCIALONE_RECOVERY_SMTP_PORT` เท่ากับพอร์ตของ SMTP relay ที่รับการเชื่อมต่อจาก `127.0.0.1` ระบบใช้ relay นี้เฉพาะส่งข้อความกู้รหัสผ่าน ลิงก์ใช้ได้ครั้งเดียวภายใน 20 นาที และการตั้งรหัสผ่านใหม่จะยกเลิกเซสชันเดิม
- รัน Browser E2E ด้วย `python scripts/test-v4-browser-local.py v4_customer_portal` หลังตั้งค่าฐาน fixture ของ rehearsal แล้ว ชุดทดสอบเปิด SMTP capture บน loopback เอง Harness และ fixture guard อนุญาตเฉพาะ `127.0.0.1:18015`; อย่าเปลี่ยนเป็น 18017 เพราะ guard ของฐานข้อมูลไม่ยอมรับพอร์ตนั้น หาก 18015 มีงานอื่น ให้รอ parent ประสาน handoff ของ runtime ก่อนเริ่มชุดทดสอบ

