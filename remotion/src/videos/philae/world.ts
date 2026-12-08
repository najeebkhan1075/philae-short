// Philae comet landing (2014): Rosetta orbiter, seven-hour descent,
// harpoons/thruster failed, two bounces, shadow beside a cliff, 64-hour
// battery race, hibernation, June 2015 wake-up, found in a crack 2016.
// update(id,f,camera) poses all (pure). Bridge look values unchanged.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, Kit } from "./build";
import { beam, ctex, planksHD, cloudHD, roofHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, splashFx, sparkFx } from "./cast";
import { FPS, D0, SHOTS, camAt, smooth, clamp01, FOREGROUND, ShotDef } from "./story";

const KENNEY = ["tree_oak", "tree_default", "tree_fat", "tree_cone", "tree-high-round", "plant_bushLarge",
  "plant_bush", "hedge", "flower_redA", "flower_yellowA", "flower_purpleA", "grass_large", "grass"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  1: { az: 165, el: 20 }, 2: { az: 162 }, 3: { az: 162 }, 4: { az: 162 }, 5: { az: 162 },
  6: { az: 165, el: 18 }, 7: { az: 162 }, 8: { az: 162 }, 9: { az: 162 }, 10: { az: 165, el: 16 },
  11: { az: 165, el: 20 }, 12: { az: 162 }, 13: { az: 165, el: 18 }, 14: { az: 165, el: 18 },
};
const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
};
const bx = (mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  mesh(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0), mat);
const sph = (mat: THREE.Material, r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
  const m = mesh(new THREE.SphereGeometry(r, 18, 14), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
};
const cyl = (mat: THREE.Material, r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 16) =>
  mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z);
const cableBetween = (mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r = 0.045) => {
  const d = b.clone().sub(a), len = d.length();
  const m = mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private comet = new THREE.Group(); private home = new THREE.Group();
  private lander = new THREE.Group(); private orbiter = new THREE.Group();
  private phone = new THREE.Group(); private cliff = new THREE.Group();
  private beamMesh: THREE.Mesh; private blink: THREE.Mesh;
  private stars: THREE.Mesh[] = []; private rings: THREE.Mesh[] = []; private dust: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph2 = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const M = (key: string, color: string) => lam(key, () => ({ color }));
    const cream = M("cream", "#f2e3c2"), white = M("white", "#f7f2e4");
    const steelD = M("steelDark", "#3d444c"), black = M("nearBlack", "#23262e");
    const steel = twoTone(new THREE.MeshPhongMaterial({ color: "#7e8894", specular: "#d8dde2", shininess: 45 }), 0.15);
    const wood = lam("woodBeam", () => ({ map: beam() }));
    const planks = lam("planksHD", () => ({ map: planksHD() }));
    const glassSolid = M("glassSolid", "#7fb6c9");
    const red = M("signalRed", "#c0353a"), yellow = M("ochre", "#e8b93a");
    const goldFoil = twoTone(new THREE.MeshPhongMaterial({ color: "#d99a2b", specular: "#ffe2a8", shininess: 70 }), 0.12);
    const panelBlue = M("panelBlue", "#2456a8"), panelDark = M("panelDark", "#1c3f7c");
    const rockM = M("cometRock", "#8a7f72"), rockD = M("cometRockD", "#6e6258"), rockL = M("cometRockL", "#a39684");
    const iceM = M("cometIce", "#cfe3ee");

    // ---------- comet set: dark space backdrop, stars, duck-lobe comet ----------
    {
      const G = this.comet;
      const back = bx(M("spaceDeep", "#1d2a4a"), -70, -8, -30, 70, 42, -29); back.castShadow = false; G.add(back);
      const back2 = bx(M("spaceMid", "#27395e"), -70, 14, -29.6, 70, 42, -29.2); back2.castShadow = false; G.add(back2);
      for (let i = 0; i < 90; i++) {
        const st = sph(new THREE.MeshBasicMaterial({ color: i % 5 ? "#ffffff" : "#ffe2a8" }),
          0.07 + ((i * 37) % 10) / 90, -34 + ((i * 61) % 680) / 10, 3 + ((i * 43) % 220) / 10, -27 + (i % 3));
        st.castShadow = false; st.layers.set(NOINK); this.stars.push(st); G.add(st);
      }
      // Earth far away, small blue marble
      const earth = sph(M("earthBlue", "#3e7fd2"), 1.5, -19, 13.5, -26); earth.castShadow = false; G.add(earth);
      G.add(sph(M("earthLand", "#5a9c5a"), 0.62, -19.5, 14.1, -24.7, 1.2, 0.7, 0.4));
      G.add(sph(white, 0.5, -18.4, 12.9, -24.7, 1.5, 0.45, 0.4));
      // comet ground: broad rocky slab with craters and boulders
      const ground = mesh(new THREE.PlaneGeometry(180, 100), rockM, 0, -0.05, -14);
      ground.rotation.x = -Math.PI / 2; ground.castShadow = false; G.add(ground);
      for (let i = 0; i < 22; i++) {
        const rx = -26 + ((i * 67) % 520) / 10, rz = -16 + ((i * 41) % 220) / 10;
        if (Math.abs(rx) < 4.5 && rz > -4) continue;
        const rock = sph(i % 3 ? rockD : rockL, 0.55 + ((i * 37) % 10) / 8, rx, 0.12, rz, 1.35, 0.62, 1);
        rock.rotation.y = i * 1.3; G.add(rock);
      }
      for (let i = 0; i < 7; i++) { // craters: dark disc + raised rim
        const cx = -20 + i * 6.8 + (i % 2) * 2, cz = -9 - (i % 3) * 3.4;
        const disc = cyl(rockD, 1.7, 1.7, 0.12, cx, 0.03, cz, 22); disc.castShadow = false; G.add(disc);
        const rim = mesh(new THREE.TorusGeometry(1.7, 0.3, 9, 24), rockL, cx, 0.1, cz);
        rim.rotation.x = Math.PI / 2; rim.scale.z = 0.55; G.add(rim);
      }
      // two-lobed comet silhouette behind (the famous duck shape)
      const lobe1 = sph(rockD, 10, -17, 3.5, -24, 1.25, 0.78, 0.8); lobe1.castShadow = false; G.add(lobe1);
      const lobe2 = sph(rockM, 7.5, 14, 5.5, -25, 1.15, 0.85, 0.8); lobe2.castShadow = false; G.add(lobe2);
      const neck = sph(rockD, 5, -1, 2.2, -25, 1.5, 0.62, 0.7); neck.castShadow = false; G.add(neck);
      for (let i = 0; i < 10; i++) G.add(sph(iceM, 0.4 + (i % 3) * 0.22, -24 + i * 5.1, 0.16, -5.5 - (i % 4) * 2.2, 1.3, 0.4, 1));
      // dust/gas jets from the surface
      for (let i = 0; i < 6; i++) {
        const jet = mesh(new THREE.ConeGeometry(0.85, 6.5, 10),
          new THREE.MeshBasicMaterial({ color: "#dfeaf2", transparent: true, opacity: 0.2, depthWrite: false }),
          -15 + i * 6.2, 3.2, -13 - (i % 2) * 3);
        jet.castShadow = false; jet.layers.set(NOINK); this.dust.push(jet); G.add(jet);
      }
      // cliff that shadows Philae (right side, stacked rock)
      const C = this.cliff; C.position.set(6.4, 0, -3.2);
      C.add(sph(rockD, 3.4, 0, 1.6, 0, 1.05, 1.25, 0.95));
      C.add(sph(rockM, 2.7, 0.7, 4.3, -0.4, 1.0, 1.15, 0.9));
      C.add(sph(rockL, 1.9, -0.4, 6.6, 0.2, 1.1, 0.95, 0.9));
      C.add(sph(rockD, 1.5, 2.2, 0.7, 1.2, 1.3, 0.7, 1));
      const shadowSlab = bx(new THREE.MeshBasicMaterial({ color: "#141c30", transparent: true, opacity: 0.42 }),
        -6.2, 0.02, -1.6, 0.4, 0.1, 3.4);
      shadowSlab.castShadow = false; shadowSlab.layers.set(NOINK); C.add(shadowSlab);
      C.traverse((o) => { o.frustumCulled = false; });
      G.add(C);
      R.add(G);
    }

    // ---------- Philae lander: gold box, solar panels, three legs ----------
    {
      const L = this.lander;
      L.add(bx(goldFoil, -1.05, 1.05, -0.85, 1.05, 2.25, 0.85)); // body
      L.add(bx(cream, -1.1, 2.25, -0.9, 1.1, 2.42, 0.9)); // top deck
      const topPanel = bx(panelBlue, -1.35, 2.42, -1.05, 1.35, 2.56, 1.05); L.add(topPanel);
      for (let i = 0; i < 4; i++) L.add(bx(panelDark, -1.35 + i * 0.68, 2.56, -1.05, -1.24 + i * 0.68, 2.6, 1.05));
      for (const sx of [-1, 1]) { // side solar panels, angled
        const p = bx(panelBlue, sx > 0 ? 1.05 : -2.15, 1.5, -0.8, sx > 0 ? 2.15 : -1.05, 1.64, 0.8);
        p.rotation.z = sx * 0.28; L.add(p);
      }
      // camera eyes + antenna dish + blinking beacon
      for (const ex of [-0.45, 0.45]) {
        L.add(sph(black, 0.21, ex, 1.85, 0.88));
        L.add(sph(white, 0.07, ex + 0.07, 1.94, 1.04));
      }
      L.add(bx(red, -0.3, 1.28, 0.85, 0.3, 1.44, 0.94)); // mouth stripe
      const dish = mesh(new THREE.ConeGeometry(0.62, 0.4, 18, 1, true),
        twoTone(new THREE.MeshPhongMaterial({ color: "#f2ead8", side: THREE.DoubleSide, specular: "#ffffff", shininess: 50 }), 0.1), 0.85, 2.95, -0.3);
      dish.rotation.x = -0.7; L.add(dish);
      L.add(cyl(steelD, 0.06, 0.08, 0.55, 0.85, 2.62, -0.3, 8));
      this.blink = sph(new THREE.MeshBasicMaterial({ color: "#ff5a4a" }), 0.14, -0.85, 2.72, 0.55);
      this.blink.castShadow = false; L.add(this.blink);
      // three legs with foot discs + harpoon cones underneath
      for (const [lx, lz] of [[-1.25, 0.75], [1.25, 0.75], [0, -1.15]] as const) {
        L.add(cableBetween(steel, V(lx * 0.55, 1.15, lz * 0.55), V(lx, 0.12, lz), 0.09));
        L.add(cyl(steelD, 0.34, 0.4, 0.14, lx, 0.07, lz, 14));
        const harp = mesh(new THREE.ConeGeometry(0.13, 0.55, 10), red, lx * 0.8, 0.32, lz * 0.8);
        harp.rotation.x = Math.PI; L.add(harp);
      }
      L.add(cyl(steelD, 0.3, 0.42, 0.5, 0, 0.82, 0, 14)); // drill / thruster housing
      L.traverse((o) => { o.frustumCulled = false; });
      R.add(L);
    }

    // ---------- Rosetta orbiter: gold bus, huge solar wings, dish ----------
    {
      const O = this.orbiter;
      O.add(bx(goldFoil, -1.15, -1.0, -0.95, 1.15, 1.0, 0.95));
      O.add(bx(cream, -0.8, 1.0, -0.7, 0.8, 1.45, 0.7));
      for (const sx of [-1, 1]) {
        const wing = new THREE.Group(); wing.position.set(sx * 1.15, 0.15, 0); wing.rotation.z = sx * 0.06;
        for (let i = 0; i < 3; i++) {
          wing.add(bx(i % 2 ? panelDark : panelBlue, sx > 0 ? i * 2.05 : -(i + 1) * 2.05, -1.05, -0.09,
            sx > 0 ? (i + 1) * 2.05 - 0.12 : -i * 2.05 - 0.12, 1.05, 0.09));
        }
        wing.add(cyl(steelD, 0.11, 0.11, 1.4, sx * 0.4, 0, 0, 10)).children;
        O.add(wing);
      }
      const bigDish = mesh(new THREE.ConeGeometry(1.25, 0.75, 22, 1, true),
        twoTone(new THREE.MeshPhongMaterial({ color: "#f7f2e4", side: THREE.DoubleSide, specular: "#ffffff", shininess: 50 }), 0.1), 0, 2.15, 0.35);
      bigDish.rotation.x = -1.05; O.add(bigDish);
      O.add(cyl(steelD, 0.09, 0.12, 0.9, 0, 1.7, 0.1, 10));
      O.add(sph(black, 0.3, -0.55, 0.35, 0.98)); O.add(sph(black, 0.3, 0.55, 0.35, 0.98));
      O.add(sph(white, 0.1, -0.45, 0.48, 1.22)); O.add(sph(white, 0.1, 0.65, 0.48, 1.22));
      O.add(bx(red, -0.42, -0.35, 0.95, 0.42, -0.18, 1.04));
      O.traverse((o) => { o.frustumCulled = false; });
      R.add(O);
    }
    // data beam + signal rings
    this.beamMesh = mesh(new THREE.CylinderGeometry(0.09, 0.22, 1, 10),
      new THREE.MeshBasicMaterial({ color: "#ffe2a8", transparent: true, opacity: 0.75, depthWrite: false }));
    this.beamMesh.castShadow = false; this.beamMesh.layers.set(NOINK); this.beamMesh.visible = false;
    R.add(this.beamMesh);
    for (let i = 0; i < 4; i++) {
      const ring = mesh(new THREE.TorusGeometry(1, 0.055, 8, 36),
        new THREE.MeshBasicMaterial({ color: "#aee2ff", transparent: true, opacity: 0.8, depthWrite: false }));
      ring.castShadow = false; ring.layers.set(NOINK); ring.visible = false;
      this.rings.push(ring); R.add(ring);
    }

    // ---------- home analogy: phone behind the sofa ----------
    {
      const G = this.home;
      G.add(bx(M("homeFloor", "#b98d5f"), -16, -0.35, -8, 16, 0, 10));
      G.add(bx(M("homeWall", "#f2dfc0"), -16, 0, -8.2, 16, 10.5, -7.6));
      G.add(bx(glassSolid, -11, 3.8, -7.65, -6, 8.2, -7.5));
      G.add(bx(white, -8.65, 3.8, -7.58, -8.35, 8.2, -7.46));
      G.add(bx(M("curtainRed", "#b54a52"), -11.7, 3.6, -7.55, -10.7, 8.5, -7.35));
      G.add(bx(M("curtainRed2", "#b54a52"), -6.3, 3.6, -7.55, -5.3, 8.5, -7.35));
      G.add(bx(wood, 5.6, 5.2, -7.62, 10.2, 8.2, -7.48));
      G.add(bx(M("pictureSpace", "#27395e"), 5.9, 5.5, -7.5, 9.9, 7.9, -7.42));
      G.add(sph(rockL, 0.85, 7.9, 6.5, -7.36, 1.25, 0.8, 0.25));
      G.add(sph(yellow, 0.3, 9.2, 7.4, -7.36, 1, 1, 0.25));
      const sofa = new THREE.Group(); sofa.position.set(-3.6, 0, -3.2);
      sofa.add(bx(M("sofa", "#4a7d8c"), -3.4, 0.45, -1.3, 3.4, 1.5, 1.3));
      sofa.add(bx(M("sofa2", "#3e6d7c"), -3.4, 1.5, -1.3, 3.4, 3.1, -0.55));
      sofa.add(bx(M("sofaArm", "#3e6d7c"), -3.9, 0.9, -1.3, -3.3, 2.2, 1.3));
      sofa.add(bx(M("sofaArm2", "#3e6d7c"), 3.3, 0.9, -1.3, 3.9, 2.2, 1.3));
      sofa.add(bx(M("cushion", "#e8b93a"), -2.4, 1.5, -0.5, -0.9, 2.5, 0.1));
      sofa.add(bx(M("cushion2", "#c25a7a"), 0.9, 1.5, -0.5, 2.4, 2.5, 0.1));
      G.add(sofa);
      // shaded gap behind sofa (dark slab) + table + rug
      const shadeSlab = bx(new THREE.MeshBasicMaterial({ color: "#2a2438", transparent: true, opacity: 0.5 }),
        -7.4, 0.02, -5.6, 0.2, 0.12, -4.2);
      shadeSlab.castShadow = false; shadeSlab.layers.set(NOINK); G.add(shadeSlab);
      G.add(bx(planks, 3.4, 1.85, -1.8, 7.6, 2.15, 1.4));
      for (const [lx, lz] of [[3.9, -1.3], [7.1, -1.3], [3.9, 0.9], [7.1, 0.9]] as const)
        G.add(bx(wood, lx - 0.2, 0, lz - 0.2, lx + 0.2, 1.85, lz + 0.2));
      const rug = cyl(M("rug", "#2c6aa8"), 4.2, 4.2, 0.08, 0.4, 0.05, 3.4, 28); rug.scale.z = 0.66; G.add(rug);
      const P = this.phone;
      P.add(bx(black, -0.42, 0, -0.07, 0.42, 1.5, 0.07));
      P.add(bx(M("phoneScreen", "#aee2ff"), -0.34, 0.14, 0.07, 0.34, 1.34, 0.11));
      P.add(sph(yellow, 0.13, 0, 0.85, 0.14, 1, 1, 0.4));
      P.traverse((o) => { o.frustumCulled = false; });
      G.add(P);
      R.add(G);
    }
    void FOREGROUND; void roofHD; void Batch;
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (const m of this.clouds) m.visible = false; // space / interior: no clouds
    void clamp01;

    // ---- sets per shot ----
    const homeShot = id === 9;
    this.comet.visible = !homeShot;
    this.home.visible = homeShot;
    this.cliff.visible = id === 1 || id === 6 || id === 7 || id === 10 || id === 11 || id === 12 || id === 14;
    this.lander.visible = !homeShot;
    this.orbiter.visible = id === 1 || id === 2 || id === 3 || id === 8 || id === 11 || id === 12 || id === 13 || id === 14;
    const blinkOn = (t % 1.1) < 0.55 && id !== 10 && !(id === 12 && tau < 55.3);
    (this.blink.material as THREE.MeshBasicMaterial).color.set(blinkOn ? "#ff5a4a" : "#7a2a24");
    this.dust.forEach((jet, i) => { jet.rotation.z = Math.sin(t * 0.9 + i * 1.7) * 0.08; jet.scale.y = 1 + Math.sin(t * 1.3 + i) * 0.12; });
    this.stars.forEach((st, i) => { const k = 1 + Math.sin(t * 2.4 + i * 2.1) * 0.25; st.scale.setScalar(k); });

    // ---- hero posing per shot (anchors from words.json) ----
    const bob = Math.sin(t * 1.4) * 0.12;
    let beamFrom: THREE.Vector3 | null = null, beamTo: THREE.Vector3 | null = null;
    let ringAt: THREE.Vector3 | null = null;
    if (id === 1) { // hook: bounce twice into shadow, then phone home
      const u = clamp01(tau / 5.8);
      const bounce = Math.abs(Math.sin(u * Math.PI * 2.2)) * (1 - u) * 3.4;
      this.lander.position.set(-3.6 + u * 5.4, bounce, -0.6);
      this.lander.rotation.set(Math.sin(u * 9) * 0.22 * (1 - u), 0.25, 0.3 * u + Math.sin(u * 7) * 0.18 * (1 - u));
      this.orbiter.position.set(-4.6, 7.6 + bob, -7); this.orbiter.rotation.set(0, 0.18, 0.05);
      if (tau > 4.2) { ringAt = V(this.lander.position.x, 2.9, -0.6); beamFrom = V(this.lander.position.x, 3.0, -0.6); beamTo = V(-4.6, 7.4, -7); }
    } else if (id === 2) { // Rosetta reaches the comet after ten years
      const u = smooth((tau - 5.8) / 5.4);
      this.orbiter.position.set(-7 + u * 6.4, 5.6 - u * 0.7 + bob, -4.5);
      this.orbiter.rotation.set(0, 0.22 - u * 0.1, Math.sin(t * 0.8) * 0.04);
      this.lander.position.set(0.4, 3.35 + bob, -4.4); this.lander.rotation.set(0, 0.3, 0.06);
      this.lander.scale.setScalar(0.72);
    } else if (id === 3) { // Philae lets go, seven-hour fall
      this.lander.scale.setScalar(1);
      const u = smooth((tau - 11.44) / 4.4);
      this.orbiter.position.set(-4.8, 7.9 + bob, -6.5); this.orbiter.rotation.set(0, 0.2, 0.04);
      this.lander.position.set(0.6 - u * 0.6, 6.4 - u * 4.6, -1.2);
      this.lander.rotation.set(Math.sin(t * 1.2) * 0.07, 0.3, Math.sin(t * 0.9) * 0.06);
    } else if (id === 4) { // touchdown exactly, then harpoons + thruster fail
      const touch = smooth((tau - 16.0) / 0.55);
      const fail = smooth((tau - 20.59) / 0.8);
      this.lander.position.set(0, 1.5 - touch * 1.5 + fail * 0.55, -0.4);
      this.lander.rotation.set(0, 0.25, fail * 0.16 + Math.sin(t * 6) * 0.02 * fail);
    } else if (id === 5) { // rebound a kilometre, bounce across the comet
      const u = clamp01((tau - 20.93) / 4.45);
      const arc = Math.sin(u * Math.PI) * 4.6 + Math.abs(Math.sin(u * Math.PI * 2.4)) * 1.1 * (1 - u);
      this.lander.position.set(-4.6 + u * 8.6, 0.4 + arc, -1.4);
      this.lander.rotation.set(u * 2.4, 0.3, Math.sin(u * 11) * 0.35);
    } else if (id === 6) { // luckily survived / unluckily tilted in cliff shadow
      const settle = smooth((tau - 25.41) / 2.4);
      this.lander.position.set(2.6, 1.1 - settle * 1.1, -0.8);
      this.lander.rotation.set(0.1 * settle, 0.35, 0.34 * settle);
    } else if (id === 7) { // battery race in weak sunlight
      this.lander.position.set(2.6, 0, -0.8);
      this.lander.rotation.set(0.1, 0.35 + Math.sin(t * 0.7) * 0.04, 0.34);
      if (tau > 33.4) ringAt = V(2.6, 3.1, -0.8);
    } else if (id === 8) { // photographs, sniffs organics, beams data home
      this.lander.position.set(0.4, 0, -0.8); this.lander.rotation.set(0.08, 0.3, 0.3);
      this.orbiter.position.set(-4.4, 7.4 + bob, -6.5); this.orbiter.rotation.set(0, 0.2, 0.04);
      beamFrom = V(0.9, 3.1, -0.8); beamTo = V(-4.4, 7.2, -6.5); ringAt = V(0.4, 3.2, -0.8);
    } else if (id === 9) { // phone dropped behind sofa in the shade
      const drop = smooth((tau - 42.07) / 1.1);
      this.phone.position.set(-3.4, 3.6 - drop * 3.35, -4.9);
      this.phone.rotation.set(0, 0.3, drop * 0.5 + Math.sin(t * 3) * 0.04 * (1 - drop));
      if (tau > 43.6) ringAt = V(-3.4, 1.5, -4.6);
    } else if (id === 10) { // silent sleep, comet carries it toward the Sun
      this.lander.position.set(2.6, 0, -0.8); this.lander.rotation.set(0.1, 0.35, 0.34);
    } else if (id === 11) { // June 2015: sunlight reaches it, it wakes and calls
      this.lander.position.set(2.6, 0, -0.8);
      const woke = smooth((tau - 52.31) / 0.9);
      this.lander.rotation.set(0.1, 0.35, 0.34 - woke * 0.1 + Math.sin(t * 5) * 0.02 * woke);
      this.orbiter.position.set(-4.6, 7.5 + bob, -6.5); this.orbiter.rotation.set(0, 0.2, 0.04);
      if (tau > 52.31) { ringAt = V(2.6, 3.2, -0.8); beamFrom = V(3.0, 3.1, -0.8); beamTo = V(-4.6, 7.3, -6.5); }
    } else if (id === 12) { // calls fade; found on its side in a crack
      const found = smooth((tau - 55.32) / 2.6);
      this.lander.position.set(2.6 - found * 0.7, -found * 0.25, -0.8);
      this.lander.rotation.set(0.1 + found * 0.5, 0.35, 0.34 + found * 0.75);
      this.orbiter.position.set(-3.6, 8.2 + bob, -7); this.orbiter.rotation.set(0, 0.25, 0.05);
      if (tau > 56.35) beamFrom = V(-3.6, 7.6, -7); if (tau > 56.35) beamTo = V(2.2, 2.2, -0.8);
    } else if (id === 13) { // Rosetta ends its mission nearby
      const u = smooth((tau - 58.65) / 2.3);
      this.lander.position.set(1.9, -0.25, -0.8); this.lander.rotation.set(0.6, 0.35, 1.09);
      this.orbiter.position.set(-5.2 + u * 4.6, 7.6 - u * 4.9, -5.5 + u * 2.2);
      this.orbiter.rotation.set(u * 0.35, 0.25, u * 0.3);
    } else if (id === 14) { // callback: bounced, hidden, made history
      this.lander.position.set(1.2, 0, -0.8); this.lander.rotation.set(0.12, 0.35, 0.42);
      this.orbiter.position.set(-4.8, 6.9 + bob, -6.8); this.orbiter.rotation.set(0, 0.2, 0.04);
      ringAt = V(1.2, 3.2, -0.8); beamFrom = V(1.6, 3.1, -0.8); beamTo = V(-4.8, 6.7, -6.8);
    }
    if (id !== 2) this.lander.scale.setScalar(1);

    // beam + rings
    if (beamFrom && beamTo) {
      const d = beamTo.clone().sub(beamFrom), len = d.length();
      this.beamMesh.visible = true;
      this.beamMesh.position.copy(beamFrom).addScaledVector(d, 0.5);
      this.beamMesh.scale.set(1, len, 1);
      this.beamMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      (this.beamMesh.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(t * 7) * 0.2;
    } else this.beamMesh.visible = false;
    this.rings.forEach((ring, i) => {
      ring.visible = !!ringAt;
      if (!ringAt) return;
      const cyc = (t * 0.55 + i / 4) % 1;
      ring.position.copy(ringAt);
      ring.quaternion.copy(cam.quaternion);
      ring.scale.setScalar(0.5 + cyc * 2.6);
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - cyc);
    });

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right }, 0);
    splashFx(tau, st); sparkFx(tau, st, 0);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
