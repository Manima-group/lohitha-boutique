# Lohitha Boutique website with an editor (CMS)

The same website as the demo on `main`, plus an editor at `/admin` where the owner can change text, photos and videos without code. Built by Manima with Python (FastAPI) and SQLite.

The demo on `main` is a separate, fixed page and is not affected by this branch.

## Run it

Python 3.10 or newer.

```bash
git clone -b cms https://github.com/Manima-group/lohitha-boutique.git lohitha-cms
cd lohitha-cms
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python run.py
```

- Website: http://localhost:8000
- Editor: http://localhost:8000/admin

The first start prints an admin password in the terminal. To choose your own, set it before the first start: `ADMIN_PASSWORD='your password' python run.py`. After that, change it under Password in the editor.

## What the owner can do

- Edit every section: headline, numbers, blouses, founder, services, order steps, videos, reviews, address, contact links.
- Upload photos (JPG, PNG, WebP, up to 15 MB). They are resized, and location data is removed.
- Add YouTube videos by pasting a link.
- Add, remove, reorder and hide blouses. Hide the founder, designer, videos or reviews section.
- See a phone or computer preview. Changes stay private until Publish.
- Bring back any of the last 30 published versions.

Fixed in the code: colours, layout, animations, and the options in "Design your blouse".

Headings in Telugu work, but show as normal text without the sewing animation.

## Show it on a phone

With the phone on the same Wi-Fi, run `HOST=0.0.0.0 python run.py` and open `http://YOUR-COMPUTER-IP:8000/admin`. Do this only on a network you trust.

## Put it online

GitHub Pages cannot run this, because the editor needs a server. Use any host that runs Python or Docker and has a **permanent disk**:

```bash
docker build -t lohitha-cms .
docker run -d -p 8000:8000 -v lohitha-data:/data -e ADMIN_PASSWORD='your password' lohitha-cms
```

- Serve it over HTTPS and run one copy only.
- Everything the owner saves is in the data folder (`data/`, or `/data` in Docker). Back it up. On a host without a permanent disk, edits are lost at each restart.

Forgot the password? Stop the server, run `sqlite3 data/cms.db "DELETE FROM login; DELETE FROM session"`, then start again with `ADMIN_PASSWORD` set.

## Where things are

| File | What it does |
|---|---|
| `cms/schema.py` | What can be edited. Add a field here and it appears in the editor |
| `cms/app.py` | Website, editor and upload routes |
| `cms/store.py` | Drafts, publishing, history, login |
| `cms/templates/` | The website page and its styles |
| `seed/` | Starting content and photos |

Tests: `pip install pytest httpx && python -m pytest`

## Before going live

- Replace the photos taken from the boutique's videos with approved originals.
- Confirm the founder's name, story and dates.
- Turn on "Let Google list this website" under Contact and settings.
