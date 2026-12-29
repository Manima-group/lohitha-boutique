"""Everything that is saved: the draft, the published version, history, login. One SQLite file."""
import hashlib
import hmac
import json
import os
import secrets
import shutil
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path

from .schema import clean

ROOT = Path(__file__).parent.parent
DATA = Path(os.environ.get("DATA_DIR", ROOT / "data"))
MEDIA = DATA / "media"
SESSION_SECONDS = 7 * 24 * 3600
KEEP_HISTORY = 30


@contextmanager
def db():
    con = sqlite3.connect(DATA / "cms.db", timeout=10)
    con.row_factory = sqlite3.Row
    try:
        with con:
            yield con
    finally:
        con.close()


def _hash(password, salt=None):
    salt = salt or secrets.token_bytes(16)
    return salt.hex() + ":" + hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1).hex()


def setup():
    """Create the data folder on first start. Returns a new password if one had to be made."""
    MEDIA.mkdir(parents=True, exist_ok=True)
    for p in (ROOT / "seed/media").glob("*.webp"):
        if not (MEDIA / p.name).exists():
            shutil.copy(p, MEDIA / p.name)
    with db() as c:
        c.executescript("""
            CREATE TABLE IF NOT EXISTS doc (id INTEGER PRIMARY KEY CHECK (id = 1), draft TEXT, rev INTEGER, published TEXT, published_at REAL);
            CREATE TABLE IF NOT EXISTS history (id INTEGER PRIMARY KEY AUTOINCREMENT, content TEXT, at REAL);
            CREATE TABLE IF NOT EXISTS login (id INTEGER PRIMARY KEY CHECK (id = 1), password TEXT);
            CREATE TABLE IF NOT EXISTS session (token TEXT PRIMARY KEY, expires REAL);
        """)
        if not c.execute("SELECT 1 FROM doc").fetchone():
            seed = json.dumps(clean(json.loads((ROOT / "seed/content.json").read_text("utf-8")))[0], ensure_ascii=False)
            now = time.time()
            c.execute("INSERT INTO doc VALUES (1, ?, 1, ?, ?)", (seed, seed, now))
            c.execute("INSERT INTO history (content, at) VALUES (?, ?)", (seed, now))
        if not c.execute("SELECT 1 FROM login").fetchone():
            given = os.environ.get("ADMIN_PASSWORD")
            password = given or secrets.token_urlsafe(9)
            c.execute("INSERT INTO login VALUES (1, ?)", (_hash(password),))
            return None if given else password


def _matches(c, password):
    saved = c.execute("SELECT password FROM login").fetchone()[0]
    return hmac.compare_digest(saved, _hash(password, bytes.fromhex(saved.split(":")[0])))


def sign_in(password):
    with db() as c:
        if not _matches(c, password):
            return None
        token = secrets.token_urlsafe(32)
        c.execute("DELETE FROM session WHERE expires < ?", (time.time(),))
        c.execute("INSERT INTO session VALUES (?, ?)", (hashlib.sha256(token.encode()).hexdigest(), time.time() + SESSION_SECONDS))
        return token


def signed_in(token):
    if not token:
        return False
    with db() as c:
        return bool(c.execute("SELECT 1 FROM session WHERE token = ? AND expires > ?", (hashlib.sha256(token.encode()).hexdigest(), time.time())).fetchone())


def sign_out(token):
    with db() as c:
        c.execute("DELETE FROM session WHERE token = ?", (hashlib.sha256((token or "").encode()).hexdigest(),))


def change_password(old, new):
    with db() as c:
        if not _matches(c, old):
            return False
        c.execute("UPDATE login SET password = ?", (_hash(new),))
        c.execute("DELETE FROM session")
        return True


def published():
    with db() as c:
        return json.loads(c.execute("SELECT published FROM doc").fetchone()[0])


def state():
    with db() as c:
        d = c.execute("SELECT * FROM doc").fetchone()
    return {"content": json.loads(d["draft"]), "rev": d["rev"], "changed": d["draft"] != d["published"], "published_at": d["published_at"]}


def save_draft(content, rev):
    """Save only if nobody else saved in between. Returns the new revision, or None."""
    text = json.dumps(content, ensure_ascii=False)
    with db() as c:
        done = c.execute("UPDATE doc SET draft = ?, rev = rev + 1 WHERE rev = ?", (text, rev)).rowcount
    return rev + 1 if done else None


def publish(rev):
    with db() as c:
        now = time.time()
        if not c.execute("UPDATE doc SET published = draft, published_at = ? WHERE rev = ?", (now, rev)).rowcount:
            return False
        c.execute("INSERT INTO history (content, at) SELECT published, ? FROM doc", (now,))
        c.execute("DELETE FROM history WHERE id NOT IN (SELECT id FROM history ORDER BY id DESC LIMIT ?)", (KEEP_HISTORY,))
        return True


def history():
    with db() as c:
        return [dict(r) for r in c.execute("SELECT id, at FROM history ORDER BY id DESC")]


def restore(hid):
    with db() as c:
        return bool(c.execute("UPDATE doc SET draft = (SELECT content FROM history WHERE id = ?), rev = rev + 1 WHERE EXISTS (SELECT 1 FROM history WHERE id = ?)", (hid, hid)).rowcount)


def discard():
    with db() as c:
        c.execute("UPDATE doc SET draft = published, rev = rev + 1")
