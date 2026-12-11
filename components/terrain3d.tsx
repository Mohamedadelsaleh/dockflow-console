"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/* The route map is a small 3D terrain, not a diagram: a noise heightfield with
   snow on the flats and rock on the steep faces, a rail corridor cut through it,
   the wagons and the orange box on the line, three pins, and the same room
   environment light as the container so the two panels agree. */

function hash2(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
function fbm(x: number, y: number, oct = 5) {
  let s = 0, amp = 0.5, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) { s += amp * vnoise(x * f, y * f); norm += amp; f *= 2.03; amp *= 0.5; }
  return s / norm;
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const corridorZ = (x: number) => 5.5 * Math.sin(x * 0.012) + 1.6 * Math.sin(x * 0.038 + 1.3);
const FLOOR = -0.8;
function height(x: number, z: number) {
  const d = Math.abs(z - corridorZ(x));
  const near = 0.45 + 0.55 * smooth(-4, -60, z);         // relief rises away from the camera
  const base = fbm(x * 0.034 + 11, z * 0.034 + 5);
  const ridge = 1 - Math.abs(fbm(x * 0.019 + 3, z * 0.019 + 9) * 2 - 1);
  const knobs = Math.pow(1 - Math.abs(fbm(x * 0.062 + 21, z * 0.062 + 13) * 2 - 1), 3);
  let h = (base * 5.4 + Math.pow(ridge, 1.7) * 17 + knobs * 11) * near;
  h *= 0.45 + 0.55 * smooth(0, 34, d);                   // the corridor floor stays low
  const cut = smooth(2.6, 11, d);                          // the corridor is cut through it
  return FLOOR + (h - FLOOR) * cut;
}

export function Terrain3D({ draw }: { draw: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const drawRef = useRef(draw);
  const tickRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";

    const HAZE = new THREE.Color(0xc9d6e2);
    const scene = new THREE.Scene();
    scene.background = HAZE;
    scene.fog = new THREE.Fog(HAZE, 120, 320);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.62;

    const camera = new THREE.PerspectiveCamera(30, 1.8, 1, 900);

    // ---- terrain: displaced grid, coloured by slope and height ----
    const geo = new THREE.PlaneGeometry(340, 240, 340, 240);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)));
    geo.computeVertexNormals();

    const nrm = geo.attributes.normal as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    const snow = new THREE.Color(0xf2f7fb);
    const rock = new THREE.Color(0x4e565f);
    const ballast = new THREE.Color(0x6f7378);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const slope = 1 - Math.max(0, nrm.getY(i));
      c.copy(snow).lerp(rock, smooth(0.07, 0.4, slope));
      const d = Math.abs(z - corridorZ(x));
      if (d < 3.6) c.lerp(ballast, 1 - smooth(2.4, 3.6, d));
      const lift = Math.min(1, Math.max(0, (y - FLOOR) / 13));
      const grain = 0.88 + 0.12 * fbm(x * 0.5 + 7, z * 0.5 + 3, 3);
      const k = (0.62 + 0.38 * lift) * grain;
      col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));

    const terrain = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.0 })
    );
    terrain.receiveShadow = true;
    terrain.castShadow = true;
    scene.add(terrain);

    // ---- rail corridor: ballast ribbon and two rails following the curve ----
    const ribbon = (width: number, dy: number, off: number, color: number, rough: number) => {
      const g = new THREE.PlaneGeometry(340, width, 400, 1);
      g.rotateX(-Math.PI / 2);
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        p.setZ(i, p.getZ(i) + corridorZ(x) + off);
        p.setY(i, FLOOR + dy);
      }
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.15 }));
      m.receiveShadow = true;
      scene.add(m);
      return m;
    };
    ribbon(2.6, 0.05, 0, 0x55595d, 0.95);
    ribbon(0.4, 0.14, -0.72, 0x2b3034, 0.4);
    ribbon(0.4, 0.14, 0.72, 0x2b3034, 0.4);

    // ---- the train on the line ----
    const train = new THREE.Group();
    scene.add(train);
    const wagonMat = new THREE.MeshStandardMaterial({ color: 0x9aa2aa, roughness: 0.6, metalness: 0.2 });
    const wagonDark = new THREE.MeshStandardMaterial({ color: 0x2c3136, roughness: 0.7, metalness: 0.3 });
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xd84a10, roughness: 0.5, metalness: 0.05 });
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group();
      const deck = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.6, 3.2), wagonDark);
      deck.castShadow = true; deck.receiveShadow = true;
      g.add(deck);
      if (i !== 3) {
        const orange = i === 2;
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(9.2, orange ? 3.9 : 3.4, 2.9),
          orange ? boxMat : wagonMat
        );
        box.position.y = (orange ? 2.25 : 2.0); box.castShadow = true; box.receiveShadow = true;
        g.add(box);
      }
      g.position.y = FLOOR + 0.6;
      train.add(g);
    }
    const placeTrain = (u: number) => {
      const x0 = -22.8 + (u - 0.5) * 8;
      for (let i = 0; i < train.children.length; i++) {
        const g = train.children[i] as THREE.Group;
        const x = x0 + i * 11.4;
        const dz = corridorZ(x + 0.5) - corridorZ(x - 0.5);
        g.position.set(x, FLOOR + 0.6, corridorZ(x));
        g.rotation.y = -Math.atan2(dz, 1);
      }
    };
    placeTrain(drawRef.current);

    // ---- three pins standing on the terrain beside the line ----
    const pins: THREE.Group[] = [];
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xec4e36, roughness: 0.42, metalness: 0.0 });
    const dotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const PIN_X = [-36, -4, 30];
    for (const px of PIN_X) {
      const g = new THREE.Group();
      const head = new THREE.Mesh(new THREE.SphereGeometry(1.8, 24, 18), pinMat);
      head.castShadow = true;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4.6, 22), pinMat);
      tip.rotation.x = Math.PI; tip.position.y = -2.3; tip.castShadow = true;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12), dotMat);
      dot.position.set(0, 0.1, 1.5);
      g.add(head, tip, dot);
      const z = corridorZ(px) - (px === -4 ? 11.5 : 7.5);
      g.position.set(px, height(px, z) + 5.0, z);
      g.scale.setScalar(0.001);
      g.visible = false;
      scene.add(g);
      pins.push(g);
    }
    const placePins = (u: number) => {
      const at = [0.02, 0.2, 0.4];
      pins.forEach((g, i) => {
        const k = Math.min(1, Math.max(0, (u - at[i]) / 0.12));
        g.visible = k > 0.001;
        const pop = 0.55 + 0.45 * k + 0.12 * Math.sin(Math.PI * Math.min(1, k));
        g.scale.setScalar(k <= 0 ? 0.001 : pop);
      });
    };
    placePins(drawRef.current);

    // ---- light: one soft key with a shadow, sky fill from the room env ----
    const key = new THREE.DirectionalLight(0xfff4e8, 1.55);
    key.position.set(-62, 96, 52);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 20;
    key.shadow.camera.far = 620;
    key.shadow.camera.left = -110;
    key.shadow.camera.right = 110;
    key.shadow.camera.top = 95;
    key.shadow.camera.bottom = -95;
    key.shadow.bias = -0.0012;
    scene.add(key);
    scene.add(new THREE.HemisphereLight(0xe6f0fa, 0x9aa4ae, 0.5));

    const camPos = new THREE.Vector3(48.7, 92.9, 59.8);
    const camTarget = new THREE.Vector3(6, 0, 1);
    camera.position.copy(camPos);
    camera.lookAt(camTarget);

    const resize = () => {
      const w = host.clientWidth || 1, h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const tick = () => {
      placeTrain(drawRef.current);
      placePins(drawRef.current);
      renderer.render(scene, camera);
    };
    tickRef.current = tick;
    tick();

    return () => {
      ro.disconnect();
      tickRef.current = null;
      envRT.dispose(); pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    drawRef.current = draw;
    tickRef.current?.();
  }, [draw]);

  return <div ref={ref} style={{ position: "absolute", inset: 0 }} />;
}
