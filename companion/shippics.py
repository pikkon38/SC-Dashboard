"""Top-down pictures of the real ships, kept on this PC only.

The ship panel shows each ship from above inside its shield bubble. The pictures are screenshots
owned by Cloud Imperium, so they are never part of this program or its releases: the first time a
ship is needed, this module downloads its top-down picture from the Star Citizen Wiki into
DATA_DIR/shippics on your PC. The dashboard cuts the ship out of the picture and sends the cut-out
back to be kept next to it, so later loads are instant. Nothing here is uploaded anywhere.
"""
import hashlib
import json
import os
import re
import threading
import time
import urllib.parse
import urllib.request

MEDIA = "https://media.starcitizen.tools"
API = "https://starcitizen.tools/api.php"
UA = {"User-Agent": "sc-dashboard"}
KEY_RE = re.compile(r"^[a-z0-9_]{1,40}$")
MAX_RAW = 30 * 1024 * 1024
MAX_CUT = 12 * 1024 * 1024
RETRY_MISS = 7 * 24 * 3600          # a ship with no picture is looked up again after a week
MAKERS = ("Aegis", "Anvil", "Aopoa", "Argo", "Banu", "C.O.", "Consolidated Outland", "Crusader", "Drake", "Esperia",
          "Gatac", "Greycat", "Grey's", "Kruger", "MISC", "Mirai", "Origin", "RSI", "Roberts Space Industries",
          "Tumbril", "Vanduul")
# Wiki pictures are named "<Ship> in space - Above.jpg" with a few spellings.
ISO_PATTERNS = ("{n} in space - Isometric.jpg", "{n} in Space - Isometric.jpg")
PATTERNS = ("{n} in space - Above.jpg", "{n} in Space - Above.jpg", "{n} in space -Above.jpg", "{n} in space - Above.png")

TABLE_PATH = os.path.join(getattr(__import__("sys"), "_MEIPASS", os.path.dirname(os.path.abspath(__file__))), "shippics.json")


def media_url(name):
    fn = name.replace(" ", "_")
    h = hashlib.md5(fn.encode()).hexdigest()
    return f"{MEDIA}/{h[0]}/{h[:2]}/{urllib.parse.quote(fn)}"


def short_names(name):
    """'Aegis Avenger Titan' -> ['Avenger Titan', 'Aegis Avenger Titan', 'Avenger']."""
    name = (name or "").strip()
    out = []
    rest = name
    for m in MAKERS:
        if name.lower().startswith(m.lower() + " "):
            rest = name[len(m) + 1:]
            break
    for n in (rest, name, rest.split(" ")[0] if " " in rest else ""):
        if n and n not in out:
            out.append(n)
    return out


def _http_get(url, limit):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        if r.status != 200:
            return None, None
        ctype = r.headers.get("Content-Type", "")
        data = r.read(limit + 1)
        if len(data) > limit:
            return None, None
        return data, ctype


class ShipPics:
    def __init__(self, data_dir, fetch=None, table=None):
        self.dir = os.path.join(data_dir, "shippics")
        self.fetch = fetch or _http_get
        if table is None:
            try:
                with open(TABLE_PATH, encoding="utf-8") as f:
                    table = json.load(f)
            except (OSError, ValueError):
                table = {}
        self.table = table
        self.locks = {}
        self.guard = threading.Lock()

    def _p(self, key, ext):
        return os.path.join(self.dir, key + ext)

    def _lock(self, key):
        with self.guard:
            return self.locks.setdefault(key, threading.Lock())

    def candidates(self, key, name):
        names = list(self.table.get(key, []))
        for n in short_names(name):
            for p in PATTERNS:
                fn = p.format(n=n)
                if fn not in names:
                    names.append(fn)
        return names

    # Picture kinds, best first. A top-down picture fits the shield best; the others are a fallback
    # for ships the wiki has no top view of (they're shown as they are, not turned).
    VIEWS = (("top", r"\b(above|top|overhead)\b"), ("iso", r"\bisometric\b"), ("side", r"\b(port|starboard|side|profile)\b"),
             ("other", r"\bin space\b"))
    SKIP = r"line drawing|interior|holosuite|cockpit|seat|bed|\.svg$|\.gif$|logo|comm[- ]link|brochure|pledge|thumbnail"

    def _wiki_search(self, name):
        """Ask the wiki which pictures the ship's page has. Returns (file name, view) or (None, None)."""
        for title in short_names(name):
            q = urllib.parse.urlencode({"action": "query", "prop": "images", "titles": title, "imlimit": "200",
                                        "redirects": "1", "format": "json"})
            try:
                data, _ = self.fetch(f"{API}?{q}", 2 * 1024 * 1024)
                pages = (json.loads(data or b"{}").get("query") or {}).get("pages") or {}
            except (OSError, ValueError):
                continue
            files = [i["title"].split(":", 1)[-1] for p in pages.values() for i in p.get("images", [])]
            files = [f for f in files if not re.search(self.SKIP, f, re.I)]
            for view, rx in self.VIEWS:
                hits = [f for f in files if re.search(rx, f, re.I)]
                hits.sort(key=lambda f: (not re.search(r"in space", f, re.I), not f.lower().endswith(".jpg")))
                if hits:
                    return hits[0], view
        return None, None

    def view(self, key):
        """'top' unless the stored picture is another kind of view."""
        try:
            with open(self._p(key, ".view"), encoding="utf-8") as f:
                v = f.read().strip()
            return v if v in ("iso", "side", "other") else "top"
        except OSError:
            return "top"

    def get(self, key, name=""):
        """Returns (bytes, content_type, is_cutout) or None. Downloads the picture the first time."""
        if not KEY_RE.match(key or ""):
            return None
        cut = self._p(key, ".cut.png")
        if os.path.exists(cut):
            with open(cut, "rb") as f:
                return f.read(), "image/png", True
        with self._lock(key):
            for ext, ctype in ((".jpg", "image/jpeg"), (".png", "image/png")):
                raw = self._p(key, ext)
                if os.path.exists(raw):
                    with open(raw, "rb") as f:
                        return f.read(), ctype, False
            miss = self._p(key, ".none")
            if os.path.exists(miss) and time.time() - os.path.getmtime(miss) < RETRY_MISS:
                return None
            names = self.candidates(key, name)
            found = None
            for fn in names:
                try:
                    data, ctype = self.fetch(media_url(fn), MAX_RAW)
                except OSError:
                    data = None
                if data and (ctype or "").startswith("image/"):
                    found = (data, ctype)
                    break
            view = "top"
            if not found:
                fn, v = self._wiki_search(name)
                tries = [(fn, v)] if fn else []
                tries += [(p.format(n=n), "iso") for n in short_names(name) for p in ISO_PATTERNS]
                for fn, v in tries:
                    try:
                        data, ctype = self.fetch(media_url(fn), MAX_RAW)
                    except OSError:
                        data = None
                    if data and (ctype or "").startswith("image/"):
                        found, view = (data, ctype), v
                        break
            os.makedirs(self.dir, exist_ok=True)
            if not found:
                open(miss, "w").close()
                return None
            data, ctype = found
            ext = ".png" if "png" in ctype else ".jpg"
            with open(self._p(key, ext), "wb") as f:
                f.write(data)
            if view != "top":
                with open(self._p(key, ".view"), "w", encoding="utf-8") as f:
                    f.write(view)
            return data, ("image/png" if ext == ".png" else "image/jpeg"), False

    def save_cut(self, key, png):
        if not KEY_RE.match(key or "") or not png.startswith(b"\x89PNG\r\n\x1a\n") or len(png) > MAX_CUT:
            return False
        os.makedirs(self.dir, exist_ok=True)
        tmp = self._p(key, ".cut.tmp")
        with open(tmp, "wb") as f:
            f.write(png)
        os.replace(tmp, self._p(key, ".cut.png"))
        return True

    def forget(self, key):
        """Drops a ship's picture and cut-out so the next load starts over."""
        if not KEY_RE.match(key or ""):
            return
        for ext in (".cut.png", ".jpg", ".png", ".none", ".view"):
            try:
                os.remove(self._p(key, ext))
            except OSError:
                pass
