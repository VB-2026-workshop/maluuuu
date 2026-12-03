import * as T from 'three';
import { plans } from './plans.mjs';
import { floorElevation, kitchenClearHeight, kitchenOffset, storeyHeight, upperSlabThickness } from './section.mjs';

const wallHeight = storeyHeight - upperSlabThickness;
const slabThickness = upperSlabThickness;
const kitchenFinishThickness = 0.015;
const colors = {
  slab: 0xc9bda8, roof: 0xbcb6a7, foundation: 0x9a9c8f, wall: 0xf4eade, partition: 0xe8dfd1, wood: 0xc79d75,
  tile: 0xd8dad2, outdoor: 0xbebba9, blueLight: 0x80acb5, blue: 0x397b90,
  joinery: 0x8c664d, furniture: 0xb7825f, fabric: 0x59776e, linen: 0xf2ead8,
  stone: 0xe2dfd3, frame: 0x56665d, glass: 0x91bfc2, stove: 0x39423e,
};
const materials = Object.fromEntries(Object.entries(colors).map(([name, color]) => [
  name, new T.MeshStandardMaterial({
    name, color, roughness: name === 'glass' ? 0.3 : 0.82,
    transparent: name === 'glass', opacity: name === 'glass' ? 0.38 : 1,
    depthWrite: name !== 'glass',
  }),
]));
const unitBox = new T.BoxGeometry();
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 28);
const sphere = new T.SphereGeometry(0.5, 22, 12);

function mesh(group, geometry, name, material, x, y, z, w = 1, h = 1, d = 1) {
  const object = new T.Mesh(geometry, materials[material]);
  object.name = name;
  object.position.set(x, y, z);
  object.scale.set(w, h, d);
  object.castShadow = material !== 'glass';
  object.receiveShadow = true;
  group.add(object);
  return object;
}

function box(group, name, material, x, y, z, w, h, d) {
  return mesh(group, unitBox, name, material, x, y, z, w, h, d);
}

function rectLoop([x1, z1, x2, z2]) {
  return [[x1,z1], [x2,z1], [x2,z2], [x1,z2]];
}

function buildStorey(plan, index, topRoof) {
  const storey = new T.Group();
  storey.name = plan.id + ' ' + plan.title;
  storey.userData.source = plan.image;
  storey.position.y = index * storeyHeight;
  function wing(name, height) {
    const group = new T.Group();
    group.name = name;
    group.position.y = height;
    const structure = new T.Group();
    structure.name = '牆體與門窗';
    group.add(structure);
    storey.add(group);
    return { group, structure };
  }
  const main = wing('面向大門左翼', 0);
  const kitchen = wing(index === 0 ? '面向大門右翼 · 半地下廚房 −1.50 m' : '面向大門右翼', kitchenOffset);
  main.wallHeight = wallHeight;
  kitchen.wallHeight = index === 0 ? kitchenClearHeight : wallHeight;
  const stairs = new T.Group();
  stairs.name = '樓梯';
  storey.add(stairs);

  const onKitchenWing = ([x1, , x2, , side]) => side === 'raised' || (x1 + x2) / 2 >= plan.splitX;
  function acrossWings(coords, draw) {
    const [x1,z1,x2,z2,side] = coords;
    if (side === 'raised' || x1 >= plan.splitX) draw(kitchen, coords);
    else if (x2 <= plan.splitX) draw(main, coords);
    else {
      draw(main, [x1,z1,plan.splitX,z2]);
      draw(kitchen, [plan.splitX,z1,x2,z2]);
    }
  }
  const px = x => (x - plan.origin[0]) * plan.scale - 3.36;
  const pz = z => (z - plan.origin[1]) * plan.scale - 6.3;
  const dims = (x1, z1, x2, z2) => [
    px((x1 + x2) / 2), pz((z1 + z2) / 2), (x2 - x1) * plan.scale, (z2 - z1) * plan.scale,
  ];
  function prism(group, name, material, vertices, base, height, holes = []) {
    const outline = new T.Shape(vertices.map(([x,z]) => new T.Vector2(px(x), -pz(z))));
    for (const hole of holes) {
      outline.holes.push(new T.Path(rectLoop(hole).map(([x,z]) => new T.Vector2(px(x), -pz(z)))));
    }
    const geometry = new T.ExtrudeGeometry(outline, { depth: height, bevelEnabled: false });
    geometry.rotateX(-Math.PI / 2);
    return mesh(group, geometry, name, material, 0, base, 0);
  }
  function region(group, name, material, coords, base, height) {
    const [x,z,w,d] = dims(...coords);
    return box(group, name, material, x, base + height / 2, z, w, height, d);
  }
  prism(main.group, plan.id + ' 左翼樓板', 'slab', plan.outline, -slabThickness, slabThickness, plan.holes);
  const rightDepth = index === 1 ? storeyHeight - kitchenClearHeight : slabThickness;
  const floorFinish = index === 0 ? kitchenFinishThickness : 0;
  prism(kitchen.group, plan.id + ' 右翼樓板', 'slab', plan.raisedOutline, -rightDepth, rightDepth - floorFinish);
  const roof = new T.Group();
  roof.name = '屋頂';
  if (topRoof) {
    storey.add(roof);
    const mainRoof = index === 3
      ? [[212,449],[440,449],[440,547],[595,547],[595,587],[399,587],[399,710],[424,710],[424,831],[595,831],[595,1502],[310,1502],[310,1096],[212,1096]]
      : plan.outline;
    prism(roof,'左翼屋頂','roof',mainRoof,main.group.position.y+wallHeight,.26);
    prism(roof,'右翼屋頂','roof',plan.raisedOutline,kitchen.group.position.y+wallHeight,.26);
  }
  for (const [material, ...coords] of plan.zones) {
    const terrace = index === 0 && material === 'outdoor';
    acrossWings(coords, (side, part) => {
      if (index === 0 && side === kitchen && material === 'tile') {
        region(side.group, '廚房完成地坪', material, part, -kitchenFinishThickness, kitchenFinishThickness);
      } else {
        region(side.group, '地坪', material, part, terrace ? -0.22 : -0.005, terrace ? 0.205 : 0.020);
      }
    });
  }
  for (const coords of plan.walls) {
    acrossWings(coords, ({ structure, wallHeight: height }, part) => {
      const [, , w, d] = dims(...part);
      region(structure, '牆', Math.min(w, d) > 0.32 ? 'wall' : 'partition', part, 0, height);
    });
  }
  if (index === 0) {
    const [left, near, right, far] = plan.stairs[0];
    // The walls beside the stair opening continue down to the kitchen landing.
    for (const side of [[left,near-11,right,near],[left,far,right,far+11]]) {
      region(main.structure, '牆', 'wall', side, kitchenOffset, -kitchenOffset);
    }
  }
  function opening(coords, isWindow) {
    const { structure, wallHeight: heightLimit } = onKitchenWing(coords) ? kitchen : main;
    const [x,z,w,d] = dims(...coords);
    const acrossX = w >= d;
    const length = acrossX ? w : d;
    const bottom = isWindow ? 0.78 : 0;
    const top = isWindow ? 2.22 : 2.12;
    if (bottom) region(structure, '窗台牆', 'wall', coords, 0, bottom);
    region(structure, '過梁', 'wall', coords, top, heightLimit - top);
    const frame = (name, material, offset, y, width, height, depth) =>
      box(structure, name, material, x + (acrossX ? offset : 0), y, z + (acrossX ? 0 : offset),
        acrossX ? width : depth, height, acrossX ? depth : width);
    const height = top - bottom;
    const center = (top + bottom) / 2;
    frame('上框', 'frame', 0, top - 0.025, length, 0.05, 0.07);
    for (const offset of [-length / 2 + 0.025, length / 2 - 0.025]) {
      frame('側框', 'frame', offset, center, 0.05, height, 0.07);
    }
    if (isWindow) {
      frame('下框', 'frame', 0, bottom + 0.025, length, 0.05, 0.07);
      frame('窗玻璃', 'glass', 0, center, length - 0.1, height - 0.1, 0.026);
      if (length > 1) frame('中柱', 'frame', 0, center, 0.035, height, 0.065);
    }
  }
  for (const coords of plan.windows) opening(coords, true);
  for (const coords of plan.doors) opening(coords, false);
  function railing(coords) {
    const { group } = onKitchenWing(coords) ? kitchen : main;
    const [x,z,w,d] = dims(...coords);
    const alongX = w > d;
    const width = Math.max(w, d);
    box(group, '玻璃欄杆', 'glass', x, 0.53, z, alongX ? width : 0.033, 0.94, alongX ? 0.033 : width);
    box(group, '扶手', 'frame', x, 1.02, z, alongX ? width : 0.05, 0.045, alongX ? 0.05 : width);
    const intervals = Math.max(1, Math.ceil(width / 0.9));
    for (let i = 0; i <= intervals; i++) {
      const offset = (i / intervals - 0.5) * (width - 0.045);
      box(group, '欄杆柱', 'frame', x + (alongX ? offset : 0), 0.51, z + (alongX ? 0 : offset), 0.04, 1.02, 0.04);
    }
  }
  for (const coords of plan.rails ?? []) railing(coords);
  if (index === 3) {
    railing([439,846,445,995]);
    railing([444,992,555,998]);
  }
  for (const [flight, coords] of plan.stairs.entries()) {
    const toMain = flight === 0;
    const direction = toMain ? -1 : 1;
    const start = toMain ? kitchenOffset : 0;
    const finish = toMain ? 0 : storeyHeight + kitchenOffset;
    const group = new T.Group();
    group.name = toMain ? '右翼至同層左翼' : '左翼至上一層右翼';
    stairs.add(group);
    const [x,z,w,d] = dims(...coords);
    const count = 8;
    const run = w / count;
    const rise = (finish - start) / count;
    for (let i = 0; i < count; i++) {
      const height = start + (i + 1) * rise;
      const center = x + ((i + 0.5) * run - w / 2) * direction;
      box(group, '踏階', 'wood', center, height - 0.089, z, run, 0.178, d);
      box(group, '踢面', 'joinery', center - direction * (run / 2 - 0.014), height - (rise + 0.035) / 2, z, 0.03, rise + 0.035, d - 0.022);
    }
  }

  const labels = {
    counter: '檯面', sink: '廚房水槽', hob: '爐台', chair: '椅子', desk: '桌面',
    toilet: '馬桶', vanity: '洗手台', cabinet: '櫃體', bed: '雙人床', tub: '浴缸',
    sofa: '沙發', table: '茶几', bar: '弧形吧台', roundTub: '圓形浴池',
  };
  for (const [kind,x1,z1,x2,z2,rotation = 0] of plan.furniture) {
    const [x,z,w,d] = dims(x1,z1,x2,z2);
    const group = new T.Group();
    group.name = labels[kind];
    group.position.set(x, 0.021, z);
    group.rotation.y = rotation;
    (onKitchenWing([x1,z1,x2,z2]) ? kitchen : main).group.add(group);
    const piece = (material, y, h, width = w, depth = d, dx = 0, dz = 0, geometry = unitBox) =>
      mesh(group, geometry, group.name, material, dx, y, dz, width, h, depth);
    const legs = height => {
      for (const dx of [-0.38,0.38]) for (const dz of [-0.37,0.37]) {
        piece('joinery', height / 2, height, 0.047, 0.047, w * dx, d * dz);
      }
    };
    switch (kind) {
      case 'counter':
      case 'cabinet':
        piece('joinery', 0.43, 0.86, w * 0.95, d * 0.97);
        piece('stone', 0.88, 0.06);
        break;
      case 'desk':
        legs(0.71);
        piece('wood', 0.735, 0.05);
        break;
      case 'chair':
        legs(0.42);
        piece('fabric', 0.44, 0.085);
        piece('fabric', 0.61, 0.36, w, d * 0.2, 0, d * 0.39);
        break;
      case 'bed':
        piece('joinery', 0.19, 0.32);
        piece('linen', 0.385, 0.21, w * 0.95, d * 0.97);
        piece('fabric', 0.505, 0.04, w * 0.69, d * 0.96, -w * 0.14);
        piece('joinery', 0.45, 0.9, 0.08, d, w * 0.45);
        for (const dz of [-d * 0.23, d * 0.23]) piece('linen', 0.525, 0.13, w * 0.22, d * 0.40, w * 0.27, dz, sphere);
        break;
      case 'sofa': {
        const side = d > w;
        const width = side ? d : w;
        const depth = side ? w : d;
        if (side) group.rotation.y = rotation + Math.PI / 2;
        piece('fabric', 0.22, 0.36, width, depth);
        piece('fabric', 0.52, 0.64, width, depth * 0.19, 0, depth * 0.40);
        for (const sign of [-1,1]) piece('fabric', 0.39, 0.39, width * 0.09, depth, sign * width * 0.455);
        for (const pos of [-0.28,0,0.28]) piece('linen', 0.416, 0.105, width * 0.265, depth * 0.72, pos * width, -depth * 0.07);
        break;
      }
      case 'table':
        piece('joinery', 0.19, 0.35, w * 0.45, d * 0.46, 0, 0, cylinder);
        piece('wood', 0.39, 0.055, w, d, 0, 0, cylinder);
        break;
      case 'toilet': {
        const horizontal = w > d;
        const cisternW = horizontal ? w * 0.29 : w;
        const cisternD = horizontal ? d : d * 0.29;
        piece('stone', 0.32, 0.63, cisternW, cisternD, horizontal ? w * 0.35 : 0, horizontal ? 0 : -d * 0.35);
        piece('linen', 0.32, 0.24, w * 0.76, d * 0.82, horizontal ? -w * 0.12 : 0, horizontal ? 0 : d * 0.12, sphere);
        piece('stone', 0.16, 0.3, w * 0.48, d * 0.55, 0, 0, cylinder);
        break;
      }
      case 'tub':
      case 'roundTub': {
        const isRound = kind === 'roundTub';
        const segments = 36;
        const shape = new T.Shape();
        const hole = new T.Path();
        for (let i = 0; i <= segments; i++) {
          const a = i / segments * Math.PI * 2;
          const nx = Math.cos(a) * w / 2;
          const nz = Math.sin(a) * d / 2;
          if (i === 0) { shape.moveTo(nx,nz); hole.moveTo(nx * 0.79,nz * 0.83); }
          else { shape.lineTo(nx,nz); hole.lineTo(nx * 0.79,nz * 0.83); }
        }
        shape.holes.push(hole);
        const rim = new T.ExtrudeGeometry(shape, {depth: 0.35, bevelEnabled: false});
        rim.rotateX(-Math.PI / 2);
        piece('stone', 0.13, 1, 1, 1, 0, 0, rim);
        piece(isRound ? 'blue' : 'linen', isRound ? 0.36 : 0.21, 0.14, w * 0.86, d * 0.88, 0, 0, cylinder);
        break;
      }
      case 'vanity':
        piece('joinery', 0.42, 0.83, w * 0.92, d * 0.95);
        piece('stone', 0.84, 0.08);
        piece('linen', 0.89, 0.055, w * 0.78, d * 0.72, 0, 0, cylinder);
        piece('frame', 0.95, 0.14, 0.03, 0.03, w * 0.31, 0, cylinder);
        break;
      case 'sink':
        piece('frame', 0.919, 0.025, w * 0.87, d * 0.91);
        piece('stone', 0.935, 0.014, w * 0.72, d * 0.78);
        piece('frame', 0.995, 0.16, 0.032, 0.032, w * 0.32, 0, cylinder);
        break;
      case 'hob':
        piece('stove', 0.92, 0.025);
        for (const dz of [-d * 0.23, d * 0.23]) piece('frame', 0.937, 0.013, w * 0.48, w * 0.48, 0, dz, cylinder);
        break;
      case 'bar': {
        const shape = new T.Shape();
        for (let i = 0; i <= 24; i++) {
          const angle = i / 24 * Math.PI;
          const cx = Math.cos(angle) * w / 2;
          const cz = Math.sin(angle) * d * 0.54;
          if (i === 0) shape.moveTo(cx,cz);
          else shape.lineTo(cx,cz);
        }
        for (let i = 24; i >= 0; i--) {
          const angle = i / 24 * Math.PI;
          shape.lineTo(Math.cos(angle) * w * 0.24, Math.sin(angle) * d * 0.25);
        }
        shape.closePath();
        const geometry = new T.ExtrudeGeometry(shape, { depth: 0.98, bevelEnabled: false });
        geometry.rotateX(-Math.PI / 2);
        piece('wood', 0, 1, 1, 1, 0, 0.26, geometry);
        break;
      }
    }
  }
  return { group: storey, walls: [main.structure, kitchen.structure], stairs, roof };
}

export function createBuilding() {
  const root = new T.Group();
  root.name = '四層住宅';
  root.userData.horizontalScale = 'Estimated from photographs of the plans';
  root.userData.storeyHeightMetres = storeyHeight;
  root.userData.kitchenFloorMetres = floorElevation(0, 'right');
  root.userData.kitchenClearHeightMetres = kitchenClearHeight;
  // Looking toward the front door along +Z, the kitchen occupies the right of the elevation.
  root.scale.x = -1;
  const floors = plans.map((plan,index) => buildStorey(plan,index,index === plans.length-1));
  for (const floor of floors) root.add(floor.group);
  return { root, floors };
}
