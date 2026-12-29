"""What the owner can edit. The admin form and the validation are both built from this list."""
import re
from urllib.parse import urlparse, parse_qs


def f(key, label, type="text", **kw):
    return {"key": key, "label": label, "type": type, **kw}


def photo(key="image", label="Photo", **kw):
    return f(key, label, "image", **kw)


ALT = "A few words saying what the photo shows, for blind visitors and Google."
CATEGORIES = [["bridal", "Bridal"], ["maggam", "Maggam"], ["computer", "Embroidery"]]

SCHEMA = [
    {"key": "hero", "title": "Top of the page", "anchor": "home", "fields": [
        f("title", "Main headline", max=70, required=True),
        f("text", "Short introduction", "area", max=260),
        photo("main_image", "Large photo in the middle", required=True), f("main_alt", "Describe the large photo", max=160, help=ALT),
        photo("left_image", "Small photo on the left", required=True), f("left_alt", "Describe the left photo", max=160),
        photo("right_image", "Small photo on the right", required=True), f("right_alt", "Describe the right photo", max=160)]},
    {"key": "stats", "title": "Numbers", "anchor": "numbers", "help": "Copy these from Google and YouTube. They do not update by themselves.", "fields": [
        f("rating", "Google rating", "number", min=0, max=5, step=0.1),
        f("reviews", "Number of Google reviews", "number", min=0, max=1000000),
        f("five_star", "How many are five stars", "number", min=0, max=1000000),
        f("subscribers", "YouTube subscribers", "number", min=0, max=1000000000),
        f("views", "Video views, in millions", "number", min=0, max=100000)]},
    {"key": "gallery", "title": "Blouses", "anchor": "blouses", "fields": [
        f("heading", "Section heading", max=60), f("intro", "Introduction", "area", max=260),
        f("items", "Blouses", "list", add="Add a blouse", max=80, name="title", fields=[
            photo(required=True, help="Upright photos look best."), f("title", "Name", max=60, required=True),
            f("caption", "Type of work", max=80), f("category", "Filter", "select", options=CATEGORIES),
            f("description", "Description", "area", max=300), f("visible", "Show on the website", "bool", default=True)])]},
    {"key": "founder", "title": "Our founder", "anchor": "founder", "fields": [
        f("show", "Show this section", "bool", default=True), f("heading", "Heading", max=40), f("role", "Role", max=80),
        photo(required=True, help="A tall, upright photo with the face in the middle."), f("alt", "Describe the photo", max=160),
        f("text", "Her story", "area", max=1200, help="Leave an empty line to start a new paragraph."),
        f("milestones", "Milestones", "list", add="Add a milestone", max=8, name="when", fields=[
            f("when", "When", max=30, required=True), f("what", "What happened", max=160, required=True)])]},
    {"key": "craft", "title": "Two kinds of work", "anchor": "craft", "fields": [
        f("heading", "Heading", max=60), f("intro", "Introduction", "area", max=300),
        f("cards", "Cards", "list", add="Add a card", max=4, name="title", fields=[
            photo(required=True), f("alt", "Describe the photo", max=160), f("title", "Title", max=60, required=True), f("text", "Text", "area", max=400)])]},
    {"key": "studio", "title": "Design your blouse", "anchor": "studio", "help": "The necks, colours and work styles in the designer are part of the site’s code.", "fields": [
        f("show", "Show this section", "bool", default=True), f("heading", "Heading", max=60), f("intro", "Introduction", "area", max=260)]},
    {"key": "services", "title": "Services", "anchor": "services", "fields": [
        f("heading", "Heading", max=60),
        f("items", "Services", "list", add="Add a service", max=14, name="title", fields=[
            f("title", "Service", max=60, required=True), f("text", "Description", "area", max=240)])]},
    {"key": "steps", "title": "How to order", "anchor": "steps", "fields": [
        f("heading", "Heading", max=60),
        f("items", "Steps", "list", add="Add a step", max=8, name="title", fields=[
            photo(required=True), f("alt", "Describe the photo", max=160), f("title", "Step", max=50, required=True), f("text", "Details", "area", max=200)])]},
    {"key": "videos", "title": "Videos", "anchor": "videos", "fields": [
        f("show", "Show this section", "bool", default=True), f("heading", "Heading", max=60), f("intro", "Introduction", "area", max=200),
        f("items", "Videos", "list", add="Add a video", max=16, name="title", fields=[
            f("url", "YouTube link", "youtube", required=True, help="Open the video on YouTube, tap Share, then Copy link."),
            f("title", "Title", max=80, required=True),
            photo("image", "Cover photo", help="Optional. Without one, YouTube’s own cover is used, which may show prices.")])]},
    {"key": "reviews", "title": "Reviews", "anchor": "reviews", "help": "Use only real words from real customers.", "fields": [
        f("show", "Show this section", "bool", default=True), f("heading", "Heading", max=60),
        f("items", "Reviews", "list", add="Add a review", max=12, name="text", fields=[
            f("text", "What the customer wrote", "area", max=320, required=True), f("source", "Where it is from", max=60)])]},
    {"key": "visit", "title": "Address and hours", "anchor": "visit", "fields": [
        f("heading", "Heading", max=60), f("address", "Address", "area", max=260), f("hours", "Opening hours", "area", max=260, help="One line for each group of days."),
        f("directions", "Google Maps link for the button", "url"),
        f("map", "Place shown on the map", max=200, help="An address, or numbers from Google Maps.")]},
    {"key": "site", "title": "Contact and settings", "anchor": "home", "fields": [
        f("name", "Business name", max=60, required=True), f("phone", "Phone and WhatsApp number", "phone", required=True),
        f("youtube", "YouTube channel link", "url"), f("instagram", "Instagram link", "url"),
        f("tab_title", "Title in the browser tab and Google", max=120), f("description", "Description for Google", "area", max=200),
        f("search_engines", "Let Google list this website", "bool", default=False, help="Keep this off until the site is approved.")]},
]

MEDIA = re.compile(r"/media/[A-Za-z0-9_-]+\.webp")


def youtube_id(url):
    p = urlparse(url)
    host = (p.hostname or "").removeprefix("www.").removeprefix("m.")
    vid = ""
    if p.scheme not in ("http", "https"):
        return ""
    if host == "youtu.be":
        vid = p.path[1:]
    elif host == "youtube.com":
        vid = parse_qs(p.query).get("v", [""])[0] if p.path == "/watch" else p.path.split("/")[2] if re.match(r"/(shorts|embed|live)/.", p.path) else ""
    return vid if re.fullmatch(r"[A-Za-z0-9_-]{11}", vid) else ""


def whatsapp(phone):
    d = re.sub(r"\D", "", phone)
    return "91" + d if len(d) == 10 else d


def clean(data, strict=False):
    """Return (safe content, problems). Problems only matter when strict, which is used for publishing."""
    problems = []

    def one(fd, v, where):
        t, label = fd["type"], f'{where}: {fd["label"]}'
        if t == "bool":
            return v if isinstance(v, bool) else fd.get("default", False)
        if t == "number":
            try:
                n = float(v)
            except (TypeError, ValueError):
                n = None
            if n is None or not fd["min"] <= n <= fd["max"]:
                problems.append(f'{label} must be a number from {fd["min"]} to {fd["max"]}.')
                return fd["min"]
            return round(n, 1) if fd.get("step") else int(n)
        if t == "list":
            v = v if isinstance(v, list) else []
            return [group(fd["fields"], i, f"{where}, number {n}") for n, i in enumerate(v[:fd["max"]], 1)]
        if t == "select":
            keys = [o[0] for o in fd["options"]]
            return v if v in keys else keys[0]
        v = str(v if v is not None else "").replace("\r\n", "\n").strip()
        if t != "area":
            v = " ".join(v.split())
        v = v[: fd.get("max", 500)]
        if not v:
            if fd.get("required"):
                problems.append(f"{label} is empty.")
            return ""
        bad = {"image": lambda: not MEDIA.fullmatch(v), "youtube": lambda: not youtube_id(v),
               "url": lambda: not (re.match(r"https?://", v) and urlparse(v).hostname and not re.search(r"[\s\"'<>]", v)),
               "phone": lambda: not 10 <= len(re.sub(r"\D", "", v)) <= 15}.get(t, lambda: False)()
        if bad:
            problems.append(label + {"image": " could not be found.", "youtube": " is not a YouTube video link.", "url": " must be a full link starting with https://", "phone": " needs at least 10 digits."}[t])
            # an unsafe link is never kept; a half-typed phone number or video link is
            return "" if t in ("image", "url") or t == "youtube" and not re.match(r"https?://", v) else v
        return v

    def group(fields, d, where):
        d = d if isinstance(d, dict) else {}
        return {x["key"]: one(x, d.get(x["key"]), where) for x in fields}

    data = data if isinstance(data, dict) else {}
    out = {s["key"]: group(s["fields"], data.get(s["key"]), s["title"]) for s in SCHEMA}
    return out, problems
