"""Check the offline search labels against the Affiliate Marketplace sources."""

import json
import re
from pathlib import Path

import pytest

from app.affiliate_categories import _ALIASES, _LABELS, affiliate_category_label

FRONTEND = Path(__file__).resolve().parents[2] / "frontend"
LOCALES = FRONTEND / "i18n" / "locales"
MARKETPLACE = FRONTEND / "app/features/gaming-gear/pages/AffiliateMarketplace.vue"
LOCALE_CODES = [
    entry["code"]
    for entry in json.loads((LOCALES / "manifest.json").read_text(encoding="utf-8"))
]


@pytest.fixture(scope="module")
def marketplace_categories():
    source = MARKETPLACE.read_text(encoding="utf-8")
    known = re.search(r"const known\s*=\s*\[([^\]]+)\]", source)
    aliases = re.search(r"const aliases:[^=]+?=\s*\{([^}]+)\}", source)
    assert known and aliases, "Update parity check for the storefront category syntax"
    keys = set(re.findall(r"'([a-z0-9_]+)'", known.group(1)))
    alias_map = dict(re.findall(r"([a-z0-9_]+):\s*'([a-z0-9_]+)'", aliases.group(1)))
    assert keys and alias_map.keys().isdisjoint(keys)
    assert set(alias_map.values()) <= keys
    return keys, alias_map


def test_category_locale_coverage():
    assert set(_LABELS) == set(LOCALE_CODES)


def test_category_alias_coverage(marketplace_categories):
    _, aliases = marketplace_categories
    assert _ALIASES == aliases


@pytest.mark.parametrize("locale", LOCALE_CODES)
def test_categories_and_aliases_match_marketplace_pack(locale, marketplace_categories):
    keys, aliases = marketplace_categories
    pack = LOCALES / locale / "affiliateMarketplace.json"
    categories = json.loads(pack.read_text(encoding="utf-8"))["categories"]

    assert set(categories) == keys
    assert _LABELS[locale] == categories
    for key, label in categories.items():
        assert affiliate_category_label(key, locale) == label
    for alias, key in aliases.items():
        assert affiliate_category_label(alias, locale) == categories[key]


@pytest.mark.parametrize(
    ("category", "locale", "expected"),
    [
        ("＿ＧＡＭＩＮＧ／ＭＯＵＳＥ!!", "AR", "فأرة ألعاب"),
        (" Gear—Keyboard ", "ZH-HANT", "電競鍵盤"),
        ("\tClOuD + Gaming\n", "ja", "クラウドゲーム"),
        ("GAMING MOUSE", "unsupported", "เมาส์เกมมิ่ง"),
        (" New—Category! ", "ko", " New—Category! "),
        ("施工設備", "zh-hans", "施工設備"),
        ("\n—\t", "en", "\n—\t"),
        ("", "en", ""),
    ],
)
def test_normalization_and_fallback(category, locale, expected):
    assert affiliate_category_label(category, locale) == expected
