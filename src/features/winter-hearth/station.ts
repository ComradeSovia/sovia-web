import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { stationAtmosphere } from "./station-atmosphere";

export type Hint =
  | "explore"
  | "takeWood"
  | "takeKettle"
  | "takeCup"
  | "openDoor"
  | "insertWood"
  | "aimKettle"
  | "raiseCup"
  | "crackle"
  | "pouring"
  | "drinking"
  | "emptyCup"
  | "perfect"
  | "short"
  | "cool"
  | "hot"
  | "spilled";
export type Reading = {
  temperature: number;
  fill: number;
  cups: number;
  hint: Hint;
  pouring: boolean;
};
type Prop = {
  kind: "wood" | "kettle" | "cup";
  node: T.Object3D;
  rest: T.Vector3;
  fuelTime: number;
};

function releaseScene(root: T.Object3D) {
  const materials = new Set<T.Material>(),
    textures = new Set<T.Texture>(),
    geometries = new Set<T.BufferGeometry>();
  root.traverse((node) => {
    if (!(node instanceof T.Mesh || node instanceof T.Points)) return;
    geometries.add(node.geometry);
    for (const m of Array.isArray(node.material)
      ? node.material
      : [node.material])
      materials.add(m);
  });
  for (const m of materials) {
    for (const item of Object.values(m))
      if (item instanceof T.Texture) textures.add(item);
    m.dispose();
  }
  for (const t of textures) {
    t.dispose();
    t.source.data?.close?.();
  }
  for (const g of geometries) g.dispose();
}

export async function openStation(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  update: (reading: Reading) => void,
) {
  const response = await fetch("/assets/winter-hearth/broadcast-room.glb", {
    signal,
  });
  if (!response.ok) throw new Error("Station model unavailable");
  const { scene: room } = await new GLTFLoader().parseAsync(
    await response.arrayBuffer(),
    "",
  );
  if (signal.aborted) {
    releaseScene(room);
    throw new DOMException("Aborted", "AbortError");
  }
  const scene = new T.Scene();
  scene.add(room);
  scene.background = new T.Color(0x8296ab);
  function node(name: string) {
    const obj = room.getObjectByName(name);
    if (!obj) throw new Error(`Missing station object: ${name}`);
    return obj;
  }
  const door = node("StoveDoor"),
    mouth = node("Firebox").position.clone(),
    mount = node("KettleMount");
  const cup = node("TeaCup"),
    kettle = node("Kettle"),
    stoveTop = kettle.position.clone();
  const props: Prop[] = [
    cup,
    kettle,
    ...Array.from({ length: 6 }, (_, i) => node(`Fuel${i}`)),
  ].map((obj) => ({
    node: obj,
    kind: obj === cup ? "cup" : obj === kettle ? "kettle" : "wood",
    rest: obj.position.clone(),
    fuelTime: 0,
  }));
  const byNode = new Map(props.map((p) => [p.node, p]));
  let renderer: T.WebGLRenderer;
  try {
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "low-power",
    });
  } catch (error) {
    releaseScene(room);
    throw error;
  }
  const view = new T.PerspectiveCamera(53, 1, 0.035, 40);
  const orbit = new OrbitControls(view, canvas);
  orbit.enableDamping = false;
  orbit.minDistance = 0.72;
  orbit.maxDistance = 3.95;
  orbit.minPolarAngle = 0.65;
  orbit.maxPolarAngle = 1.73;
  orbit.rotateSpeed = 0.68;
  orbit.zoomSpeed = 0.7;
  orbit.target.set(0.03, 0.91, -0.38);
  view.position.set(1.53, 1.73, 2.72);
  orbit.update();
  orbit.saveState();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const pmrem = new T.PMREMGenerator(renderer),
    studio = new RoomEnvironment(),
    env = pmrem.fromScene(studio, 0);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.31;
  studio.dispose();
  pmrem.dispose();
  const hemisphere = new T.HemisphereLight(0xa8c6eb, 0x987557, 0.64);
  scene.add(hemisphere);
  const lamp = new T.SpotLight(0xffdbad, 26, 9, 1.25, 0.65, 2);
  lamp.position.set(-1.19, 2.03, -1.36);
  lamp.target.position.set(0.35, 0.3, 0.28);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.bias = -0.0005;
  lamp.shadow.normalBias = 0.012;
  scene.add(lamp, lamp.target);
  const fillLight = new T.PointLight(0xffce96, 4.8, 7, 2);
  fillLight.position.set(1.72, 2.26, 1.45);
  scene.add(fillLight);
  const snowLight = new T.PointLight(0xa4c6ff, 4, 7, 2);
  snowLight.position.set(-1.65, 2.35, -2.05);
  scene.add(snowLight);
  room.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.receiveShadow = true;
      o.castShadow = true;
      if (o.material instanceof T.MeshStandardMaterial && o.material.map) {
        if (o.material.name === "Fir branches") {
          o.material.transparent = false;
          o.material.alphaTest = 0.42;
          o.material.depthWrite = true;
          o.material.side = T.DoubleSide;
          o.castShadow = false;
        }
        o.material.map.anisotropy = Math.min(
          4,
          renderer.capabilities.getMaxAnisotropy(),
        );
      }
    }
  });
  const animateRoom = stationAtmosphere(scene, mouth, cup);
  const ray = new T.Raycaster(),
    pointer = new T.Vector2(),
    dragPlane = new T.Plane(),
    dragTarget = new T.Vector3(),
    goal = new T.Vector3(),
    offset = new T.Vector3(),
    worldTip = new T.Vector3(),
    cupRim = new T.Vector3(),
    direction = new T.Vector3();
  const spout = new T.Vector3(0, -0.048, -0.456);
  let held: Prop | null = null,
    hover: Hint = "explore",
    aim = false,
    raised = false,
    pinnedDoor = false;
  let fuel = 0.34,
    temperature = 76,
    liquid = 0,
    brew = 76,
    overflow = false,
    cups = 0;
  let returning: Prop | null = null,
    drinkTime = 0,
    drinkStart = 0,
    notice: Hint = "explore",
    noticeUntil = 0;
  let id: number | null = null,
    downX = 0,
    downY = 0,
    existingGrip = false,
    startHeight = 0,
    keyboard = false;
  let time = 0,
    prev = 0,
    frame = 0,
    onScreen = false,
    disposed = false,
    previous = "",
    lastRead = 0;
  const keys = new Set<string>(),
    mQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const say = (hint: Hint, seconds = 2.4) => {
    notice = hint;
    noticeUntil = time + seconds;
  };
  const doorGoal = () =>
    pinnedDoor || held?.kind === "wood" || props.some((p) => p.fuelTime > 17);
  const targetMin = new T.Vector3(-2.9, 0.38, -1.95);
  const targetMax = new T.Vector3(2.9, 1.99, 3.15);
  const cameraMin = new T.Vector3(-3.52, 0.32, -2.39);
  const cameraMax = new T.Vector3(3.52, 2.93, 3.89);
  const handMin = new T.Vector3(-2.9, 0.15, -2.1);
  const handMax = new T.Vector3(2.9, 2.7, 3.45);
  function bounds() {
    orbit.target.clamp(targetMin, targetMax);
    view.position.clamp(cameraMin, cameraMax);
    view.lookAt(orbit.target);
  }
  function setPointer(e: PointerEvent) {
    const b = canvas.getBoundingClientRect();
    pointer.set(
      ((e.clientX - b.left) / b.width) * 2 - 1,
      1 - ((e.clientY - b.top) / b.height) * 2,
    );
    ray.setFromCamera(pointer, view);
  }
  function visibleHit() {
    return ray.intersectObject(room, true).find((h) => {
      for (let a: T.Object3D | null = h.object; a; a = a.parent) {
        if (!a.visible || a === held?.node) return false;
      }
      return true;
    });
  }
  function selection() {
    const hit = visibleHit();
    for (let a: T.Object3D | null = hit?.object ?? null; a; a = a.parent) {
      if (a === door) return "door";
      const p = byNode.get(a);
      if (p && !p.fuelTime) return p;
    }
    return null;
  }
  function pick(p: Prop) {
    if (drinkTime > 0 || p.fuelTime > 0) return;
    if (returning) {
      returning.node.position.copy(returning.rest);
      returning.node.rotation.set(0, 0, 0);
      returning = null;
    }
    held = p;
    aim = false;
    raised = false;
    noticeUntil = 0;
    startHeight = pointer.y;
    view.getWorldDirection(direction);
    dragPlane.setFromNormalAndCoplanarPoint(direction, p.node.position);
    dragTarget.copy(p.node.position);
    dragTarget.y += 0.09;
    orbit.enabled = false;
    canvas.style.cursor = "grabbing";
  }
  function aimAt(target: T.Vector3, radius: number) {
    if (ray.ray.distanceToPoint(target) > radius) return false;
    const hit = visibleHit();
    return (
      !hit || hit.distance > view.position.distanceTo(target) - radius * 1.6
    );
  }
  function followHand() {
    if (!held || keyboard) return;
    ray.setFromCamera(pointer, view);
    if (ray.ray.intersectPlane(dragPlane, goal)) dragTarget.copy(goal);
    dragTarget.clamp(handMin, handMax);
    if (held.kind === "wood")
      aim = view.position.z > mouth.z && aimAt(mouth, 0.29);
    if (held.kind === "kettle") {
      cupRim.copy(cup.position);
      cupRim.y += 0.19;
      aim = aimAt(cupRim, 0.22) || aimAt(cup.position, 0.18);
    }
    if (held.kind === "cup")
      raised = pointer.y > 0.55 || pointer.y - startHeight > 0.55;
  }
  function finishGrip(place = true) {
    if (!held) return;
    const p = held;
    if (p.kind === "wood" && aim) {
      fuel = Math.min(1, fuel + 0.43);
      p.fuelTime = 18;
      p.node.rotation.set(0.1, 1.1, 0.15);
      say("crackle");
    } else {
      if (place && p.kind === "kettle" && !aim && !keyboard) {
        const hit = visibleHit();
        if (
          hit &&
          Math.abs(hit.point.x - 0.58) < 0.57 &&
          Math.abs(hit.point.z - 0.94) < 0.25 &&
          Math.abs(hit.point.y - 0.59) < 0.03 &&
          Math.hypot(
            hit.point.x - cup.position.x,
            hit.point.z - cup.position.z,
          ) > 0.28
        )
          p.rest.set(hit.point.x, 0.86, hit.point.z);
        else if (aimAt(stoveTop, 0.52)) p.rest.copy(stoveTop);
      }
      returning = p;
    }
    held = null;
    aim = false;
    raised = false;
    keyboard = false;
    orbit.enabled = true;
    canvas.style.cursor = "grab";
  }
  function taste(): Hint {
    if (overflow) return "spilled";
    if (Math.round(liquid * 100) < 75) return "short";
    if (Math.round(brew) < 80) return "cool";
    if (Math.round(brew) > 92) return "hot";
    return "perfect";
  }
  function sip() {
    if (liquid < 0.015) {
      say("emptyCup");
      finishGrip();
      return;
    }
    const result = taste();
    if (result === "perfect") cups++;
    drinkTime = 1.05;
    drinkStart = liquid;
    say(result, 3.7);
    held = null;
    raised = false;
    aim = false;
    keyboard = false;
    orbit.enabled = false;
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || drinkTime > 0) return;
    canvas.focus({ preventScroll: true });
    setPointer(e);
    existingGrip = !!held;
    if (!held) {
      const p = selection();
      if (!p) return;
      if (p === "door") {
        pinnedDoor = !pinnedDoor;
        e.stopImmediatePropagation();
        return;
      }
      pick(p);
    }
    id = e.pointerId;
    downX = e.clientX;
    downY = e.clientY;
    canvas.setPointerCapture(id);
    e.stopImmediatePropagation();
    e.preventDefault();
  }
  function move(e: PointerEvent) {
    if (!e.isPrimary) return;
    setPointer(e);
    if (held) {
      if (id !== null || !keyboard) followHand();
      return;
    }
    if (e.buttons) return;
    const p = selection();
    hover =
      p === "door"
        ? "openDoor"
        : p?.kind === "cup"
          ? "takeCup"
          : p?.kind === "wood"
            ? "takeWood"
            : p?.kind === "kettle"
              ? "takeKettle"
              : "explore";
    canvas.style.cursor = p ? "grab" : "move";
  }
  function up(e: PointerEvent) {
    if (id !== e.pointerId) return;
    setPointer(e);
    followHand();
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY) > 5;
    if (held && (moved || existingGrip)) {
      if (held.kind === "cup" && raised) sip();
      else finishGrip();
    }
    id = null;
    if (canvas.hasPointerCapture(e.pointerId))
      canvas.releasePointerCapture(e.pointerId);
    e.stopImmediatePropagation();
  }
  function cancel() {
    aim = false;
    raised = false;
    id = null;
    keys.clear();
    finishGrip(false);
    previous = "";
    update({
      temperature: Math.round(temperature),
      fill: Math.min(100, Math.round(liquid * 100)),
      cups,
      hint: "explore",
      pouring: false,
    });
  }
  function keydown(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    if (
      ![
        "arrowleft",
        "arrowright",
        "arrowup",
        "arrowdown",
        "w",
        "a",
        "s",
        "d",
        "1",
        "2",
        "3",
        " ",
        "escape",
        "home",
      ].includes(k)
    )
      return;
    e.preventDefault();
    if (k === "escape") {
      cancel();
      return;
    }
    if (k === "home") {
      cancel();
      orbit.reset();
      return;
    }
    if (e.repeat) return;
    if (["1", "2", "3"].includes(k)) {
      cancel();
      const kind = k === "1" ? "wood" : k === "2" ? "kettle" : "cup";
      const p = props.find((p) => p.kind === kind && !p.fuelTime);
      if (p) {
        pick(p);
        keyboard = true;
      }
    } else if (k === " " && held) {
      keyboard = true;
      if (held.kind === "wood") {
        aim = true;
        finishGrip();
      } else if (held.kind === "cup") raised = true;
      else aim = true;
    } else keys.add(k);
  }
  function keyup(e: KeyboardEvent) {
    keys.delete(e.key.toLowerCase());
    if (e.key === " " && keyboard && held?.kind === "kettle") finishGrip();
  }
  function restore() {
    cancel();
    orbit.reset();
    bounds();
  }
  function listen<K extends keyof HTMLElementEventMap>(
    event: K,
    fn: (e: HTMLElementEventMap[K]) => void,
    capture = false,
  ) {
    canvas.addEventListener(event, fn, { capture, signal });
  }
  listen("pointerdown", down, true);
  listen("pointermove", move);
  listen("pointerup", up, true);
  listen("pointercancel", cancel);
  listen("keydown", keydown);
  listen("keyup", keyup);
  listen("blur", cancel);
  listen("pointerleave", () => {
    hover = "explore";
  });
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    view.aspect = w / h;
    view.fov = w / h < 1 ? 67 : 52;
    view.updateProjectionMatrix();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();
  function cameraStep(dt: number) {
    if (!orbit.enabled) return;
    if (keys.size) {
      offset.copy(view.position).sub(orbit.target);
      const sphere = new T.Spherical().setFromVector3(offset);
      sphere.theta +=
        dt *
        1.15 *
        (Number(keys.has("arrowleft")) - Number(keys.has("arrowright")));
      sphere.phi = T.MathUtils.clamp(
        sphere.phi +
          dt * (Number(keys.has("arrowdown")) - Number(keys.has("arrowup"))),
        orbit.minPolarAngle,
        orbit.maxPolarAngle,
      );
      offset.setFromSpherical(sphere);
      view.getWorldDirection(direction);
      direction.y = 0;
      direction.normalize();
      goal
        .copy(direction)
        .multiplyScalar(dt * (Number(keys.has("w")) - Number(keys.has("s"))));
      direction.cross(view.up);
      goal.addScaledVector(
        direction,
        dt * (Number(keys.has("d")) - Number(keys.has("a"))),
      );
      orbit.target.add(goal);
      view.position.copy(orbit.target).add(offset);
    }
    orbit.update();
    bounds();
  }
  function render(now: number) {
    frame = 0;
    if (disposed || !onScreen || document.hidden) return;
    frame = requestAnimationFrame(render);
    if (now - prev < 1000 / 32) return;
    const dt = Math.min(0.09, (now - prev) / 1000);
    prev = now;
    time += dt;
    const blend = 1 - Math.exp(-dt * 19);
    cameraStep(dt);
    door.rotation.y = T.MathUtils.lerp(
      door.rotation.y,
      doorGoal() ? -1.65 : 0,
      blend * 0.6,
    );
    for (const [i, p] of props.entries()) {
      if (!p.fuelTime) continue;
      p.fuelTime = Math.max(0, p.fuelTime - dt);
      goal.copy(mouth);
      goal.x += ((i % 3) - 1) * 0.12;
      goal.z -= 0.16;
      goal.y -= 0.11 - (i % 2) * 0.05;
      p.node.position.lerp(goal, blend * 0.65);
      p.node.scale.setScalar(0.22 + (0.78 * p.fuelTime) / 18);
      if (!p.fuelTime) {
        p.node.position.copy(p.rest);
        p.node.rotation.set(0, 0, 0);
        p.node.scale.setScalar(1);
      }
    }
    if (returning) {
      returning.node.position.lerp(returning.rest, blend * 0.65);
      returning.node.quaternion.slerp(identity, blend * 0.65);
      if (
        returning.node.position.distanceToSquared(returning.rest) < 0.00002 &&
        returning.node.quaternion.angleTo(identity) < 0.015
      ) {
        returning.node.position.copy(returning.rest);
        returning.node.quaternion.identity();
        returning = null;
      }
    }
    fuel = Math.max(0.11, fuel - dt * 0.0045);
    const onStove =
      held?.kind !== "kettle" &&
      kettle.position.distanceToSquared(stoveTop) < 0.016;
    temperature +=
      (onStove
        ? Math.min(99, 57 + fuel * 56) - temperature
        : 58 - temperature) *
      (1 - Math.exp(-dt * (onStove ? 0.19 : 0.009)));
    let flow = false;
    if (held) {
      const p = held;
      goal.copy(dragTarget);
      if (p.kind === "wood" && aim)
        goal.copy(mouth).addScaledVector(front, 0.08);
      if (p.kind === "cup" && raised) {
        goal.set(0.025, -0.12, -0.32).applyMatrix4(view.matrixWorld);
        p.node.quaternion.slerp(view.quaternion, blend);
        if (p.node.position.distanceTo(goal) < 0.09) sip();
      }
      if (p.kind === "kettle") {
        kettle.rotation.z = T.MathUtils.lerp(
          kettle.rotation.z,
          aim ? 0.94 : 0,
          blend,
        );
        if (aim) {
          kettle.updateMatrixWorld(true);
          worldTip.copy(spout);
          mount.localToWorld(worldTip);
          offset.copy(worldTip).sub(kettle.position);
          goal.copy(cup.position);
          goal.y += 0.395;
          goal.sub(offset);
        }
      }
      p.node.position.lerp(goal, blend);
      if (p.kind === "kettle" && aim) {
        kettle.updateMatrixWorld(true);
        worldTip.copy(spout);
        mount.localToWorld(worldTip);
        flow =
          Math.hypot(worldTip.x - cup.position.x, worldTip.z - cup.position.z) <
            0.085 &&
          worldTip.y > cup.position.y + 0.19 &&
          worldTip.y < cup.position.y + 0.49 &&
          kettle.rotation.z > 0.78;
        if (flow) {
          const add = dt * 0.255;
          brew = (brew * liquid + temperature * add) / (liquid + add);
          liquid = Math.min(1.09, liquid + add);
          if (liquid > 1) overflow = true;
          if (liquid >= 1.09) {
            finishGrip();
            say("spilled");
            flow = false;
          }
        }
      }
    }
    if (drinkTime > 0) {
      drinkTime = Math.max(0, drinkTime - dt);
      goal.set(0.02, -0.105, -0.31).applyMatrix4(view.matrixWorld);
      cup.position.lerp(goal, blend);
      cup.quaternion.copy(view.quaternion);
      cup.rotateX(0.48 * Math.sin((1 - drinkTime / 1.05) * Math.PI));
      liquid = (drinkStart * drinkTime) / 1.05;
      if (!drinkTime) {
        liquid = 0;
        overflow = false;
        returning = props[0];
        orbit.enabled = true;
      }
    }
    animateRoom(dt, fuel, liquid, flow ? worldTip : null, view, mQuery.matches);
    renderer.render(scene, view);
    if (time - lastRead > 0.09) {
      const hint: Hint =
        drinkTime > 0
          ? "drinking"
          : flow
            ? "pouring"
            : held?.kind === "wood"
              ? "insertWood"
              : held?.kind === "kettle"
                ? "aimKettle"
                : held?.kind === "cup"
                  ? "raiseCup"
                  : time < noticeUntil
                    ? notice
                    : hover;
      const state = {
        temperature: Math.round(temperature),
        fill: Math.min(100, Math.round(liquid * 100)),
        cups,
        hint,
        pouring: flow,
      };
      const signature = JSON.stringify(state);
      if (signature !== previous) {
        previous = signature;
        update(state);
      }
      lastRead = time;
    }
  }
  const identity = new T.Quaternion(),
    front = new T.Vector3(0, 0, 1);
  function wake() {
    if (!frame && !disposed && onScreen && !document.hidden) {
      prev = performance.now();
      frame = requestAnimationFrame(render);
    }
  }
  const observer = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (!onScreen) cancel();
    wake();
  });
  observer.observe(canvas);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) cancel();
      else wake();
    },
    { signal },
  );
  signal.addEventListener(
    "abort",
    () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      orbit.dispose();
      env.dispose();
      lamp.shadow.dispose();
      releaseScene(scene);
      renderer.dispose();
    },
    { once: true },
  );
  return restore;
}
