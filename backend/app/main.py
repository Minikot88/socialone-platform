"""SocialOne V4 candidate. The legacy executable has its own SQLite runtime."""
import logging
import os
import re
from contextlib import asynccontextmanager
from pathlib import Path
from time import monotonic
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse, Response
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from starlette.datastructures import Headers
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.middleware.gzip import GZipMiddleware
from starlette.staticfiles import StaticFiles
from starlette.types import Scope

from app.api.v1.admin_center import router as admin_center_router
from app.api.v1.affiliate import router as affiliate_router
from app.api.v1.affiliate_collection import router as affiliate_collection_router
from app.api.v1.affiliate_sources import router as affiliate_sources_router
from app.api.v1.analytics import router as analytics_router
from app.api.v1.assets import media_router as media_router
from app.api.v1.assets import router as assets_router
from app.api.v1.business_settings import router as business_settings_router
from app.api.v1.care import router as care_router
from app.api.v1.commerce import router as commerce_router
from app.api.v1.compatibility import MAIN_HTTP_PORT
from app.api.v1.content import router as content_router
from app.api.v1.contracts import ErrorResponse, Health
from app.api.v1.customer import router as customer_router
from app.api.v1.customer_security import router as customer_security_router
from app.api.v1.data_sources import router as data_sources_router
from app.api.v1.deposits import WEBHOOK
from app.api.v1.deposits import router as deposits_router
from app.api.v1.domain_routes import router as domain_router
from app.api.v1.finance import router as finance_router
from app.api.v1.game_accounts import router as game_accounts_router
from app.api.v1.game_quote import router as game_quote_router
from app.api.v1.international import router as international_router
from app.api.v1.merchandising import router as merchandising_router
from app.api.v1.provider_operations import router as provider_operations_router
from app.api.v1.providers import router as providers_router
from app.api.v1.shop import router as shop_router
from app.api.v1.social_catalog import router as social_catalog_router
from app.api.v1.storefront_search import router as storefront_search_router
from app.api.v1.studio import router as studio_router
from app.api.v1.website import router as website_router
from app.database.connection import RUNTIME_REVISIONS, build_engine
from app.local_sitemap import router as sitemap_router
from app.publication import fixture_mode
from app.search_knowledge import KNOWLEDGE_PAGES
from app.site_policy import public_guard

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / "frontend" / "dist"
LOGGER = logging.getLogger("socialone")
LEGACY_STATIC = {"": "index.html", "app.js": "app.js", "games.js": "games.js", "portal.js": "portal.js", "style.css": "style.css"}
FRONTEND_IMAGE_PRELOADS = {
    "": (
        ("controller-banner", "webp", "(max-width: 767px)"),
        ("hero-controller", "jpg", "(min-width: 768px)"),
    ),
    "games": (("market-games", "webp", ""),),
    "game-accounts": (("market-games", "webp", ""),),
    "services": (("market-social", "webp", ""),),
}


@asynccontextmanager
async def lifespan(application: FastAPI):
    os.environ["SOCIALONE_PASSWORD_SCHEME"] = "argon2id"
    os.environ["SOCIALONE_V4_HTTPX"] = "1"
    engine = build_engine()
    application.state.engine = engine
    try:
        yield
    finally:
        engine.dispose()


app = FastAPI(title="SocialOne Local V4", version="0.4.0", docs_url=None, redoc_url=None, lifespan=lifespan,
              responses={status: {'model': ErrorResponse} for status in (400,401,403,404,405,409,422,429,500,502,503)})


@app.middleware("http")
async def local_only(request: Request, call_next):
    started = monotonic()
    allowed_port = int(os.environ.get("SOCIALONE_HTTP_PORT", MAIN_HTTP_PORT))
    host = request.headers.get("host", "")
    allowed = {f"localhost:{allowed_port}", f"127.0.0.1:{allowed_port}"}
    if host not in allowed:
        return JSONResponse({"error": "Local host only"}, 403)
    signed_webhook = request.method == "POST" and request.url.path == WEBHOOK
    if not signed_webhook and request.method not in {"GET", "HEAD"} and request.headers.get("origin") != f"http://{host}":
        return JSONResponse({"error": "อนุญาตเฉพาะหน้าเว็บ Local ที่กำหนด"}, 403)
    request.state.http_port = allowed_port
    request_id = uuid4().hex
    try:
        gate = await run_in_threadpool(public_guard, request) if request.url.path.startswith('/api/') else None
    except SQLAlchemyError as exc:
        request.state.error_class = type(exc).__name__
        gate = (503, 'ไม่สามารถตรวจการตั้งค่าตลาด')
    response = JSONResponse({'error': gate[1]}, gate[0]) if gate else await call_next(request)
    response.headers.update({
        "X-Request-ID": request_id,
        "X-Robots-Tag": "noindex, nofollow, noarchive",
        "X-SocialOne-Fixtures": '1' if fixture_mode() else '0',
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": (
            "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: "
            "https://24term.in.th https://cdn.24term.in.th https://api.omise.co "
            "https://cmsassets.rgpub.io https://images.blz-contentstack.com https://bnetcmsus-a.akamaihd.net; connect-src 'self'; "
            "frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
        ),
    })
    LOGGER.info(
        "request id=%s method=%s status=%s ms=%d error_class=%s",
        request_id, request.method, response.status_code, (monotonic() - started) * 1000,
        getattr(request.state, "error_class", "-"),
    )
    return response


@app.exception_handler(StarletteHTTPException)
async def http_error(_request: Request, error: StarletteHTTPException):
    return JSONResponse({"error": error.detail}, error.status_code, headers=error.headers)


@app.exception_handler(RequestValidationError)
async def validation_error(_request: Request, _error: RequestValidationError):
    return JSONResponse({"error": "ข้อมูลคำขอไม่ถูกต้อง"}, 422)


@app.get("/api/v1/health", response_model=Health)
def health() -> Health:
    return Health(fixtures=fixture_mode())


@app.get("/api/v1/health/database", response_model=Health)
def database_health(request: Request) -> Health:
    """Check PostgreSQL availability without exposing credentials or query details."""
    try:
        with request.app.state.engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError:
        raise HTTPException(503, "PostgreSQL ยังไม่พร้อม") from None
    return Health(fixtures=fixture_mode())


@app.get("/api/v1/ready", response_model=Health)
def readiness(request: Request) -> Health:
    try:
        with request.app.state.engine.connect() as connection:
            revision = connection.scalar(text("SELECT version_num FROM alembic_version"))
            imported = connection.scalar(text("SELECT count(*) FROM sqlite_imports"))
    except SQLAlchemyError:
        raise HTTPException(503, "PostgreSQL ยังไม่พร้อม") from None
    if revision not in RUNTIME_REVISIONS or imported != 1:
        raise HTTPException(503, "ยังไม่พร้อมใช้งานหลัง Migration")
    return Health(fixtures=fixture_mode())


app.include_router(sitemap_router)
app.include_router(shop_router)
app.include_router(content_router)
app.include_router(storefront_search_router)
app.include_router(commerce_router)
app.include_router(finance_router)
app.include_router(providers_router)
app.include_router(provider_operations_router)
app.include_router(social_catalog_router)
app.include_router(game_accounts_router)
app.include_router(game_quote_router)
app.include_router(care_router)
app.include_router(assets_router)
app.include_router(media_router)
app.include_router(affiliate_sources_router)
app.include_router(affiliate_collection_router)
app.include_router(affiliate_router)
app.include_router(international_router)
app.include_router(admin_center_router)
app.include_router(analytics_router)
app.include_router(data_sources_router)
app.include_router(merchandising_router)
app.include_router(studio_router)
app.include_router(business_settings_router)
app.include_router(website_router)
app.include_router(customer_router)
app.include_router(customer_security_router)
app.include_router(deposits_router)
app.include_router(domain_router)


class FrontendAssets(StaticFiles):
    """Serve WebP consistently and compress only public text bundles."""

    def file_response(
        self, full_path: str | os.PathLike[str], stat_result: os.stat_result, scope: Scope, status_code: int = 200,
    ) -> Response:
        response = super().file_response(full_path, stat_result, scope, status_code)
        if isinstance(response, FileResponse) and Path(full_path).suffix.lower() == '.webp':
            response.headers['Content-Type'] = 'image/webp'
        return response

    async def __call__(self, scope, receive, send):
        headers = Headers(scope=scope)
        encodings = headers.get('accept-encoding', '').split(',')
        if (scope['method'] == 'GET' and scope['path'].endswith(('.js', '.css', '.svg'))
                and 'range' not in headers and any(item.strip() == 'gzip' for item in encodings)):
            await GZipMiddleware(super().__call__, minimum_size=1024, compresslevel=5)(scope, receive, send)
        else:
            await super().__call__(scope, receive, send)


app.mount("/v4/assets", FrontendAssets(directory=DIST / "assets", check_dir=False), name="vue-assets")

PWA_PUBLIC_FILES = {
    "/v4/manifest.webmanifest": ("manifest.webmanifest", "application/manifest+json"),
    "/v4/sw.js": ("sw.js", "text/javascript"),
    "/v4/offline.html": ("offline.html", "text/html"),
    "/v4/icons/icon-192.png": ("icons/icon-192.png", "image/png"),
    "/v4/icons/icon-512.png": ("icons/icon-512.png", "image/png"),
    "/v4/icons/icon-maskable-512.png": ("icons/icon-maskable-512.png", "image/png"),
    "/v4/icons/apple-touch-icon.png": ("icons/apple-touch-icon.png", "image/png"),
}


@app.api_route("/v4/manifest.webmanifest", methods=["GET", "HEAD"], include_in_schema=False)
@app.api_route("/v4/sw.js", methods=["GET", "HEAD"], include_in_schema=False)
@app.api_route("/v4/offline.html", methods=["GET", "HEAD"], include_in_schema=False)
@app.api_route("/v4/icons/icon-192.png", methods=["GET", "HEAD"], include_in_schema=False)
@app.api_route("/v4/icons/icon-512.png", methods=["GET", "HEAD"], include_in_schema=False)
@app.api_route("/v4/icons/icon-maskable-512.png", methods=["GET", "HEAD"], include_in_schema=False)
@app.api_route("/v4/icons/apple-touch-icon.png", methods=["GET", "HEAD"], include_in_schema=False)
def pwa_public_file(request: Request):
    """Serve the fixed, public PWA shell resources without exposing dist paths."""
    from starlette.responses import FileResponse

    resource = PWA_PUBLIC_FILES.get(request.url.path)
    if resource is None:
        raise HTTPException(404, "ไม่พบไฟล์")
    relative, media_type = resource
    root = DIST.resolve()
    path = DIST / relative
    try:
        resolved = path.resolve(strict=True)
        resolved.relative_to(root)
    except (OSError, ValueError):
        raise HTTPException(404, "ไม่พบไฟล์") from None
    if (not resolved.is_file() or path.is_symlink()
            or any((DIST / part).is_symlink() for part in Path(relative).parts[:-1])):
        raise HTTPException(404, "ไม่พบไฟล์")
    headers = {"Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff"}
    if relative == "sw.js":
        headers["Service-Worker-Allowed"] = "/v4/"
    return FileResponse(resolved, media_type=media_type, headers=headers)


def _game_preloads(index: Path) -> list[str]:
    """Use only local, hashed assets named by the current client build."""
    try:
        with index.open(encoding="utf8") as source:
            hint = re.search(r'<meta name="socialone-game-preloads" content="([^"]{1,1400})">', source.read(16384))
    except (OSError, UnicodeError):
        return []
    if not hint:
        return []
    files = list(dict.fromkeys(hint[1].split()))
    if len(files) > 16:
        return []
    links = []
    for name in files:
        if not re.fullmatch(r'assets/[\w-]+-[\w-]{8}\.(js|css)', name, re.ASCII):
            return []
        path = index.parent / name
        if path.is_symlink() or not path.is_file() or path.parent.is_symlink():
            return []
        rel = "modulepreload" if name.endswith(".js") else "preload; as=style"
        links.append(f'</v4/{name}>; rel={rel}; crossorigin')
    return links


@app.get("/v4/{path:path}", include_in_schema=False)
def vue_frontend(request: Request, path: str):
    parts = path.split('/')
    with request.app.state.engine.connect() as connection:
        is_locale = connection.scalar(text('SELECT 1 FROM locale_settings WHERE code=:code'), {'code': parts[0]})
    if is_locale:
        path = '/'.join(parts[1:]).strip('/')
    view = path
    if re.fullmatch(r'(news|shop|guides|games)/[^/]+|pages/[a-z0-9]+(?:-[a-z0-9]+)*', path):
        path = path.split('/')[0]
    if path not in {
        "", "events", "account", "profile", "settings", "security", "sessions", "change-password",
        "dashboard", "deposit", "cart", "payments", "refunds", "membership", "wishlist",
        "followed-games", "support", "recovery", "register", "services", "wallet", "games",
        "game-history", "game-accounts", "offers/gear", "offers/membership",
        "orders", "admin", "admin/affiliate", "login", "shop", "purchases", "news", "pages", "skins",
        "notifications", "admin-market", "history", "promotions", "service-simulation",
        *KNOWLEDGE_PAGES, "about", "contact", "policies", "policies/terms", "policies/privacy",
        "policies/cookies", "policies/refunds", "policies/warranty", "policies/payments",
        "policies/game-code-delivery",
    } and not re.fullmatch(r'history/(social|game|shop)/[0-9]+', path):
        # Browser navigations need the localized Vue 404, while API-like and
        # asset requests retain the machine-readable error response.
        if 'text/html' in request.headers.get('accept', '').lower() and (DIST / "index.html").is_file():
            return FileResponse(DIST / "index.html", status_code=404)
        raise HTTPException(404, "ไม่พบหน้า")
    if not (DIST / "index.html").is_file():
        raise HTTPException(503, "กรุณา build Vue frontend")
    response = FileResponse(DIST / "index.html")
    links = []
    hash_pattern = r'[\w-]{8}' if view else r'[\w-]+'
    for stem, extension, media in FRONTEND_IMAGE_PRELOADS.get(view, ()):
        covers = list((DIST / 'assets').glob(f'socialone-{stem}-*.{extension}'))
        pattern = rf'socialone-{stem}-{hash_pattern}\.{extension}'
        if (len(covers) == 1 and re.fullmatch(pattern, covers[0].name, re.ASCII)
                and covers[0].is_file() and not covers[0].is_symlink()):
            hint = f'</v4/assets/{covers[0].name}>; rel=preload; as=image; fetchpriority=high'
            links.append(f'{hint}; media="{media}"' if media else hint)
    if view == 'games':
        links.extend(_game_preloads(DIST / 'index.html'))
    if links:
        response.headers['Link'] = ', '.join(links)
    return response


@app.get("/legacy/", include_in_schema=False)
@app.get("/{filename:str}", include_in_schema=False)
def legacy_frontend(request: Request, filename: str = ""):
    if request.state.http_port == MAIN_HTTP_PORT:
        if not filename:
            return local_frontend_root(request)
        raise HTTPException(404, "ไม่พบหน้า")
    if filename not in LEGACY_STATIC:
        raise HTTPException(404, "ไม่พบหน้า")
    return FileResponse(ROOT / "web" / LEGACY_STATIC[filename])


@app.get("/", include_in_schema=False)
def local_frontend_root(request: Request):
    query = request.url.query
    # Let the unprefixed storefront choose a saved preference or the published default.
    target = "/v4/" + (f"?{query}" if query else "")
    return RedirectResponse(target, status_code=302)
