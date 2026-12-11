"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* A 53ft container double-stacked on an 80ft intermodal flatcar.
   The corrugation is real geometry: each long wall is a run of shallow
   trapezoid ribs extruded to the full height, merged into one mesh. The
   whole thing sits in a room environment so the paint and the steel have
   something to reflect. */

const L = 16.154, W = 2.591;            // length and width as printed on the box
const H = L / 3.4;                      // the reference draws the box at about 3.4 : 1, not a real 53ft box
const HH_O = H * 0.95, HH_W = H * 1.35;  // their split: white box about half the panel, orange about a third  // the orange box is drawn a touch taller than the white one
const RIB_P_O = 0.16, RIB_D_O = 0.105;   // orange wall: fine corrugation
const RIB_P_W = 0.36, RIB_D_W = 0.14;  // white wall: coarser and deeper, catches a shadow on one side

function ribbedWall(len: number, height: number, period: number, depth: number) {
  const geos: THREE.BufferGeometry[] = [];
  const n = Math.max(2, Math.round(len / period));
  const p = len / n;
  for (let i = 0; i < n; i++) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(p * 0.2, depth);
    s.lineTo(p * 0.8, depth);
    s.lineTo(p, 0);
    s.lineTo(0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: height, bevelEnabled: false, steps: 1 });
    g.rotateX(-Math.PI / 2);                 // extrusion axis becomes +Y
    g.translate(-len / 2 + i * p, 0, 0);
    geos.push(g);
  }
  const merged = mergeGeometries(geos, false)!;
  geos.forEach((g) => g.dispose());
  return merged;
}

/* Grades the paint so the wall is not one even fill: darker toward the top of
   the wall and toward the far end, exactly as the reference frame reads. */
function gradeWall(geo: THREE.BufferGeometry, height: number, len: number, kY: number, kX: number) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const ty = Math.min(1, Math.max(0, pos.getY(i) / height));
    const tx = Math.min(1, Math.max(0, (pos.getX(i) + len / 2) / len));
    const f = (1 - kY * ty) * (1 - kX * tx);
    col[i * 3] = f; col[i * 3 + 1] = f; col[i * 3 + 2] = f;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return geo;
}

function decal(width: number, height: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = width; c.height = height;
  const g = c.getContext("2d")!;
  draw(g, width, height);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}


/* Lays a plane onto the corrugation: every column of vertices is pushed out
   to the rib profile at that x, so painted markings break over the ribs. */
function conformToRibs(len: number, height: number, period: number, depth: number) {
  const geo = new THREE.PlaneGeometry(len, height, 640, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const p = len / Math.max(2, Math.round(len / period)); // same effective pitch as ribbedWall
  const phase = (x: number) => {
    const t = (((x + len / 2) % p) + p) % p / p;
    if (t < 0.2) return t / 0.2;
    if (t < 0.8) return 1;
    return (1 - t) / 0.2;
  };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, phase(x) * depth);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function Container3D({ zoom = 22.8 }: { zoom?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const zoomRef = useRef(zoom);
  const placeRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    const host = ref.current!;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f3f3f4");

    const camera = new THREE.PerspectiveCamera(16.1, 1, 0.5, 600);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block";

    // a room to reflect
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.56;

    scene.add(new THREE.HemisphereLight(0xffffff, 0xd6d6d8, 0.45));
    const key = new THREE.DirectionalLight(0xffffff, 2.6);
    key.position.set(-16, 12, 20);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -20; key.shadow.camera.right = 20;
    key.shadow.camera.top = 16; key.shadow.camera.bottom = -12;
    key.shadow.radius = 9;
    key.shadow.bias = -0.0005;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.30);
    fill.position.set(16, 7, 12);
    scene.add(fill);
    const rake = new THREE.DirectionalLight(0xffffff, 1.15);
    rake.position.set(-24, 3, 6);
    scene.add(rake);

    const orange = new THREE.MeshStandardMaterial({ color: 0xd8470f, roughness: 0.36, metalness: 0.30, envMapIntensity: 1.35, vertexColors: true });
    const orangeDeep = new THREE.MeshStandardMaterial({ color: 0xac3a08, roughness: 0.5, metalness: 0.24 });
    const white = new THREE.MeshStandardMaterial({ color: 0xc9c9c3, roughness: 0.38, metalness: 0.32, envMapIntensity: 1.25, vertexColors: true });
    const whiteDeep = new THREE.MeshStandardMaterial({ color: 0xc9c9c4, roughness: 0.52, metalness: 0.22 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xd0d0cc, roughness: 0.4, metalness: 0.34, envMapIntensity: 1.2 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x3f4249, roughness: 0.46, metalness: 0.62 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x33363b, roughness: 0.5, metalness: 0.6 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x4a4d53, roughness: 0.4, metalness: 0.85 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x6a6e75, roughness: 0.38, metalness: 0.9 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x9a9da2, roughness: 0.35, metalness: 0.95 });

    const train = new THREE.Group();

    const DECK_L = 17.6, DECK_Y = 1.55;

    // ---- deck, side sill, cross ties as separate parts with small gaps ----
    const deck = new THREE.Mesh(new THREE.BoxGeometry(DECK_L, 0.18, W + 0.10), deckMat);
    deck.position.y = DECK_Y; deck.castShadow = true; deck.receiveShadow = true;
    train.add(deck);

    // the two long side sill beams: the heaviest dark line in the reference
    for (const z of [1, -1]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(DECK_L - 0.2, 0.44, 0.16), frameMat);
      beam.position.set(0, DECK_Y - 0.31, z * (W / 2 + 0.03));
      beam.castShadow = true; train.add(beam);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(DECK_L - 0.2, 0.055, 0.21), steelMat);
      lip.position.set(0, DECK_Y - 0.10, z * (W / 2 + 0.03));
      train.add(lip);
    }
    // cross members under the deck
    for (let i = -8; i <= 8; i++) {
      const cm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, W + 0.02), frameMat);
      cm.position.set(i * 1.14, DECK_Y - 0.24, 0); train.add(cm);
    }

    for (let i = -9; i <= 9; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.1), steelMat);
      p.position.set(i * 1.14, DECK_Y - 0.36, (W + 0.24) / 2 + 0.02);
      train.add(p);
      const p2 = p.clone(); p2.position.z = -(W + 0.24) / 2 - 0.02; train.add(p2);
    }

    // ---- containers: flat box core plus real ribbed walls ----
    const ribOrange = gradeWall(ribbedWall(L, HH_O, RIB_P_O, RIB_D_O), HH_O, L, 0.45, 0.22);
    const ribWhite = gradeWall(ribbedWall(L, HH_W, RIB_P_W, RIB_D_W), HH_W, L, 0.28, 0.22);

    const buildBox = (yBase: number, hh: number, mats: { body: THREE.Material; rib: THREE.Material; geo: THREE.BufferGeometry }) => {
      const g = new THREE.Group();
      const core = new THREE.Mesh(new THREE.BoxGeometry(L - 0.02, H, W - 0.18), mats.body);
      core.position.y = yBase + hh / 2;
      core.castShadow = true; core.receiveShadow = true;
      g.add(core);
      for (const side of [1, -1]) {
        const wall = new THREE.Mesh(mats.geo, mats.rib);
        wall.position.set(-0.2, yBase, side * (W / 2 - 0.055));
        if (side === 1) wall.rotation.y = Math.PI;
        wall.castShadow = true; wall.receiveShadow = true;
        g.add(wall);
      }
      // top and bottom rails
      for (const yy of [yBase + 0.05, yBase + hh - 0.05]) {
        const railM = new THREE.Mesh(new THREE.BoxGeometry(L, 0.1, W), yy > yBase + hh / 2 && hh > 0 ? frameMat : mats.body);
        railM.position.set(-0.2, yy, 0);
        g.add(railM);
      }
      // corner castings
      for (const yy of [yBase + 0.06, yBase + hh - 0.06]) {
        for (const xx of [-0.2 - L / 2 + 0.02, -0.2 + L / 2 - 0.02]) {
          for (const zz of [-W / 2 + 0.02, W / 2 - 0.02]) {
            const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.3), frameMat);
            m.position.set(xx, yy, zz);
            g.add(m);
          }
        }
      }
      return g;
    };

    const FLAT = typeof window !== "undefined" && window.location.search.includes("flat");
    if (!FLAT) {
      train.add(buildBox(DECK_Y + 0.13, HH_O, { body: orangeDeep, rib: orange, geo: ribOrange }));
      train.add(buildBox(DECK_Y + 0.13 + HH_O + 0.02, HH_W, { body: whiteDeep, rib: white, geo: ribWhite }));
    }
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(L, W), roofMat);
    roof.rotation.x = -Math.PI / 2;
    roof.position.set(-0.2, DECK_Y + 0.15 + HH_O + HH_W + 0.031, 0);
    train.add(roof);

    // ---- markings, painted on thin planes just off the rib crests ----
    const markTex = decal(2048, 512, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = "#ffffff";
      g.textAlign = "right";
      g.font = "800 140px 'Helvetica Neue', Arial, sans-serif";
      g.fillText("#PSDU", w - 62, 156);
      g.fillText("518204", w - 62, 280);
      g.fillText("45G1", w - 62, 404);
      g.textAlign = "left";
      g.beginPath(); g.arc(100, 196, 40, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ef5711"; g.beginPath(); g.arc(100, 196, 27, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffffff";
      g.font = "700 66px 'Helvetica Neue', Arial, sans-serif";
      g.fillText("Dockflow", 146, 218);
      g.font = "500 44px 'Helvetica Neue', Arial, sans-serif";
      g.fillText("L 16.154 m  ·  W 2.591 m  ·  H 2.396 m", 58, 462);
    });
    const markMat = new THREE.MeshBasicMaterial({ map: markTex, transparent: true, depthWrite: false });
    const marks = new THREE.Mesh(conformToRibs(L * 0.985, HH_O * 0.86, RIB_P_O, RIB_D_O), markMat);
    marks.position.set(-0.2, DECK_Y + 0.13 + HH_O / 2, W / 2 - 0.055 + RIB_D_O + 0.012);
    train.add(marks);

    // ---- bogies: frame, side frames, springs, wheels, axles ----
    for (const bx of [-5.9, 5.9]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.30, 1.7), frameMat);
      frame.position.set(bx, 0.92, 0); frame.castShadow = true; train.add(frame);
      for (const z of [-1.02, 1.02]) {
        const side = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.50, 0.14), frameMat);
        side.position.set(bx, 0.74, z * 1.24); side.castShadow = true; train.add(side);
        for (const sx of [-0.5, 0.5]) {
          const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 12), steelMat);
          sp.position.set(bx + sx, 0.95, z * 1.24); train.add(sp);
        }
      }
      for (const wx of [-1.0, 1.0]) {
        for (const wz of [-0.99, 0.99]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.50, 0.16, 32), wheelMat);
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(bx + wx, 0.50, wz);
          wheel.castShadow = true; train.add(wheel);
        }
        for (const zz of [1.24, -1.24]) {
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.30, 0.16), frameMat);
          box.position.set(bx + wx, 0.56, zz); train.add(box);
        }
        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.0, 14), steelMat);
        axle.rotation.x = Math.PI / 2; axle.position.set(bx + wx, 0.50, 0); train.add(axle);
      }
    }

    // ---- couplers and air hoses ----
    for (const cx of [-(DECK_L / 2) - 0.3, DECK_L / 2 + 0.3]) {
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.32), frameMat);
      c1.position.set(cx, DECK_Y - 0.14, 0); train.add(c1);
      const hose = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 8, 18, Math.PI * 1.7), frameMat);
      hose.position.set(cx - 0.12, DECK_Y - 0.44, 0.26);
      hose.rotation.y = Math.PI / 2; train.add(hose);
    }

    // ---- rails ----
    // end platforms, brake wheel and the rigging that runs between the bogies
    for (const ex of [-1, 1]) {
      const plat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, W + 0.06), deckMat);
      plat.position.set(ex * (DECK_L / 2 - 1.0), DECK_Y - 0.04, 0);
      plat.castShadow = true; train.add(plat);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.52, 8), steelMat);
      post.position.set(ex * (DECK_L / 2 - 0.75), DECK_Y + 0.24, W / 2 - 0.1); train.add(post);
      const bw = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 18), steelMat);
      bw.position.set(ex * (DECK_L / 2 - 0.75), DECK_Y + 0.5, W / 2 - 0.1); train.add(bw);
    }
    for (const z of [-1, 1]) {
      const rod = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.055, 0.055), steelMat);
      rod.position.set(0, DECK_Y - 0.52, z * (W / 2 - 0.06)); train.add(rod);
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.07), steelMat);
      lever.position.set(0, DECK_Y - 0.52, z * (W / 2 - 0.06)); train.add(lever);
    }

    for (const z of [-0.72, 0.72]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(36, 0.13, 0.11), railMat);
      r.position.set(0, 0.06, z); r.receiveShadow = true; train.add(r);
    }

    // ---- soft, wide contact shadow on a bright floor ----
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshStandardMaterial({ color: 0xf5f5f6, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    floor.position.y = 0.0;
    scene.add(floor);

    train.position.y = -0.07;
    scene.add(train);

    // ---- camera: long lens, near side-on, slight left, object high in frame ----
    const target = new THREE.Vector3(-0.15, 6.05, 0);
    const dir = new THREE.Vector3(-0.0867, 0.1219, 0.9887).normalize();

    const resize = () => {
      const w = host.clientWidth || 1, h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const fitW = zoomRef.current;
      const fov = camera.fov * Math.PI / 180;
      const d = (fitW / 2) / (Math.tan(fov / 2) * camera.aspect);
      camera.position.copy(target).add(dir.clone().multiplyScalar(d));
      camera.lookAt(target);
      camera.updateProjectionMatrix();
    };
    resize();
    placeRef.current = resize;
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    let raf = 0;
    const loop = () => { renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
    loop();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      envRT.dispose(); pmrem.dispose();
      renderer.dispose(); host.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    zoomRef.current = zoom;
    placeRef.current?.();
  }, [zoom]);
  return <div ref={ref} style={{ position: "absolute", inset: 0 }} />;
}
