import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createBuilding, storeyHeight } from '../Three.js 模型/src/model.mjs';
import { homes } from './coast-layout.mjs';
import { groundAt } from './coast.mjs';

const colors = {
  wall:0xdcd3b9, partition:0xc8baa2, slab:0xc1b497, roof:0x978b75, foundation:0x8c866f,
  wood:0xad7656, tile:0xbdc0ae, outdoor:0x9ea28b, blueLight:0x7b9b9a, blue:0x497c81,
  joinery:0x805b4d, fabric:0x536d62, glass:0x8db4b4, frame:0x434940,
};
const masonry = { wall: true, slab: true, foundation: true, roof: true };

function gameModel(levels) {
  const building = createBuilding({ invertWings:true, roofs:true, levels });
  const materials = new Map();
  building.root.traverse(object => {
    if (!object.isMesh) return;
    const original=object.material;
    if (!materials.has(original)) {
      const material=original.clone();
      if (colors[material.name]) material.color.setHex(colors[material.name]);
      if (material.name==='glass') material.opacity=.51;
      materials.set(original,material);
    }
    object.material=materials.get(original);
  });
  return building;
}

function mergeExterior(building) {
  const bins=new Map();
  building.root.updateMatrixWorld(true);
  building.root.traverse(object => {
    if (!object.isMesh) return;
    const material=object.material;
    if (!bins.has(material)) bins.set(material,[]);
    const part=object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    part.applyMatrix4(object.matrixWorld);
    bins.get(material).push(part);
  });
  const merged=new T.Group();
  for (const [material,parts] of bins) {
    const object=new T.Mesh(mergeGeometries(parts),material);
    object.castShadow=material.name!=='glass';
    object.receiveShadow=true;
    merged.add(object);
    parts.forEach(part=>part.dispose());
  }
  return merged;
}

export function placeHouses(scene) {
  const byLevel=new Map();
  const buildings=homes.map((home,i) => {
    if (!byLevel.has(home.levels)) {
      const detail=gameModel(home.levels);
      const exterior=mergeExterior(detail);
      detail.root.visible=false;
      scene.add(detail.root);
      byLevel.set(home.levels,{detail,exterior});
    }
    const shape=byLevel.get(home.levels).exterior.clone();
    shape.position.set(home.x,groundAt(home.x,home.z),home.z);
    shape.rotation.y=home.angle;
    shape.scale.setScalar(home.scale);
    shape.children.forEach(object => {
      if (!masonry[object.material.name]) return;
      object.material=object.material.clone();
      object.material.color.offsetHSL([-.025,.032,.013,-.011,.025,-.017,0][i],.02,i%3*.045-.05);
    });
    scene.add(shape);
    return { ...home, shape };
  });
  let active=null;
  let floor=-1;

  function setFloor(index) {
    if (!active) return;
    floor=index;
    const { detail }=byLevel.get(active.levels);
    detail.floors.forEach((storey,i) => {
      storey.group.visible=index<0 || i===index;
      storey.roof.visible=index<0;
      storey.walls.forEach(wall=>{ wall.scale.y=index<0 ? 1 : .43; });
    });
  }

  function exit() {
    if (!active) return;
    byLevel.get(active.levels).detail.root.visible=false;
    active.shape.visible=true;
    active=null;
  }

  return {
    buildings, setFloor, exit,
    enter(building) {
      exit();
      active=building;
      building.shape.visible=false;
      const { root }=byLevel.get(building.levels).detail;
      root.position.copy(building.shape.position);
      root.rotation.copy(building.shape.rotation);
      root.scale.copy(building.shape.scale);
      root.visible=true;
      setFloor(-1);
    },
    focus(target) {
      const onGround=active.shape.position.y;
      const y=floor<0 ? (active.levels*storeyHeight+1.5)*.46 : floor*storeyHeight+.98;
      return target.set(active.x,onGround+y*active.scale,active.z);
    },
  };
}
