import importlib
import io
import json

import pytest
from fastapi.testclient import TestClient
from PIL import Image

H = {"X-CMS": "1"}


@pytest.fixture
def site(tmp_path, monkeypatch):
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    monkeypatch.setenv("ADMIN_PASSWORD", "test-password-1")
    import cms.app as app
    import cms.store as store
    importlib.reload(store)
    importlib.reload(app)
    with TestClient(app.app) as c:
        yield c


@pytest.fixture
def owner(site):
    assert site.post("/api/login", json={"password": "test-password-1"}).status_code == 200
    return site


def edit(c, change):
    s = c.get("/api/content").json()
    change(s["content"])
    r = c.put("/api/draft", json={"content": s["content"], "rev": s["rev"]}, headers=H)
    assert r.status_code == 200, r.text
    return r.json()


def test_editor_needs_sign_in(site):
    for method, path in [("GET", "/admin/preview"), ("GET", "/api/content"), ("PUT", "/api/draft"), ("POST", "/api/publish"), ("POST", "/api/media"), ("GET", "/api/history"), ("POST", "/api/discard"), ("POST", "/api/history/1/restore"), ("POST", "/api/password")]:
        assert site.request(method, path, headers=H).status_code == 401, path


def test_other_sites_cannot_post(owner):
    assert owner.post("/api/discard").status_code == 403


def test_draft_is_private_until_published(owner):
    r = edit(owner, lambda c: c["hero"].update(title="New festive blouses"))
    assert "New festive blouses" not in owner.get("/").text
    assert "New festive blouses" in owner.get("/admin/preview").text
    assert owner.post("/api/publish", json={"rev": r["rev"]}, headers=H).status_code == 200
    assert "New festive blouses" in owner.get("/").text


def test_restore_and_discard(owner):
    r = edit(owner, lambda c: c["hero"].update(title="Second"))
    owner.post("/api/publish", json={"rev": r["rev"]}, headers=H)
    first = owner.get("/api/history").json()[-1]["id"]
    assert owner.post(f"/api/history/{first}/restore", headers=H).status_code == 200
    assert "Blouses worth turning" in owner.get("/admin/preview").text and "Second" in owner.get("/").text
    owner.post("/api/discard", headers=H)
    assert not owner.get("/api/content").json()["changed"]


def test_second_window_does_not_overwrite(owner):
    s = owner.get("/api/content").json()
    edit(owner, lambda c: c["hero"].update(title="One"))
    assert owner.put("/api/draft", json={"content": s["content"], "rev": s["rev"]}, headers=H).status_code == 409


def test_typed_code_is_shown_as_text(owner):
    bad = "</script><img src=x onerror=alert(1)>"

    def change(c):
        c["hero"]["title"] = c["founder"]["heading"] = c["gallery"]["items"][0]["title"] = bad
        c["site"]["youtube"] = "javascript:alert(1)"
        c["videos"]["items"][0]["url"] = "javascript://youtube.com/watch?v=abcdefghijk"
    r = edit(owner, change)
    page = owner.get("/admin/preview").text
    assert "<img src=x" not in page and "javascript:" not in page
    assert owner.post("/api/publish", json={"rev": r["rev"]}, headers=H).status_code == 422


def test_headings(owner):
    edit(owner, lambda c: (c["services"].update(heading="మా సేవలు"), c["steps"].update(heading="Order & relax")))
    page = owner.get("/admin/preview").text
    assert "<h2>మా సేవలు</h2>" in page and '<span class="vh1">Order &amp; relax</span>' in page


def test_photos(owner):
    b = io.BytesIO()
    Image.new("RGB", (3000, 2000), "red").save(b, "JPEG")
    url = owner.post("/api/media", files={"file": ("a.jpg", b.getvalue())}, headers=H).json()["url"]
    got = owner.get(url)
    assert Image.open(io.BytesIO(got.content)).size[0] == 1600
    assert owner.post("/api/media", files={"file": ("a.svg", b"<svg onload=alert(1)>")}, headers=H).status_code == 415
    assert owner.get("/media/..%2fcms.db").status_code == 404


def test_password(owner):
    assert owner.post("/api/password", json={"old": "wrong", "new": "another-pass-2"}, headers=H).status_code == 400
    assert owner.post("/api/password", json={"old": "test-password-1", "new": "another-pass-2"}, headers=H).status_code == 200
    assert owner.get("/api/content").status_code == 401
    assert owner.post("/api/login", json={"password": "another-pass-2"}).status_code == 200


def test_wrong_passwords_are_limited(site):
    codes = [site.post("/api/login", json={"password": "x"}).status_code for _ in range(10)]
    assert codes[0] == 401 and codes[-1] == 429


def test_seed_is_complete():
    from cms.schema import clean
    from cms.store import ROOT
    seed = json.loads((ROOT / "seed/content.json").read_text("utf-8"))
    assert clean(seed) == (seed, [])
