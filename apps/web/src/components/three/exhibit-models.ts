import type * as Three from "three";
import type { SculptureId } from "@/content/types";

type ThreeNS = typeof import("three");

/*
 * Low-poly 3D models of the exhibits, built in code (original, no external assets).
 * Each model is centred on the origin and about 2 units tall, so the hall and the card
 * turntables can place and scale them the same way.
 */

function mat(THREE: ThreeNS, color: string, extra: Partial<Three.MeshPhysicalMaterialParameters> = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, metalness: 0.05, clearcoat: 0.4, ...extra });
}

function glass(THREE: ThreeNS, tint = "#cfefff") {
  return new THREE.MeshPhysicalMaterial({
    color: tint,
    roughness: 0.05,
    metalness: 0,
    transparent: true,
    opacity: 0.35,
    clearcoat: 1,
  });
}

function syringe(THREE: ThreeNS): Three.Group {
  const g = new THREE.Group();
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.3, 32, 1, true), glass(THREE));
  g.add(barrel);
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.8, 32), mat(THREE, "#47c8ff", { transmission: 0.2 }));
  liquid.position.y = -0.22;
  g.add(liquid);
  const stopper = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.12, 32), mat(THREE, "#2a2f45"));
  stopper.position.y = 0.24;
  g.add(stopper);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 16), mat(THREE, "#e9ecf7"));
  rod.position.y = 0.7;
  g.add(rod);
  const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 32), mat(THREE, "#ffd23f"));
  thumb.position.y = 1.1;
  g.add(thumb);
  const flange = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.3), mat(THREE, "#e9ecf7"));
  flange.position.y = 0.65;
  g.add(flange);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.06, 0.18, 24), mat(THREE, "#e9ecf7"));
  hub.position.y = -0.74;
  g.add(hub);
  const needle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.6, 8),
    mat(THREE, "#c9cde8", { metalness: 0.9, roughness: 0.2 }),
  );
  needle.position.y = -1.13;
  g.add(needle);
  g.rotation.z = -0.6;
  return g;
}

function fibonacci(n: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    out.push([Math.cos(golden * i) * r, y, Math.sin(golden * i) * r]);
  }
  return out;
}

function virus(THREE: ThreeNS): Three.Group {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 3), mat(THREE, "#ff4f6d", { roughness: 0.6 })));
  const stemGeometry = new THREE.CylinderGeometry(0.03, 0.04, 0.3, 8);
  const headGeometry = new THREE.SphereGeometry(0.08, 16, 12);
  const stemMaterial = mat(THREE, "#c22b4c");
  const headMaterial = mat(THREE, "#ffd23f");
  const up = new THREE.Vector3(0, 1, 0);
  for (const [x, y, z] of fibonacci(40)) {
    const dir = new THREE.Vector3(x, y, z);
    const stem = new THREE.Mesh(stemGeometry, stemMaterial);
    stem.position.copy(dir.clone().multiplyScalar(0.75));
    stem.quaternion.setFromUnitVectors(up, dir);
    g.add(stem);
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.copy(dir.clone().multiplyScalar(0.92));
    g.add(head);
  }
  return g;
}

function vial(THREE: ThreeNS): Three.Group {
  const g = new THREE.Group();
  const profile = [
    [0, -0.9], [0.42, -0.9], [0.46, -0.85], [0.46, 0.3], [0.4, 0.42], [0.22, 0.5], [0.2, 0.7], [0, 0.7],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 40), glass(THREE)));
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.9, 40), mat(THREE, "#ffd23f", { transmission: 0.3 }));
  liquid.position.y = -0.42;
  g.add(liquid);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.32, 40), mat(THREE, "#9b6bff", { metalness: 0.4 }));
  cap.position.y = 0.84;
  g.add(cap);
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.4, 40, 1, true), mat(THREE, "#ffffff"));
  label.position.y = -0.2;
  g.add(label);
  return g;
}

function helix(THREE: ThreeNS): Three.Group {
  const g = new THREE.Group();
  const bead = new THREE.SphereGeometry(0.1, 16, 12);
  const blue = mat(THREE, "#47c8ff");
  const pink = mat(THREE, "#ff7ab6");
  const rungMaterials = [mat(THREE, "#ffd23f"), mat(THREE, "#6ee27a")];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= 22; i++) {
    const y = -1.1 + i * 0.1;
    const a = i * 0.55;
    const pa = new THREE.Vector3(Math.cos(a) * 0.5, y, Math.sin(a) * 0.5);
    const pb = new THREE.Vector3(Math.cos(a + Math.PI) * 0.5, y, Math.sin(a + Math.PI) * 0.5);
    const ma = new THREE.Mesh(bead, blue);
    ma.position.copy(pa);
    const mb = new THREE.Mesh(bead, pink);
    mb.position.copy(pb);
    g.add(ma, mb);
    if (i % 2 === 0) {
      const dir = pb.clone().sub(pa);
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, dir.length(), 8), rungMaterials[(i / 2) % 2]!);
      rung.position.copy(pa.clone().add(pb).multiplyScalar(0.5));
      rung.quaternion.setFromUnitVectors(up, dir.normalize());
      g.add(rung);
    }
  }
  return g;
}

function cell(THREE: ThreeNS): Three.Group {
  const g = new THREE.Group();
  // Biconcave disc: thick rim, thin centre.
  const points: Three.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const r = t * 0.85;
    const thickness = 0.08 + 0.26 * Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 2 * t;
    points.push(new THREE.Vector2(r, thickness));
  }
  for (let i = 24; i >= 0; i--) points.push(new THREE.Vector2(points[i]!.x, -points[i]!.y));
  const disc = new THREE.Mesh(new THREE.LatheGeometry(points, 48), mat(THREE, "#e0304f", { roughness: 0.5 }));
  disc.rotation.x = 1.0;
  g.add(disc);
  return g;
}

function ring(THREE: ThreeNS): Three.Group {
  const g = new THREE.Group();
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.12, 24, 64),
    mat(THREE, "#ffd23f", { metalness: 0.9, roughness: 0.25 }),
  );
  g.add(band);
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24),
    new THREE.MeshPhysicalMaterial({ color: "#7fe3ff", roughness: 0.05, transmission: 0.6, thickness: 0.4, clearcoat: 1 }),
  );
  gem.position.y = 0.86;
  g.add(gem);
  return g;
}

function heart(THREE: ThreeNS): Three.Group {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, -0.9);
  s.bezierCurveTo(-0.2, -0.65, -0.95, -0.25, -0.95, 0.25);
  s.bezierCurveTo(-0.95, 0.7, -0.45, 0.85, 0, 0.45);
  s.bezierCurveTo(0.45, 0.85, 0.95, 0.7, 0.95, 0.25);
  s.bezierCurveTo(0.95, -0.25, 0.2, -0.65, 0, -0.9);
  const geometry = new THREE.ExtrudeGeometry(s, {
    depth: 0.4,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.14,
    bevelSegments: 6,
    curveSegments: 32,
  });
  geometry.center();
  g.add(new THREE.Mesh(geometry, mat(THREE, "#ff7ab6", { clearcoat: 1 })));
  return g;
}

function bust(THREE: ThreeNS): Three.Group {
  const g = new THREE.Group();
  const marble = mat(THREE, "#eceaf7", { roughness: 0.7, clearcoat: 0.1 });
  const profile = [
    [0, -1], [0.7, -1], [0.7, -0.8], [0.55, -0.75], [0.6, -0.4], [0.25, -0.2], [0.18, 0], [0, 0],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 32), marble));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 32, 24), marble);
  head.scale.set(0.9, 1.1, 1);
  head.position.y = 0.38;
  g.add(head);
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), marble);
  bun.position.set(0, 0.62, -0.28);
  g.add(bun);
  return g;
}

const BUILDERS: Record<SculptureId, (THREE: ThreeNS) => Three.Group> = {
  syringe,
  virus,
  vial,
  helix,
  cell,
  ring,
  heart,
  bust,
};

export function buildExhibitModel(THREE: ThreeNS, id: SculptureId): Three.Group {
  return BUILDERS[id](THREE);
}
