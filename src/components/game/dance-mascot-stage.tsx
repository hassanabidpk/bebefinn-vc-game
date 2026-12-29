"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { danceCycles, jumpPose, pulse, smoothStep, type DemonstratedMove } from "@/lib/dance-motion";

interface DanceMascotStageProps {
  move: DemonstratedMove;
  songId: string | null;
  phraseStart: number;
  audioRef: React.RefObject<HTMLAudioElement | null>;
  partnerRef: React.RefObject<HTMLDivElement | null>;
  guide: string;
  onTap: () => void;
}

interface MascotRig {
  root: THREE.Group;
  body: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  tail: THREE.Group;
  eyes: THREE.Group[];
  lids: THREE.Mesh[];
  ears: THREE.Group[];
}

interface DanceEffects {
  clapStars: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[];
  jumpStars: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[];
  stompRings: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>[];
  wiggleOrbs: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[];
  platformRing: THREE.Mesh<THREE.TorusGeometry, THREE.MeshStandardMaterial>;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  fillLight: THREE.PointLight;
}

function material(color: number, roughness = 0.68, metalness = 0.04) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function mesh(
  geometry: THREE.BufferGeometry,
  surface: THREE.Material,
  position: [number, number, number],
  scale: [number, number, number] = [1, 1, 1]
) {
  const item = new THREE.Mesh(geometry, surface);
  item.position.set(...position);
  item.scale.set(...scale);
  return item;
}

/** Power ease-out for impacts */
function easeOutQuad(t: number) {
  const clamped = THREE.MathUtils.clamp(t, 0, 1);
  return 1 - (1 - clamped) * (1 - clamped);
}

function cycle(time: number, duration: number) {
  return (((time % duration) + duration) % duration) / duration;
}

// Fine, repeatable nap on the coat and twill on the overalls. Mipmaps keep
// the weave from shimmering when Buddy shrinks on a landscape phone.
function plushTexture(woven: boolean) {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 73;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = (seed / 0x100000000 - 0.5) * 82;
      const strand = y > 0 ? pixels[i - size * 4] - 209 : 0;
      const shade = woven
        ? 220 + grain * 0.45 + 16 * Math.sin((x + y) * Math.PI / 2)
        : 209 + grain * 0.66 + strand * 0.45;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = Math.min(255, shade);
      pixels[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(woven ? 3 : 2, 1);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

type Point = [number, number, number];

function buildOceanBuddy(): MascotRig {
  const nap = plushTexture(false);
  const twill = plushTexture(true);
  const fabric = (color: number, map = nap) =>
    new THREE.MeshLambertMaterial({ color, map });
  const fur = fabric(0xb97242);
  const cocoa = fabric(0x7d4124);
  const cream = fabric(0xffdfad);
  const teal = fabric(0x009fa4, twill);
  const trim = fabric(0x39ccbf, twill);
  const pocket = fabric(0x007c89, twill);
  const scarf = fabric(0xff5533, twill);
  const coral = material(0xff8361);
  const sunny = material(0xffbe15, 0.4);
  const nose = material(0x341b15, 0.28);
  const white = material(0xfffaf1, 0.38);
  const iris = material(0x146374, 0.25);
  const pupil = material(0x070c18, 0.23);
  const glint = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // Share geometry across the small facial details and finger pads.
  const sphere = new THREE.SphereGeometry(1, 18, 12);
  const detail = new THREE.SphereGeometry(1, 12, 8);
  const oval = (surface: THREE.Material, at: Point, radii: Point) =>
    mesh(Math.max(...radii) < 0.18 ? detail : sphere, surface, at, radii);
  const line = (surface: THREE.Material, radius: number, points: Point[]) => {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    return mesh(new THREE.TubeGeometry(curve, 12, radius, 6), surface, [0, 0, 0]);
  };
  const patch = (shape: THREE.Shape, surface: THREE.Material, at: Point, bevel: number) =>
    mesh(new THREE.ExtrudeGeometry(shape, {
      depth: 0.018, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8,
    }), surface, at);

  const root = new THREE.Group();
  const body = new THREE.Group();
  const chest = new THREE.Group();
  const head = new THREE.Group();
  root.add(body);
  body.add(chest);
  chest.add(head);

  // A continuous curved garment keeps the belly covered during torso twists.
  chest.add(oval(fur, [0, 0.09, 0], [0.68, 0.515, 0.53]));
  chest.add(oval(cream, [0, 0.12, 0.35], [0.43, 0.39, 0.222]));
  const silhouette = [
    [0, -1.26], [0.48, -1.22], [0.68, -1.08], [0.774, -0.91],
    [0.80, -0.68], [0.773, -0.44], [0.716, -0.24], [0.682, 0.11],
    [0.663, 0.139], [0.608, 0.139], [0.52, 0.06], [0, 0.06],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  chest.add(mesh(new THREE.LatheGeometry(silhouette, 48), teal, [0, 0, 0], [1, 1, 0.891]));
  const piping = mesh(new THREE.TorusGeometry(0.671, 0.02, 10, 48), trim, [0, 0.123, 0]);
  piping.rotation.x = Math.PI / 2;
  piping.scale.y = 0.895;
  chest.add(piping);

  for (const side of [-1, 1]) {
    const strap = line(teal, 0.095, [
      [side * 0.39, 0.061, 0.51], [side * 0.42, 0.31, 0.416],
      [side * 0.45, 0.45, 0.14], [side * 0.44, 0.29, -0.31],
    ]);
    chest.add(strap);
    chest.add(oval(sunny, [side * 0.393, 0.058, 0.57], [0.085, 0.085, 0.05]));
    chest.add(oval(coral, [side * 0.393, 0.058, 0.61], [0.057, 0.057, 0.021]));
  }
  const pouch = new THREE.Shape();
  pouch.moveTo(-0.28, -0.08);
  pouch.lineTo(0.28, -0.08);
  pouch.lineTo(0.26, -0.37);
  pouch.bezierCurveTo(0.22, -0.58, -0.22, -0.58, -0.26, -0.37);
  pouch.closePath();
  const pocketPanel = patch(pouch, pocket, [0, 0, 0.637], 0.026);
  pocketPanel.rotation.x = -0.161;
  chest.add(pocketPanel);
  chest.add(line(trim, 0.018, [[-0.28, -0.08, 0.687], [0, -0.084, 0.698], [0.28, -0.08, 0.687]]));
  const badge = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5;
    const radius = i % 2 ? 0.081 : 0.144;
    const x = Math.sin(angle) * radius;
    const y = Math.cos(angle) * radius;
    if (i === 0) badge.moveTo(x, y);
    else badge.lineTo(x, y);
  }
  badge.closePath();
  chest.add(patch(badge, sunny, [0, -0.285, 0.731], 0.015));

  const kerchief = mesh(new THREE.TorusGeometry(0.535, 0.139, 16, 40), scarf, [0, 0.43, 0.04]);
  kerchief.rotation.x = Math.PI / 2 + 0.14;
  chest.add(kerchief);
  for (const side of [-1, 1]) {
    const ribbon = oval(scarf, [side * 0.115, 0.21, 0.68], [0.086, 0.19, 0.058]);
    ribbon.rotation.z = side * 0.6;
    chest.add(ribbon);
  }
  chest.add(oval(scarf, [0, 0.36, 0.69], [0.145, 0.13, 0.12]));

  // Sculpt a broad cheek line and blend the lighter facial mask into the coat.
  const skull = new THREE.SphereGeometry(1, 72, 48);
  const face = skull.getAttribute("position");
  const colors = new Float32Array(face.count * 3);
  const coat = new THREE.Color(0xc37b45);
  const mask = new THREE.Color(0xffdfac);
  for (let i = 0; i < face.count; i++) {
    const x = face.getX(i), y = face.getY(i), z = face.getZ(i);
    const cheek = Math.exp(-(((y + 0.26) / 0.39) ** 2));
    face.setXYZ(i, x * (1.19 + cheek * 0.1), y * 1.07, z * 0.97);
    const eyeArc = Math.hypot((Math.abs(x) - 0.34) / 0.39, (y - 0.05) / 0.54);
    const jaw = Math.hypot(x / 0.94, (y + 0.44) / 0.655);
    const blend = smoothStep((1.1 - Math.min(eyeArc, jaw)) / 0.23) * smoothStep((z + 0.18) * 2.9);
    coat.clone().lerp(mask, blend).multiplyScalar(0.89 + 0.11 * y).toArray(colors, 3 * i);
  }
  skull.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  skull.computeVertexNormals();
  const faceFur = fabric(0xffffff);
  faceFur.vertexColors = true;
  head.add(mesh(skull, faceFur, [0, 0, 0]));

  const innerEar = fabric(0xe99572);
  const ears = [-1, 1].map(side => {
    const ear = new THREE.Group();
    ear.position.set(side * 1.1, 0.34, 0);
    ear.add(oval(fur, [0, 0, 0], [0.295, 0.297, 0.2]));
    ear.add(oval(cocoa, [0.025 * side, 0, 0.115], [0.18, 0.185, 0.09]));
    ear.add(oval(innerEar, [0.032 * side, -0.045, 0.158], [0.115, 0.115, 0.055]));
    head.add(ear);
    return ear;
  });
  const lids: THREE.Mesh[] = [];
  const eyes = [-1, 1].map(side => {
    const eye = new THREE.Group();
    eye.position.set(side * 0.454, 0.17, 0.864);
    eye.rotation.y = side * 0.18;
    eye.add(oval(cocoa, [0, 0.028, -0.012], [0.297, 0.349, 0.142]));
    eye.add(oval(white, [0, 0, 0], [0.29, 0.346, 0.161]));
    eye.add(oval(iris, [-side * 0.022, -0.016, 0.1], [0.215, 0.251, 0.138]));
    eye.add(oval(pupil, [-side * 0.033, 0.001, 0.156], [0.184, 0.209, 0.113]));
    eye.add(oval(glint, [-0.072, 0.093, 0.252], [0.055, 0.06, 0.019]));
    eye.add(oval(glint, [0.063, -0.057, 0.252], [0.03, 0.03, 0.012]));
    head.add(eye);
    const lid = line(cocoa, 0.026, [
      [side * 0.234, 0.141, 0.99], [side * 0.45, 0.236, 0.944], [side * 0.67, 0.145, 0.86],
    ]);
    lids.push(lid);
    head.add(lid);
    const brow = line(cocoa, 0.035, [
      [side * 0.32, 0.634, 0.739], [side * 0.39, 0.67, 0.689], [side * 0.46, 0.684, 0.663],
      [side * 0.54, 0.66, 0.637], [side * 0.61, 0.593, 0.627],
    ]);
    head.add(brow);
    return eye;
  });

  const smile = new THREE.Shape();
  smile.moveTo(-0.343, -0.341);
  smile.quadraticCurveTo(0, -0.485, 0.343, -0.341);
  smile.bezierCurveTo(0.237, -0.805, -0.237, -0.805, -0.343, -0.341);
  head.add(patch(smile, material(0x551327), [0, 0, 0.957], 0.018));
  head.add(oval(material(0xff5e7a), [0, -0.605, 0.99], [0.186, 0.082, 0.029]));
  const whiskers = material(0x7d4b35);
  const rose = fabric(0xff9984);
  for (const side of [-1, 1]) {
    head.add(oval(cream, [side * 0.275, -0.247, 0.893], [0.452, 0.241, 0.214]));
    head.add(oval(rose, [side * 0.791, -0.178, 0.728], [0.145, 0.064, 0.035]));
    for (const dy of [-0.07, 0.08]) {
      const whisker = line(whiskers, 0.009, [
        [side * 0.534, -0.275 + dy * 0.42, 1.051], [side * 0.84, -0.276 + dy, 0.954],
        [side * 1.21, -0.38 + dy * 1.65, 0.68],
      ]);
      head.add(whisker);
    }
  }
  head.add(oval(nose, [0, -0.121, 1.076], [0.213, 0.144, 0.151]));
  head.add(oval(glint, [-0.065, -0.059, 1.21], [0.046, 0.017, 0.01]));
  // Swept locks rather than a row of spikes.
  for (const [x, angle, length] of [[-0.16, 0.77, 0.23], [0.025, 0.98, 0.29], [0.19, 1.08, 0.19]]) {
    const lock = oval(fur, [x, 1.016, 0.09], [0.098, length, 0.093]);
    lock.rotation.z = angle;
    head.add(lock);
  }

  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    const forearm = new THREE.Group();
    const hand = new THREE.Group();
    chest.add(shoulder);
    shoulder.add(oval(fur, [0, -0.24, 0], [0.221, 0.469, 0.24]));
    shoulder.add(forearm);
    forearm.add(oval(fur, [0, -0.19, 0], [0.213, 0.406, 0.231]));
    forearm.add(hand);
    hand.add(oval(cocoa, [0, 0, 0], [0.243, 0.226, 0.192]));
    for (const digit of [-1, 0, 1]) {
      hand.add(oval(cocoa, [digit * 0.135, -0.165 + Math.abs(digit) * 0.04, 0.03], [0.097, 0.147, 0.131]));
    }
    hand.add(oval(cocoa, [-side * 0.19, 0.014, 0.092], [0.104, 0.136, 0.109]));
    hand.add(oval(coral, [0, 0.012, 0.18], [0.096, 0.078, 0.026]));
    return { shoulder, forearm, hand };
  };
  const leftArmRig = makeArm(-1);
  const rightArmRig = makeArm(1);

  const makeLeg = () => {
    const hip = new THREE.Group();
    const shin = new THREE.Group();
    const foot = new THREE.Group();
    root.add(hip);
    hip.add(mesh(new THREE.CapsuleGeometry(0.338, 0.36, 8, 24), teal, [0, -0.17, 0]));
    hip.add(shin);
    shin.add(mesh(new THREE.CapsuleGeometry(0.295, 0.21, 8, 22), teal, [0, -0.103, 0]));
    shin.add(mesh(new THREE.CylinderGeometry(0.319, 0.32, 0.133, 28), trim, [0, -0.282, 0]));
    shin.add(foot);
    foot.add(oval(cocoa, [0, 0, 0.035], [0.35, 0.223, 0.476]));
    for (const toe of [-1, 0, 1]) {
      foot.add(oval(fur, [toe * 0.174, -0.041, 0.35 - 0.04 * Math.abs(toe)], [0.134, 0.15, 0.174]));
    }
    return { hip, shin, foot };
  };
  const leftLegRig = makeLeg();
  const rightLegRig = makeLeg();

  const tail = new THREE.Group();
  tail.position.set(-0.56, -0.49, -0.34);
  const paddle = oval(cocoa, [-0.53, -0.08, -0.1], [0.86, 0.238, 0.25]);
  paddle.geometry = sphere.clone();
  const tip = paddle.geometry.getAttribute("position");
  for (let i = 0; i < tip.count; i++) {
    const x = tip.getX(i);
    tip.setY(i, tip.getY(i) * (1 + x * 0.38) + x * x * 1.4);
  }
  paddle.geometry.computeVertexNormals();
  paddle.rotation.z = -0.28;
  tail.add(paddle);
  root.add(tail);

  return {
    root,
    body,
    chest,
    head,
    leftArm: leftArmRig.shoulder,
    rightArm: rightArmRig.shoulder,
    leftForearm: leftArmRig.forearm,
    rightForearm: rightArmRig.forearm,
    leftHand: leftArmRig.hand,
    rightHand: rightArmRig.hand,
    leftLeg: leftLegRig.hip,
    rightLeg: rightLegRig.hip,
    leftShin: leftLegRig.shin,
    rightShin: rightLegRig.shin,
    leftFoot: leftLegRig.foot,
    rightFoot: rightLegRig.foot,
    tail,
    eyes,
    lids,
    ears,
  };
}

function buildDanceEffects(
  scene: THREE.Scene,
  platformRing: THREE.Mesh<THREE.TorusGeometry, THREE.MeshStandardMaterial>,
  lights: { keyLight: THREE.DirectionalLight; rimLight: THREE.DirectionalLight; fillLight: THREE.PointLight }
): DanceEffects {
  const effectMesh = (geometry: THREE.BufferGeometry, color: number) => {
    const item = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false })
    );
    item.visible = false;
    item.renderOrder = 5;
    scene.add(item);
    return item;
  };

  const colors = [0xffea5c, 0xff5a86, 0x5ee8ff, 0xa374ff, 0xffffff];

  // Clapping Sparkles & Floating Musical Star-Bursts
  const clapStars = Array.from({ length: 10 }, (_, index) => {
    const angle = (index / 10) * Math.PI * 2;
    const item = effectMesh(new THREE.OctahedronGeometry(0.12 + (index % 3) * 0.03, 0), colors[index % colors.length]);
    item.userData.angle = angle;
    item.userData.speed = 1.2 + (index % 4) * 0.3;
    return item;
  });

  // Jump Energy Crystals & Speed Rings
  const jumpStars = Array.from({ length: 12 }, (_, index) => {
    const item = effectMesh(new THREE.TetrahedronGeometry(0.1 + (index % 2) * 0.04, 0), colors[(index + 1) % colors.length]);
    item.userData.side = index % 2 === 0 ? -1 : 1;
    item.userData.offset = index / 12;
    item.userData.speed = 0.8 + (index % 3) * 0.4;
    return item;
  });

  // Stomp Shockwave Ripple Rings
  const stompRings = [-1, 1].map((side) => {
    const item = effectMesh(new THREE.TorusGeometry(0.38, 0.05, 8, 36), side < 0 ? 0xffd93d : 0x5ee8ff) as
      THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
    item.rotation.x = Math.PI / 2;
    item.position.set(side * 0.4, -2.05, 0.12);
    return item;
  });

  // Wiggle Spiral Melody Orbs
  const wiggleOrbs = Array.from({ length: 8 }, (_, index) => {
    const item = effectMesh(new THREE.SphereGeometry(0.09 + (index % 2) * 0.04, 14, 10), colors[index % colors.length]);
    item.userData.offset = index / 8;
    return item;
  });

  return {
    clapStars,
    jumpStars,
    stompRings,
    wiggleOrbs,
    platformRing,
    keyLight: lights.keyLight,
    rimLight: lights.rimLight,
    fillLight: lights.fillLight,
  };
}

function resetPose(rig: MascotRig) {
  rig.root.position.set(0, 0.172, 0);
  rig.root.rotation.set(0, 0, 0);
  rig.root.scale.setScalar(1.13);

  rig.body.position.set(0, 0, 0);
  rig.body.rotation.set(0, 0, 0);
  rig.body.scale.set(1, 1, 1);

  rig.chest.position.set(0, 0.25, 0);
  rig.chest.rotation.set(0, 0, 0);

  rig.head.position.set(0, 1.39, 0.075);
  rig.head.rotation.set(0, 0, 0);

  rig.leftArm.position.set(-0.687, 0.185, 0);
  rig.rightArm.position.set(0.687, 0.185, 0);
  rig.leftArm.rotation.set(0, 0, -0.12);
  rig.rightArm.rotation.set(0, 0, 0.12);

  rig.leftForearm.position.set(0, -0.54, 0);
  rig.rightForearm.position.set(0, -0.54, 0);
  rig.leftForearm.rotation.set(0, 0, 0);
  rig.rightForearm.rotation.set(0, 0, 0);

  rig.leftHand.position.set(0, -0.55, 0);
  rig.rightHand.position.set(0, -0.55, 0);
  rig.leftHand.rotation.set(0, 0, 0);
  rig.rightHand.rotation.set(0, 0, 0);

  rig.leftLeg.position.set(-0.38, -0.75, 0.04);
  rig.rightLeg.position.set(0.38, -0.75, 0.04);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);

  rig.leftShin.position.set(0, -0.5, 0);
  rig.rightShin.position.set(0, -0.5, 0);
  rig.leftShin.rotation.set(0, 0, 0);
  rig.rightShin.rotation.set(0, 0, 0);

  rig.leftFoot.position.set(0, -0.51, 0.12);
  rig.rightFoot.position.set(0, -0.51, 0.12);
  rig.leftFoot.rotation.set(0, 0, 0);
  rig.rightFoot.rotation.set(0, 0, 0);

  rig.tail.rotation.set(0, 0, 0);
  rig.ears.forEach((ear) => ear.rotation.set(0, 0, 0));
}

function resetEffects(effects: DanceEffects) {
  for (const items of [effects.clapStars, effects.jumpStars, effects.stompRings, effects.wiggleOrbs]) {
    for (const item of items) item.visible = false;
  }
  effects.platformRing.scale.set(1, 1, 1);
  effects.platformRing.material.emissiveIntensity = 0.25;
  effects.keyLight.intensity = 3.0;
  effects.rimLight.intensity = 2.2;
  effects.fillLight.intensity = 1.2;
}

function poseEffects(effects: DanceEffects, move: DemonstratedMove, time: number) {
  resetEffects(effects);
  const platformPulse = 1 + Math.cos(time * 4 * Math.PI) * 0.018;
  effects.platformRing.scale.setScalar(platformPulse);

  if (move === "clap") {
    // The burst starts at palm contact, then travels away from the hands.
    const phase = cycle(time, 1);
    const burstAge = phase >= 0.5 && phase <= 0.86 ? (phase - 0.5) / 0.36 : -1;
    const sparkle = burstAge >= 0 ? 1 - smoothStep(burstAge) : 0;

    effects.clapStars.forEach((item, index) => {
      const angle = item.userData.angle as number;
      const speed = item.userData.speed as number;
      item.visible = sparkle > 0.05;
      const travel = burstAge >= 0 ? easeOutQuad(burstAge) : 0;
      const radius = 0.22 + travel * 0.86 * speed;
      item.position.set(
        Math.cos(angle) * radius,
        0.54 + Math.sin(angle) * radius * 0.8,
        1.35 + travel * 0.2
      );
      item.rotation.set(time * 4 + index, time * 3, time * 5);
      item.scale.setScalar(0.5 + sparkle * 0.9);
      item.material.opacity = sparkle * 0.95;
    });

    effects.platformRing.material.emissiveIntensity = 0.35 + sparkle * 1.5;
    effects.fillLight.intensity = 1.0 + sparkle * 2.5;
  } else if (move === "jump") {
    const { flight, landing } = jumpPose(cycle(time, 1));
    effects.jumpStars.forEach((item, index) => {
      const side = item.userData.side as number;
      const offset = item.userData.offset as number;
      const speed = item.userData.speed as number;
      item.visible = flight > 0.05;
      item.position.set(
        side * (1.1 + offset * 0.5 + Math.sin(time * 8 + index) * 0.15),
        -1.4 + offset * 3.2 + flight * 0.4 * speed,
        0.4
      );
      item.rotation.set(time * 3 + index, time * 2, time * 4);
      item.scale.setScalar(0.6 + flight * 0.8);
      item.material.opacity = flight * 0.9;
    });

    effects.platformRing.material.emissiveIntensity = 0.4 + flight * 1.2 + landing * 1.8;
    effects.keyLight.intensity = 3.6 + flight * 1.2;
    effects.fillLight.intensity = 1.0 + landing * 3.0;
  } else if (move === "stomp") {
    // The ring follows the foot down, after the knee starts to straighten.
    const phase = cycle(time - 0.07, 1);
    effects.stompRings.forEach((item, index) => {
      const halfStart = index * 0.5;
      const local = (phase - halfStart) / 0.5;
      const progress = (local - 0.7) / 0.26;
      const active = local >= 0.7 && local <= 0.96;
      item.visible = active;
      item.scale.setScalar(0.45 + Math.max(progress, 0) * 4.8);
      item.material.opacity = active ? (1 - smoothStep(progress)) * 0.9 : 0;
    });

    const halfPhase = (phase % 0.5) / 0.5;
    const impact = pulse(halfPhase, 0.7, 0.96);
    effects.platformRing.material.emissiveIntensity = 0.35 + impact * 2.0;
    effects.fillLight.intensity = 1.0 + impact * 2.0;
  } else if (move === "wiggle") {
    effects.wiggleOrbs.forEach((item, index) => {
      const offset = item.userData.offset as number;
      const angle = time * 3.14 + offset * Math.PI * 2;
      item.visible = true;
      item.position.set(
        Math.cos(angle) * (1.3 + (index % 2) * 0.28),
        -0.1 + offset * 2.5 + Math.sin(angle * 1.8) * 0.22,
        0.35 + Math.sin(angle) * 0.3
      );
      item.scale.setScalar(0.8 + Math.sin(angle * 2.5) * 0.25);
      item.material.opacity = 0.65 + Math.sin(angle) * 0.25;
    });

    effects.platformRing.material.emissiveIntensity = 0.55 + Math.sin(time * 6.28) * 0.35;
    effects.rimLight.intensity = 2.0 + Math.sin(time * 6.28) * 0.8;
  }
}

// Define the two ends of the clap in chest space, then convert the lower
// arm to its parent's local space. The elbows stay connected through the arc.
function clapPose(side: -1 | 1, closed: boolean) {
  const down = new THREE.Vector3(0, -1, 0);
  const upper = closed
    ? new THREE.Vector3(-side * 0.065, -0.255, 0.472)
    : new THREE.Vector3(side * 0.36, -0.29, 0.28);
  const lower = closed
    ? new THREE.Vector3(-side * 0.47, 0.075, 0.30)
    : new THREE.Vector3(side * 0.17, 0.08, 0.516);
  const arm = new THREE.Quaternion().setFromUnitVectors(down, upper.normalize());
  const forearm = new THREE.Quaternion().setFromUnitVectors(down, lower.normalize());
  const wrist = new THREE.Quaternion().setFromEuler(new THREE.Euler(-2.58, -side * 0.84, 0));
  wrist.premultiply(forearm.clone().invert());
  forearm.premultiply(arm.clone().invert());
  return { arm, forearm, wrist };
}

const clapPoses = ([-1, 1] as const).map(side => ({
  open: clapPose(side, false), closed: clapPose(side, true),
}));

function poseMascot(
  rig: MascotRig,
  move: DemonstratedMove,
  elapsed: number,
  reducedMotion: boolean
) {
  resetPose(rig);
  const time = reducedMotion ? 0.42 : elapsed;

  // One unit of time spans two beats in both the song and free play.
  const bpmFreq = Math.PI * 4;
  const musicBeat = Math.sin(time * bpmFreq);
  const musicBar = Math.sin(time * (bpmFreq / 2));

  // Natural breathing & lively head/tail idle micro-groove
  const breath = Math.sin(time * 2.4);
  rig.chest.scale.set(1 + breath * 0.02, 1 + breath * 0.025, 1 + breath * 0.02);
  rig.tail.rotation.z = Math.sin(time * 3.5) * 0.18;
  rig.ears.forEach((ear, i) => {
    ear.rotation.z = (i === 0 ? -1 : 1) * Math.sin(time * 4.2 + i * 0.9) * 0.09;
    ear.rotation.x = Math.sin(time * 3.1 + i * 1.3) * 0.05;
  });

  // Blink with a curved closed lid instead of flattening the pupil.
  const blink = reducedMotion ? 0 : pulse(cycle(time, 3.9), 0.73, 0.79);
  rig.eyes.forEach((eye, i) => {
    eye.scale.y = 1 - 0.68 * blink;
    eye.visible = blink < 0.56;
    rig.lids[i].visible = !eye.visible;
  });

  if (move === "idle") {
    // Welcome wave before playback.
    const bounce = 0.5 - 0.5 * Math.cos(time * bpmFreq);
    rig.root.position.y += bounce * 0.025;
    rig.body.scale.y = 1 - bounce * 0.03;
    rig.body.scale.x = 1 + bounce * 0.02;
    rig.body.scale.z = 1 + bounce * 0.02;

    // Head nod & shoulder sway
    rig.head.rotation.x = -bounce * 0.08;
    rig.head.rotation.z = -0.12 + musicBar * 0.05;
    rig.body.rotation.z = -musicBar * 0.04;

    // A small wave invites the child to join in.
    const musicBarLag = Math.sin(time * (bpmFreq / 2) - 0.55);
    rig.leftArm.rotation.z = -0.25 - musicBar * 0.12;
    rig.rightArm.rotation.z = 1.73 + musicBarLag * 0.11;
    rig.leftForearm.rotation.z = 0.54 + bounce * 0.1;
    rig.leftArm.rotation.x = -0.33;
    rig.leftForearm.rotation.x = -0.27;
    rig.rightForearm.rotation.z = 0.78 + Math.sin(time * 7) * 0.22;
    rig.rightHand.rotation.z = Math.sin(time * 7 - 0.5) * 0.23;

    // Gentle knee flexion
    rig.leftLeg.rotation.x = bounce * 0.08;
    rig.rightLeg.rotation.x = bounce * 0.08;
    rig.leftShin.rotation.x = -bounce * 0.08;
    rig.rightShin.rotation.x = -bounce * 0.08;
  } else if (move === "clap") {
    // ----------------------------------------------------
    // CLAP: prepare -> open -> strike -> rebound -> settle
    // ----------------------------------------------------
    const clapCycle = 1;
    const phase = cycle(time, clapCycle);
    const ready = phase < 0.18
      ? smoothStep(phase / 0.18)
      : phase > 0.9
        ? 1 - smoothStep((phase - 0.9) / 0.1)
        : 1;
    const clapContact = smoothStep((phase - 0.12) / 0.28) * (1 - smoothStep((phase - 0.58) / 0.32));
    const rebound = pulse(phase, 0.68, 0.9);

    // Alternating torso accents make the repeated clap feel danced rather than
    // mechanically mirrored. The accent is zero at the loop boundary.
    const alt = Math.floor(time / clapCycle) % 2 === 0 ? 1 : -1;
    const lean = Math.sin(time * Math.PI);
    rig.body.position.x = lean * 0.1;
    rig.body.rotation.z = -lean * 0.085;
    rig.chest.rotation.y = lean * 0.24;
    rig.head.rotation.z = lean * 0.11;
    rig.head.rotation.y = -lean * 0.18;

    // The hands lead the contact; knees and torso answer a fraction later.
    const bodyAccent = pulse(phase, 0.34, 0.76) + 0.45 * pulse(phase, 0.76, 1);
    rig.body.scale.y = 1 - bodyAccent * 0.055 + ready * 0.018;
    rig.body.scale.x = 1 + bodyAccent * 0.035;
    rig.body.scale.z = 1 + bodyAccent * 0.035;

    rig.body.position.y = ready * 0.025 - bodyAccent * 0.07;
    rig.chest.rotation.x = -ready * 0.055 + bodyAccent * 0.13;
    rig.head.rotation.x = -ready * 0.04 + bodyAccent * 0.1;

    clapPoses.forEach(({ open, closed }, index) => {
      const arm = index === 0 ? rig.leftArm : rig.rightArm;
      const elbow = index === 0 ? rig.leftForearm : rig.rightForearm;
      const paw = index === 0 ? rig.leftHand : rig.rightHand;
      arm.position.z = 0.16;
      arm.quaternion.slerpQuaternions(open.arm, closed.arm, clapContact);
      elbow.quaternion.slerpQuaternions(open.forearm, closed.forearm, clapContact);
      paw.quaternion.slerpQuaternions(open.wrist, closed.wrist, clapContact);
    });

    rig.leftLeg.rotation.x = bodyAccent * 0.13;
    rig.rightLeg.rotation.x = bodyAccent * 0.13;
    rig.leftShin.rotation.x = -bodyAccent * 0.18;
    rig.rightShin.rotation.x = -bodyAccent * 0.18;

    rig.tail.rotation.z = lean * 0.33 - rebound * alt * 0.18;
  } else if (move === "jump") {
    // ----------------------------------------------------
    // JUMP: anticipation -> push -> flight -> absorb -> recover
    // ----------------------------------------------------
    const phase = cycle(time, 1);
    const { crouch, flight, launch, landing, armsUp } = jumpPose(phase);
    const yOffset = flight * 0.73 - 0.24 * crouch - 0.22 * landing;

    const squashY = 1 - crouch * 0.11 - landing * 0.12 + launch * 0.045 + flight * 0.012;
    const jumpTwist = Math.sin(Math.floor(time) * 1.7 + 0.6) * 0.2;
    rig.root.rotation.y = jumpTwist * flight;
    rig.root.rotation.z = jumpTwist * flight * 0.22;
    rig.root.position.y += yOffset;
    rig.body.scale.y = squashY;
    const invScale = Math.sqrt(1 / Math.max(0.2, squashY));
    rig.body.scale.x = invScale;
    rig.body.scale.z = invScale;

    // The torso initiates the jump and the head counter-rotates to keep the
    // face readable. Arms swing back before rising overhead.
    rig.chest.rotation.x = crouch * 0.3 - launch * 0.12 - flight * 0.08 + landing * 0.26;
    rig.head.rotation.x = -crouch * 0.16 + launch * 0.14 + flight * 0.16 - landing * 0.12;
    rig.leftArm.rotation.x = crouch * 0.72 - armsUp * 0.14;
    rig.rightArm.rotation.x = crouch * 0.72 - armsUp * 0.14;
    const reach = 2.12 + jumpTwist * 0.75;
    rig.leftArm.rotation.z = THREE.MathUtils.lerp(-0.28, -reach, armsUp);
    rig.rightArm.rotation.z = THREE.MathUtils.lerp(0.28, 4.24 - reach, armsUp);
    rig.leftArm.rotation.y = 0.61 * armsUp;
    rig.rightArm.rotation.y = -0.61 * armsUp;
    rig.leftArm.position.z = armsUp * 0.18;
    rig.rightArm.position.z = armsUp * 0.18;
    rig.leftForearm.rotation.z = -armsUp * 0.22 + landing * 0.42;
    rig.rightForearm.rotation.z = armsUp * 0.22 - landing * 0.42;

    // Straight legs at take-off, a compact tuck around the apex, then a deep
    // two-foot landing. Feet point in flight and flatten before contact.
    const kneeBend = crouch * 1.05 + flight * 0.72 + landing * 1.12;
    const anklePoint = launch * 0.62 + flight * 0.42 - landing * 0.28;
    rig.leftLeg.rotation.x = -kneeBend * 0.85;
    rig.rightLeg.rotation.x = -kneeBend * 0.85;
    rig.leftShin.rotation.x = kneeBend * 1.45;
    rig.rightShin.rotation.x = kneeBend * 1.45;
    rig.leftFoot.rotation.x = -kneeBend * 0.4 + anklePoint;
    rig.rightFoot.rotation.x = -kneeBend * 0.4 + anklePoint;
    rig.leftLeg.rotation.z = flight * 0.16;
    rig.rightLeg.rotation.z = -flight * 0.16;

    rig.tail.rotation.z = crouch * 0.28 - launch * 0.42 - flight * 0.34 + landing * 0.24;
  } else if (move === "stomp") {
    // ----------------------------------------------------
    // STOMP: transfer weight -> lift -> strike -> absorb, alternating feet
    // ----------------------------------------------------
    const phase = cycle(time - 0.07, 1);

    const isLeft = phase < 0.5;
    const stepPhase = (phase % 0.5) / 0.5;
    const lift = pulse(stepPhase, 0.04, 0.7);
    const impact = pulse(stepPhase, 0.7, 0.96);

    const sideSign = isLeft ? -1 : 1;
    // Shift over the planted foot before the other foot leaves the floor.
    // Multiplying by lift returns the pelvis to center before sides switch.
    const weightShift = -sideSign * lift * 0.17;
    rig.body.position.x = weightShift;
    rig.root.position.y += lift * 0.045 - impact * 0.075;

    // Pelvic tilt & torso counter-lean
    rig.body.rotation.z = sideSign * lift * 0.075;
    rig.body.rotation.y = sideSign * lift * 0.2;

    // Torso impact squash
    rig.body.scale.y = 1 - impact * 0.06;
    rig.body.scale.x = 1 + impact * 0.04;
    rig.body.scale.z = 1 + impact * 0.04;

    // Active stomping leg vs Supporting leg
    if (isLeft) {
      // A lifted thigh, relaxed shin, and flexed ankle create a clear march
      // silhouette before the sole flattens into the stomp.
      rig.leftLeg.position.y += lift * 0.38;
      rig.leftLeg.position.z += lift * 0.24;
      rig.leftLeg.rotation.x = -lift * 0.88;
      rig.leftShin.rotation.x = lift * 1.32;
      rig.leftFoot.rotation.x = -lift * 0.48 + impact * 0.08;

      // Supporting right leg absorbs weight
      rig.rightLeg.rotation.x = lift * 0.1 + impact * 0.14;
      rig.rightShin.rotation.x = -lift * 0.1 - impact * 0.14;

      // Marching arm opposition: Right arm swings forward, Left arm swings back
      rig.rightArm.rotation.x = -0.74 * lift;
      rig.rightArm.rotation.z = 0.12 + lift * 0.24;
      rig.rightForearm.rotation.z = -lift * 0.42;
      rig.leftArm.rotation.x = 0.58 * lift;
      rig.leftArm.rotation.z = -0.12 - lift * 0.24;
    } else {
      // Right leg lifts high with dorsiflexed ankle
      rig.rightLeg.position.y += lift * 0.38;
      rig.rightLeg.position.z += lift * 0.24;
      rig.rightLeg.rotation.x = -lift * 0.88;
      rig.rightShin.rotation.x = lift * 1.32;
      rig.rightFoot.rotation.x = -lift * 0.48 + impact * 0.08;

      // Supporting left leg absorbs weight
      rig.leftLeg.rotation.x = lift * 0.1 + impact * 0.14;
      rig.leftShin.rotation.x = -lift * 0.1 - impact * 0.14;

      // Marching arm opposition: Left arm swings forward, Right arm swings back
      rig.leftArm.rotation.x = -0.74 * lift;
      rig.leftArm.rotation.z = -0.12 - lift * 0.24;
      rig.leftForearm.rotation.z = lift * 0.42;
      rig.rightArm.rotation.x = 0.58 * lift;
      rig.rightArm.rotation.z = 0.12 + lift * 0.24;
    }

    // Head tilts with the groove & nods on impact
    rig.head.rotation.z = -sideSign * lift * 0.17;
    rig.head.rotation.x = -lift * 0.075 + impact * 0.14;

    // Tail swings in counter-balance
    rig.tail.rotation.z = -sideSign * lift * 0.52 + sideSign * impact * 0.16;
    const forward = isLeft ? rig.rightForearm : rig.leftForearm;
    forward.rotation.x = -0.85 * lift;
    rig.chest.rotation.y = sideSign * lift * 0.23;
  } else {
    // Step-touch through the instrumental lead-in. During the wiggle the
    // hips lead, followed by the shoulders, then a loose wrist flick.
    const big = move === "wiggle";
    const phase = time * Math.PI * 2;
    const sway = Math.sin(phase);
    const roll = Math.sin(phase - 0.48);
    const dip = 0.5 + 0.5 * Math.cos(phase * 2 - 0.4);
    const travel = big ? 0.24 : 0.15;
    rig.body.position.x = travel * sway;
    rig.body.position.y = -0.075 * dip;
    rig.body.rotation.y = -roll * 0.29;
    rig.body.rotation.z = roll * 0.12;
    rig.chest.rotation.z = -sway * (big ? 0.28 : 0.18);
    rig.chest.rotation.y = sway * 0.18;
    rig.head.rotation.z = Math.sin(phase - 1.1) * 0.16;
    rig.head.rotation.x = 0.07 * musicBeat;
    rig.head.rotation.y = 0.13 * roll;
    rig.tail.rotation.z = -0.53 * Math.sin(phase - 0.9);

    for (const side of [-1, 1]) {
      const arm = side < 0 ? rig.leftArm : rig.rightArm;
      const elbow = side < 0 ? rig.leftForearm : rig.rightForearm;
      const hand = side < 0 ? rig.leftHand : rig.rightHand;
      const hip = side < 0 ? rig.leftLeg : rig.rightLeg;
      const knee = side < 0 ? rig.leftShin : rig.rightShin;
      const foot = side < 0 ? rig.leftFoot : rig.rightFoot;
      const wave = side * roll;
      const up = (1 + wave) / 2;
      arm.rotation.z = side * (big ? 1.09 + wave * 0.64 : 0.62 + wave * 0.36);
      arm.rotation.x = -0.38 - 0.34 * up;
      arm.rotation.y = -side * 0.43 * up;
      elbow.rotation.z = (big ? 0.6 : 0.32) * Math.sin(phase - 1);
      elbow.rotation.x = -0.3 - 0.27 * up;
      hand.rotation.z = Math.sin(phase - 1.55) * 0.41;
      hand.rotation.y = side * 0.23 * musicBeat;

      // Let the unweighted foot tap while the opposite sole stays planted.
      const lift = Math.max(0, -side * sway) ** 2;
      hip.position.x += travel * sway * 0.74;
      hip.rotation.z = -travel * sway * 0.74 + side * 0.14 * lift;
      hip.rotation.x = -0.2 * dip - 0.41 * lift;
      knee.rotation.x = 0.38 * dip + 0.7 * lift;
      foot.rotation.x = -0.18 * dip - 0.21 * lift;
      foot.rotation.z = -hip.rotation.z + side * lift * 0.12;
    }
  }

  // Slow incommensurate drift so the pose never freezes into an exact loop
  if (!reducedMotion) {
    const drift = Math.sin(time * 0.7) * 0.6 + Math.sin(time * 1.13 + 1.7) * 0.4;
    const drift2 = Math.sin(time * 0.53 + 0.9);
    rig.head.rotation.y += drift * 0.07;
    rig.head.rotation.z += drift2 * 0.04;
    rig.chest.rotation.y += drift2 * 0.035;
    rig.root.rotation.y += drift * 0.03;
  }
}

// The paws and toes are scaled unit spheres. The vertical radius of each
// ellipsoid is the length of its transform's Y row, even when the ankle tilts.
function soleHeight(foot: THREE.Group) {
  foot.updateWorldMatrix(true, true);
  let lowest = Infinity;
  for (const part of foot.children) {
    const m = part.matrixWorld.elements;
    lowest = Math.min(lowest, m[13] - Math.hypot(m[1], m[5], m[9]));
  }
  return lowest;
}

export function DanceMascotStage({
  move, songId, phraseStart, audioRef, partnerRef, guide, onTap,
}: DanceMascotStageProps) {
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const motion = useRef({ move, songId, phraseStart, changedAt: 0 });
  const requestRenderRef = useRef<() => void>(() => undefined);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    motion.current = { move, songId, phraseStart, changedAt: performance.now() / 1000 };
    requestRenderRef.current();
  }, [move, songId, phraseStart]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionQuery.matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.setAttribute("aria-hidden", "true");
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-3, 3, 3.3, -2.6, 0.1, 30);
    camera.position.set(0, 0.18, 9);
    camera.lookAt(0, 0, 0);

    // Enhanced Stage Lighting
    scene.add(new THREE.HemisphereLight(0xe8fbff, 0xffcca6, 1.35));

    const keyLight = new THREE.DirectionalLight(0xfff5ea, 3.0);
    keyLight.position.set(-4, 7, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6ee8ff, 2.2);
    rimLight.position.set(4, 3, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xff75a0, 1.2, 12);
    fillLight.position.set(0, -1.2, 3.5);
    scene.add(fillLight);

    // Multi-Layer 3D Dance Platform with Glowing Ring
    const platform = mesh(
      new THREE.CylinderGeometry(1.75, 1.95, 0.2, 48),
      material(0xffdc58, 0.6),
      [0, -2.18, 0]
    );
    scene.add(platform);

    const ring = mesh(
      new THREE.TorusGeometry(1.76, 0.09, 12, 48),
      material(0xffffff, 0.38),
      [0, -2.08, 0]
    ) as THREE.Mesh<THREE.TorusGeometry, THREE.MeshStandardMaterial>;
    ring.rotation.x = Math.PI / 2;
    ring.material.emissive.set(0xffd93d);
    ring.material.emissiveIntensity = 0.3;
    scene.add(ring);

    // Share one feathered texture between the backlight and the contact
    // shadow. This avoids a second geometry pass for every moving joint.
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.95, 0.34),
      new THREE.MeshBasicMaterial({ color: 0x662451, transparent: true, depthWrite: false }),
    );
    shadow.position.set(0, -2.066, 0.66);
    shadow.renderOrder = 1;
    scene.add(shadow);
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = glowCanvas.height = 256;
    const glowCtx = glowCanvas.getContext("2d");
    let glowTexture: THREE.CanvasTexture | null = null;
    if (glowCtx) {
      const grad = glowCtx.createRadialGradient(128, 128, 12, 128, 128, 128);
      grad.addColorStop(0, "rgba(255, 250, 235, 0.9)");
      grad.addColorStop(0.45, "rgba(255, 205, 240, 0.35)");
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      glowCtx.fillStyle = grad;
      glowCtx.fillRect(0, 0, 256, 256);
      glowTexture = new THREE.CanvasTexture(glowCanvas);
      shadow.material.map = glowTexture;
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(6.4, 6.4),
        new THREE.MeshBasicMaterial({
          map: glowTexture,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      glow.position.set(0, 0.5, -1.8);
      glow.renderOrder = -1;
      scene.add(glow);
    }

    const rig = buildOceanBuddy();
    scene.add(rig.root);
    const effects = buildDanceEffects(scene, ring, { keyLight, rimLight, fillLight });
    setReady(true);

    // Crossfade live poses, then let wrists, ears and tail follow through
    // at different rates. All interpolation storage is reused across frames.
    const jointLags: [THREE.Object3D, number][] = [
      [rig.root, 23],
      [rig.body, 17],
      [rig.chest, 13],
      [rig.head, 11],
      [rig.leftArm, 23],
      [rig.rightArm, 23],
      [rig.leftForearm, 14],
      [rig.rightForearm, 14],
      [rig.leftHand, 18],
      [rig.rightHand, 18],
      [rig.leftLeg, 15],
      [rig.rightLeg, 15],
      [rig.leftShin, 13],
      [rig.rightShin, 13],
      [rig.leftFoot, 18],
      [rig.rightFoot, 18],
      [rig.tail, 5],
      [rig.ears[0], 6],
      [rig.ears[1], 6],
    ];
    const joints = jointLags.map(([joint, rate]) => ({
      joint, rate,
      fromPosition: new THREE.Vector3(),
      fromRotation: new THREE.Quaternion(),
      fromScale: new THREE.Vector3(),
      position: new THREE.Vector3(),
      rotation: new THREE.Quaternion(),
      scale: new THREE.Vector3(),
    }));
    let lastMotion = motion.current;
    let lastCycles = 0;
    let outgoing: { move: DemonstratedMove; cycles: number } | null = null;
    let initialized = false;
    const animate = (cycles: number, dt: number, elapsed: number) => {
      const current = motion.current;
      if (lastMotion !== current && initialized) {
        outgoing = { move: lastMotion.move, cycles: lastCycles };
      }
      lastMotion = current;
      lastCycles = cycles;
      const mix = smoothStep(elapsed / 0.28);
      if (mix === 1 || reducedMotion) outgoing = null;
      if (outgoing) {
        outgoing.cycles += dt;
        poseMascot(rig, outgoing.move, outgoing.cycles, false);
        for (const state of joints) {
          state.fromPosition.copy(state.joint.position);
          state.fromRotation.copy(state.joint.quaternion);
          state.fromScale.copy(state.joint.scale);
        }
      }
      poseMascot(rig, current.move, cycles, reducedMotion);
      poseEffects(effects, current.move, reducedMotion ? 0.42 : cycles);
      for (const state of joints) {
        const { joint, rate, position, rotation, scale } = state;
        if (outgoing) {
          joint.position.lerp(state.fromPosition, 1 - mix);
          joint.quaternion.slerp(state.fromRotation, 1 - mix);
          joint.scale.lerp(state.fromScale, 1 - mix);
        }
        const blend = initialized && !reducedMotion ? 1 - Math.exp(-rate * dt) : 1;
        joint.position.copy(position.lerp(joint.position, blend));
        joint.quaternion.copy(rotation.slerp(joint.quaternion, blend));
        joint.scale.copy(scale.lerp(joint.scale, blend));
      }
      initialized = true;
    };

    let requestRender = () => undefined;
    let pixelBudget = 360_000;
    let slowFrames = 0;
    let samples = 0;
    const resize = () => {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      const bounds = container.getBoundingClientRect();
      const visualScale = Math.sqrt((bounds.width * bounds.height) / (width * height)) || 1;
      // Bound fill cost for high-DPI tablets without changing CSS dimensions.
      const density = Math.sqrt(pixelBudget / (width * height));
      renderer.setPixelRatio(Math.min(window.devicePixelRatio * visualScale, 1.5, density));
      renderer.setSize(width, height, false);
      // Leave room for the stretch and the upward travel at the jump apex.
      const frameTop = 4.36;
      const frameBottom = -2.4;
      const halfWidth = ((frameTop - frameBottom) / 2) * (width / height);
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = frameTop;
      camera.bottom = frameBottom;
      camera.updateProjectionMatrix();
      if (reducedMotion) requestRender();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    window.addEventListener("resize", resize);

    let frame = 0;
    let lastFrameAt = 0;
    let partnerY = 0;
    let partnerTilt = 0;
    const render = () => {
      frame = 0;
      const now = performance.now() / 1000;
      const dt = lastFrameAt ? Math.min(now - lastFrameAt, 0.05) : 1 / 60;
      lastFrameAt = now;
      const current = motion.current;
      const elapsed = Math.max(0, now - current.changedAt);
      const audio = audioRef.current;
      const cycles = current.songId && audio
        ? danceCycles(current.songId, audio.currentTime, current.phraseStart)
        : elapsed;
      animate(cycles, dt, elapsed);
      // If the device repeatedly misses frames, reduce only the backing
      // resolution. Never change the stage layout or speed up the music.
      if (!reducedMotion && pixelBudget > 200_000) {
        if (dt > 0.024) slowFrames++;
        if (++samples === 60) {
          if (slowFrames >= 6 && renderer.domElement.width * renderer.domElement.height > pixelBudget * 0.7) {
            pixelBudget = Math.max(200_000, pixelBudget * 0.75);
            resize();
          }
          samples = slowFrames = 0;
        }
      }
      // Apply the floor constraint after joint smoothing, leaving flight free.
      const floor = Math.min(soleHeight(rig.leftFoot), soleHeight(rig.rightFoot));
      rig.root.position.y += Math.max(0, ring.position.y - floor);
      const air = THREE.MathUtils.clamp(floor - ring.position.y, 0, 1);
      shadow.position.x = rig.root.position.x;
      shadow.scale.x = 1 - air * 0.33;
      shadow.material.opacity = 0.5 - air * 0.34;
      const partner = partnerRef.current;
      if (partner) {
        // Keep the partner on the same beat through taps and song changes.
        const bounce = 0.5 - 0.5 * Math.cos(cycles * 4 * Math.PI);
        const follow = 1 - Math.exp(-dt * 14);
        partnerY += (-(air * 32 + bounce * 9) - partnerY) * follow;
        partnerTilt += (Math.sin(cycles * Math.PI * 2) * 8 - partnerTilt) * follow;
        partner.style.transform = reducedMotion ? "" : `translateY(${partnerY}%) rotate(${partnerTilt}deg)`;
      }
      renderer.render(scene, camera);
      if (!reducedMotion) frame = requestAnimationFrame(render);
    };
    requestRender = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    const onMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      requestRender();
    };
    requestRenderRef.current = requestRender;
    motionQuery.addEventListener("change", onMotionChange);
    requestRender();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      motionQuery.removeEventListener("change", onMotionChange);
      requestRenderRef.current = () => undefined;
      const resources = new Set<THREE.BufferGeometry | THREE.Material | THREE.Texture>();
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        resources.add(object.geometry);
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const item of materials) {
          resources.add(item);
          if (item.map instanceof THREE.Texture) resources.add(item.map);
        }
      });
      resources.forEach(resource => resource.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [audioRef, partnerRef]);

  return (
    <button
      className={`dance-mascot-stage ${ready ? "ready" : ""}`}
      onClick={onTap}
      aria-label="Ocean Buddy — tap to wiggle"
    >
      {guide ? (
        <span className="dance-motion-guide" aria-hidden="true">
          {guide}
        </span>
      ) : null}
      <span className="dance-mascot-fallback" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/images/ocean-buddy.png" alt="" draggable={false} />
      </span>
      <span ref={containerRef} className="dance-mascot-canvas" aria-hidden="true" />
    </button>
  );
}
