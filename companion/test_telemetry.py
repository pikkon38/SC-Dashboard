"""End-to-end check: the companion talks to the fake game (mock_game.py) and passes its telemetry on.

    python companion/test_telemetry.py
"""
import json
import os
import sys
import threading
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
os.environ.setdefault("SC_DASH_DATA", os.path.join(HERE, ".test-data"))

import mock_game  # noqa: E402
import sc_companion  # noqa: E402

GAME_PORT, WEB_PORT = 29433, 8797


def get(path):
    with urllib.request.urlopen(f"http://127.0.0.1:{WEB_PORT}{path}", timeout=5) as r:
        return json.load(r)


def post(path, body):
    req = urllib.request.Request(f"http://127.0.0.1:{WEB_PORT}{path}", data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            return r.status, json.load(r)
    except urllib.error.HTTPError as e:
        return e.code, json.load(e)


def main():
    game, sim = mock_game.serve(GAME_PORT, "test-pass")
    server, _ = sc_companion.start(port=WEB_PORT, dry_run=True, telemetry_pass="test-pass",
                                   telemetry_addr=f"127.0.0.1:{GAME_PORT}")
    threading.Thread(target=server.serve_forever, daemon=True).start()
    for _ in range(40):
        s = get("/api/status")
        if s["telemetry"]["status"] == "live" and s["ship"]:
            break
        time.sleep(0.25)
    assert s["telemetry"]["status"] == "live", s["telemetry"]
    assert s["ship"]["class"] == "KRIG_L22_AlphaWolf" and s["ship"]["src"] == "telemetry", s["ship"]
    assert "landing_gear" in s["apiActions"], s["apiActions"]

    # the live feed
    with urllib.request.urlopen(f"http://127.0.0.1:{WEB_PORT}/api/live", timeout=5) as r:
        line = r.readline().decode()
    msg = json.loads(line[len("data: "):])
    assert msg["st"] == "live" and msg["f"]["vehicle"]["state"]["class_name"] == "KRIG_L22_AlphaWolf", line[:200]

    # a press goes to the game, not the keyboard
    before = sim.s["lights"]
    code, res = post("/api/press", {"action": "lights", "on": not before})
    assert code == 200 and res["via"] == "game", res
    assert sim.s["lights"] != before
    code, res = post("/api/press", {"action": "decoy"})  # not in the game's list: keyboard
    assert code == 200 and res["via"] == "keys", res

    # a wrong passphrase is reported
    code, _ = post("/api/telemetry", {"passphrase": "wrong"})
    assert code == 200
    for _ in range(40):
        if get("/api/status")["telemetry"]["status"] == "badpass":
            break
        time.sleep(0.25)
    assert get("/api/status")["telemetry"]["status"] == "badpass"
    print("telemetry end-to-end: ok")
    server.server_close()
    game.stop(0)
    os._exit(0)  # gRPC threads would keep the process alive


if __name__ == "__main__":
    main()
