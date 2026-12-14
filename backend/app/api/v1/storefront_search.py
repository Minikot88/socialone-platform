"""Public storefront search with bounded retention for the requested rank window."""
from collections.abc import Iterable, Iterator, Mapping
from heapq import nsmallest
from operator import itemgetter
from typing import Annotated, Any, Literal
from urllib.parse import quote

from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict
from sqlalchemy import text
from sqlalchemy.engine import Connection, RowMapping

from app.affiliate_categories import affiliate_category_label
from app.api.v1 import affiliate, content, shop, studio
from app.api.v1.market_access import marketplace
from app.api.v1.social_catalog import public_services
from app.search_knowledge import KNOWLEDGE
from app.site_policy import public_policy

router = APIRouter(prefix="/api/v1/market", tags=["Storefront search"])
SearchKind = Literal[
    "game", "package", "social", "product", "news", "skin", "event", "promotion", "help", "faq",
    "affiliate_gear", "affiliate_membership",
]
AFFILIATE_SEARCH_KINDS: dict[affiliate.OfferType, SearchKind] = {
    "gear": "affiliate_gear", "membership": "affiliate_membership",
}
DEFAULT_SIZE = 20
MAX_SIZE = 100
MAX_PAGE = 10_000
MAX_QUERY_LENGTH = 120
ROW_BATCH_SIZE = 128
MARKET_BY_KIND = {"game": "games", "package": "games", "social": "social",
                  "affiliate_gear": "gear", "affiliate_membership": "membership"}


class SearchRoute(BaseModel):
    model_config = ConfigDict(extra="forbid")
    path: str
    query: dict[str, str] | None = None
    hash: str | None = None


class SearchHit(BaseModel):
    model_config = ConfigDict(extra="forbid")
    kind: SearchKind
    name: str
    route: SearchRoute
    ref: str
    is_sample: Literal[True] | None = None


class SearchResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")
    items: list[SearchHit]
    page: int
    size: int
    total: int


def normalize_search_text(value: str) -> str:
    """Use stable Unicode normalization and caseless matching for every locale."""
    import unicodedata

    return unicodedata.normalize("NFKC", value).casefold()


def _ranked_matches(candidates: Iterable[dict], query: str) -> Iterator[tuple[tuple, dict]]:
    needle = normalize_search_text(query.strip())
    if not needle:
        return
    terms = needle.split()
    for candidate in candidates:
        search_text = normalize_search_text(candidate["search"])
        if needle not in search_text and not all(term in search_text for term in terms):
            continue
        exact = any(needle == normalize_search_text(value) for value in candidate["exact"] if value)
        name = normalize_search_text(candidate["name"])
        yield (not exact, not name.startswith(needle), name, candidate["kind"], candidate["ref"]), candidate


def rank_public_candidates(candidates: Iterable[dict], query: str) -> list[dict]:
    """Filter and rank public rows; exact fields first and stable ties thereafter."""
    return [item for _, item in sorted(_ranked_matches(candidates, query), key=itemgetter(0))]


def rank_public_page(candidates: Iterable[dict], query: str, page: int, size: int) -> tuple[list[dict], int]:
    """Keep only the prefix needed by this page, while counting every match."""
    total = 0

    def counted_matches():
        nonlocal total
        for match in _ranked_matches(candidates, query):
            total += 1
            yield match

    start = (page - 1) * size
    prefix = nsmallest(start + size, counted_matches(), key=itemgetter(0))
    return [item for _, item in prefix[start:]], total


def paginate_ranked(items: list[dict], page: int, size: int) -> tuple[list[dict], int]:
    total = len(items)
    start = (page - 1) * size
    return items[start:start + size], total


def _translations(db: Connection, locale: str) -> tuple[dict[tuple[str, str], dict], dict[tuple[str, str], dict]]:
    rows = db.execute(text("""SELECT entity,reference,locale,slug,title,description,body
        FROM localized_content WHERE entity IN ('game','product','article','guide','faq')
          AND locale IN (:locale,'th') AND state='PUBLISHED'"""), {"locale": locale}).mappings()
    current, thai = {}, {}
    for row in rows:
        target = current if row["locale"] == locale else thai
        target[(row["entity"], str(row["reference"]))] = dict(row)
    return current, thai


def _item(kind: SearchKind, name: str, fields: list[str], exact: list[str], route: dict,
          reference: str) -> dict:
    return {
        "kind": kind,
        "name": name,
        "route": route,
        "ref": str(reference),
        "search": " ".join(value for value in fields if value),
        "exact": [value for value in exact if value],
    }


def _detail_route(page: str, slug: str, has_reviewed_locale_slug: bool) -> dict[str, str | dict[str, str]]:
    route: dict[str, str | dict[str, str]] = {"path": f"/{page}/" + quote(slug, safe="-._~")}
    if not has_reviewed_locale_slug:
        route["query"] = {"source_ref": "1"}
    return route


def _article_candidate(row: RowMapping | Mapping[str, Any], current: dict[tuple[str, str], dict],
                       thai: dict[tuple[str, str], dict]) -> dict:
    reference = str(row["slug"])
    current_translation = current.get(("article", reference))
    thai_fallback = thai.get(("article", reference))
    translation = current_translation or thai_fallback
    localized_slug = current_translation["slug"] if current_translation else ""
    name = row["title"] if row["category"] == "skin" or not translation else translation["title"]
    category = row["category"]
    kind: SearchKind = category if category in {"skin", "event", "promotion", "help"} else "news"
    route_slug = localized_slug or reference
    current_title = current_translation["title"] if current_translation else ""
    thai_title = thai_fallback["title"] if thai_fallback else ""
    return _item(
        kind, name,
        [name, row["title"], row.get("summary", ""), row.get("region", ""), category,
         row["game"], route_slug, reference,
         current_title, current_translation["description"] if current_translation else "",
         localized_slug, thai_title, thai_fallback["description"] if thai_fallback else "",
         thai_fallback["slug"] if thai_fallback else ""],
        [name, localized_slug, reference, current_title, thai_title,
         thai_fallback["slug"] if thai_fallback else ""],
        _detail_route("news", route_slug, bool(localized_slug)), reference,
    )


def _guide_candidates(current: dict[tuple[str, str], dict], thai: dict[tuple[str, str], dict]) -> list[dict]:
    candidates = []
    for reference, guide in KNOWLEDGE.items():
        current_translation = current.get(("guide", reference))
        thai_fallback = thai.get(("guide", reference))
        displayed_translation = current_translation or thai_fallback
        name = displayed_translation["title"] if displayed_translation else guide["title"]
        route_slug = current_translation["slug"] if current_translation else reference
        candidates.append(_item(
            "help", name,
            [guide["title"], guide["summary"], reference,
             current_translation["title"] if current_translation else "",
             current_translation["description"] if current_translation else "",
             current_translation["slug"] if current_translation else "",
             thai_fallback["title"] if thai_fallback else "",
             thai_fallback["description"] if thai_fallback else "",
             thai_fallback["slug"] if thai_fallback else ""],
            [name, guide["title"], reference,
             current_translation["title"] if current_translation else "",
             current_translation["slug"] if current_translation else "",
             thai_fallback["title"] if thai_fallback else "",
             thai_fallback["slug"] if thai_fallback else ""],
            {"path": f"/guides/{quote(route_slug, safe='-._~')}"}, reference,
        ))
    return candidates


def _package_candidates(db: Connection, current: dict[tuple[str, str], dict], request: Request | None = None) -> Iterator[dict]:
    query = content.public_game_package_search_query(request)
    rows = db.execute(query.execution_options(yield_per=ROW_BATCH_SIZE)).mappings()
    for row in rows:
        game_reference = str(row["game_id"])
        package_reference = str(row["package_id"])
        translation = current.get(("game", game_reference))
        localized_slug = translation["slug"] if translation else ""
        game_slug = localized_slug or game_reference
        route = _detail_route("games", game_slug, bool(localized_slug))
        route["hash"] = "#package-" + package_reference
        name = f"{row['package_name']} · {row['game_name']}"
        yield _item(
            "package", name,
            [row["package_name"], row["game_name"], row["category"] or "", game_reference,
             package_reference, translation["title"] if translation else ""],
            [row["package_name"], package_reference], route, package_reference,
        )


def _social_candidate(row: Mapping[str, Any]) -> dict:
    reference = str(row["service_id"])
    return _item(
        "social", row["name"],
        [reference, row["name"], row["category"], row["platform"], row["description"]],
        [reference, row["name"]],
        {"path": "/services", "query": {"q": reference, "exact_id": "true"}}, reference,
    )


def _product_candidate(row: Mapping[str, Any], current: dict[tuple[str, str], dict],
                       thai: dict[tuple[str, str], dict]) -> dict:
    reference = str(row["id"])
    translation = current.get(("product", reference)) or thai.get(("product", reference))
    localized_slug = current.get(("product", reference), {}).get("slug", "")
    name = translation["title"] if translation else row["name"]
    route_slug = localized_slug or row["sku"]
    candidate = _item(
        "product", name,
        [name, row["name"], row["sku"], row["game"], row["platform"], row["category"],
         row["description"], row["region"], localized_slug],
        [name, row["sku"], localized_slug],
        _detail_route("shop", route_slug, bool(localized_slug)), row["sku"],
    )
    if row.get("is_sample") is True:
        candidate["is_sample"] = True
    return candidate


def _faq_candidates(faq: list[dict], current: dict[tuple[str, str], dict],
                    thai: dict[tuple[str, str], dict]) -> list[dict]:
    candidates = []
    for item in faq:
        reference = str(item["id"])
        current_translation = current.get(("faq", reference))
        thai_fallback = thai.get(("faq", reference))
        displayed_translation = current_translation or thai_fallback
        name = displayed_translation["title"] if displayed_translation else item["question"]
        candidates.append(_item(
            "faq", name,
            [item["question"], item["answer"],
             current_translation["title"] if current_translation else "",
             current_translation["body"] if current_translation else "",
             thai_fallback["title"] if thai_fallback else "",
             thai_fallback["body"] if thai_fallback else ""],
            [name, item["question"],
             current_translation["title"] if current_translation else "",
             thai_fallback["title"] if thai_fallback else ""],
            {"path": "/faq", "hash": "#faq-" + quote(reference, safe="-._~")}, reference,
        ))
    return candidates


def _affiliate_candidates(db: Connection, request: Request, locale: str) -> Iterator[dict]:
    for market, kind in AFFILIATE_SEARCH_KINDS.items():
        for offer in affiliate.public_offers_from_connection(db, request, market, limit=None):
            reference = str(offer["id"])
            name = offer["title"]
            category = offer["category"]
            fields = [name, reference, category, affiliate_category_label(category, locale),
                      offer["brand"], offer["merchant"], offer["description"],
                      offer["region"], *offer["platforms"], *offer["features"], offer["subscription_period"],
                      offer["renewal_terms"], offer["cancellation_info"]]
            for label, value in offer["specifications"].items():
                fields.extend((label, value))
            candidate = _item(
                kind, name, [value for value in fields if isinstance(value, str)],
                [name, reference], {"path": f"/offers/{market}", "query": {"offer": reference}}, reference,
            )
            if offer.get("is_sample") is True:
                candidate["is_sample"] = True
            yield candidate


def _public_candidates(db: Connection, locale: str, request: Request) -> Iterator[dict]:
    current, thai = _translations(db, locale)

    # This matches market/catalog eligibility without its 200-row cap or image/popularity projection.
    game_query = content.public_game_search_query(request)
    for row in db.execute(game_query.execution_options(yield_per=ROW_BATCH_SIZE)).mappings():
        reference = str(row["id"])
        translation = current.get(("game", reference)) or thai.get(("game", reference))
        localized_slug = current.get(("game", reference), {}).get("slug", "")
        route_slug = localized_slug or reference
        yield _item(
            "game", row["name"], [row["name"], translation["title"] if translation else "", row["category"] or "", reference, localized_slug],
            [row["name"], translation["title"] if translation else "", reference, localized_slug],
            _detail_route("games", route_slug, bool(localized_slug)), reference,
        )

    # Package hits use only the exact public game-detail eligibility predicate and safe display fields.
    yield from _package_candidates(db, current, request)

    # Reuse the exact ordinary public service projection, including review, restriction, and cost-floor checks.
    for row in public_services(db):
        yield _social_candidate(row)

    # Match ordinary customer detail eligibility while omitting the API's 200-row cap.
    product_query = shop.public_product_query(customer_visible_only=True).with_only_columns(
        shop.PRODUCT_TABLE.c.id, shop.PRODUCT_TABLE.c.sku, shop.PRODUCT_TABLE.c.name,
        shop.PRODUCT_TABLE.c.game, shop.PRODUCT_TABLE.c.platform, shop.PRODUCT_TABLE.c.category,
        shop.PRODUCT_TABLE.c.description, shop.PRODUCT_TABLE.c.region,
        shop.PRODUCT_TABLE.c.resale_record.in_(('SYNTHETIC', 'QA_SAMPLE_FIXTURE_V1')).label('is_sample'),
    ).order_by(shop.PRODUCT_TABLE.c.id.desc())
    for row in db.execute(product_query.execution_options(yield_per=ROW_BATCH_SIZE)).mappings():
        yield _product_candidate(row, current, thai)

    yield from _affiliate_candidates(db, request, locale)

    article_query = content.public_article_query().with_only_columns(
        content.ARTICLE_TABLE.c.slug, content.ARTICLE_TABLE.c.title, content.ARTICLE_TABLE.c.summary,
        content.ARTICLE_TABLE.c.category, content.ARTICLE_TABLE.c.game, content.ARTICLE_TABLE.c.region,
        content.ARTICLE_TABLE.c.publish_at,
    ).order_by(content.ARTICLE_TABLE.c.publish_at.desc(), content.ARTICLE_TABLE.c.slug)
    for row in db.execute(article_query.execution_options(yield_per=ROW_BATCH_SIZE)).mappings():
        yield _article_candidate(row, current, thai)
    for sample in content.sample_article_rows(db):
        # Generated examples have no persisted translation or locale alias.
        candidate = _article_candidate(sample, {}, {})
        candidate["is_sample"] = True
        yield candidate

    # Share the publication, rights and locale rules with the actual page route.
    studio_query = text(f"""SELECT slug,kind,title,summary,translations,data_source
            FROM studio_items WHERE {studio._public_clause()} ORDER BY id""")
    for raw in db.execute(studio_query.execution_options(yield_per=ROW_BATCH_SIZE)).mappings():
        entry = studio._localized(raw, locale)
        kind = entry['kind'] if entry['kind'] not in ('page', 'banner') else 'help'
        slug = entry['slug']
        candidate = _item(kind, entry['title'], [entry['title'], entry['summary'], slug],
                          [entry['title'], slug], {'path': '/pages/' + quote(slug, safe='-._~')}, 'studio:' + slug)
        if entry['data_source'] == 'SIMULATED':
            candidate['is_sample'] = True
        yield candidate

    # The translation query above includes PUBLISHED rows only, matching guide detail overlays.
    yield from _guide_candidates(current, thai)
    # Reuse the public FAQ rows and curated duplicate policy shared with render_snapshot.
    yield from _faq_candidates(content.public_storefront_faq(db), current, thai)


@router.get("/search", response_model=SearchResponse, response_model_exclude_none=True)
def storefront_search(
    request: Request,
    q: Annotated[str, Query(min_length=1, max_length=MAX_QUERY_LENGTH)],
    locale: Annotated[str, Query(min_length=2, max_length=10, pattern=r"^[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})*$")] = "th",
    page: Annotated[int, Query(ge=1, le=MAX_PAGE)] = 1,
    size: Annotated[int, Query(ge=1, le=MAX_SIZE)] = DEFAULT_SIZE,
):
    query = q.strip()
    if not query or len(query) > MAX_QUERY_LENGTH:
        raise HTTPException(422, "Search query must contain 1 to 120 characters")
    locale = locale.lower()
    with marketplace(request, public=True) as (db, _):
        if not db.scalar(text("SELECT 1 FROM locale_settings WHERE code=:locale"), {"locale": locale}):
            raise HTTPException(404, "Unsupported locale")
        candidates = _public_candidates(db, locale, request)
        flags = public_policy(db).get('markets', {})
        if flags:
            candidates = (item for item in candidates if flags.get(MARKET_BY_KIND.get(item['kind']), True))
        page_items, total = rank_public_page(candidates, query, page, size)
    public_items = [{key: value for key, value in item.items() if key in {"kind", "name", "route", "ref", "is_sample"}}
                    for item in page_items]
    return {"items": public_items, "page": page, "size": size, "total": total}
