"""Lohitha Boutique CMS: the public website at / and the editor at /admin."""
import io
import re
import secrets
import time
from collections import deque
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, File, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from jinja2 import Environment, FileSystemLoader, select_autoescape
from PIL import Image, ImageOps, UnidentifiedImageError
from pydantic import BaseModel, Field

from . import store
from .letters import heading
from .schema import SCHEMA, clean, whatsapp, youtube_id

HERE = Path(__file__).parent
COOKIE = "lohitha_admin"
MAX_UPLOAD = 15 * 1024 * 1024
Image.MAX_IMAGE_PIXELS = 60_000_000

env = Environment(loader=FileSystemLoader(HERE / "templates"), autoescape=select_autoescape(["html"]))
env.globals.update(
    heading=heading,
    paragraphs=lambda t: [p.strip() for p in re.split(r"\n\s*\n", t) if p.strip()],
    thumb=lambda url: f"https://i.ytimg.com/vi/{youtube_id(url)}/hqdefault.jpg",
    handle=lambda url: "@" + url.rstrip("/").split("/")[-1].split("?")[0].lstrip("@"),
)


def render(content, preview=False):
    phone = whatsapp(content["site"]["phone"])
    site_data = {"name": content["site"]["name"], "phone": phone, "map": content["visit"]["map"],
                 "gallery": [g for g in content["gallery"]["items"] if g["visible"] and g["image"]]}
    version = int(max((HERE / "static/site.js").stat().st_mtime, (HERE / "templates/site.css").stat().st_mtime))
    return env.get_template("site.html").render(c=content, phone=phone, site_data=site_data, preview=preview, version=version,
                                                css=(HERE / "templates/site.css").read_text("utf-8"))


@asynccontextmanager
async def lifespan(_):
    password = store.setup()
    if password:
        print(f"\n  First start. Your admin password is:  {password}\n  Sign in at /admin and change it under Password.\n", flush=True)
    yield


app = FastAPI(title="Lohitha Boutique CMS", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def headers(request, call_next):
    r = await call_next(request)
    r.headers["X-Content-Type-Options"] = "nosniff"
    r.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    r.headers["Content-Security-Policy"] = "frame-ancestors 'self'; object-src 'none'; base-uri 'self'"
    if request.url.path.startswith(("/admin", "/api")):
        r.headers["Cache-Control"] = "no-store"
        r.headers["X-Robots-Tag"] = "noindex"
    return r


def admin(request: Request):
    if not store.signed_in(request.cookies.get(COOKIE)):
        raise HTTPException(401, "Please sign in again.")
    # Browsers do not let other websites add this header, so they cannot act for a signed-in owner
    if request.method != "GET" and request.headers.get("x-cms") != "1":
        raise HTTPException(403, "This request did not come from the editor.")


# ---- public website
@app.get("/", response_class=HTMLResponse)
def home():
    return HTMLResponse(render(store.published()), headers={"Cache-Control": "no-cache"})


@app.get("/media/{name}")
def media(name: str):
    path = store.MEDIA / name
    if not re.fullmatch(r"[A-Za-z0-9_-]+\.webp", name) or not path.is_file():
        raise HTTPException(404)
    return FileResponse(path, media_type="image/webp", headers={"Cache-Control": "public, max-age=604800"})


app.mount("/static", StaticFiles(directory=HERE / "static"))


# ---- editor
@app.get("/admin")
def admin_page():
    return FileResponse(HERE / "static/admin.html")


@app.get("/admin/preview", response_class=HTMLResponse, dependencies=[Depends(admin)])
def preview():
    return HTMLResponse(render(store.state()["content"], preview=True))


class Login(BaseModel):
    password: str = Field(max_length=200)


class Passwords(BaseModel):
    old: str = Field(max_length=200)
    new: str = Field(min_length=10, max_length=200)


class Draft(BaseModel):
    content: dict
    rev: int


class Rev(BaseModel):
    rev: int


failures = deque(maxlen=50)


def check_attempts():
    while failures and failures[0] < time.time() - 600:
        failures.popleft()
    if len(failures) >= 8:
        raise HTTPException(429, "Too many wrong passwords. Wait 10 minutes and try again.")


@app.post("/api/login")
def login(body: Login, request: Request, response: Response):
    check_attempts()
    token = store.sign_in(body.password)
    if not token:
        failures.append(time.time())
        raise HTTPException(401, "That password is not right.")
    failures.clear()
    https = request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"
    response.set_cookie(COOKIE, token, max_age=store.SESSION_SECONDS, httponly=True, samesite="strict", secure=https)
    return {"ok": True}


@app.post("/api/logout", dependencies=[Depends(admin)])
def logout(request: Request, response: Response):
    store.sign_out(request.cookies.get(COOKIE))
    response.delete_cookie(COOKIE)
    return {"ok": True}


@app.post("/api/password", dependencies=[Depends(admin)])
def password(body: Passwords, response: Response):
    check_attempts()
    if not store.change_password(body.old, body.new):
        failures.append(time.time())
        raise HTTPException(400, "Your current password is not right.")
    response.delete_cookie(COOKIE)
    return {"ok": True}


def problems(content):
    return clean(content)[1]


@app.get("/api/content", dependencies=[Depends(admin)])
def content():
    s = store.state()
    return {**s, "schema": SCHEMA, "problems": problems(s["content"])}


@app.put("/api/draft", dependencies=[Depends(admin)])
def draft(body: Draft):
    safe, wrong = clean(body.content)
    rev = store.save_draft(safe, body.rev)
    if rev is None:
        raise HTTPException(409, "This page was changed in another window. Reload to get the newest version.")
    return {"rev": rev, "changed": store.state()["changed"], "problems": wrong}


@app.post("/api/publish", dependencies=[Depends(admin)])
def publish(body: Rev):
    wrong = problems(store.state()["content"])
    if wrong:
        raise HTTPException(422, "Fix this first. " + wrong[0])
    if not store.publish(body.rev):
        raise HTTPException(409, "This page was changed in another window. Reload to get the newest version.")
    return {"published_at": store.state()["published_at"]}


@app.get("/api/history", dependencies=[Depends(admin)])
def history():
    return store.history()


@app.post("/api/history/{hid}/restore", dependencies=[Depends(admin)])
def restore(hid: int):
    if not store.restore(hid):
        raise HTTPException(404, "That version is no longer saved.")
    return {"ok": True}


@app.post("/api/discard", dependencies=[Depends(admin)])
def discard():
    store.discard()
    return {"ok": True}


@app.post("/api/media", dependencies=[Depends(admin)])
def upload(file: UploadFile = File()):
    raw = file.file.read(MAX_UPLOAD + 1)
    if len(raw) > MAX_UPLOAD:
        raise HTTPException(413, "That photo is larger than 15 MB. Choose a smaller one.")
    try:
        im = Image.open(io.BytesIO(raw), formats=["JPEG", "PNG", "WEBP"])
        im = ImageOps.exif_transpose(im)
        im.thumbnail((1600, 1600))
        im = im.convert("RGBA" if "transparency" in im.info or im.mode in ("RGBA", "LA") else "RGB")
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
        raise HTTPException(415, "That file could not be opened. Use a JPG, PNG or WebP photo.")
    name = secrets.token_hex(8) + ".webp"
    # Saving again as WebP also removes the location and other details phones store in photos
    im.save(store.MEDIA / name, "WEBP", quality=84, method=4)
    return {"url": f"/media/{name}"}


@app.get("/api/media", dependencies=[Depends(admin)])
def library():
    files = sorted(store.MEDIA.glob("*.webp"), key=lambda p: p.stat().st_mtime, reverse=True)
    return [f"/media/{p.name}" for p in files]
