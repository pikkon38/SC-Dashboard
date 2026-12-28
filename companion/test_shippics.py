"""Tests for shippics.py (no network: the wiki is faked)."""
import json
import os
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shippics

JPG = b"\xff\xd8\xff\xe0fakejpeg"
PNG = b"\x89PNG\r\n\x1a\nfakepng"


def run():
    calls = []

    def fetch(url, limit):
        calls.append(url)
        if url == shippics.media_url("Avenger Titan in space - Above.jpg"):
            return JPG, "image/jpeg"
        if url.startswith(shippics.API) and "Perseus" in url:
            return json.dumps({"query": {"pages": {"1": {"images": [
                {"title": "File:Perseus - Line Drawing - Above.png"}, {"title": "File:Perseus in space -Above.jpg"}]}}}}).encode(), "application/json"
        if url == shippics.media_url("Perseus in space -Above.jpg"):
            return JPG, "image/jpeg"
        if url.startswith(shippics.API) and "Ironclad" in url:
            return json.dumps({"query": {"pages": {"1": {"images": [
                {"title": "File:Ironclad interior - cockpit.jpg"}, {"title": "File:Ironclad in hangar - Isometric.jpg"}, {"title": "File:Ironclad on a cliff top at night.jpg"}]}}}}).encode(), "application/json"
        if url == shippics.media_url("Ironclad in hangar - Isometric.jpg"):
            return JPG, "image/jpeg"
        if url == shippics.media_url("Pulse in space - Isometric.jpg"):
            return JPG, "image/jpeg"
        raise OSError("404")

    with tempfile.TemporaryDirectory() as d:
        p = shippics.ShipPics(d, fetch=fetch, table={})
        assert shippics.short_names("Aegis Avenger Titan")[:2] == ["Avenger Titan", "Aegis Avenger Titan"]
        got = p.get("avenger", "Aegis Avenger Titan")
        assert got == (JPG, "image/jpeg", False), got
        n = len(calls)
        assert p.get("avenger", "Aegis Avenger Titan")[0] == JPG and len(calls) == n, "second load comes from the PC"
        assert p.get("perseus", "RSI Perseus")[0] == JPG, "found through the wiki's picture list"
        assert p.view("perseus") == "top"
        assert p.get("ironclad", "Drake Ironclad") is None, "only pictures from above"
        assert p.get("pulse", "Mirai Pulse") is None
        q = shippics.ShipPics(os.path.join(d, "b"), fetch=fetch, table={"ironclad": ["Ironclad in hangar - Isometric.jpg"]})
        assert q.get("ironclad", "Drake Ironclad")[0] == JPG and q.view("ironclad") == "iso", "3/4 picture from the table"
        assert p.get("nothing", "Foo Bar") is None
        n = len(calls)
        assert p.get("nothing", "Foo Bar") is None and len(calls) == n, "a miss is remembered"
        assert not p.save_cut("avenger", b"not a png")
        assert not p.save_cut("../x", PNG)
        assert p.get("../etc", "x") is None
        assert p.save_cut("avenger", PNG)
        assert p.get("avenger") == (PNG, "image/png", True)
        p.forget("avenger")
        assert not os.path.exists(os.path.join(d, "shippics", "avenger.cut.png"))
    print("shippics tests passed")


if __name__ == "__main__":
    run()
