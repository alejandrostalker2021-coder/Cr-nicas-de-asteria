import * as THREE from 'three';
import {
  CLASS_STYLES,
  ClassId,
  ClassVisualTheme,
  GearState,
  getVisualThemeForBranch,
  RACES,
  RaceId,
  TWO_HANDED,
} from './data';

export interface RiggedCharacter extends THREE.Group {
  bones: Record<string, THREE.Group>;
  armorPieces: THREE.Object3D[];
  auraGroup: THREE.Group;
  auraUpdate: (timeSec: number) => void;
}

const stdMat = (color: string, roughness = 0.78, metalness = 0.06, flatShading = true) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading });

const emissiveMat = (color: string, emissive: string, intensity = 1.1, roughness = 0.3, metalness = 0.1) =>
  new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: intensity,
    roughness,
    metalness,
  });

const part = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number] = [0, 0, 0]) => {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
};

export function addOutline(obj: THREE.Object3D, color = '#120E0B', thickness = 1.07) {
  const meshes: THREE.Mesh[] = [];
  obj.traverse((m) => {
    if (m instanceof THREE.Mesh && !m.userData.isOutline && !m.userData.noOutline) {
      const mat = Array.isArray(m.material) ? m.material[0] : m.material;
      if (mat && !mat.transparent && mat.side !== THREE.DoubleSide) {
        meshes.push(m);
      }
    }
  });
  for (const m of meshes) {
    const out = new THREE.Mesh(
      m.geometry,
      new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })
    );
    out.scale.setScalar(thickness);
    out.userData.isOutline = true;
    out.castShadow = false;
    out.receiveShadow = false;
    m.userData.isOutline = false;
    m.add(out);
  }
}

export function disposeObject(obj: THREE.Object3D) {
  obj.traverse((m) => {
    if (m instanceof THREE.Mesh || m instanceof THREE.Points) {
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      mats.forEach((mat) => mat?.dispose());
    }
  });
  obj.removeFromParent();
}

export function createRiggedRaceCharacter(race: RaceId, tunicTint?: string): RiggedCharacter {
  const root = new THREE.Group() as RiggedCharacter;
  root.name = `Asteria_Rig_${race}`;
  const info = RACES[race];

  const skin = stdMat(info.skin, 0.78, 0.02);
  const cloth = stdMat(tunicTint ?? '#344d72', 0.84, 0.04);
  const dark = stdMat('#3B2C22', 0.85, 0.06);
  const hair = stdMat(info.hair, 0.88, 0.04);

  const bones: Record<string, THREE.Group> = {};
  const bone = (name: string, parent: THREE.Object3D, pos: [number, number, number]) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(pos[0], pos[1], pos[2]);
    parent.add(g);
    bones[name] = g;
    return g;
  };

  const hip = bone('hips', root, [0, 0.88, 0]);
  const torso = bone('spine', hip, [0, 0.12, 0]);
  part(torso, new THREE.BoxGeometry(0.68, 0.72, 0.38), cloth, [0, 0.26, 0]);
  part(torso, new THREE.BoxGeometry(0.74, 0.1, 0.42), dark, [0, -0.1, 0]);
  // Skirt/tunic flap
  const flap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.48, 0.36, 9, 1, true),
    stdMat(tunicTint ?? '#344d72', 0.85, 0.04)
  );
  (flap.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  flap.position.set(0, -0.24, 0);
  torso.add(flap);

  const head = bone('head', torso, [0, 0.72, 0]);
  const hs = info.headScale;
  const skull = part(head, new THREE.SphereGeometry(1, 10, 8), skin, [0, 0.13, 0]);
  skull.scale.set(hs[0], hs[1], hs[2]);

  // Expressive Zelda/WoW stylized eyes
  for (const ex of [-0.12, 0.12]) {
    const white = part(head, new THREE.SphereGeometry(0.068, 8, 6), stdMat('#F7F3EA', 0.4, 0), [ex, 0.15, hs[2] * 0.86]);
    white.scale.set(1, 0.82, 0.52);
    white.userData.noOutline = true;
    const iris = part(head, new THREE.SphereGeometry(0.032, 6, 5), stdMat(race === 'orc' ? '#A8261B' : '#28527A', 0.3, 0.1), [ex, 0.145, hs[2] * 0.86 + 0.042]);
    iris.userData.noOutline = true;
    const brow = part(head, new THREE.BoxGeometry(0.14, 0.035, 0.04), hair, [ex, 0.24, hs[2] * 0.92]);
    brow.rotation.z = ex > 0 ? 0.18 : -0.18;
    brow.userData.noOutline = true;
  }
  const nose = part(head, new THREE.ConeGeometry(0.052, 0.15, 5), skin, [0, 0.06, hs[2] + 0.02]);
  nose.rotation.x = Math.PI / 2;
  nose.userData.noOutline = true;

  // Race features
  if (race === 'elf') {
    const earL = part(head, new THREE.ConeGeometry(0.085, 0.44, 5), skin, [-0.4, 0.16, -0.02]);
    earL.rotation.z = Math.PI / 2;
    const earR = part(head, new THREE.ConeGeometry(0.085, 0.44, 5), skin, [0.4, 0.16, -0.02]);
    earR.rotation.z = -Math.PI / 2;
    const longHair = part(head, new THREE.CylinderGeometry(0.24, 0.14, 0.72, 8), hair, [0, -0.04, -0.26]);
    longHair.rotation.x = 0.14;
    longHair.scale.z = 0.55;
  } else if (race === 'orc') {
    for (const tx of [-0.17, 0.17]) {
      const tusk = part(head, new THREE.ConeGeometry(0.072, 0.27, 5), stdMat('#EFE3C2', 0.5, 0.05), [tx, -0.14, 0.31]);
      tusk.rotation.z = Math.PI;
    }
    const ridge = part(head, new THREE.SphereGeometry(0.45, 9, 7), skin, [0, 0.46, -0.02]);
    ridge.scale.set(1, 0.58, 0.62);
    torso.add(ridge);
  } else if (race === 'dwarf') {
    for (const bx of [-0.16, 0.16]) {
      const braid = part(head, new THREE.CylinderGeometry(0.075, 0.04, 0.48, 6), hair, [bx, -0.34, 0.29]);
      braid.rotation.z = bx * 0.4;
      const ring = part(head, new THREE.TorusGeometry(0.052, 0.018, 5, 10), stdMat('#D9B154', 0.35, 0.85), [bx * 1.4, -0.52, 0.29]);
      ring.rotation.x = Math.PI / 2;
    }
    const mustache = part(head, new THREE.ConeGeometry(0.07, 0.3, 6), hair, [0, -0.05, 0.34]);
    mustache.rotation.z = Math.PI / 2;
  } else {
    const cap = part(head, new THREE.SphereGeometry(0.35, 8, 6), hair, [0, 0.42, -0.04]);
    cap.scale.set(1, 0.42, 0.9);
  }

  // Arms
  const armScale = race === 'orc' ? 1.24 : race === 'elf' ? 0.88 : race === 'dwarf' ? 1.18 : 1.05;
  const shoulderOffset = race === 'orc' ? 0.48 : 0.41;
  const shoulderL = bone('shoulder_L', torso, [-shoulderOffset, 0.48, 0]);
  const shoulderR = bone('shoulder_R', torso, [shoulderOffset, 0.48, 0]);
  const upperL = bone('upper_arm_L', shoulderL, [0, -0.12, 0]);
  const upperR = bone('upper_arm_R', shoulderR, [0, -0.12, 0]);
  part(upperL, new THREE.CapsuleGeometry(0.12 * armScale, 0.35, 4, 8), skin, [0, -0.2, 0]);
  part(upperR, new THREE.CapsuleGeometry(0.12 * armScale, 0.35, 4, 8), skin, [0, -0.2, 0]);
  const foreL = bone('forearm_L', upperL, [0, -0.43, 0]);
  const foreR = bone('forearm_R', upperR, [0, -0.43, 0]);
  part(foreL, new THREE.CapsuleGeometry(0.105 * armScale, 0.33, 4, 8), skin, [0, -0.18, 0]);
  part(foreR, new THREE.CapsuleGeometry(0.105 * armScale, 0.33, 4, 8), skin, [0, -0.18, 0]);
  const handL = bone('hand_L', foreL, [0, -0.39, 0.02]);
  const handR = bone('hand_R', foreR, [0, -0.39, 0.02]);
  part(handL, new THREE.SphereGeometry(0.115, 8, 6), skin);
  part(handR, new THREE.SphereGeometry(0.115, 8, 6), skin);

  // Legs
  const thighR = race === 'orc' ? 1.24 : race === 'dwarf' ? 1.18 : 1.0;
  const legL = bone('thigh_L', hip, [-0.2, -0.02, 0]);
  const legR = bone('thigh_R', hip, [0.2, -0.02, 0]);
  part(legL, new THREE.CapsuleGeometry(0.14 * thighR, 0.43, 4, 8), cloth, [0, -0.25, 0]);
  part(legR, new THREE.CapsuleGeometry(0.14 * thighR, 0.43, 4, 8), cloth, [0, -0.25, 0]);
  const calfL = bone('calf_L', legL, [0, -0.48, 0]);
  const calfR = bone('calf_R', legR, [0, -0.48, 0]);
  part(calfL, new THREE.CapsuleGeometry(0.12 * thighR, 0.34, 4, 8), cloth, [0, -0.17, 0]);
  part(calfR, new THREE.CapsuleGeometry(0.12 * thighR, 0.34, 4, 8), cloth, [0, -0.17, 0]);
  const footL = bone('foot_L', calfL, [0, -0.35, 0.08]);
  const footR = bone('foot_R', calfR, [0, -0.35, 0.08]);
  part(footL, new THREE.BoxGeometry(0.24, 0.14, 0.38), dark, [0, -0.02, 0.08]);
  part(footR, new THREE.BoxGeometry(0.24, 0.14, 0.38), dark, [0, -0.02, 0.08]);

  const auraGroup = new THREE.Group();
  auraGroup.name = 'ClassAuraVFX';
  root.add(auraGroup);

  root.bones = bones;
  root.armorPieces = [];
  root.auraGroup = auraGroup;
  root.auraUpdate = () => {};
  root.scale.set(...info.scale);
  return root;
}

// =========================================================================
// CLASS ARMOR BUILDERS (faithfully adapted from the attached RPG armor sheet!)
// =========================================================================

function buildHelm(theme: ClassVisualTheme): THREE.Group {
  const g = new THREE.Group();
  const main = stdMat(theme.primary, 0.42, theme.helmStyle.includes('visor') ? 0.78 : 0.14);
  const trim = stdMat(theme.trim, 0.28, 0.85);
  const glow = emissiveMat(theme.glow, theme.glow, 1.4, 0.25, 0.1);

  if (theme.helmStyle === 'winged_visor') {
    // 8. Paladín / Sacerdote DPS: white & gold closed knight helm + winged crest
    const dome = part(g, new THREE.CylinderGeometry(0.41, 0.44, 0.62, 10), main, [0, 0.1, 0]);
    dome.scale.z = 0.94;
    const crown = part(g, new THREE.SphereGeometry(0.41, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), main, [0, 0.32, 0]);
    crown.scale.z = 0.94;
    // Gold T-cross visor
    part(g, new THREE.BoxGeometry(0.56, 0.09, 0.14), trim, [0, 0.16, 0.36]);
    part(g, new THREE.BoxGeometry(0.11, 0.48, 0.14), trim, [0, 0.08, 0.37]);
    // Dark recessed eye slit with golden glint
    part(g, new THREE.BoxGeometry(0.38, 0.06, 0.05), glow, [0, 0.16, 0.41]).userData.noOutline = true;
    // Small golden crest wings
    for (const s of [-1, 1]) {
      const w = part(g, new THREE.BoxGeometry(0.06, 0.26, 0.34), trim, [s * 0.42, 0.36, -0.05]);
      w.rotation.z = s * -0.45;
      w.rotation.x = 0.25;
    }
  } else if (theme.helmStyle === 'plate_visor') {
    // 3. Warrior Tanque / Guardián: heavy brushed steel visor helm
    part(g, new THREE.CylinderGeometry(0.42, 0.44, 0.62, 10), main, [0, 0.1, 0]);
    part(g, new THREE.SphereGeometry(0.42, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), main, [0, 0.32, 0]);
    // Visor grille slits
    part(g, new THREE.BoxGeometry(0.52, 0.22, 0.16), stdMat('#3F4852', 0.35, 0.85), [0, 0.08, 0.36]);
    for (const sx of [-0.14, 0, 0.14]) {
      part(g, new THREE.BoxGeometry(0.035, 0.16, 0.06), stdMat('#161A20', 0.8, 0.1), [sx, 0.08, 0.42]).userData.noOutline = true;
    }
    // Steel center ridge crest
    part(g, new THREE.BoxGeometry(0.09, 0.2, 0.72), trim, [0, 0.52, -0.02]);
  } else if (theme.helmStyle === 'horned_visor') {
    // 4. Warrior DPS / Berserker: dark iron horned helm with glowing crimson eyes
    part(g, new THREE.CylinderGeometry(0.42, 0.44, 0.6, 8), main, [0, 0.1, 0]);
    part(g, new THREE.SphereGeometry(0.42, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), main, [0, 0.32, 0]);
    part(g, new THREE.BoxGeometry(0.11, 0.36, 0.14), stdMat(theme.secondary, 0.4, 0.65), [0, 0.16, 0.38]);
    // Glowing red visor eyes
    for (const ex of [-0.14, 0.14]) {
      const eye = part(g, new THREE.BoxGeometry(0.16, 0.055, 0.05), glow, [ex, 0.18, 0.4]);
      eye.rotation.z = ex > 0 ? 0.22 : -0.22;
      eye.userData.noOutline = true;
    }
    // Massive curved horns
    for (const s of [-1, 1]) {
      const horn = part(g, new THREE.ConeGeometry(0.11, 0.62, 6), stdMat('#DCD3BC', 0.5, 0.1), [s * 0.46, 0.45, 0.04]);
      horn.rotation.z = s * -0.78;
      horn.rotation.x = 0.25;
      const baseRing = part(g, new THREE.TorusGeometry(0.11, 0.03, 5, 10), stdMat(theme.secondary, 0.35, 0.75), [s * 0.34, 0.32, 0.04]);
      baseRing.rotation.y = Math.PI / 2;
    }
  } else if (theme.helmStyle === 'halo') {
    // 7. Sacerdote Sanación / Clérigo: radiant ivory hood + golden circlet + floating halo!
    const veil = new THREE.Mesh(
      new THREE.SphereGeometry(0.47, 10, 8, Math.PI * 0.72, Math.PI * 1.56, 0, Math.PI * 0.72),
      stdMat(theme.primary, 0.78, 0.05)
    );
    (veil.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    veil.position.set(0, 0.06, -0.06);
    g.add(veil);
    // Golden winged circlet
    const circ = part(g, new THREE.TorusGeometry(0.38, 0.038, 6, 20), trim, [0, 0.28, 0.04]);
    circ.rotation.x = Math.PI / 2;
    part(g, new THREE.OctahedronGeometry(0.08), glow, [0, 0.31, 0.4]).userData.noOutline = true;
    // Floating animated Halo!
    const halo = part(g, new THREE.TorusGeometry(0.48, 0.038, 8, 28), glow, [0, 0.86, 0]);
    halo.rotation.x = Math.PI / 2;
    halo.userData.noOutline = true;
    halo.userData.isHalo = true;
  } else if (theme.helmStyle === 'flame_hood') {
    // 5. Mago Fuego: crimson-gold hood with sculpted fire flames cresting over top!
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.49, 10, 8, Math.PI * 0.78, Math.PI * 1.44, 0, Math.PI * 0.72),
      stdMat(theme.primary, 0.76, 0.08)
    );
    (hood.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    hood.position.set(0, 0.08, -0.04);
    g.add(hood);
    const rim = part(g, new THREE.TorusGeometry(0.4, 0.042, 6, 18), trim, [0, 0.24, 0.14]);
    rim.rotation.x = 0.45;
    // Sculpted flame crest licking up from the hood
    for (let i = -2; i <= 2; i++) {
      const f = part(g, new THREE.ConeGeometry(0.095 - Math.abs(i) * 0.014, 0.38 - Math.abs(i) * 0.05, 5), glow, [i * 0.14, 0.56 - Math.abs(i) * 0.04, 0.05]);
      f.rotation.z = -i * 0.22;
      f.userData.noOutline = true;
      f.userData.isFlame = true;
    }
  } else if (theme.helmStyle === 'ice_hood') {
    // 6. Mago Hielo: jagged crystalline glacier hood with frost spikes
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.49, 10, 8, Math.PI * 0.78, Math.PI * 1.44, 0, Math.PI * 0.72),
      stdMat(theme.primary, 0.42, 0.35)
    );
    (hood.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    hood.position.set(0, 0.08, -0.04);
    g.add(hood);
    const rim = part(g, new THREE.TorusGeometry(0.4, 0.04, 5, 16), trim, [0, 0.24, 0.14]);
    rim.rotation.x = 0.45;
    // Jagged ice crown crystals
    for (let i = -2; i <= 2; i++) {
      const shard = part(g, new THREE.OctahedronGeometry(0.11, 0), glow, [i * 0.17, 0.54 - Math.abs(i) * 0.05, -0.02]);
      shard.scale.set(0.7, 1.9 - Math.abs(i) * 0.25, 0.7);
      shard.rotation.z = -i * 0.3;
      shard.userData.noOutline = true;
    }
  } else if (theme.helmStyle === 'wizard') {
    // Arcanista / Rayo: tall pointed arcane hat with glowing band
    part(g, new THREE.CylinderGeometry(0.74, 0.76, 0.06, 14), stdMat(theme.primary, 0.76, 0.1), [0, 0.24, 0]);
    const cone = part(g, new THREE.ConeGeometry(0.44, 1.02, 10), stdMat(theme.primary, 0.76, 0.1), [0, 0.74, -0.06]);
    cone.rotation.x = -0.18;
    const band = part(g, new THREE.TorusGeometry(0.44, 0.045, 6, 18), glow, [0, 0.32, -0.01]);
    band.rotation.x = Math.PI / 2;
    band.userData.noOutline = true;
  } else if (theme.helmStyle === 'shaman') {
    part(g, new THREE.SphereGeometry(0.44, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.48), stdMat(theme.primary, 0.85, 0.05), [0, 0.16, 0]);
    for (const s of [-1, 1]) {
      const antler = part(g, new THREE.ConeGeometry(0.09, 0.65, 5), stdMat('#EFE3C2', 0.55, 0.06), [s * 0.44, 0.48, 0]);
      antler.rotation.z = s * -0.7;
    }
  } else {
    // 1. Pícaro & 2. Cazador: deep shadowed cowl / ranger hood with pointed back tail
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.49, 10, 8, Math.PI * 0.76, Math.PI * 1.48, 0, Math.PI * 0.72),
      stdMat(theme.primary, 0.86, 0.04)
    );
    (hood.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    hood.position.set(0, 0.08, -0.04);
    g.add(hood);
    const tail = part(g, new THREE.ConeGeometry(0.22, 0.52, 6), stdMat(theme.primary, 0.86, 0.04), [0, 0.32, -0.44]);
    tail.rotation.x = -1.9;
    // Gold/leather rim for Cazador; dark mask band for Pícaro
    const rim = part(g, new THREE.TorusGeometry(0.4, 0.036, 5, 16), theme.helmStyle === 'ranger_hood' ? trim : stdMat('#1D1924', 0.8, 0.1), [0, 0.24, 0.14]);
    rim.rotation.x = 0.45;
    if (theme.helmStyle === 'hood') {
      // Rogue eye shadow mask
      part(g, new THREE.BoxGeometry(0.48, 0.14, 0.12), stdMat('#18141E', 0.9, 0.05), [0, 0.14, 0.3]);
    }
  }

  return g;
}

function buildPauldronPair(theme: ClassVisualTheme): [THREE.Group, THREE.Group] {
  const makeOne = (dir: -1 | 1): THREE.Group => {
    const h = new THREE.Group();
    const main = stdMat(theme.primary, theme.pauldronStyle === 'fur' ? 0.92 : 0.36, theme.pauldronStyle === 'layered_steel' || theme.pauldronStyle === 'winged' || theme.pauldronStyle === 'spiked' ? 0.78 : 0.16);
    const trim = stdMat(theme.trim, 0.26, 0.86);
    const glow = emissiveMat(theme.glow, theme.glow, 1.45, 0.25, 0.08);

    if (theme.pauldronStyle === 'winged') {
      // 8. Paladín: bold gilded shoulder plate + soaring feathered golden wings!
      part(h, new THREE.SphereGeometry(0.32, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), main, [dir * 0.08, 0.02, 0]).scale.set(1.15, 0.85, 1.05);
      const r = part(h, new THREE.TorusGeometry(0.31, 0.045, 6, 16), trim, [dir * 0.08, -0.02, 0]);
      r.rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++) {
        const feather = part(h, new THREE.BoxGeometry(0.08, 0.44 - i * 0.08, 0.18), trim, [dir * (0.28 + i * 0.07), 0.26 - i * 0.07, -0.06 - i * 0.06]);
        feather.rotation.z = dir * -(0.55 + i * 0.2);
        feather.rotation.y = dir * 0.25;
      }
    } else if (theme.pauldronStyle === 'spiked') {
      // 4. Berserker / Brujo: dark iron spiked plates with fiery crimson trim
      part(h, new THREE.SphereGeometry(0.34, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), main, [dir * 0.08, 0.02, 0]).scale.set(1.2, 0.9, 1.05);
      const sec = stdMat(theme.secondary, 0.38, 0.72);
      const r = part(h, new THREE.TorusGeometry(0.32, 0.05, 5, 12), sec, [dir * 0.08, -0.02, 0]);
      r.rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++) {
        const spike = part(h, new THREE.ConeGeometry(0.08, 0.38 - i * 0.05, 5), trim, [dir * (0.2 + i * 0.08), 0.32 - i * 0.05, -0.08 + i * 0.14]);
        spike.rotation.z = dir * -(0.65 + i * 0.22);
      }
    } else if (theme.pauldronStyle === 'flame') {
      // 5. Mago Fuego: gold-trimmed mantle crowned with glowing animated flame tongues!
      part(h, new THREE.SphereGeometry(0.31, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52), stdMat(theme.primary, 0.6, 0.2), [dir * 0.06, 0.02, 0]).scale.set(1.15, 0.85, 1.05);
      const r = part(h, new THREE.TorusGeometry(0.3, 0.04, 6, 14), trim, [dir * 0.06, -0.02, 0]);
      r.rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++) {
        const fl = part(h, new THREE.ConeGeometry(0.11 - i * 0.018, 0.44 - i * 0.08, 5), glow, [dir * (0.14 + i * 0.08), 0.3 + (2 - i) * 0.06, -0.06 + i * 0.09]);
        fl.rotation.z = dir * -(0.22 + i * 0.18);
        fl.userData.noOutline = true;
        fl.userData.isFlame = true;
      }
    } else if (theme.pauldronStyle === 'ice_crystal') {
      // 6. Mago Hielo: dramatic jagged crystalline ice shards!
      part(h, new THREE.SphereGeometry(0.28, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.52), main, [dir * 0.06, 0.02, 0]);
      for (let i = 0; i < 4; i++) {
        const shard = part(
          h,
          new THREE.OctahedronGeometry(0.13, 0),
          i % 2 === 0 ? glow : stdMat('#BFEFFF', 0.18, 0.25),
          [dir * (0.16 + i * 0.09), 0.26 + (i === 1 ? 0.14 : -i * 0.03), -0.08 + i * 0.07]
        );
        shard.scale.set(0.55, 2.2 - i * 0.2, 0.55);
        shard.rotation.z = dir * -(0.45 + i * 0.28);
        shard.userData.noOutline = true;
      }
    } else if (theme.pauldronStyle === 'feathered') {
      // 7. Clérigo: graceful ivory/gold layered mantle shoulders
      part(h, new THREE.SphereGeometry(0.32, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52), stdMat(theme.primary, 0.72, 0.06), [dir * 0.05, 0.02, 0]).scale.set(1.22, 0.7, 1.1);
      const r = part(h, new THREE.TorusGeometry(0.32, 0.04, 6, 16), trim, [dir * 0.05, -0.02, 0]);
      r.rotation.x = Math.PI / 2;
    } else if (theme.pauldronStyle === 'fur') {
      // 2. Cazador / Chamán: rugged fur-trimmed shoulder pads
      part(h, new THREE.SphereGeometry(0.31, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), stdMat(theme.secondary, 0.94, 0.03), [dir * 0.06, 0.02, 0]).scale.set(1.18, 0.82, 1.08);
      part(h, new THREE.CylinderGeometry(0.28, 0.34, 0.12, 9), stdMat('#9E8360', 0.95, 0.02), [dir * 0.06, -0.04, 0]);
    } else if (theme.pauldronStyle === 'arcane') {
      part(h, new THREE.SphereGeometry(0.29, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), main, [dir * 0.06, 0.02, 0]);
      const ring = part(h, new THREE.TorusGeometry(0.34, 0.03, 6, 16), glow, [dir * 0.14, 0.12, 0]);
      ring.rotation.y = Math.PI / 2;
      ring.userData.noOutline = true;
    } else {
      // 3. Guardián tiered steel OR 1. Pícaro leather straps
      part(h, new THREE.SphereGeometry(0.33, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), main, [dir * 0.08, 0.02, 0]).scale.set(1.16, 0.86, 1.06);
      const r1 = part(h, new THREE.TorusGeometry(0.32, 0.042, 6, 16), trim, [dir * 0.08, -0.03, 0]);
      r1.rotation.x = Math.PI / 2;
      const r2 = part(h, new THREE.TorusGeometry(0.24, 0.032, 5, 14), trim, [dir * 0.08, 0.12, 0]);
      r2.rotation.x = Math.PI / 2;
    }
    return h;
  };
  return [makeOne(-1), makeOne(1)];
}

function buildWeapon(weaponId: string, theme: ClassVisualTheme): THREE.Group {
  const g = new THREE.Group();
  const metal = stdMat(theme.trim, 0.28, 0.86);
  const steel = stdMat('#C9D2DB', 0.25, 0.88);
  const dark = stdMat('#4A3626', 0.78, 0.1);
  const glow = emissiveMat(theme.glow, theme.glow, 1.5, 0.2, 0.1);

  if (weaponId === 'warhammer') {
    // 8. Paladín glowing golden great hammer!
    part(g, new THREE.CylinderGeometry(0.055, 0.06, 1.85, 8), dark, [0, -0.1, 0]);
    const headCol = theme.aura === 'paladin' ? '#E5BA54' : theme.primary;
    part(g, new THREE.BoxGeometry(0.68, 0.38, 0.42), stdMat(headCol, 0.26, 0.88), [0, 0.82, 0]);
    part(g, new THREE.BoxGeometry(0.76, 0.14, 0.46), glow, [0, 0.82, 0]).userData.noOutline = true;
    part(g, new THREE.ConeGeometry(0.11, 0.26, 5), metal, [0, 1.12, 0]);
  } else if (weaponId === 'greatsword') {
    // 4. Berserker massive jagged crimson greatsword!
    part(g, new THREE.BoxGeometry(0.08, 0.6, 0.08), dark, [0, -0.35, 0]);
    part(g, new THREE.BoxGeometry(0.52, 0.09, 0.15), stdMat(theme.secondary, 0.35, 0.75), [0, 0.0, 0]);
    part(g, new THREE.BoxGeometry(0.24, 1.45, 0.06), stdMat('#4A4D52', 0.32, 0.82), [0, 0.78, 0]);
    // Glowing crimson vein edge
    part(g, new THREE.BoxGeometry(0.07, 1.32, 0.072), glow, [0, 0.78, 0]).userData.noOutline = true;
    for (let i = 0; i < 3; i++) {
      part(g, new THREE.ConeGeometry(0.07, 0.2, 4), glow, [0.16, 0.45 + i * 0.34, 0]).rotation.z = -Math.PI / 2;
      part(g, new THREE.ConeGeometry(0.07, 0.2, 4), glow, [-0.16, 0.45 + i * 0.34, 0]).rotation.z = Math.PI / 2;
    }
  } else if (weaponId === 'staff') {
    // 5. Mago Fuego blazing staff / 6. Mago Hielo crystal staff / 7. Clérigo sun-crest staff
    part(g, new THREE.CylinderGeometry(0.052, 0.065, 1.9, 8), dark, [0, 0.0, 0]);
    if (theme.aura === 'fire') {
      // Sculpted cradle + roaring layered flames!
      const cradle = part(g, new THREE.TorusGeometry(0.22, 0.04, 6, 12), stdMat('#DFB154', 0.3, 0.85), [0, 0.98, 0]);
      cradle.rotation.y = Math.PI / 2;
      const f1 = part(g, new THREE.ConeGeometry(0.22, 0.62, 6), emissiveMat('#FF5C1A', '#FF4500', 1.7), [0, 1.24, 0]);
      const f2 = part(g, new THREE.ConeGeometry(0.13, 0.42, 6), emissiveMat('#FFD154', '#FFB300', 1.9), [0, 1.18, 0]);
      f1.userData.noOutline = f2.userData.noOutline = true;
      f1.userData.isFlame = f2.userData.isFlame = true;
    } else if (theme.aura === 'ice') {
      // Towering glowing frost crystal cluster!
      const c1 = part(g, new THREE.OctahedronGeometry(0.24, 0), glow, [0, 1.12, 0]);
      c1.scale.set(0.75, 1.85, 0.75);
      const c2 = part(g, new THREE.OctahedronGeometry(0.14, 0), stdMat('#E0F7FF', 0.12, 0.3), [-0.18, 1.0, 0]);
      c2.scale.set(0.6, 1.5, 0.6);
      c2.rotation.z = 0.5;
      const c3 = part(g, new THREE.OctahedronGeometry(0.14, 0), stdMat('#E0F7FF', 0.12, 0.3), [0.18, 1.0, 0]);
      c3.scale.set(0.6, 1.5, 0.6);
      c3.rotation.z = -0.5;
      c1.userData.noOutline = c2.userData.noOutline = c3.userData.noOutline = true;
    } else {
      // 7. Clérigo Sun-Crest radiant staff
      part(g, new THREE.TorusGeometry(0.24, 0.045, 7, 18), stdMat('#E8C05A', 0.25, 0.9), [0, 1.06, 0]);
      const sun = part(g, new THREE.SphereGeometry(0.14, 10, 8), glow, [0, 1.06, 0]);
      sun.userData.noOutline = true;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const ray = part(g, new THREE.ConeGeometry(0.045, 0.2, 4), stdMat('#F0CA6C', 0.28, 0.88), [Math.cos(a) * 0.34, 1.06 + Math.sin(a) * 0.34, 0]);
        ray.rotation.z = a - Math.PI / 2;
      }
    }
  } else if (weaponId === 'bow') {
    // 2. Cazador recurve bow with glowing string
    const arc = part(g, new THREE.TorusGeometry(0.64, 0.058, 6, 16, Math.PI), stdMat('#7A5635', 0.72, 0.08), [0, 0, 0]);
    arc.rotation.z = Math.PI / 2;
    part(g, new THREE.BoxGeometry(0.025, 1.28, 0.025), glow, [0, 0, 0]).userData.noOutline = true;
  } else if (weaponId === 'daggers') {
    // 1. Pícaro curved shadow dagger
    part(g, new THREE.BoxGeometry(0.06, 0.3, 0.06), dark, [0, -0.1, 0]);
    part(g, new THREE.BoxGeometry(0.2, 0.05, 0.09), metal, [0, 0.08, 0]);
    const blade = part(g, new THREE.ConeGeometry(0.075, 0.65, 4), steel, [0, 0.42, 0]);
    blade.scale.z = 0.45;
  } else if (weaponId === 'shield') {
    // 3. Guardián heraldic kite shield
    const body = part(g, new THREE.CylinderGeometry(0.5, 0.38, 0.12, 6), stdMat(theme.primary, 0.35, 0.82), [0, 0, 0]);
    body.scale.set(0.9, 1, 1.28);
    part(g, new THREE.BoxGeometry(0.08, 0.88, 0.15), metal, [0, 0, 0]);
    part(g, new THREE.BoxGeometry(0.58, 0.08, 0.15), metal, [0, 0.1, 0]);
    part(g, new THREE.OctahedronGeometry(0.14), glow, [0, 0.1, 0.08]).userData.noOutline = true;
  } else if (weaponId === 'sword_royal') {
    part(g, new THREE.BoxGeometry(0.07, 0.35, 0.07), dark, [0, -0.18, 0]);
    part(g, new THREE.BoxGeometry(0.36, 0.075, 0.12), metal, [0, 0.04, 0]);
    part(g, new THREE.BoxGeometry(0.13, 0.96, 0.048), steel, [0, 0.56, 0]);
    part(g, new THREE.ConeGeometry(0.09, 0.2, 4), steel, [0, 1.12, 0]).scale.z = 0.5;
  } else if (weaponId === 'axe' || weaponId === 'dual_axes') {
    part(g, new THREE.CylinderGeometry(0.05, 0.055, 1.05, 6), dark, [0, -0.05, 0]);
    const head = part(g, new THREE.ConeGeometry(0.32, 0.58, 5), steel, [0.16, 0.45, 0]);
    head.rotation.z = Math.PI / 2;
  } else if (weaponId === 'mace') {
    part(g, new THREE.CylinderGeometry(0.05, 0.055, 1.05, 6), dark, [0, -0.05, 0]);
    part(g, new THREE.DodecahedronGeometry(0.24, 0), metal, [0, 0.52, 0]);
  } else if (weaponId === 'crossbow') {
    part(g, new THREE.BoxGeometry(0.11, 1.05, 0.11), dark);
    part(g, new THREE.BoxGeometry(0.86, 0.1, 0.1), steel, [0, 0.34, 0]);
  } else if (weaponId === 'orb') {
    part(g, new THREE.SphereGeometry(0.24, 12, 10), glow).userData.noOutline = true;
    part(g, new THREE.TorusGeometry(0.36, 0.04, 6, 16), metal);
  } else if (weaponId === 'totem') {
    part(g, new THREE.BoxGeometry(0.24, 0.9, 0.22), dark);
    part(g, new THREE.OctahedronGeometry(0.2), glow, [0, 0.4, 0]).userData.noOutline = true;
  } else if (weaponId === 'wand_book') {
    part(g, new THREE.CylinderGeometry(0.03, 0.04, 0.8, 6), dark);
    part(g, new THREE.OctahedronGeometry(0.12), glow, [0, 0.48, 0]).userData.noOutline = true;
  }
  return g;
}

// Live 3D Ambient Aura & Particle VFX matching the attached armor sheet!
function buildClassAura(auraType: ClassVisualTheme['aura'], glowHex: string): { group: THREE.Group; update: (t: number) => void } {
  const group = new THREE.Group();
  const baseColor = new THREE.Color(glowHex);

  const count = 28;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const rad = auraType === 'holy' || auraType === 'paladin' ? 0.95 : 0.72 + Math.random() * 0.45;
    positions[i * 3] = Math.cos(angle) * rad;
    positions[i * 3 + 1] = 0.2 + Math.random() * 2.1;
    positions[i * 3 + 2] = Math.sin(angle) * rad;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({
    color: baseColor,
    size: auraType === 'fire' || auraType === 'ice' || auraType === 'holy' || auraType === 'paladin' ? 0.17 : 0.12,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const points = new THREE.Points(pGeo, pMat);
  group.add(points);

  // Signature ground rune / mist rings for the hero classes
  const rings: THREE.Mesh[] = [];
  if (['fire', 'ice', 'holy', 'paladin', 'arcane', 'fel', 'storm'].includes(auraType)) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: baseColor,
      transparent: true,
      opacity: auraType === 'holy' || auraType === 'paladin' ? 0.42 : 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rMesh = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.96, 36), ringMat);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.y = 0.06;
    group.add(rMesh);
    rings.push(rMesh);

    if (auraType === 'ice' || auraType === 'arcane' || auraType === 'holy') {
      // Orbiting swirling frost/arcane/light ribbon!
      const swirl = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.032, 6, 32, Math.PI * 1.4),
        new THREE.MeshBasicMaterial({
          color: baseColor,
          transparent: true,
          opacity: 0.52,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      swirl.position.y = 1.05;
      swirl.rotation.x = Math.PI * 0.38;
      group.add(swirl);
      rings.push(swirl);
    }
  }

  const update = (t: number) => {
    const pos = pGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const ph = phases[i];
      const ang = t * (auraType === 'ice' ? 1.4 : auraType === 'shadow' ? -1.1 : 0.85) + ph;
      const rad = 0.65 + (i % 5) * 0.13 + Math.sin(t * 2 + ph) * 0.12;
      pos.setX(i, Math.cos(ang) * rad);
      pos.setZ(i, Math.sin(ang) * rad);
      if (auraType === 'ice') {
        // Gentle falling snowflakes/mist
        const y = 2.4 - ((t * 0.65 + ph * 0.4) % 2.3);
        pos.setY(i, y);
      } else {
        // Rising embers / golden motes / shadow wisps
        const y = 0.15 + ((t * (auraType === 'fire' ? 1.3 : 0.72) + ph * 0.4) % 2.3);
        pos.setY(i, y);
      }
    }
    pos.needsUpdate = true;

    rings.forEach((r, idx) => {
      if (idx === 0) {
        r.rotation.z = t * 0.4;
        const s = 1 + Math.sin(t * 2.8) * 0.06;
        r.scale.setScalar(s);
      } else {
        r.rotation.z = t * 1.9;
        r.position.y = 0.95 + Math.sin(t * 2.2) * 0.18;
      }
    });
  };

  return { group, update };
}

export function dressCharacter(hero: RiggedCharacter, race: RaceId, cls: ClassId, branchIdx: number, gear: GearState) {
  // Clean old armor pieces & aura
  hero.armorPieces.forEach(disposeObject);
  hero.armorPieces = [];
  hero.auraGroup.clear();

  const theme = getVisualThemeForBranch(cls, branchIdx);
  const b = hero.bones;
  const hs = RACES[race].headScale;
  const thick = race === 'orc' ? 1.24 : 1;

  const attach = (bone: THREE.Object3D, obj: THREE.Object3D, pos: [number, number, number], scale: [number, number, number] = [1, 1, 1], rot?: [number, number, number]) => {
    obj.position.set(...pos);
    obj.scale.set(...scale);
    if (rot) obj.rotation.set(...rot);
    addOutline(obj, '#120E0B', 1.07);
    bone.add(obj);
    hero.armorPieces.push(obj);
  };

  // Helm
  if (gear.helm) {
    attach(b.head, buildHelm(theme), [0, 0.14, 0], [hs[0] * 2.5, hs[1] * 2.3, hs[2] * 2.5]);
  }

  // Chest armor + ornate emblem
  if (gear.chest) {
    const chestG = new THREE.Group();
    const metal = theme.helmStyle.includes('visor') ? 0.72 : 0.14;
    part(chestG, new THREE.CylinderGeometry(0.45, 0.36, 0.84, 10), stdMat(theme.primary, 0.48, metal), [0, 0.04, 0]).scale.z = 0.56;
    // Ornate trim bands
    const topBand = part(chestG, new THREE.TorusGeometry(0.43, 0.042, 6, 16), stdMat(theme.trim, 0.28, 0.85), [0, 0.42, 0]);
    topBand.rotation.x = Math.PI / 2;
    topBand.scale.y = 0.56;
    // Vertical stole / chest emblem
    part(chestG, new THREE.BoxGeometry(0.16, 0.84, 0.08), stdMat(theme.trim, 0.32, 0.78), [0, 0.04, 0.26]);
    part(chestG, new THREE.OctahedronGeometry(0.11), emissiveMat(theme.glow, theme.glow, 0.9), [0, 0.16, 0.29]).userData.noOutline = true;
    attach(b.spine, chestG, [0, 0.28, 0], [0.88, 0.65, 1.08]);
  }

  // Belt
  if (gear.belt) {
    const beltG = new THREE.Group();
    part(beltG, new THREE.BoxGeometry(0.76, 0.14, 0.44), stdMat('#4F3520', 0.82, 0.08), [0, 0, 0]);
    part(beltG, new THREE.BoxGeometry(0.22, 0.2, 0.1), stdMat(theme.trim, 0.28, 0.86), [0, 0, 0.22]);
    attach(b.spine, beltG, [0, -0.09, 0], [1, 1, 1]);
  }

  // Cloak / Quiver
  if (gear.cloak) {
    const cloakG = new THREE.Group();
    const cMat = stdMat(theme.cloth, 0.86, 0.05);
    cMat.side = THREE.DoubleSide;
    const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.64, 1.48, 12, 1, true, Math.PI * 0.55, Math.PI * 0.9), cMat);
    cape.position.set(0, -0.1, -0.18);
    cape.castShadow = true;
    cloakG.add(cape);
    part(cloakG, new THREE.BoxGeometry(0.72, 0.1, 0.14), stdMat(theme.trim, 0.3, 0.85), [0, 0.62, -0.05]);
    if (cls === 'Explorador') {
      // Back quiver stocked with feathered arrows matching sheet #2!
      const quiver = part(cloakG, new THREE.CylinderGeometry(0.11, 0.09, 0.62, 7), stdMat('#5E4026', 0.82, 0.05), [0.22, 0.32, -0.26]);
      quiver.rotation.z = -0.35;
      for (let i = 0; i < 3; i++) {
        const arr = part(quiver, new THREE.CylinderGeometry(0.018, 0.018, 0.28, 4), stdMat('#EFE3C2', 0.6, 0.05), [(i - 1) * 0.04, 0.36, 0]);
        arr.userData.noOutline = true;
      }
    }
    attach(b.spine, cloakG, [0, -0.02, -0.12], [0.95, 0.95, 0.6]);
  }

  // Pauldrons
  if (gear.shoulders) {
    const [pL, pR] = buildPauldronPair(theme);
    attach(b.shoulder_L, pL, [0, 0.06, 0], [0.82, 0.84, 0.88]);
    attach(b.shoulder_R, pR, [0, 0.06, 0], [0.82, 0.84, 0.88]);
  }

  // Legs & Boots
  for (const s of ['_L', '_R'] as const) {
    if (gear.legs) {
      const legG = new THREE.Group();
      part(legG, new THREE.CylinderGeometry(0.19, 0.16, 0.65, 9), stdMat(theme.primary, 0.56, 0.45), [0, 0, 0]);
      part(legG, new THREE.SphereGeometry(0.13, 7, 6), stdMat(theme.trim, 0.3, 0.82), [0, -0.32, 0.1]);
      attach(b['thigh' + s], legG, [0, -0.22, 0], [0.96 * thick, 0.62, 0.96 * thick]);
    }
    if (gear.boots) {
      const bootG = new THREE.Group();
      part(bootG, new THREE.CylinderGeometry(0.17, 0.16, 0.34, 9), stdMat(theme.primary, 0.45, 0.55), [0, 0.07, -0.04]);
      part(bootG, new THREE.BoxGeometry(0.32, 0.16, 0.46), stdMat(theme.secondary, 0.48, 0.5), [0, -0.04, 0.06]);
      attach(b['foot' + s], bootG, [0, 0, 0.05], [0.84, 0.86, 0.82]);
    }
    if (gear.gloves) {
      const glG = new THREE.Group();
      part(glG, new THREE.SphereGeometry(0.14, 8, 6), stdMat(theme.primary, 0.42, 0.52));
      attach(b['hand' + s], glG, [0, 0, 0], [1, 1, 1]);
    }
    if (gear.bracers) {
      const brG = new THREE.Group();
      part(brG, new THREE.CylinderGeometry(0.15, 0.13, 0.34, 8), stdMat(theme.trim, 0.3, 0.82));
      attach(b['forearm' + s], brG, [0, -0.18, 0], [1, 0.8, 1]);
    }
  }

  // Weapons
  const w = gear.weapon;
  const H = Math.PI / 2;
  if (w === 'bow') {
    attach(b.hand_L, buildWeapon(w, theme), [0, 0, 0.08], [0.76, 0.76, 0.76], [H, 0, 0]);
  } else if (w === 'staff') {
    attach(b.hand_R, buildWeapon(w, theme), [0.04, 0.16, 0.09], [0.78, 0.78, 0.78]);
  } else if (w === 'dual_axes' || w === 'daggers') {
    for (const s of ['_L', '_R'] as const) {
      attach(b['hand' + s], buildWeapon(w === 'daggers' ? 'daggers' : 'axe', theme), [0, 0, 0.09], [0.78, 0.78, 0.78], [H, 0, 0]);
    }
  } else if (w === 'wand_book') {
    attach(b.hand_R, buildWeapon(w, theme), [0, 0, 0.08], [0.75, 0.75, 0.75], [H, 0, 0]);
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.1), stdMat('#5A3E78', 0.72, 0.12));
    attach(b.hand_L, book, [0, -0.02, 0.12], [0.75, 0.75, 0.75], [-0.45, 0, 0]);
  } else if (w) {
    attach(b.hand_R, buildWeapon(w, theme), [0, 0, w === 'crossbow' ? 0.18 : 0.1], [0.76, 0.76, 0.76], [H, 0, 0]);
  }

  if (gear.offhand && !TWO_HANDED.includes(w)) {
    attach(b.hand_L, buildWeapon('shield', theme), [-0.08, 0.04, 0.16], [0.78, 0.78, 0.78], [H, 0, 0]);
  }

  // Ambient live elemental aura VFX matching the attached reference sheet!
  const aura = buildClassAura(theme.aura, theme.glow);
  hero.auraGroup.add(aura.group);
  hero.auraUpdate = aura.update;
}

export function applyClassPose(
  rig: RiggedCharacter,
  cls: ClassId,
  action: string,
  t: number,
  gear: { weapon?: string; offhand?: string; combo?: number } = {}
) {
  const b = rig.bones;
  const st = CLASS_STYLES[cls];
  const w = gear.weapon ?? '';
  Object.values(b).forEach((x) => x.rotation.set(0, 0, 0));
  b.hips.position.y = 0.88;
  b.hips.rotation.y = 0;

  const arm = (rx: number, lx: number, open: number) => {
    b.upper_arm_R.rotation.set(rx, 0, open);
    b.upper_arm_L.rotation.set(lx, 0, -open);
  };
  const legs = (x: number) => {
    b.thigh_L.rotation.x = x;
    b.thigh_R.rotation.x = -x;
  };
  b.thigh_L.rotation.z = -st.stance * 0.5;
  b.thigh_R.rotation.z = st.stance * 0.5;

  if (action === 'idle') {
    const v = Math.sin(t * 2.5 * st.tempo);
    const isCaster = ['Elementalista', 'Brujo', 'Arcanista', 'Clérigo', 'Oráculo'].includes(cls);
    b.spine.rotation.x = st.stance * (isCaster ? 0.05 : 0.14);
    arm(-st.stance - (isCaster ? 0.25 : 0), -st.stance - (isCaster ? 0.2 : 0), 0.1 + v * 0.04);
    b.forearm_R.rotation.x = isCaster ? -0.55 + v * 0.08 : -0.25;
    b.forearm_L.rotation.x = isCaster ? -0.45 - v * 0.08 : -0.22;
    b.head.rotation.y = Math.sin(t * 0.9) * 0.07; // Mirada atenta estilo WoW/OoT
    b.hips.position.y += v * (isCaster ? 0.032 : 0.02);
  } else if (action === 'walk' || action === 'run') {
    const run = action === 'run';
    const f = t * (run ? 10.5 : 6.8);
    const v = Math.sin(f);
    legs(v * (run ? 0.76 : 0.48));
    arm(-v * (run ? 0.62 : 0.34), v * (run ? 0.62 : 0.34), 0.12);
    b.forearm_R.rotation.x = b.forearm_L.rotation.x = run ? -0.95 : -0.24;
    // Inclinación dinámica hacia adelante estilo WC3 / MLBB sprint
    b.spine.rotation.set(run ? 0.2 : 0.04, v * 0.09, 0);
    b.head.rotation.set(run ? -0.1 : 0, -v * 0.06, 0);
    b.hips.position.y += Math.abs(v) * (run ? 0.06 : 0.028);
    b.calf_L.rotation.x = Math.max(0, Math.cos(f)) * (run ? 0.95 : 0.48);
    b.calf_R.rotation.x = Math.max(0, -Math.cos(f)) * (run ? 0.95 : 0.48);
  } else if (action === 'hit') {
    const k = Math.sin(Math.min(t / 0.4, 1) * Math.PI);
    b.spine.rotation.x = -0.52 * k;
    b.head.rotation.x = -0.35 * k;
    arm(0.35 * k, 0.35 * k, 0.46 * k);
  } else if (action === 'defeat') {
    const k = Math.min(t / 0.9, 1);
    b.hips.position.y = 0.88 - 0.62 * k;
    b.hips.rotation.x = -1.4 * k;
    arm(-0.3 * k, -0.3 * k, 1 * k);
    b.head.rotation.z = 0.4 * k;
  } else if (action === 'whirl') {
    const p = Math.min(t / 0.72, 1);
    b.hips.rotation.y = p * Math.PI * 4;
    b.hips.position.y = 0.88 + Math.sin(p * Math.PI) * 0.25;
    b.spine.rotation.x = 0.2;
    arm(-1.45, -1.45, 0.95);
    b.forearm_R.rotation.x = -0.25;
    b.forearm_L.rotation.x = -0.25;
  } else if (action === 'slam') {
    const p = Math.min(t / 0.62, 1);
    const k = p < 0.38 ? -Math.sin((p / 0.38) * Math.PI * 0.5) : Math.sin(((p - 0.38) / 0.62) * Math.PI * 0.8);
    b.spine.rotation.x = p < 0.38 ? -0.35 * (p / 0.38) : 0.65 * Math.sin(((p - 0.38) / 0.62) * Math.PI);
    arm(-2.65 * (p < 0.38 ? p / 0.38 : Math.max(0.15, 1 - (p - 0.38) * 1.4)), -2.65 * (p < 0.38 ? p / 0.38 : Math.max(0.15, 1 - (p - 0.38) * 1.4)), -0.2);
    b.hips.position.y = 0.88 + Math.max(0, -k * 0.45);
  } else if (action === 'leap') {
    const p = Math.min(t / 0.66, 1);
    const arc = Math.sin(p * Math.PI);
    b.hips.position.y = 0.88 + arc * 1.15;
    b.spine.rotation.x = 0.38 * arc;
    arm(-2.4 * arc, -1.2 * arc, 0.45 * arc);
    legs(0.65 * arc);
  } else if (action === 'dash') {
    const p = Math.min(t / 0.44, 1);
    const arc = Math.sin(p * Math.PI);
    b.spine.rotation.x = 0.58 * arc;
    b.hips.position.y = 0.88 - 0.14 * arc;
    arm(0.75 * arc, 0.85 * arc, 0.25);
    legs(0.8 * arc);
  } else if (action === 'shoot') {
    const p = Math.min(t / 0.5, 1);
    const recoil = p < 0.4 ? p / 0.4 : 1 - (p - 0.4) / 0.6;
    b.spine.rotation.y = -0.35 * recoil;
    b.upper_arm_R.rotation.set(-1.55, -0.1, 0.15);
    b.upper_arm_L.rotation.set(-1.52, 0.15, -0.05);
    b.forearm_R.rotation.x = -0.55 * recoil;
    b.hips.position.y = 0.88 + 0.04 * recoil;
  } else if (action === 'cast_nova') {
    const p = Math.min(t / 0.78, 1);
    const lift = Math.sin(p * Math.PI);
    b.hips.position.y = 0.88 + lift * 0.62;
    b.spine.rotation.x = -0.15 * lift;
    arm(-2.55 * lift, -2.55 * lift, 0.65 * lift);
    b.hips.rotation.y = Math.sin(p * Math.PI * 2) * 0.35;
  } else if (action === 'cast_beam') {
    const p = Math.min(t / 0.68, 1);
    const hold = Math.sin(p * Math.PI);
    b.spine.rotation.x = 0.22 * hold;
    arm(-1.6 * hold, -1.3 * hold, 0.1);
    b.forearm_R.rotation.x = -0.15;
    b.hips.position.y = 0.88 + 0.18 * hold;
  } else if (action === 'heal_aura') {
    const p = Math.min(t / 0.82, 1);
    const lift = Math.sin(p * Math.PI);
    b.hips.position.y = 0.88 + lift * 0.35;
    arm(-2.2 * lift, -2.2 * lift, 0.45 * lift);
    b.head.rotation.x = -0.25 * lift;
  } else if (action === 'shield_wall') {
    const p = Math.min(t / 0.52, 1);
    const k = Math.sin(p * Math.PI);
    b.hips.position.y = 0.88 - 0.12 * k;
    b.spine.rotation.x = 0.18 * k;
    arm(-1.0 * k, -1.65 * k, -0.15 * k);
    b.forearm_L.rotation.x = -0.85 * k;
  } else if (action === 'roar') {
    const p = Math.min(t / 0.65, 1);
    const k = Math.sin(p * Math.PI);
    b.spine.rotation.x = -0.32 * k;
    b.head.rotation.x = -0.45 * k;
    arm(-0.7 * k, -0.7 * k, 1.05 * k);
    b.hips.position.y = 0.88 + 0.1 * k;
  } else {
    // Anticipación y seguimiento inspirados en Warcraft 3 / DotA 1 / MLBB / WoW
    const durMap: Record<string, number> = { attack: 0.58, slash: 0.5, special: 1.0, defend: 0.35, ultimate: 1.8, victory: 0.85 };
    const dur = (durMap[action] ?? 0.6) / st.tempo;
    const p = Math.min(t / dur, 1);
    const hold = action === 'defend' || action === 'victory';
    const isSwing = action === 'attack' || action === 'slash';
    const k = hold
      ? p
      : isSwing
      ? p < 0.28
        ? -0.45 * Math.sin((p / 0.28) * Math.PI) // Windup WC3/DotA
        : Math.sin(((p - 0.28) / 0.72) * Math.PI) // Impacto explosivo MLBB
      : Math.sin(p * Math.PI);
    const poseArr = (st as unknown as Record<string, [number, number, number, number, number, number]>)[action] ?? st.attack;
    let [r, l, open, tx, ty, jump] = poseArr;

    if ((action === 'special' || action === 'ultimate') && ['Berserker', 'Asesino', 'Duelista'].includes(cls)) {
      ty = action === 'ultimate' ? Math.PI * 4 : Math.PI * 2;
      open = 0.55;
      jump = action === 'ultimate' ? 0.55 : 0.22;
    }

    if ((action === 'special' || action === 'ultimate') && ['Elementalista', 'Brujo', 'Arcanista', 'Clérigo', 'Oráculo'].includes(cls)) {
      jump = action === 'ultimate' ? 0.65 : 0.25;
      r = -2.4;
      l = -2.4;
      open = 0.45;
    }

    if (isSwing || action === 'special') {
      if (w === 'bow' || w === 'crossbow') {
        r = w === 'bow' ? -1.52 : -1.42;
        l = -1.55;
        open = w === 'bow' ? 0.08 : -0.22;
        ty = -0.62;
      } else if (['greatsword', 'warhammer', 'staff'].includes(w)) {
        l = r;
        open = -0.28;
      } else if (w === 'dual_axes' || w === 'daggers') {
        l = r * (isSwing ? Math.abs(Math.sin(p * 11)) : 1);
      }
    }

    if (isSwing && !['bow', 'crossbow', 'staff', 'orb', 'wand_book', 'totem'].includes(w)) {
      const c = gear.combo ?? 0;
      if (c === 0) {
        ty = -1.0;
        open = 0.65;
      } else if (c === 1) {
        ty = 1.0;
        open = -0.45;
      } else {
        r = -2.95;
        tx = 0.45;
        jump = 0.48;
      }
    }
    if (action === 'defend' && gear.offhand !== 'shield') {
      l = r = Math.max(r, -1.25);
    }
    if (action === 'defend' && gear.offhand === 'shield') {
      l = -1.55;
      open = 0.06;
    }
    arm(r * k, l * k, open * k);
    b.forearm_R.rotation.x = isSwing ? -0.35 * Math.abs(k) : -0.2;
    b.forearm_L.rotation.x = action === 'defend' && gear.offhand === 'shield' ? -0.8 : -0.2;
    b.spine.rotation.set(tx * k, 0, 0);
    b.hips.rotation.y = Math.abs(ty) > 3 ? ty * p : ty * k;
    b.hips.position.y += jump * k;
  }
}

export function createBeastModel(bodyColor: string, bellyColor: string, wings = false): THREE.Group {
  const g = new THREE.Group();
  const m = stdMat(bodyColor, 0.72, 0.12);
  const n = stdMat(bellyColor, 0.68, 0.14);
  const p = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0, rz = 0) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    o.rotation.set(rx, 0, rz);
    o.castShadow = true;
    g.add(o);
    return o;
  };
  p(new THREE.SphereGeometry(1, 10, 8), m, 0, 1.4, 0).scale.set(0.9, 0.9, 1.5);
  p(new THREE.SphereGeometry(0.7, 9, 7), n, 0, 1.2, 0.5);
  p(new THREE.SphereGeometry(0.6, 9, 7), m, 0, 2.3, 1.6);
  p(new THREE.ConeGeometry(0.35, 0.9, 6), m, 0, 2.2, 2.3, Math.PI / 2);
  p(new THREE.ConeGeometry(0.35, 2.4, 6), m, 0, 1.4, -2.2, -Math.PI / 2);
  for (const x of [-1, 1]) {
    p(new THREE.ConeGeometry(0.15, 0.6, 5), n, x * 0.3, 2.95, 1.5);
    for (const z of [-0.8, 0.8]) {
      p(new THREE.CylinderGeometry(0.22, 0.18, 1.2, 6), m, x * 0.6, 0.6, z);
    }
    if (wings) {
      p(new THREE.ConeGeometry(1.75, 3.4, 3), n, x * 2.2, 2.65, -0.2, 0, x * -1.3).scale.z = 0.12;
    }
  }
  addOutline(g, '#160E0A', 1.05);
  return g;
}
