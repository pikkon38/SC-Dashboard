"""A stand-in for Star Citizen's telemetry service, for trying the dashboard without the game.

    python mock_game.py [--port 2942] [--passphrase demo]

Then start the companion with:  python sc_companion.py --dry-run --telemetry-pass demo

It streams a made-up flight (an L-22 Alpha Wolf heading out on a quantum jump, taking
a few hits on the way) at 20 frames a second, and answers the dashboard's actions:
gear, lights, power, flight assists, master and operator modes and so on change
the way they would in game.
"""

import argparse
import math
import os
import sys
import threading
import time
from concurrent import futures

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "gen"))

import grpc  # noqa: E402
from sc.game.telemetry.v1 import api_pb2, types_pb2 as T  # noqa: E402

SERVICE = "sc.game.telemetry.v1.GameTelemetryService"
ACTIONS = [
    "v_flightready", "v_lights", "v_toggle_landing_system", "v_vtol_toggle", "v_ifcs_toggle_gforce_safety",
    "v_ifcs_toggle_esp", "v_ifcs_vector_decoupling_toggle", "v_ifcs_speed_limiter_toggle",
    "v_ifcs_speed_limiter_up", "v_ifcs_speed_limiter_down", "v_light_amplification_toggle",
    "v_toggle_all_doors", "v_toggle_all_doorlocks", "v_toggle_all_portlocks", "v_power_toggle",
    "v_power_set_on", "v_power_set_off", "v_power_toggle_weapons", "v_power_toggle_shields",
    "v_power_toggle_thrusters", "v_power_set_weapons_on", "v_power_set_weapons_off", "v_power_set_shields_on",
    "v_power_set_shields_off", "v_power_set_thrusters_on", "v_power_set_thrusters_off",
    "v_master_mode_set_nav", "v_master_mode_set_scm", "v_master_mode_cycle", "v_set_flight_mode",
    "v_set_guns_mode", "v_set_mining_mode", "v_set_salvage_mode", "v_set_scan_mode", "v_set_quantum_mode",
    "v_toggle_qdrive_engagement", "v_invoke_ping", "v_target_hail", "v_atc_request", "v_toggle_docking_request",
    "v_weapon_gimbals_state_toggle", "v_weapon_staggered_fire_toggle", "v_ifcs_reset_gmeter_max",
    "v_eject", "v_emergency_exit", "v_self_destruct", "mobiglas", "v_starmap", "visor_wipe",
    "headtrack_enabled", "headtrack_recenter_device", "toggleEquipHelmet", "toggle_flashlight",
    "v_mining_use_consumable1", "v_mining_use_consumable2", "v_mining_use_consumable3",
    "v_salvage_toggle_gimbal_mode", "v_salvage_reset_gimbal", "v_salvage_increase_beam_spacing",
    "v_salvage_decrease_beam_spacing", "v_salvage_toggle_beam_spacing_axis", "v_salvage_focus_all_heads",
    "v_salvage_focus_left", "v_salvage_focus_right", "v_salvage_focus_fracture", "v_atc_loading_area_request",
]
HOLDABLE = {"v_invoke_ping"}
OPS = {"v_set_flight_mode": T.ACTOR_OPERATOR_MODE_FLIGHT, "v_set_guns_mode": T.ACTOR_OPERATOR_MODE_COMBAT,
       "v_set_mining_mode": T.ACTOR_OPERATOR_MODE_MINING, "v_set_salvage_mode": T.ACTOR_OPERATOR_MODE_SALVAGE,
       "v_set_scan_mode": T.ACTOR_OPERATOR_MODE_SCANNING, "v_set_quantum_mode": T.ACTOR_OPERATOR_MODE_QUANTUM_NAVIGATION}


class Sim:
    def __init__(self):
        self.lock = threading.Lock()
        self.t0 = time.time()
        self.seq = 0
        self.events = []
        self.s = dict(lights=False, gear=T.VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYED, gear_at=0, vtol=False,
                      gsafe=True, esp=True, coupled=True, limiter=False, lamp=False, doors=False, locks=True,
                      power=True, weapons=True, shields=True, engines=True, master=T.VEHICLE_MASTER_MODE_SCM,
                      master_at=0, op=T.ACTOR_OPERATOR_MODE_FLIGHT, gimbals=False, stagger=False, gpeak=1.0,
                      qt_at=None, dead_at=None, uec=1_284_950)

    def act(self, name):
        s, now = self.s, time.time()
        flip = {"v_lights": "lights", "v_ifcs_toggle_gforce_safety": "gsafe", "v_ifcs_toggle_esp": "esp",
                "v_ifcs_vector_decoupling_toggle": "coupled", "v_ifcs_speed_limiter_toggle": "limiter",
                "v_light_amplification_toggle": "lamp", "v_toggle_all_doors": "doors",
                "v_toggle_all_doorlocks": "locks", "v_power_toggle": "power", "v_power_toggle_weapons": "weapons",
                "v_power_toggle_shields": "shields", "v_power_toggle_thrusters": "engines",
                "v_vtol_toggle": "vtol", "v_weapon_gimbals_state_toggle": "gimbals",
                "v_weapon_staggered_fire_toggle": "stagger"}
        with self.lock:
            if name in flip:
                s[flip[name]] = not s[flip[name]]
            elif name.startswith("v_power_set_"):
                part = name[len("v_power_set_"):]
                key, _, val = part.rpartition("_")
                s[{"": "power", "thrusters": "engines"}.get(key, key)] = val == "on"
            elif name == "v_flightready":
                s["power"] = True
            elif name == "v_toggle_landing_system":
                down = s["gear"] in (T.VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYED, T.VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYING)
                s["gear"] = T.VEHICLE_COMPONENT_DEPLOYMENT_STATE_RETRACTING if down else T.VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYING
                s["gear_at"] = now
            elif name in ("v_master_mode_set_nav", "v_master_mode_set_scm", "v_master_mode_cycle"):
                nav = name.endswith("nav") or (name.endswith("cycle") and s["master"] == T.VEHICLE_MASTER_MODE_SCM)
                s["master"] = T.VEHICLE_MASTER_MODE_NAVIGATION if nav else T.VEHICLE_MASTER_MODE_SCM
                s["master_at"] = now
            elif name in OPS:
                s["op"] = OPS[name]
            elif name == "v_toggle_qdrive_engagement":
                s["qt_at"] = None if s["qt_at"] else now
            elif name == "v_ifcs_reset_gmeter_max":
                s["gpeak"] = 1.0
            elif name == "v_self_destruct":
                s["dead_at"] = now + 6
            elif name not in ACTIONS:
                return api_pb2.TRIGGER_GAME_ACTION_STATUS_UNKNOWN_ACTION
        print("  game action:", name)
        return api_pb2.TRIGGER_GAME_ACTION_STATUS_OK

    def frame(self):
        s, now = self.s, time.time()
        t = now - self.t0
        f = api_pb2.TelemetryStreamResponse()
        with self.lock:
            self.seq += 1
            f.header.sequence = self.seq
            f.header.game_time_unix_ms = int(now * 1000)
            f.game.state = T.GAME_STATE_IN_GAME
            f.game.game_mode = "SC_Default"
            dbg = f.game.debug
            dbg.fps = 58 + 6 * math.sin(t / 3)
            dbg.frame_time_ms = 1000 / dbg.fps
            dbg.network.ping_ms = 42 + 8 * math.sin(t / 5)
            dbg.network.packet_loss_percent = max(0.0, 0.4 * math.sin(t / 11))
            dbg.shard_name = "USE1-042"
            dbg.universe_time_unix_ms = int(now * 1000)

            if s["dead_at"] and now > s["dead_at"]:
                if now < s["dead_at"] + 8:
                    if not s.get("dead_sent"):
                        f.events.events.add(type=T.GameEvent.GAME_EVENT_TYPE_ACTOR_DEAD)
                        s["dead_sent"] = True
                    return f
                s.update(dead_at=None, dead_sent=False)
                f.events.events.add(type=T.GameEvent.GAME_EVENT_TYPE_ACTOR_RESPAWN)
                f.events.events.add(type=T.GameEvent.GAME_EVENT_TYPE_ACTOR_ENTER_SEAT)

            # gear and master mode take a moment
            if s["gear"] in (T.VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYING, T.VEHICLE_COMPONENT_DEPLOYMENT_STATE_RETRACTING) and now - s["gear_at"] > 2.5:
                s["gear"] = (T.VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYED if s["gear"] == T.VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYING
                             else T.VEHICLE_COMPONENT_DEPLOYMENT_STATE_RETRACTED)

            v = f.vehicle.state
            v.name, v.class_name, v.manufacturer = SHIP
            v.type = T.VEHICLE_TYPE_SPACESHIP
            v.lights_enabled = s["lights"]
            v.doors.open_state = T.VehicleDoorState.DOOR_OPEN_STATE_OPENED if s["doors"] else T.VehicleDoorState.DOOR_OPEN_STATE_CLOSED
            v.doors.lock_state = T.VehicleDoorState.DOOR_LOCK_STATE_LOCKED if s["locks"] else T.VehicleDoorState.DOOR_LOCK_STATE_UNLOCKED
            p = v.power
            p.powerplants = s["power"]
            p.engines, p.weapons = s["power"] and s["engines"], s["power"] and s["weapons"]
            p.shield_generators = p.shield_emitters = s["power"] and s["shields"]
            p.coolers = p.life_support = p.sensors = p.gravity_generators = s["power"]

            cyc = t % 90  # a 90 s loop: cruise, a fight, a quantum jump
            fight = 20 < cyc < 40
            qt = s["qt_at"] is not None or 55 < cyc < 80
            hit = fight and (int(t * 2) % 7 == 0)
            a = v.annunciators
            nom = T.VehicleAnnunciator.ANNUNCIATOR_STATE_NOMINAL
            off = T.VehicleAnnunciator.ANNUNCIATOR_STATE_OFF
            a.pwr = nom if s["power"] else T.VehicleAnnunciator.ANNUNCIATOR_STATE_MAJOR_ON
            a.wpn = nom if p.weapons else off
            a.thr = nom if p.engines else off
            a.shld = (T.VehicleAnnunciator.ANNUNCIATOR_STATE_MINOR_FLASHING if fight else nom) if p.shield_generators else off
            a.cool = T.VehicleAnnunciator.ANNUNCIATOR_STATE_MINOR_ON if fight and cyc > 32 else nom
            a.qdrv = nom
            a.radr = nom
            a.prox = T.VehicleAnnunciator.ANNUNCIATOR_STATE_MINOR_FLASHING if s["gear"] != T.VehicleComponentDeploymentState.Value("VEHICLE_COMPONENT_DEPLOYMENT_STATE_RETRACTED") and cyc < 6 else nom
            a.hit = T.VehicleAnnunciator.ANNUNCIATOR_STATE_MAJOR_FLASHING if hit else nom
            a.misl = T.VehicleAnnunciator.ANNUNCIATOR_STATE_MAJOR_FLASHING if 28 < cyc < 33 else nom

            fl = v.flight
            fl.state.is_landed = cyc < 4
            fl.state.gear = s["gear"]
            fl.state.vtol = T.VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYED if s["vtol"] else T.VEHICLE_COMPONENT_DEPLOYMENT_STATE_RETRACTED
            st = fl.settings
            for name, key in (("ifcs_g_safe", "gsafe"), ("ifcs_esp", "esp"), ("ifcs_coupled", "coupled"),
                              ("ifcs_speed_limiter", "limiter")):
                getattr(st, name).enabled = True
                getattr(st, name).active = s[key]
            for name in ("ifcs_core", "ifcs_stability", "ifcs_gravity_compensation", "ifcs_proximity_assist"):
                getattr(st, name).enabled = getattr(st, name).active = True
            st.ifcs_cruise_mode.enabled = True
            st.ifcs_cruise_mode.active = 10 < cyc < 20
            st.flight_light_amplification = s["lamp"]
            ins = fl.instruments
            speed = 0 if cyc < 4 else (1180 + 40 * math.sin(t) if not fight else 220 + 60 * math.sin(t * 1.7))
            if qt:
                speed = 0.15 * 299_792_458 * min(1, max(0, (cyc - 60) / 4)) if cyc > 60 else speed
            ins.speed = speed
            ins.heading = (t * 9) % 360
            ins.hydrogen_fuel = 0.82 - 0.003 * (cyc % 60)
            ins.quantum_fuel = 0.64 - (0.002 * (cyc - 60) if cyc > 60 else 0)
            g = 1 + (3.5 * abs(math.sin(t * 1.3)) if fight else 0.4 * abs(math.sin(t / 2)))
            s["gpeak"] = max(s["gpeak"], g)
            ins.g_meter.current, ins.g_meter.max = g, s["gpeak"]
            ins.boost.engaged = fight and math.sin(t) > 0.6
            ins.boost.output = 1.0 if ins.boost.engaged else 0.0
            ins.boost.reserves = 0.35 + 0.35 * math.cos(t / 4) + 0.3
            ins.boost.critical = ins.boost.reserves < 0.15
            if cyc < 15:
                alt = 12 + cyc * 380
                ins.altitude = alt
                ins.radar_altitude = max(0.0, alt - 40)
                ins.vertical_speed_indicator = 0 if cyc < 4 else 380
                ins.atmospheric_density = max(0.0, 1.1 - alt / 6000)
            v.shields.level = 0.4 + 0.6 * (0.5 + 0.5 * math.cos(t / 3)) if fight else 1.0
            v.shields.faces.extend([max(0.0, min(1.0, v.shields.level + d)) for d in
                                    (0.1, -0.35 * fight, 0.0, -0.15 * fight)])
            fixed = fixed_faces()
            if fixed:
                del v.shields.faces[:]
                v.shields.faces.extend(fixed)
                v.shields.level = sum(fixed) / len(fixed)
            v.health = 0.93 if not fight else 0.93 - 0.002 * (cyc - 20)
            v.master_mode.mode = s["master"]
            v.master_mode.spooled = now - s["master_at"] > 2.5
            q = v.quantum_travel
            if qt:
                c = cyc - 55 if s["qt_at"] is None else (now - s["qt_at"]) % 25
                q.destination.id, q.destination.display_name = "Stanton2_Orison", "Orison"
                if c < 5:
                    q.state = T.QUANTUM_TRAVEL_STATE_ALIGNING
                    q.spool_ratio, q.calibration_ratio = min(1, c / 3), min(1, c / 5)
                elif c < 22:
                    q.state = T.QUANTUM_TRAVEL_STATE_TRAVELING
                    q.spool_ratio = q.calibration_ratio = 1
                    q.eta_seconds = 22 - c
                    q.remaining_distance_m = (22 - c) * 2.9e9
                else:
                    q.state = T.QUANTUM_TRAVEL_STATE_COOLDOWN
            else:
                q.state = T.QUANTUM_TRAVEL_STATE_IDLE

            w = f.weapons
            w.preset_index, w.preset_name = 0, "All Weapons"
            w.settings.gimbals_locked = s["gimbals"]
            w.settings.staggered_fire = s["stagger"]
            for nm, pw in (("CF-227 Badger Repeater", True), ("CF-227 Badger Repeater", True),
                           ("M5A Cannon", p.weapons), ("Tarantula GT-870 Mk3", False)):
                w.weapons.add(name=nm, is_powered=pw and p.weapons, ready_to_fire=pw and p.weapons and s["master"] == T.VEHICLE_MASTER_MODE_SCM,
                              contained_in_preset=nm != "Tarantula GT-870 Mk3")
            w.countermeasures.add(type=T.Countermeasures.COUNTERMEASURE_TYPE_DECOY, amount=24 - (4 if fight else 0))
            w.countermeasures.add(type=T.Countermeasures.COUNTERMEASURE_TYPE_NOISE, amount=6)

            act = f.actor
            vt = act.vitals
            vt.health.current, vt.health.max = 92, 100
            vt.oxygen.current, vt.oxygen.max = 98, 100
            vt.hunger.current, vt.hunger.max = 61, 100
            vt.thirst.current, vt.thirst.max = 38, 100
            vt.body_temperature.current, vt.body_temperature.max = 37.0 + 0.4 * math.sin(t / 9), 42
            vt.heart_rate = 72 + (48 if fight else 0) + 4 * math.sin(t)
            vt.gravity = 1.0 if cyc < 15 else 0.0
            vt.pressure = 1.0
            act.environment.external_temperature = 21 if cyc < 15 else -270
            act.environment.breathable_atmosphere = cyc < 15
            ast = act.state
            ast.locomotion = T.ACTOR_LOCOMOTION_STATE_SEATED
            ast.crew_role = T.ACTOR_CREW_ROLE_PILOT
            ast.seat_name = "Pilot"
            ast.operator_mode = s["op"]
            ast.uec_balance = s["uec"]
            ast.player_name = "DemoPilot"
            ast.crime_stat = 0
            loc = ast.location
            for i, (lid, name) in enumerate((("Stanton", "Stanton"), ("Stanton2", "Crusader"),
                                              ("Stanton2_Orison", "Orison"))):
                if cyc < 15 or i < 2:
                    loc.hierarchy.add(id=lid, display_name=name)
            loc.jurisdiction.id, loc.jurisdiction.display_name = "Crusader", "Crusader Industries"
            loc.armistice_zone = cyc < 6
            ct = ast.tracked_contract
            ct.revision = 3
            if self.seq % 40 == 1:
                d = ct.details
                d.contract_id, d.title, d.giver_name = "c-1", "Cargo Haul: Orison to Seraphim", "Covalex Shipping"
                d.current_objective.text = "Deliver 3/5 boxes to Seraphim Station"
                d.objectives_completed, d.objectives_total = 1, 3
                d.ends_at_unix_ms = int((self.t0 + 3600) * 1000)

            ff = f.force_feedback
            ff.gunfire = 0.6 if hit else 0.0
        return f


def serve(port, passphrase):
    sim = Sim()

    def check(ctx):
        if dict(ctx.invocation_metadata()).get("authorization") != "Bearer " + passphrase:
            ctx.abort(grpc.StatusCode.UNAUTHENTICATED, "wrong passphrase")

    def stream(req, ctx):
        check(ctx)
        print("  client connected")
        while ctx.is_active():
            yield sim.frame()
            time.sleep(0.05)

    def trigger(req, ctx):
        check(ctx)
        return api_pb2.TriggerGameActionResponse(status=sim.act(req.action_name))

    def list_actions(req, ctx):
        check(ctx)
        return api_pb2.ListTriggerableActionsResponse(actions=[
            api_pb2.TriggerableAction(action_name=a, category="mock", holdable=a in HOLDABLE) for a in ACTIONS])

    handlers = grpc.method_handlers_generic_handler(SERVICE, {
        "TelemetryStream": grpc.unary_stream_rpc_method_handler(
            stream, request_deserializer=api_pb2.TelemetryStreamRequest.FromString,
            response_serializer=api_pb2.TelemetryStreamResponse.SerializeToString),
        "TriggerGameAction": grpc.unary_unary_rpc_method_handler(
            trigger, request_deserializer=api_pb2.TriggerGameActionRequest.FromString,
            response_serializer=api_pb2.TriggerGameActionResponse.SerializeToString),
        "ListTriggerableActions": grpc.unary_unary_rpc_method_handler(
            list_actions, request_deserializer=api_pb2.ListTriggerableActionsRequest.FromString,
            response_serializer=api_pb2.ListTriggerableActionsResponse.SerializeToString),
    })
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=8))
    server.add_generic_rpc_handlers((handlers,))
    server.add_insecure_port(f"127.0.0.1:{port}")
    server.start()
    return server, sim


# Name, class name and maker of the ship the fake game puts you in (--ship CLASS changes it).
SHIP = ("Kruger L-22 Alpha Wolf", "KRIG_L22_AlphaWolf", "Kruger Intergalactic")


FACES_FILE = None


def fixed_faces():
    """Shield levels from --faces-file (e.g. "1" or "1,.5,.2,0"), read each frame so tests can change them."""
    if not FACES_FILE:
        return None
    try:
        with open(FACES_FILE) as f:
            vals = [max(0.0, min(1.0, float(x))) for x in f.read().replace(" ", "").split(",") if x]
        return vals if len(vals) in (1, 2, 4) else None
    except (OSError, ValueError):
        return None


def main():
    global SHIP, FACES_FILE
    ap = argparse.ArgumentParser(description="Fake Star Citizen telemetry service")
    ap.add_argument("--ship", help="class name of the ship to fly, e.g. ANVL_Lightning_F8C")
    ap.add_argument("--port", type=int, default=2942)
    ap.add_argument("--passphrase", default="demo")
    ap.add_argument("--name", help="ship name the game shows, e.g. 'Aegis Avenger Titan'")
    ap.add_argument("--faces-file", help="file with fixed shield levels, e.g. '1' (one bubble) or '1,.5,.2,0' (front, back, left, right)")
    a = ap.parse_args()
    FACES_FILE = a.faces_file
    if a.ship:
        SHIP = (a.name or a.ship.replace("_", " "), a.ship, "")
    server, _ = serve(a.port, a.passphrase)
    print(f"Fake Star Citizen telemetry on 127.0.0.1:{a.port}, passphrase '{a.passphrase}'. Ctrl+C to stop.")
    try:
        server.wait_for_termination()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
