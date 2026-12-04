import type * as Three from "three";
import type { Exhibit } from "@/content/types";
import { Kit, loadFonts, readFonts } from "./kit";
import {
  EYE,
  START,
  WINGS,
  SPINE_BACK,
  SPINE_HALF,
  clampToWalkable,
  localToWorld,
  roomAt,
  routeThroughDoors,
  walkable,
  wingLayout,
  type Point2,
  type RoomId,
  type WingId,
  type WingLayout,
} from "./layout";
import { buildShell } from "./shell";
import { loadModels } from "./models";
import { HERO_STATION, HUNT_SPOTS, getStation } from "./stations";
import type { BuildCtx, CalmApi, FrameInfo, InstallationApi, InstallationCounts, Obstacle } from "./types";
import { buildAcces } from "./wings/acces";
import { buildChiffres } from "./wings/chiffres";
import { buildFrise } from "./wings/frise";
import { buildFutur } from "./wings/futur";
import { buildHall } from "./wings/hall";
import { buildSante } from "./wings/sante";
import { buildTable } from "./wings/table";

/*
 * The walkable 3D museum (three.js). Original implementation; the interaction model (drag to look,
 * click the floor to walk there, click a work to be walked up to it) follows common web 3D-gallery
 * conventions. The architecture lives in shell.ts, each wing in wings/*.ts, the clickable things
 * in stations.ts.
 */

const WALK_SPEED = 4;

export interface HoverInfo {
  /** A station id, or `chip:<id>` for a lost chip. */
  id: string;
  /** Pointer position relative to the canvas. */
  x: number;
  y: number;
}

export interface GalleryOptions {
  mode: "attract" | "walk";
  reducedMotion: boolean;
  calm: boolean;
  exhibits: Exhibit[];
  foundChips: string[];
}

export interface GalleryCallbacks {
  onHover?: (info: HoverInfo | null) => void;
  /** The visitor clicked a station (the page opens its panel) or empty floor (`null`). */
  onStation?: (id: string | null) => void;
  onRoom?: (room: RoomId) => void;
  onChip?: (id: string) => void;
  /** Called every frame with the visitor's position and heading (for the minimap). */
  onPose?: (x: number, z: number, yaw: number) => void;
}

export interface GalleryHandle {
  goToStation(id: string): void;
  goToWing(id: WingId): void;
  goToHall(): void;
  setMode(mode: "attract" | "walk"): void;
  setReducedMotion(reduced: boolean): void;
  setCalm(calm: boolean): void;
  setInstallation(counts: InstallationCounts): void;
  setFoundChips(ids: string[]): void;
  dispose(): void;
}

interface StationRuntime {
  stand: Three.Vector3;
  look: Three.Vector3;
}

export async function createGallery(
  container: HTMLElement,
  options: GalleryOptions,
  callbacks: GalleryCallbacks = {},
): Promise<GalleryHandle> {
  const THREE = await import("three");
  const fonts = readFonts();
  const [{ RoomEnvironment }, { mergeGeometries }, models] = await Promise.all([
    import("three/addons/environments/RoomEnvironment.js"),
    import("three/addons/utils/BufferGeometryUtils.js"),
    loadModels(THREE),
    loadFonts(fonts),
  ]);

  const state = { mode: options.mode, reduced: options.reducedMotion, calm: options.calm };

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "absolute inset-0 h-full w-full";
  canvas.style.touchAction = "none";
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0f0e0c");
  scene.fog = new THREE.Fog("#0f0e0c", 45, 120);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  scene.environmentIntensity = 0.38;
  scene.add(new THREE.HemisphereLight("#fff1dc", "#2a2219", 0.5));

  const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 220);
  camera.rotation.order = "YXZ";
  const player = new THREE.Vector3(START.x, EYE, START.z);
  let yaw = 0;
  let pitch = -0.03;
  let targetYaw = yaw;
  let targetPitch = pitch;

  // ---------- Build the museum ----------
  const kit = new Kit(THREE, fonts);
  kit.useMerge((geometries) => mergeGeometries(geometries, false));
  const shell = buildShell(kit, scene);
  const pickables: Three.Object3D[] = [...shell.floors, ...shell.blockers];
  const obstacles: Obstacle[] = [];
  const animators: ((frame: FrameInfo) => void)[] = [];
  const runtime = new Map<string, StationRuntime>();
  const markers = new Map<string, Three.Mesh>();
  const markerGeometry = new THREE.OctahedronGeometry(0.15);
  markerGeometry.scale(0.75, 1.15, 0.75);
  const markerMaterial = new THREE.MeshBasicMaterial({ color: "#e2bd72", toneMapped: false });

  const makeCtx = (root: Three.Group, wing: WingLayout | null): BuildCtx => ({
    THREE,
    kit,
    root,
    wing,
    exhibits: options.exhibits,
    station(id, object) {
      const meta = getStation(id);
      if (!meta) throw new Error(`Unknown station ${id}`);
      object.traverse((o) => {
        o.userData.station = id;
      });
      pickables.push(object);
      const marker = new THREE.Mesh(markerGeometry, markerMaterial);
      marker.position.set(meta.pos[0], meta.marker, meta.pos[1]);
      root.add(marker);
      markers.set(id, marker);
      const stand = localToWorld(wing, meta.stand[0], meta.stand[1]);
      const look = localToWorld(wing, meta.look[0], meta.look[2]);
      runtime.set(id, { stand: new THREE.Vector3(stand.x, EYE, stand.z), look: new THREE.Vector3(look.x, meta.look[1], look.z) });
    },
    obstacle(u, v, r) {
      const p = localToWorld(wing, u, v);
      obstacles.push({ x: p.x, z: p.z, r });
    },
    animate(fn) {
      animators.push(fn);
    },
    model(name) {
      const model = models.get(name);
      return model ? model.clone(true) : null;
    },
  });

  const hall = new THREE.Group();
  scene.add(hall);
  buildHall(makeCtx(hall, null));
  const apis: { installation: InstallationApi | null; calm: CalmApi | null } = { installation: null, calm: null };
  for (const wing of WINGS) {
    const ctx = makeCtx(shell.wingProps[wing.id], wing);
    switch (wing.id) {
      case "sante":
        buildSante(ctx);
        break;
      case "table":
        buildTable(ctx);
        break;
      case "chiffres":
        apis.installation = buildChiffres(ctx);
        break;
      case "frise":
        buildFrise(ctx);
        break;
      case "futur":
        buildFutur(ctx);
        break;
      case "acces":
        apis.calm = buildAcces(ctx);
        break;
    }
  }
  apis.calm?.setCalm(state.calm);

  // ---------- Lost chips ----------
  const chipGeometry = new THREE.CylinderGeometry(0.28, 0.28, 0.07, 28);
  const chipMaterial = new THREE.MeshStandardMaterial({ color: "#ffd23f", emissive: "#ffb000", emissiveIntensity: 0.9, metalness: 0.8, roughness: 0.25 });
  const hitGeometry = new THREE.SphereGeometry(0.62, 8, 6);
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
  interface Chip {
    id: string;
    group: Three.Group;
    world: Point2;
  }
  const chips: Chip[] = HUNT_SPOTS.map((spot) => {
    const wing = spot.wing === "hall" ? null : wingLayout(spot.wing);
    const world = localToWorld(wing, spot.pos[0], spot.pos[1]);
    const group = new THREE.Group();
    group.position.set(world.x, 0, world.z);
    const coin = new THREE.Mesh(chipGeometry, chipMaterial);
    coin.rotation.x = Math.PI / 2;
    coin.position.y = 0.62;
    group.add(coin);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 28), kit.glow("#fff3b0", 1.2));
    rim.position.y = 0.62;
    coin.add(rim);
    rim.rotation.x = Math.PI / 2;
    const glow = kit.beam("#ffd23f", 1.3, 0.55, 0.22);
    group.add(glow);
    const hit = new THREE.Mesh(hitGeometry, hitMaterial);
    hit.position.y = 0.62;
    hit.userData.chip = spot.id;
    group.add(hit);
    pickables.push(hit);
    scene.add(group);
    animators.push(({ now, reduced }) => {
      coin.position.y = 0.62 + (reduced ? 0 : Math.sin(now / 700 + world.x) * 0.06);
      group.rotation.y = reduced ? 0.5 : now / 900;
    });
    return { id: spot.id, group, world };
  });
  let found = new Set(options.foundChips);
  const refreshChips = () => {
    for (const chip of chips) chip.group.visible = !state.calm && !found.has(chip.id);
  };
  refreshChips();

  // ---------- Movement, collisions, routes ----------
  const constrain = (from: Three.Vector3, to: Three.Vector3): Three.Vector3 => {
    let x = to.x;
    let z = to.z;
    if (!walkable(x, z)) {
      if (walkable(x, from.z)) z = from.z;
      else if (walkable(from.x, z)) x = from.x;
      else {
        x = from.x;
        z = from.z;
      }
    }
    for (const o of obstacles) {
      const dx = x - o.x;
      const dz = z - o.z;
      const d = Math.hypot(dx, dz);
      if (d < o.r) {
        const k = o.r / (d || 1);
        x = o.x + dx * k;
        z = o.z + dz * k;
      }
    }
    if (!walkable(x, z)) {
      x = from.x;
      z = from.z;
    }
    return new THREE.Vector3(x, EYE, z);
  };

  /** Closest approach of an obstacle to the segment a→b: its distance and where along the segment. */
  const approach = (a: Point2, b: Point2, o: Obstacle) => {
    const sx = b.x - a.x;
    const sz = b.z - a.z;
    const lengthSq = sx * sx + sz * sz || 1;
    const t = Math.max(0, Math.min(1, ((o.x - a.x) * sx + (o.z - a.z) * sz) / lengthSq));
    const px = a.x + sx * t;
    const pz = a.z + sz * t;
    return { t, px, pz, d: Math.hypot(px - o.x, pz - o.z) };
  };

  /** Adds detour points so a straight segment never crosses a plinth or a statue. */
  const avoid = (a: Point2, b: Point2, depth = 4): Point2[] => {
    if (depth === 0) return [b];
    let hit: { o: Obstacle; px: number; pz: number; t: number } | null = null;
    for (const o of obstacles) {
      const r = approach(a, b, o);
      if (r.d < o.r + 0.15 && r.t > 0.02 && r.t < 0.98 && (!hit || r.t < hit.t)) hit = { o, px: r.px, pz: r.pz, t: r.t };
    }
    if (!hit) return [b];
    let dx = hit.px - hit.o.x;
    let dz = hit.pz - hit.o.z;
    let length = Math.hypot(dx, dz);
    if (length < 0.05) {
      dx = -(b.z - a.z);
      dz = b.x - a.x;
      length = Math.hypot(dx, dz) || 1;
    }
    const mid = clampToWalkable({
      x: hit.o.x + (dx / length) * (hit.o.r + 0.7),
      z: hit.o.z + (dz / length) * (hit.o.r + 0.7),
    });
    return [...avoid(a, mid, depth - 1), ...avoid(mid, b, depth - 1)];
  };

  const plan = (target: Point2): Three.Vector3[] => {
    const via = routeThroughDoors({ x: player.x, z: player.z }, target);
    const points: Point2[] = [];
    let from: Point2 = { x: player.x, z: player.z };
    for (const to of via) {
      points.push(...avoid(from, to));
      from = to;
    }
    return points.map((p) => new THREE.Vector3(p.x, EYE, p.z));
  };

  let waypoints: Three.Vector3[] = [];
  let stuck = 0;
  let lookTarget: Three.Vector3 | null = null;
  let pendingChip: Chip | null = null;
  const keys = new Set<string>();

  const lookAt = (point: Three.Vector3, from = player) => {
    const d = point.clone().sub(from);
    targetYaw = Math.atan2(-d.x, -d.z);
    targetPitch = Math.max(-0.5, Math.min(0.5, Math.atan2(d.y, Math.hypot(d.x, d.z))));
    while (targetYaw - yaw > Math.PI) targetYaw -= Math.PI * 2;
    while (targetYaw - yaw < -Math.PI) targetYaw += Math.PI * 2;
  };

  const walkTo = (target: Point2, look?: Three.Vector3) => {
    waypoints = plan(target);
    lookTarget = look ?? null;
    stuck = 0;
    if (state.reduced) {
      const last = waypoints[waypoints.length - 1] ?? new THREE.Vector3(target.x, EYE, target.z);
      player.copy(last);
      waypoints = [];
      if (look) {
        lookAt(look);
        yaw = targetYaw;
        pitch = targetPitch;
      }
    }
  };

  const goToStation = (id: string) => {
    const item = runtime.get(id);
    if (!item) return;
    pendingChip = null;
    walkTo({ x: item.stand.x, z: item.stand.z }, item.look);
  };

  const resetView = () => {
    waypoints = [];
    lookTarget = null;
    pendingChip = null;
    player.set(START.x, EYE, START.z);
    yaw = targetYaw = 0;
    pitch = targetPitch = -0.03;
  };

  // ---------- Pointer and keyboard ----------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pick = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    // The first hit that is actually drawn (far wings are hidden, not removed).
    return raycaster.intersectObjects(pickables, true).find((hit) => {
      for (let o: Three.Object3D | null = hit.object; o; o = o.parent) if (!o.visible) return false;
      return true;
    });
  };
  const idOf = (hit: Three.Intersection | undefined): { station?: string; chip?: string; floor: boolean } => ({
    station: hit?.object.userData.station as string | undefined,
    chip: hit?.object.userData.chip as string | undefined,
    floor: Boolean(hit?.object.userData.floor),
  });

  let down: { x: number; y: number; yaw: number; pitch: number } | null = null;
  let dragging = false;
  let hovered: string | null = null;
  let attractMouse = { x: 0, y: 0 };

  const setHovered = (id: string | null, x = 0, y = 0) => {
    if (id !== hovered) {
      hovered = id;
      canvas.style.cursor = id ? "pointer" : state.mode === "walk" ? "grab" : "default";
    }
    callbacks.onHover?.(id ? { id, x, y } : null);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (state.mode !== "walk") return;
    container.focus({ preventScroll: true });
    down = { x: e.clientX, y: e.clientY, yaw, pitch };
    dragging = false;
    canvas.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (state.mode === "attract") {
      const rect = canvas.getBoundingClientRect();
      attractMouse = {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((e.clientY - rect.top) / rect.height) * 2 - 1,
      };
      return;
    }
    if (down) {
      const dx = e.clientX - down.x;
      const dy = e.clientY - down.y;
      if (!dragging && Math.hypot(dx, dy) > 5) {
        dragging = true;
        canvas.style.cursor = "grabbing";
        lookTarget = null;
      }
      if (dragging) {
        // The scene follows the pointer, like dragging a map.
        yaw = targetYaw = down.yaw + dx * 0.0035;
        pitch = targetPitch = Math.max(-0.6, Math.min(0.6, down.pitch + dy * 0.0035));
      }
      return;
    }
    const hit = pick(e.clientX, e.clientY);
    const { station, chip } = idOf(hit);
    const rect = canvas.getBoundingClientRect();
    setHovered(station ?? (chip ? `chip:${chip}` : null), e.clientX - rect.left, e.clientY - rect.top);
  };
  const onPointerUp = (e: PointerEvent) => {
    if (state.mode !== "walk" || !down) return;
    const wasDrag = dragging;
    down = null;
    dragging = false;
    canvas.style.cursor = hovered ? "pointer" : "grab";
    if (wasDrag) return;
    const hit = pick(e.clientX, e.clientY);
    if (!hit) return;
    const { station, chip, floor } = idOf(hit);
    if (station) {
      callbacks.onStation?.(station);
      goToStation(station);
    } else if (chip) {
      const target = chips.find((c) => c.id === chip);
      if (target && target.group.visible) {
        callbacks.onStation?.(null);
        pendingChip = target;
        walkTo({ x: target.world.x, z: target.world.z });
      }
    } else if (floor) {
      callbacks.onStation?.(null);
      pendingChip = null;
      walkTo(clampToWalkable({ x: hit.point.x, z: hit.point.z }));
    }
  };
  const onWheel = (e: WheelEvent) => {
    if (state.mode !== "walk") return;
    e.preventDefault();
    const step = Math.max(-2, Math.min(2, -e.deltaY * 0.01));
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    waypoints = [];
    lookTarget = null;
    player.copy(constrain(player, player.clone().addScaledVector(forward, step)));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (state.mode !== "walk") return;
    const key = e.key.toLowerCase();
    if (["w", "a", "s", "d", "z", "q", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
      e.preventDefault();
      keys.add(key);
      waypoints = [];
      lookTarget = null;
      pendingChip = null;
    }
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  const onBlur = () => keys.clear();
  const onLeave = () => setHovered(null);

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  container.addEventListener("keydown", onKeyDown);
  container.addEventListener("keyup", onKeyUp);
  container.addEventListener("blur", onBlur);

  // ---------- Loop ----------
  const resize = () => {
    const { width, height } = container.getBoundingClientRect();
    renderer.setSize(Math.max(1, width), Math.max(1, height), false);
    camera.aspect = width / Math.max(1, height);
    camera.fov = camera.aspect < 0.8 ? 80 : 68;
    camera.updateProjectionMatrix();
  };
  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  let visible = true;
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
  });
  visibility.observe(container);

  // ---------- Quality: hide far wings, adapt the resolution to the device ----------
  /** Contents of a wing are drawn only when the visitor can see into it. */
  const updateVisibleWings = () => {
    const room = roomAt(player.x, player.z);
    const here = WINGS.find((w) => w.id === room);
    for (const wing of WINGS) {
      const doorX = wing.side * SPINE_HALF;
      const near = Math.hypot(player.x - doorX, player.z - wing.cz) < 24;
      const visible = here ? wing.id === here.id || wing.cz === here.cz : near;
      shell.wingProps[wing.id].visible = visible;
    }
  };
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(pixelRatio);
  let slowFrames = 0;
  const adaptQuality = (dt: number) => {
    // Lower the resolution step by step while frames take longer than ~22 ms.
    slowFrames = dt > 0.022 ? slowFrames + 1 : Math.max(0, slowFrames - 2);
    if (slowFrames > 45 && pixelRatio > 0.75) {
      pixelRatio = Math.max(0.75, pixelRatio - 0.25);
      renderer.setPixelRatio(pixelRatio);
      resize();
      slowFrames = 0;
    }
  };
  // Compile every material once, with every wing visible, so walking around never stutters.
  renderer.compile(scene, camera);

  let currentRoom: RoomId | "" = "";
  let last = performance.now();
  let frameId = 0;
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const frame: FrameInfo = { now: 0, dt: 0, reduced: state.reduced, hovered: null };

  const step = (now: number) => {
    frameId = requestAnimationFrame(step);
    const rawDt = (now - last) / 1000;
    const dt = Math.min(0.05, rawDt);
    last = now;
    if (!visible) return;
    if (rawDt < 0.2) adaptQuality(rawDt);

    if (state.mode === "attract") {
      // A slow walk down the gallery, turning with the mouse.
      const t = state.reduced ? 0.04 : (1 - Math.cos(now / 15000)) / 2;
      player.set(state.reduced ? 0 : Math.sin(now / 7000) * 0.9, EYE, START.z - t * (START.z - SPINE_BACK - 14));
      yaw += (attractMouse.x * -0.5 - yaw) * 0.05;
      pitch += (attractMouse.y * -0.18 - 0.02 - pitch) * 0.05;
    } else {
      forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      right.set(Math.cos(yaw), 0, -Math.sin(yaw));
      const move = new THREE.Vector3();
      if (keys.has("w") || keys.has("z") || keys.has("arrowup")) move.add(forward);
      if (keys.has("s") || keys.has("arrowdown")) move.sub(forward);
      if (keys.has("d")) move.add(right);
      if (keys.has("a") || keys.has("q")) move.sub(right);
      if (keys.has("arrowleft")) targetYaw = yaw += dt * 1.8;
      if (keys.has("arrowright")) targetYaw = yaw -= dt * 1.8;
      if (move.lengthSq() > 0) {
        move.normalize().multiplyScalar(WALK_SPEED * dt);
        player.copy(constrain(player, player.clone().add(move)));
      }
      if (waypoints.length > 0) {
        const goal = waypoints[0]!;
        const delta = goal.clone().sub(player);
        const distance = delta.length();
        const stride = WALK_SPEED * dt;
        if (distance <= stride) {
          player.copy(goal);
          waypoints.shift();
        } else {
          const before = player.clone();
          player.copy(constrain(player, player.clone().addScaledVector(delta.normalize(), stride)));
          // Give up on a goal that cannot be reached.
          stuck = player.distanceTo(before) < stride * 0.2 ? stuck + 1 : 0;
          if (stuck > 12) {
            waypoints = [];
            stuck = 0;
          }
          if (!lookTarget) lookAt(goal);
        }
      }
      if (lookTarget) lookAt(lookTarget);
      yaw += (targetYaw - yaw) * Math.min(1, dt * 6);
      pitch += (targetPitch - pitch) * Math.min(1, dt * 6);

      // Picking up a lost chip once the visitor has walked up to it.
      if (pendingChip && Math.hypot(player.x - pendingChip.world.x, player.z - pendingChip.world.z) < 1.5) {
        const chip = pendingChip;
        pendingChip = null;
        waypoints = [];
        found = new Set(found).add(chip.id);
        refreshChips();
        callbacks.onChip?.(chip.id);
      }
    }

    camera.position.copy(player);
    camera.rotation.set(pitch, yaw, 0);

    frame.now = now;
    frame.dt = dt;
    frame.reduced = state.reduced;
    frame.hovered = hovered;
    for (const animate of animators) animate(frame);
    for (const [id, marker] of markers) {
      const hot = hovered === id;
      marker.rotation.y = state.reduced ? 0.6 : now / 700;
      const base = getStation(id)!.marker;
      marker.position.y = base + (state.reduced ? 0 : Math.sin(now / 600 + marker.position.x) * 0.07);
      marker.scale.setScalar(hot ? 1.7 : 1);
    }

    updateVisibleWings();
    const room = roomAt(player.x, player.z) ?? "gallery";
    if (room !== currentRoom) {
      currentRoom = room;
      callbacks.onRoom?.(room);
    }
    callbacks.onPose?.(player.x, player.z, yaw);
    renderer.render(scene, camera);
  };
  frameId = requestAnimationFrame(step);

  return {
    goToStation,
    goToWing(id) {
      goToStation(HERO_STATION[id]);
    },
    goToHall() {
      pendingChip = null;
      walkTo({ x: 0, z: 6 }, new THREE.Vector3(0, 2.6, 3));
    },
    setMode(mode) {
      if (mode === state.mode) return;
      state.mode = mode;
      canvas.style.cursor = mode === "walk" ? "grab" : "default";
      if (mode === "walk") resetView();
    },
    setReducedMotion(reduced) {
      state.reduced = reduced;
    },
    setCalm(calm) {
      state.calm = calm;
      apis.calm?.setCalm(calm);
      refreshChips();
    },
    setInstallation(counts) {
      apis.installation?.update(counts);
    },
    setFoundChips(ids) {
      found = new Set(ids);
      refreshChips();
    },
    dispose() {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      visibility.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("wheel", onWheel);
      container.removeEventListener("keydown", onKeyDown);
      container.removeEventListener("keyup", onKeyUp);
      container.removeEventListener("blur", onBlur);
      const seen = new Set<unknown>();
      const free = (resource: { dispose(): void } | null | undefined) => {
        if (resource && !seen.has(resource)) {
          seen.add(resource);
          resource.dispose();
        }
      };
      scene.traverse((object) => {
        const mesh = object as Three.Mesh;
        free(mesh.geometry);
        const material = mesh.material as Three.Material | Three.Material[] | undefined;
        for (const m of Array.isArray(material) ? material : material ? [material] : []) {
          const textured = m as Three.MeshBasicMaterial;
          free(textured.map);
          free(m);
        }
      });
      free(environment);
      free(pmrem);
      renderer.dispose();
      canvas.remove();
    },
  };
}
