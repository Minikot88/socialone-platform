"""Illustrative game-account entries for the isolated classifieds rehearsal."""
from __future__ import annotations

from typing import NamedTuple


class _Example(NamedTuple):
    game: str
    price_baht: int
    rank: str
    level: int
    skin_count: int
    title: str
    description: str


# These IDs are independent of provider game IDs and PostgreSQL listing IDs.
# Keep them in a range JavaScript can safely round-trip through query strings.
_LISTING_ID_BASE = 9_000_000_000_000_000
_GAME_ID_BASE = _LISTING_ID_BASE + 1000
_GAMES = {
    "VALORANT": ("VALORANT", 1),
    "ROV": ("RoV", 2),
    "PUBGM": ("PUBG MOBILE", 3),
    "GENSHIN": ("Genshin Impact", 4),
    "FREEFIRE": ("Free Fire", 5),
    "MLBB": ("Mobile Legends: Bang Bang", 6),
}

# Append additions to preserve the detail links for existing examples.
_EXAMPLES = (
    _Example("VALORANT", 1450, "Diamond 1", 86, 14, "Diamond สาย Sentinel กับชุด Vandal โทนฟ้า",
             "เน้น Killjoy และ Cypher มีสกิน Vandal กับ Ghost สำหรับสลับตามแผนที่"),
    _Example("ROV", 950, "Conqueror", 30, 48, "โรมและซัพพอร์ตพร้อมสกิน Alice",
             "รวมฮีโร่โรมหลายแบบตั้งแต่แท็งก์เปิดไฟต์ถึงซัพพอร์ตคอยป้องกันแครี่"),
    _Example("PUBGM", 3200, "Ace Master", 72, 67, "Ace Master สายสควอดกับ M416 อัปเกรด",
             "จัดชุดเล่น Erangel และ Livik แยกกัน พร้อมชุดแต่งตัวและสกินยานพาหนะ"),
    _Example("GENSHIN", 2200, "AR 58", 58, 5, "ทีม Hydro สำหรับลง Spiral Abyss",
             "รายการจัดทีมรอบ Furina และ Neuvillette มีอาร์ติแฟกต์สำหรับสลับชุดตามด่าน"),
    _Example("FREEFIRE", 650, "Heroic", 52, 31, "Heroic สาย Clash Squad กับชุดสตรีท",
             "รวมสกินปืนระยะประชิดและชุดโทนเข้ม มีชุดสตรีทให้จัดลุคได้หลายแบบ"),
    _Example("MLBB", 1550, "Mythic", 30, 53, "Mythic สายเมจกลางกับสกิน Kagura",
             "เน้น Kagura, Lunox และ Xavier มีชุดตราแยกสำหรับเมจระเบิดดาเมจและสายซัพพอร์ต"),
    _Example("VALORANT", 2890, "Ascendant 2", 152, 32, "Ascendant เล่น Controller กับชุด Reaver",
             "เซ็ตควันสำหรับ Omen และ Clove ควบคู่สกิน Reaver และ Phantom โทนม่วง"),
    _Example("ROV", 1550, "Glorious Ruler", 30, 74, "Glorious Ruler สายออฟเลนกับ Florentino",
             "จัดรูนหลายชุดสำหรับออฟเลน มีสกิน Florentino, Airi และ Omen ให้เลือก"),
    _Example("PUBGM", 990, "Crown II", 47, 26, "Crown สายซุ่มยิงพร้อมสกิน Kar98k",
             "รวมชุดพรางและสกินสไนเปอร์ เหมาะกับสไตล์เล่นเนินสูงและคุมพื้นที่ปลายวง"),
    _Example("GENSHIN", 1150, "AR 55", 55, 3, "ออกสำรวจ Fontaine ด้วยทีม Hyperbloom",
             "โครงทีม Nahida กับ Kuki มีตัวละครสายสำรวจและเลเวลอาวุธสำหรับเริ่มฟาร์มโดเมน"),
    _Example("FREEFIRE", 390, "Diamond III", 36, 19, "Diamond เน้นเล่นคู่กับสกิน MP40",
             "มีชุดแต่งตัวสำหรับเล่นดูโอและตัวละครเร็ว เหมาะกับเกมระยะสั้นในโหมดจัดอันดับ"),
    _Example("MLBB", 780, "Legend II", 28, 30, "Legend สายโรมกับสกิน Tigreal",
             "มีรถถังและซัพพอร์ตหลายตัว จัดตราสำหรับเปิดไฟต์และรักษาเพื่อนร่วมทีมไว้แยกกัน"),
    _Example("VALORANT", 490, "Gold 2", 41, 6, "Gold สาย Duelist กับเซ็ต Battle Pass",
             "เน้น Raze และ Phoenix มีสกินจาก Battle Pass สำหรับ Spectre และ Bulldog"),
    _Example("ROV", 420, "Diamond II", 24, 16, "Diamond เริ่มเล่นเลนมังกรกับ Violet",
             "รวมแครี่รุ่นเริ่มต้น มีรูนสำหรับการยิงคริติคอลและสกิน Violet หลายโทน"),
    _Example("PUBGM", 1850, "Ace", 59, 42, "Ace สายขับรถใน Miramar พร้อมชุดลุยทะเลทราย",
             "ชุดสกินเน้นรถและปืนไรเฟิล มีเซ็ตตัวละครสำหรับเล่นแผนที่ทะเลทรายกับสควอด"),
    _Example("GENSHIN", 4900, "AR 60", 60, 12, "AR 60 รวมทีมธาตุลมและไฟ",
             "มีทีมสำหรับเก็บดอกไม้และแร่แยกจากทีมต่อสู้ พร้อมชุดแต่งตัวจาก Mondstadt และ Liyue"),
    _Example("FREEFIRE", 1450, "Master", 67, 58, "Master รวมชุด Evo และสกินปืนลูกซอง",
             "เน้นเล่นบุกใน Clash Squad มีชุด Evo สลับกับเซ็ตลุคลำลองและสกินปืนลูกซอง"),
    _Example("MLBB", 2600, "Mythical Honor", 30, 92, "Mythical Honor สายป่ากับสกิน Ling",
             "รวมฮีโร่ป่าทั้งสายล้วงและสายยืนไฟต์ มีสกิน Ling, Lancelot และ Fredrinn"),
    _Example("VALORANT", 950, "Platinum 3", 64, 10, "Platinum สาย Initiator ใช้ Sova กับ Fade",
             "ชุดอาวุธเน้น Phantom และ Sheriff มีสเปรย์และการ์ดผู้เล่นธีมแผนที่หลายแบบ"),
    _Example("ROV", 2650, "Supreme Conqueror", 30, 112, "Supreme Conqueror สายป่ากับ Nakroth",
             "มีฮีโร่ป่าสำหรับดันเลนและล้วงแนวหลัง พร้อมคอลเลกชันสกิน Nakroth และ Aoi"),
    _Example("PUBGM", 4800, "Ace Dominator", 84, 116, "Ace Dominator รวมสกินปืนและพาหนะ",
             "จัดลุคหลายเซ็ตตามแผนที่ มีสกินปืนยอดนิยมและยานพาหนะสำหรับโหมดคลาสสิก"),
    _Example("GENSHIN", 690, "AR 48", 48, 2, "ทีมสายสำรวจ Sumeru สำหรับคนชอบทำเควสต์",
             "เน้นตัวละครเดินทาง มีชุดอาร์ติแฟกต์เริ่มต้นและเส้นทางสำรวจป่ากับทะเลทราย"),
    _Example("FREEFIRE", 2350, "Grandmaster", 79, 86, "Grandmaster สายสปีดกับชุดแฟชั่นย้อนยุค",
             "จัดไอเทมสำหรับการเคลื่อนที่เร็วและสู้ระยะประชิด พร้อมชุดแต่งตัวสีสดหลายแบบ"),
    _Example("MLBB", 3900, "Mythical Glory", 30, 134, "Mythical Glory รวมฮีโร่ EXP และสกินเด่น",
             "มีสายยืนเลนและสายเปิดทีมไฟต์ครบ พร้อมตราไฟต์เตอร์และคอลเลกชันสกินหลายซีซัน"),
    _Example("VALORANT", 4100, "Immortal 1", 214, 48, "Immortal สายเฟล็กซ์กับคอลเลกชัน Prime",
             "มีสกินสำหรับ Vandal, Phantom และ Operator รวมถึงเซ็ตมีดที่สลับตามแผนที่ได้"),
    _Example("ROV", 580, "Veteran III", 28, 24, "Veteran สายเมจกลางกับ Krixi และ Liliana",
             "รวมรูนเมจและสกินตัวหลักสำหรับเล่นมิดเลน มีทั้งเมจคุมพื้นที่และเมจล้วง"),
    _Example("PUBGM", 540, "Diamond IV", 35, 13, "Diamond สายคลาสสิกกับชุดลาดตระเวน",
             "จัดชุดสำหรับลง Erangel กับเพื่อน มีสกินปืนพื้นฐานและเสื้อผ้าธีมลาดตระเวน"),
    _Example("GENSHIN", 1650, "AR 57", 57, 4, "ทีม Cryo กับชุดเสื้อผ้าจาก Inazuma",
             "จัดทีม Ayaka สำหรับมอนสเตอร์หลายเป้าหมาย มีอาวุธและอาร์ติแฟกต์สายคริติคอล"),
    _Example("FREEFIRE", 280, "Platinum II", 29, 9, "Platinum ชุดเหลืองดำกับสกิน UMP",
             "คอลเลกชันขนาดเล็กสำหรับจัดลุคแข่ง มีสกิน UMP และของตกแต่งหน้าล็อบบี้"),
    _Example("MLBB", 520, "Epic I", 24, 18, "Epic สายยิงไกลกับ Beatrix และ Clint",
             "ฮีโร่โกลด์เลนสำหรับทั้งเกมสั้นและเกมยาว มีตรามาร์กส์แมนที่จัดไว้สองแนว"),
)


def _listing(index: int, example: _Example) -> dict:
    game_name, game_id = _GAMES[example.game]
    return {
        "id": _LISTING_ID_BASE + index, "game_id": _GAME_ID_BASE + game_id,
        "game_code": example.game, "game_name": game_name, "title": example.title,
        "description": example.description, "price_minor": example.price_baht * 100,
        "currency": "THB", "rank": example.rank, "level": example.level, "skin_count": example.skin_count,
        "seller_contact_kind": None, "seller_contact_url": None, "image_url": None, "image_alt": None,
        "published_at": None, "is_sample": True,
    }


def _matches(item: dict, params: dict) -> bool:
    for field in ("game_id", "currency", "rank"):
        if params[field] is not None and params[field] != item[field]:
            return False
    for field in ("price_minor", "level", "skin_count"):
        minimum, maximum = params[f"min_{field}"], params[f"max_{field}"]
        if ((minimum is not None and item[field] < minimum)
                or (maximum is not None and item[field] > maximum)):
            return False
    query = (params["q"] or "").lower()
    return not query or any(query in item[field].lower() for field in (
        "title", "description", "rank", "game_name", "game_code",
    ))


def sample_listings(params: dict, *, page: int) -> dict:
    items = [_listing(index, example) for index, example in enumerate(_EXAMPLES, start=1)]
    matches = [item for item in items if _matches(item, params)]
    offset, limit = params["offset"], params["limit"]
    return {
        "items": matches[offset:offset + limit], "total": len(matches), "page": page, "page_size": limit,
        "available_currencies": ["THB"], "available_games": [
            {"id": _GAME_ID_BASE + index, "code": code, "name": name}
            for code, (name, index) in _GAMES.items()
        ],
    }


def sample_listing(listing_id: int) -> dict | None:
    index = listing_id - _LISTING_ID_BASE
    if 1 <= index <= len(_EXAMPLES):
        return _listing(index, _EXAMPLES[index - 1])
    return None
