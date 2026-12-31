import * as THREE from "three";
import type { CountFeedFriend } from "@/lib/count-feed-data";

const palette = {
  Octopus: [0xff659c, 0xbc316c, 0x8630c3],
  Turtle: [0x7ad954, 0x209e70, 0x1a987c],
  Whale: [0x51befb, 0x2561cd, 0x4668d9],
  Fish: [0xff9935, 0xf35326, 0x008ba0],
  Shark: [0x79a2eb, 0x4861af, 0x148dc1],
};

export function buildFeedFriend(word: CountFeedFriend["word"]) {
  const [skin, accent, iris] = palette[word];
  const root = new THREE.Group();
  const detail = new THREE.SphereGeometry(1, 12, 8);
  const sphere = new THREE.SphereGeometry(1, 22, 16);
  const materials = new Map<number, THREE.Material>();
  function paint(color: number) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .46 }));
    return materials.get(color)!;
  }
  // Warm contact shading under the toque, with a turquoise rim from the water.
  const bodyMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32 });
  bodyMaterial.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      float edge = 1.0 - abs(normal.z);
      outgoingLight += vec3(.11,.34,.42) * edge * edge;
      #include <opaque_fragment>
    `);
  };
  const shine = new THREE.MeshBasicMaterial({color: 0xffffff});
  function group(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
    const node = new THREE.Group();
    node.position.set(x, y, z);
    parent.add(node);
    return node;
  }
  function oval(parent: THREE.Object3D, color: number | THREE.Material, x: number, y: number, z: number,
    w: number, h: number, d: number, angle = 0) {
    const ball = new THREE.Mesh(Math.max(w,h,d) < .12 ? detail : sphere, typeof color === "number" ? paint(color) : color);
    ball.position.set(x, y, z);
    ball.scale.set(w, h, d);
    ball.rotation.z = angle;
    parent.add(ball);
    return ball;
  }
  function tube(parent: THREE.Object3D, color: number, radius: number, points: number[][], taper = 0) {
    const path = new THREE.CatmullRomCurve3(points.map(([x,y,z]) => new THREE.Vector3(x,y,z)));
    const geometry = new THREE.TubeGeometry(path, 28, radius, 12);
    const vertices = geometry.attributes.position;
    const center = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let i = 0; i < vertices.count; i++) {
      const t = Math.floor(i / 13) / 28;
      path.getPointAt(t, center);
      v.fromBufferAttribute(vertices,i).lerp(center,taper * t);
      vertices.setXYZ(i,v.x,v.y,v.z);
    }
    geometry.computeVertexNormals();
    parent.add(new THREE.Mesh(geometry,paint(color)));
    for (const t of [0,1]) {
      const p = path.getPointAt(t);
      const r = radius * (1 - t * taper);
      oval(parent,color,p.x,p.y,p.z,r,r,r);
    }
    return path;
  }

  const head = group(root);
  const limbs: THREE.Group[] = [];
  const sides = [-1, 1];
  const octo = word === "Octopus";
  const turtle = word === "Turtle";
  const fish = word === "Fish";
  const whale = word === "Whale";
  const shark = word === "Shark";
  const width = octo ? 1.21 : turtle ? 1.12 : 1.35;
  const bodyGeometry = new THREE.SphereGeometry(1,96,64);
  const vertices = bodyGeometry.attributes.position;
  const cream = new THREE.Color(0xfff8df);
  const tint = new THREE.Color(skin);
  const belly = new THREE.Color(fish ? 0xffdf82 : 0xe4f9ff);
  const color = new THREE.Color();
  const colors = [];
  for (let i=0;i<vertices.count;i++) {
    const x = vertices.getX(i), y = vertices.getY(i);
    color.copy(tint);
    if (shark || whale || fish) {
      const chin = -.36 - .13 * Math.cos(3.6*x);
      color.lerp(belly,THREE.MathUtils.smoothstep(chin-y,-.025,.025));
    }
    if (fish) {
      const stripe = Math.abs(Math.abs(x)-.804-.05*y);
      color.lerp(cream,1-THREE.MathUtils.smoothstep(stripe,.034,.095));
    }
    const shadow = Math.exp(-8*((x-.18)**2+(y-1.03)**2));
    color.multiplyScalar((1-.46*shadow)*(.95+.15*y));
    colors.push(color.r,color.g,color.b);
  }
  bodyGeometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  const body = new THREE.Mesh(bodyGeometry,bodyMaterial);
  body.position.y = -.07;
  body.scale.set(width,1.12,1);
  head.add(body);
  if (octo) {
    for (const side of sides) {
      for (let i = 0; i < 4; i++) {
        const arm = group(root, side * (.16 + i * .19), -.68, .54 - i * .29);
        limbs.push(arm);
        const reach = .18 + i * .26;
        const end = -.94 + i * .26;
        const path = tube(arm,skin,.24,[
          [0,0,0],[side * .08,-.34,.09],[side * reach,-.61 + i * .07,.22],
          [side * (reach + .2),end,.23],[side * (reach + .09),end + (i > 1 ? .15 : -.06),.33]
        ],.6);
        for (const t of [.55,.69,.82]) {
          const p = path.getPointAt(t);
          oval(arm,0xffbec1,p.x,p.y,p.z + .215 * (1 - .6*t),.062,.059,.04);
        }
      }
    }
  } else {
    if (turtle) {
      oval(root, 0x126c55, 0,-.82,-.67,1.34,.86,.54);
      oval(root, 0x6dd565, 0,-.93,-.52,1.33,.75,.54);
      oval(root, 0xffec95, 0,-.95,-.4,1.12,.72,.66);
      for (const y of [-1.22,-1.43]) {
        tube(root,0xe7ba63,.014,[[-.67,y+.06,.06],[0,y,.24],[.67,y+.06,.06]]);
      }
    } else {
      const tail = group(root, 1.02,-.12,-.64);
      limbs.push(tail);
      for (const s of sides) oval(tail,fish ? accent : skin,.535,s*.25,0,.216,.506,.15,-s*.58);
    }
    for (const s of sides) {
      const fin = group(root,s * (turtle ? .9 : .98),turtle ? -1 : -.54,.04);
      limbs.push(fin);
      oval(fin,skin,s*.35,-.22,0,.61,.26,.34,-s*.6);
      if (turtle) {
        oval(fin,accent,s*.47,-.22,.303,.105,.067,.029,-s*.6);
        oval(root,skin,s*.64,-1.49,-.34,.33,.2,.2,s*.45);
      }
      if (fish) {
        oval(head,accent,s*.33,-1.21,0,.19,.37,.13,s*.48);
      }
    }
    if (shark) {
      tube(head,accent,.41,[[-.62,.57,-.45],[-.9,.96,-.48],[-1.16,1.23,-.58]],.84);
      for (const s of sides) for (const j of [0,1,2])
        oval(head,accent,s*(1.03 + j*.078),-.38 + j*.034,.58-j*.06,.017,.095,.025,s*.3);
    }
    if (whale) {
      for (let i=-2;i<=2;i++) {
        const x = i*.18;
        tube(head,0x99cfe6,.013,[[x,-.74,.805 - x*x*.45],[x*.95,-.92,.659 - x*x*.46],[x*.89,-1.1,.408 - x*x*.5]]);
      }
    }
  }

  // A tilted toque and a star pin tie the five different silhouettes together.
  const hat = group(head,.24,.94,.04);
  hat.rotation.z = -.17;
  oval(hat, 0xfff7ed,0,.18,0,.55,.43,.48);
  oval(hat, 0xed344d,0,.015,.04,.56,.15,.515);
  for (const s of sides) oval(hat,0xfffcf3,s*.36,.395,.02,.337,.307,.37);
  oval(hat,0xffffff,0,.51,.06,.39,.367,.417);
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, r = i % 2 ? .084 : .166;
    const x = Math.sin(a)*r, y = Math.cos(a)*r;
    if (i === 0) star.moveTo(x,y); else star.lineTo(x,y);
  }
  star.closePath();
  const pin = new THREE.Mesh(new THREE.ExtrudeGeometry(star,{depth:.03,bevelThickness:.025,bevelSize:.023,bevelSegments:3}),paint(0xffbf15));
  pin.position.set(0,.03,.56);
  hat.add(pin);

  const eyes = sides.map(s => {
    const socket = group(head, s*(turtle ? .523 : .557),.052,turtle ? .863 : .89);
    socket.rotation.y = s*.29;
    const eye = group(socket);
    eye.scale.setScalar(.91);
    oval(eye,0x3a1841,0,0,0,.341,.403,.138);
    oval(eye,0xfffaff,0,-.014,.025,.319,.378,.14);
    const pupil = group(eye,-s*.023,-.027,.122);
    oval(pupil,0x261532,0,0,0,.267,.331,.105);
    oval(pupil,iris,0,-.036,.027,.244,.276,.096);
    oval(pupil,0x170e2c,0,.014,.077,.218,.252,.088);
    oval(pupil,shine,-.091,.128,.159,.093,.097,.025);
    oval(pupil,shine,.103,-.069,.164,.041,.042,.026);
    oval(pupil,0xc5f6ff,.012,-.219,.115,.073,.022,.018);
    const squint = group(socket);
    tube(squint,0x32173d,.051,[[-.254,-.045,.09],[0,.11,.11],[.254,-.045,.09]]);
    const cheek = oval(head,octo ? 0xff3570 : 0xff8893,s*(turtle ? .697 : .766),-.372,turtle ? .729 : .756,.20,.104,.07,-s*.17);
    cheek.rotation.y=s*.45;
    const brow = oval(head,accent,s*.581,.533,.697,.168,.052,.049,-s*.24);
    return {eye,pupil,squint,cheek,brow,s};
  });
  for (const s of sides) {
    for (let i=0;i<3;i++) oval(head,octo ? 0xffafc9 : 0xffeda5,s*(.19+i*.112),.74-i*.046,.684,.045,.041,.029);
  }
  const mouth = group(head,0,-.379,1.018);
  const lip = new THREE.Shape();
  lip.moveTo(-.292,.115);
  lip.bezierCurveTo(-.246,-.274,.246,-.274,.292,.115);
  lip.bezierCurveTo(.28,.19,.19,.079,0,.079);
  lip.bezierCurveTo(-.19,.079,-.28,.19,-.292,.115);
  const smile = new THREE.Mesh(new THREE.ExtrudeGeometry(lip,{depth:.01,bevelSize:.021,bevelThickness:.016,bevelSegments:4}),paint(0x541832));
  mouth.add(smile);
  oval(mouth,0xff6280,0,-.102,.031,.145,.075,.023);
  if (shark) for (const s of sides) oval(mouth,0xffffff,s*.151,.054,.036,.041,.06,.02);
  const chewLine = group(head,0,-.36,1.044);
  tube(chewLine,0x4a173b,.028,[[-.17,.035,0],[0,-.024,0],[.17,.035,0]]);

  function animate(t: number, bite: number, aim: number, waiting: boolean, happy: boolean, still: boolean) {
    const bob = still ? 0 : Math.sin(t*2.55);
    const eating = bite >= 0 && bite < .95;
    const open = waiting ? 1 : eating
      ? THREE.MathUtils.smoothstep(bite,0,.23) * (1-THREE.MathUtils.smoothstep(bite,.37,.53))
      : 0;
    const chew = eating && bite > .43 ? Math.sin((bite-.43)*Math.PI/.52)**2 : 0;
    const bounce = happy && !still ? Math.abs(Math.sin(t*5)) : 0;
    root.position.y = .038*bob + .06*bounce - (whale || shark ? .11 : 0);
    root.scale.setScalar(whale || shark ? 1.075 : 1);
    root.rotation.z = bob*.031 + bounce*.07;
    head.rotation.y = aim * .145;
    head.scale.set(1+.035*chew,1-.052*chew+.034*open,1);
    hat.rotation.z = -.17 + .033*bob + .086*chew;
    const blink = !still && (t%3.9 > 3.74 || t%5.7 > 5.59);
    for (const {eye,pupil,squint,cheek,brow,s} of eyes) {
      squint.visible = happy || blink || chew > .21;
      eye.visible = !squint.visible;
      pupil.position.x = -s*.022 + aim*.052;
      pupil.position.y = -.024 - open*.025;
      brow.position.y = .533 + .056*open;
      cheek.scale.x = .2 + .075*chew;
    }
    mouth.visible = chew < .28;
    chewLine.visible = !mouth.visible;
    mouth.scale.set(.87+.09*open,1+1.12*open+.19*bounce,1);
    mouth.position.y = -.401 - .076*open;
    for (const [i,node] of limbs.entries()) {
      const side = Math.sign(node.position.x);
      node.rotation.z = still ? 0 : side * ((octo ? .102 : .16)*Math.sin(t*3.4+i*.82)+.24*bounce+.105*open);
    }
  }
  const dispose = () => {
    const resources = new Set<THREE.Material | THREE.BufferGeometry>();
    root.traverse(node => {
      if (node instanceof THREE.Mesh) {
        resources.add(node.geometry);
        resources.add(node.material);
      }
    });
    resources.forEach(resource => resource.dispose());
  };
  return {root,animate,dispose};
}
