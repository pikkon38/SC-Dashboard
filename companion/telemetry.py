"""Live data from Star Citizen's telemetry service (the one StarDeck uses).

The game hosts a gRPC service on the player's own PC, by default at 127.0.0.1:2942.
It streams a telemetry frame about 20 times a second (ship, flight instruments,
power toggles, warning lamps, weapons, the player's vitals, location, contract)
and lets a tool trigger allowlisted game actions without any keybinds.

Turn it on in the game folder's user.cfg:

    server.game.telemetry.enabled = 1
    server.game.telemetry.trigger.actions.enabled = 1

Every call carries the passphrase the game shows in Options > Comms. We read it
from the game profile (attributes.xml, attribute GameTelemetryPassphrase), the
same way StarDeck does, unless the player typed one into the dashboard.

Protocol: third_party/sc-telemetry/proto (copied from cig-oss/sc-stardeck-plugin,
Star Citizen Developer Terms). Python code generated from it lives in gen/.

CIG's developer terms say a telemetry update must never trigger a gameplay action,
so nothing here sends an action by itself: only trigger(), called when the player
presses a dashboard button.
"""

import collections
import json
import os
import re
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(getattr(sys, "_MEIPASS", HERE), "gen"))
sys.path.insert(1, os.path.join(HERE, "gen"))

try:
    import grpc
    from sc.game.telemetry.v1 import api_pb2, types_pb2  # noqa: F401  (types registers the messages)
    IMPORT_ERROR = None
except Exception as e:  # grpcio or protobuf missing: the dashboard still works on keybinds
    grpc = None
    IMPORT_ERROR = str(e)

DEFAULT_ADDR = "127.0.0.1:2942"
SERVICE = "/sc.game.telemetry.v1.GameTelemetryService/"
PASS_ATTR = re.compile(r'<Attr\s+name="GameTelemetryPassphrase"\s+value="([^"]*)"')
STALE_S = 5.0      # no frame for this long: show the last values greyed
RPC_TIMEOUT = 5.0
TRIGGER_STATUS = {0: "unspecified", 1: "ok", 2: "unknown_action", 3: "map_inactive", 4: "rate_limited",
                  5: "failed", 6: "hold_not_allowed", 7: "filtered"}


def _unescape(s):
    return (s.replace("&quot;", '"').replace("&apos;", "'").replace("&lt;", "<")
            .replace("&gt;", ">").replace("&amp;", "&"))


def find_passphrase(game_dir):
    """The passphrase the game saved in its newest default profile, or None."""
    if not game_dir:
        return None
    files = []
    clients = os.path.join(game_dir, "user", "client")
    try:
        for c in os.listdir(clients):
            p = os.path.join(clients, c, "Profiles", "default", "attributes.xml")
            if os.path.exists(p):
                files.append(p)
    except OSError:
        return None
    for p in sorted(files, key=os.path.getmtime, reverse=True):
        try:
            with open(p, encoding="utf-8", errors="ignore") as f:
                m = PASS_ATTR.search(f.read())
        except OSError:
            continue
        if m and _unescape(m.group(1)).strip():
            return _unescape(m.group(1)).strip()
    return None


def read_user_cfg(game_dir):
    """Which telemetry switches the game's user.cfg turns on (None when there is no user.cfg)."""
    if not game_dir:
        return None
    path = os.path.join(game_dir, "user.cfg")
    try:
        with open(path, encoding="utf-8", errors="ignore") as f:
            text = f.read()
    except OSError:
        return None

    def on(key):
        m = None
        for m in re.finditer(r"^\s*" + re.escape(key) + r"\s*=\s*(\S+)", text, re.M | re.I):
            pass
        return bool(m and m.group(1).strip() not in ("0", "false"))
    return {"enabled": on("server.game.telemetry.enabled"),
            "actions": on("server.game.telemetry.trigger.actions.enabled"),
            "debug": on("server.game.telemetry.debug.displayinfo")}


# ------------------------------------------------------------ frame -> JSON ----

_ENUM_PREFIX = {}


def _enum_name(enum_desc, number):
    """VEHICLE_MASTER_MODE_SCM -> 'scm' (the enum's shared prefix is dropped)."""
    pre = _ENUM_PREFIX.get(enum_desc.full_name)
    if pre is None:
        names = [v.name for v in enum_desc.values]
        pre = os.path.commonprefix(names)
        pre = pre[:pre.rfind("_") + 1] if "_" in pre else ""
        _ENUM_PREFIX[enum_desc.full_name] = pre
    v = enum_desc.values_by_number.get(number)
    return v.name[len(pre):].lower() if v else str(number)


def to_dict(msg):
    """A compact dict of the fields that are set. Unset bools and zeros are left out,
    so readers default them (false / 0)."""
    out = {}
    for field, value in msg.ListFields():
        if field.type == field.TYPE_MESSAGE:
            if field.is_repeated:
                out[field.name] = [to_dict(v) for v in value]
            else:
                out[field.name] = to_dict(value)
        elif field.type == field.TYPE_ENUM:
            out[field.name] = ([_enum_name(field.enum_type, v) for v in value] if field.is_repeated
                               else _enum_name(field.enum_type, value))
        elif field.type in (field.TYPE_FLOAT, field.TYPE_DOUBLE):
            out[field.name] = [round(v, 4) for v in value] if field.is_repeated else round(value, 4)
        else:
            out[field.name] = list(value) if field.is_repeated else value
    return out


# --------------------------------------------------------------- client ----

class Telemetry:
    """Keeps a connection to the game, the newest frame, and the list of actions it accepts.

    status: unavailable (grpc not installed), offline (game not running or telemetry off),
    nopass (no passphrase found), badpass (game rejected it), waiting (the game has no
    passphrase yet), live, stale (connected, but no frame for STALE_S)."""

    def __init__(self, game_dir=None, settings_path=None, addr=None, on_event=None, passphrase=None):
        self.game_dir = game_dir
        self.settings_path = settings_path
        self.settings = self._load_settings()
        if passphrase:
            self.settings["passphrase"] = passphrase  # from the command line, not saved
        self.addr = addr or self.settings.get("addr") or DEFAULT_ADDR
        self.on_event = on_event
        self.status = "unavailable" if grpc is None else "offline"
        self.detail = IMPORT_ERROR or ""
        self.pass_source = ""  # "game" or "dashboard"
        self.frame = None      # newest frame as a dict
        self.frame_at = 0.0
        self.actions = {}      # game action name -> holdable
        self.events = collections.deque(maxlen=64)  # (id, type)
        self.event_id = 0
        self.contract = None   # last tracked-contract details, kept between frames
        self.contract_rev = 0
        self.version = 0       # bumped on every change, for the live feed
        self.cond = threading.Condition()
        self._channel = None
        self._wake = threading.Event()
        if grpc is not None:
            threading.Thread(target=self._run, daemon=True, name="telemetry").start()

    # -- settings
    def _load_settings(self):
        try:
            with open(self.settings_path, encoding="utf-8") as f:
                return json.load(f)
        except (OSError, ValueError, TypeError):
            return {}

    def set_passphrase(self, text):
        text = (text or "").strip()
        if text and (len(text) > 128 or not all(0x20 <= ord(c) < 0x7F for c in text)):
            raise ValueError("The passphrase can only hold plain letters, digits and symbols (up to 128).")
        self.settings["passphrase"] = text
        if self.settings_path:
            os.makedirs(os.path.dirname(self.settings_path), exist_ok=True)
            with open(self.settings_path, "w", encoding="utf-8") as f:
                json.dump(self.settings, f, indent=2)
        self._wake.set()  # reconnect now with the new passphrase
        if self._channel is not None:
            try:
                self._channel.close()
            except Exception:
                pass

    def passphrase(self):
        mine = (self.settings.get("passphrase") or "").strip()
        if mine:
            self.pass_source = "dashboard"
            return mine
        found = find_passphrase(self.game_dir)
        self.pass_source = "game" if found else ""
        return found

    # -- public state
    @property
    def live(self):
        return self.status == "live"

    def info(self):
        return {"status": self.current_status(), "detail": self.detail, "addr": self.addr,
                "passSource": self.pass_source, "actions": len(self.actions),
                "cfg": read_user_cfg(self.game_dir), "custom": bool(self.settings.get("passphrase"))}

    def current_status(self):
        if self.status == "live" and time.time() - self.frame_at > STALE_S:
            return "stale"
        return self.status

    def _set(self, status, detail=""):
        if status != self.status or detail != self.detail:
            if status != self.status:
                print(f"  telemetry: {status}" + (f" ({detail})" if detail else ""))
            self.status, self.detail = status, detail
            if status != "live":
                self.actions = {}
            self._bump()

    def _bump(self):
        with self.cond:
            self.version += 1
            self.cond.notify_all()

    # -- connection loop
    def _run(self):
        delay = 1.0
        while True:
            self._wake.clear()
            ok = False
            try:
                ok = self._session()
            except Exception as e:  # keep the loop alive whatever happens
                self._set("offline", f"error: {e}")
            delay = 1.0 if ok else min(delay * 1.6, 10.0)
            self._wake.wait(delay)

    def _session(self):
        """One connection: check the passphrase, read the action list, stream frames.
        Returns True when it got as far as streaming."""
        md = []
        p = self.passphrase()
        if p:
            md.append(("authorization", "Bearer " + p))
        ch = grpc.insecure_channel(self.addr, options=[("grpc.max_receive_message_length", 1 << 20),
                                                       ("grpc.enable_retries", 0)])
        self._channel = ch
        try:
            try:
                grpc.channel_ready_future(ch).result(timeout=3)
            except grpc.FutureTimeoutError:
                self._set("offline", "")
                return False
            if not p:
                self._set("nopass", "")
                return False
            list_actions = ch.unary_unary(SERVICE + "ListTriggerableActions",
                                          request_serializer=api_pb2.ListTriggerableActionsRequest.SerializeToString,
                                          response_deserializer=api_pb2.ListTriggerableActionsResponse.FromString)
            try:
                resp = list_actions(api_pb2.ListTriggerableActionsRequest(), metadata=md, timeout=RPC_TIMEOUT)
                actions = {a.action_name: a.holdable for a in resp.actions}
            except grpc.RpcError as e:
                if e.code() == grpc.StatusCode.UNAVAILABLE:
                    self._set("waiting", "")  # the socket is up, so the game has no passphrase yet
                    return False
                if self._rpc_failed(e):
                    return False
                actions = {}  # actions switched off in user.cfg: still stream
            stream = ch.unary_stream(SERVICE + "TelemetryStream",
                                     request_serializer=api_pb2.TelemetryStreamRequest.SerializeToString,
                                     response_deserializer=api_pb2.TelemetryStreamResponse.FromString)
            call = stream(api_pb2.TelemetryStreamRequest(), metadata=md)
            self.actions = actions
            self.frame_at = time.time()
            self._set("live", "")
            print(f"  telemetry: {len(actions)} game actions available")
            try:
                for frame in call:
                    self._frame(frame)
            except grpc.RpcError as e:
                self._rpc_failed(e)
            else:
                self._set("offline", "stream ended")
            return True
        finally:
            self._channel = None
            ch.close()

    def _rpc_failed(self, e):
        """Map a gRPC error to a status. Returns True when it ends this session."""
        code = e.code() if hasattr(e, "code") else None
        if code == grpc.StatusCode.UNAUTHENTICATED:
            self._set("badpass", "")
        elif code == grpc.StatusCode.RESOURCE_EXHAUSTED:
            self._set("badpass", "too many tries, waiting")
        elif code == grpc.StatusCode.UNAVAILABLE:
            self._set("offline", "")  # the game closed or dropped the stream
        elif code == grpc.StatusCode.UNIMPLEMENTED:
            return False
        else:
            self._set("offline", str(code))
        return True

    def _frame(self, frame):
        d = to_dict(frame)
        # Contract details arrive once per revision: keep them between frames.
        tc = (((d.get("actor") or {}).get("state") or {}).get("tracked_contract"))
        if tc and tc.get("revision"):
            if tc.get("details"):
                self.contract, self.contract_rev = tc["details"], tc["revision"]
            elif self.contract is not None:
                tc["details"] = self.contract
                tc["pending"] = self.contract_rev != tc["revision"]
        else:
            self.contract, self.contract_rev = None, 0
        evs = (d.pop("events", None) or {}).get("events") or []
        with self.cond:
            for ev in evs:
                self.event_id += 1
                self.events.append((self.event_id, ev.get("type", "unspecified")))
            self.frame = d
            self.frame_at = time.time()
            self.version += 1
            self.cond.notify_all()
        if self.on_event:
            for ev in evs:
                try:
                    self.on_event(ev.get("type", ""))
                except Exception as e:
                    print("  telemetry event handler failed:", e)

    # -- actions
    def can(self, name):
        return self.live and name in self.actions

    def trigger(self, name, hold_ms=None):
        """Trigger one allowlisted game action that the player pressed. Returns a status
        name: ok, unknown_action, map_inactive, rate_limited, failed, hold_not_allowed,
        filtered, offline or unauthenticated."""
        ch = self._channel
        if ch is None or not self.live:
            return "offline"
        p = self.passphrase()
        md = [("authorization", "Bearer " + p)] if p else []
        call = ch.unary_unary(SERVICE + "TriggerGameAction",
                              request_serializer=api_pb2.TriggerGameActionRequest.SerializeToString,
                              response_deserializer=api_pb2.TriggerGameActionResponse.FromString)
        req = api_pb2.TriggerGameActionRequest(action_name=name)
        if hold_ms and self.actions.get(name):
            req.hold_ms = int(min(hold_ms, 10000))
        try:
            resp = call(req, metadata=md, timeout=RPC_TIMEOUT)
        except grpc.RpcError as e:
            return "unauthenticated" if e.code() == grpc.StatusCode.UNAUTHENTICATED else "offline"
        return TRIGGER_STATUS.get(resp.status, "failed")

    # -- live feed
    def snapshot(self, since_event=0):
        with self.cond:
            evs = [t for i, t in self.events if i > since_event]
            return self.frame, evs, self.event_id
