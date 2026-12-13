"""Illustrative inventory, isolated from purchase, review and partner attribution."""
from datetime import UTC, datetime, timedelta

GEAR = (
    ("mouse", "เมาส์ไร้สาย", "เซ็นเซอร์", "26,000 DPI", "น้ำหนักเบา จับถนัดมือ", 1290),
    ("keyboard", "คีย์บอร์ดแมคคานิคอล", "เลย์เอาต์", "75%", "สลับสวิตช์ได้ รองรับการใช้งานหลายอุปกรณ์", 2390),
    ("headset", "หูฟังเกมมิ่ง", "ไดรเวอร์", "50 มม.", "ไมโครโฟนถอดได้ แผ่นรองหูระบายอากาศ", 1590),
    ("controller", "จอยไร้สาย", "การเชื่อมต่อ", "Bluetooth", "ปรับความไวของก้านควบคุมและปุ่มลัดได้", 1890),
    ("monitor", "จอเกมมิ่ง 27 นิ้ว", "ความถี่", "180 Hz", "ขาตั้งปรับระดับและหมุนจอได้", 6490),
    ("chair", "เก้าอี้รองรับสรีระ", "วัสดุ", "ผ้าตาข่าย", "ปรับความลึกเบาะและตำแหน่งที่วางแขนได้", 5390),
    ("streaming", "ไมโครโฟนตั้งโต๊ะ", "พอร์ต", "USB-C", "รับเสียงด้านหน้า มีปุ่มปิดเสียงในตัว", 2190),
    ("accessories", "แผ่นรองเมาส์ขนาดยาว", "ขนาด", "900 × 400 มม.", "ขอบเย็บและฐานยางกันลื่น", 590),
)
MEMBERSHIP = (
    ("gaming", "คลังเกมอินดี้", "เล่นเกมหลากหลายแนว พร้อมบันทึกความคืบหน้า", 159),
    ("console", "คลับผู้เล่นคอนโซล", "เล่นกับเพื่อนและสำรองไฟล์บันทึก", 219),
    ("cloud", "เล่นเกมบนคลาวด์", "เปิดเกมผ่านเบราว์เซอร์และซิงก์ข้ามอุปกรณ์", 299),
    ("community", "ชุมชนนักสร้างเกม", "เวิร์กช็อปและห้องพูดคุยสำหรับสายพัฒนาเกม", 99),
    ("productivity", "พื้นที่ทำงานออนไลน์", "จัดตารางทีมและแบ่งปันไฟล์โครงการ", 129),
    ("design", "สตูดิโอออกแบบ", "ออกแบบภาพหน้าปกและสร้างชุดสีประจำช่อง", 189),
    ("streaming", "เครื่องมือไลฟ์สตรีม", "จัดฉากถ่ายทอดสดและสร้างกรอบกล้อง", 199),
    ("video", "ห้องตัดต่อวิดีโอ", "ตัดคลิปเกมและสร้างคำบรรยายอัตโนมัติ", 249),
)


SAMPLE_ID_RANGES = {"gear": range(810000000, 810000024), "membership": range(820000000, 820000024)}


def sample_offers(market: str) -> list[dict]:
    if market not in {"gear", "membership"}:
        raise ValueError("Unsupported market")
    gear = market == "gear"
    rows = []
    for i, sample_id in enumerate(SAMPLE_ID_RANGES[market]):
        variant, n = divmod(i, 8)
        brand = ("Luma", "Oris", "Velune")[variant]
        period = (1, 3, 12)[variant]
        if gear:
            kind, name, spec, value, description, price = GEAR[n]
            color = ("ฟ้ามิดไนต์", "ขาวมุก", "ม่วงออโรรา")[variant]
            title = f"{name} {brand} {('Core', 'Air', 'Pro')[variant]} · {color}"
            specifications = {spec: value, "สี": color}
            price += variant * 200
        else:
            kind, name, description, price = MEMBERSHIP[n]
            title = f"{name} {brand} · {period} เดือน"
            specifications = {"จำนวนผู้ใช้": "1 คน", "ระยะเวลา": f"{period} เดือน"}
            price *= period
        rows.append(dict(
            id=sample_id, type=market, is_sample=True,
            title=title, category=f"{market}_{kind}", brand=brand, description=description,
            price_minor=price * 100, currency="THB", region="TH", specifications=specifications,
            availability=("available", "limited", "available", "unavailable", "available")[i % 5],
            platforms=(["PC", "Console"] if kind in ("controller", "monitor", "headset", "console") else
                       ["PC"] if gear else ["Web", "Mobile"]),
            features=[], provider_name=None, source_url=None, destination_url=None, source_name=None, image_url=None,
            merchant=("สตูดิโอสีคราม", "มุมเกมวันหยุด", "ห้องเล่นเกม")[variant],
            subscription_period=None if gear else f"{period} เดือน",
            renewal_terms=None if gear else "สิ้นสุดเมื่อครบระยะเวลา ไม่มีการต่ออายุอัตโนมัติ",
            cancellation_info=None if gear else "ยกเลิกได้ก่อนสิ้นรอบ ใช้งานต่อได้ถึงวันหมดอายุ",
            last_updated=(datetime(2026, 12, 12, tzinfo=UTC) - timedelta(days=i)).isoformat(),
        ))
    return rows
