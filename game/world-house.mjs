import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createBuilding } from '../Three.js 模型/src/model.mjs';
import { circleTouchesBox, staticCollision } from './world-collision.mjs';
import { door } from './world-layout.mjs';
import { box } from './world-coast.mjs';
import { glowMaterial, solid, textureMaterial } from './world-materials.mjs';

function materialForScene(source, concrete, tile, wood){
  const name=source.name;
  if(name==='glass') return solid(0x53675f,{name,transparent:true,opacity:.28,depthWrite:false,roughness:.3});
  if(['wall','partition','foundation','slab','roof','outdoor'].includes(name)){
    return solid({wall:0xa69e86,partition:0x9e957a,foundation:0x665e4e,slab:0x908874,roof:0x6e6b5a,outdoor:0x817961}[name],
      {name,map:concrete.map,bumpMap:concrete.map,bumpScale:.036});
  }
  if(name==='tile') return tile;
  if(['wood','joinery','furniture'].includes(name)) return wood;
  return solid(source.color.clone().multiplyScalar(.68),{name});
}

function lantern(scene,x,y,z,strength,color=0xffad62){
  const light=new T.PointLight(color,strength,9,2);
  light.position.set(x,y,z);
  const glow=new T.Sprite(glowMaterial(color));
  glow.position.copy(light.position);
  glow.scale.set(.93,.93,1);
  scene.add(light,glow);
  return light;
}

function mountPlaque(scene,walls,label,origin,direction,backing){
  const ray=new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...direction),0,1.4);
  const wall=ray.intersectObjects(walls.children.filter(mesh=>mesh.name==='牆'))[0];
  if(!wall) return;
  const canvas=document.createElement('canvas');
  canvas.width=256;
  canvas.height=112;
  const ink=canvas.getContext('2d');
  ink.fillStyle='#4d5049';
  ink.fillRect(0,0,canvas.width,canvas.height);
  ink.fillStyle='#ddd3b7';
  ink.font='600 56px "Microsoft JhengHei", sans-serif';
  ink.textAlign='center';
  ink.textBaseline='middle';
  ink.fillText(label,128,57);
  ink.fillStyle='#30322d';
  for(const x of [13,243]){
    ink.beginPath();
    ink.arc(x,56,3.6,0,Math.PI*2);
    ink.fill();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const front=solid(0xffffff,{map,roughness:.78});
  const plaque=new T.Mesh(new T.BoxGeometry(.24,.105,.010),[backing,backing,backing,backing,front,backing]);
  plaque.name=label;
  const normal=ray.ray.direction.clone().negate();
  plaque.position.copy(wall.point).addScaledVector(normal,.006);
  plaque.rotation.y=Math.atan2(normal.x,normal.z);
  scene.add(plaque);
}

function clearGamePassages(floors){
  for(const [level,{group}] of floors.entries()){
    group.traverse(piece=>{
      if(!piece.isGroup) return;
      const x=piece.position.x,z=-piece.position.z;
      if(level===0 && x>1.8){
        if(piece.name==='椅子'){
          piece.position.x=2.39;
          piece.scale.set(.74,1,.89);
        }
        if(piece.name==='檯面'){
          piece.position.x=2.61;
          piece.scale.x=.84;
        }
        if(piece.name==='廚房水槽' || piece.name==='爐台'){
          piece.position.x+=.075;
          piece.scale.x=.78;
        }
      }
      if(level===1 && x>1.4){
        if(piece.name==='桌面'){
          piece.position.x=2.65;
          piece.scale.x=.61;
        }
        if(piece.name==='椅子'){
          piece.position.x=2.56;
          piece.scale.set(.73,1,.81);
          if(z<0) piece.rotation.y=0;
        }
      }
      if(level===2){
        if(piece.name==='沙發' && x<-.4){
          piece.position.x=-.23;
          piece.scale.set(.75,1,.77);
        }
        if(piece.name==='茶几'){
          piece.position.x=-.24;
          piece.scale.set(.72,1,.70);
        }
        if(piece.name==='洗手台' && x>1.4){
          piece.position.x=2.55;
          piece.scale.x=.76;
        }
      }
    });
  }
}

export function buildHouse(scene){
  const {root,floors}=createBuilding();
  root.rotation.y=Math.PI;
  clearGamePassages(floors);
  root.updateMatrixWorld(true);
  const colliders=[];
  const furniture=new Set(['檯面','櫃體','雙人床','沙發','浴缸','圓形浴池','吧台','椅子','桌面','茶几','洗手台','馬桶']);
  for(const level of floors){
    for(const wall of level.walls){
      for(const mesh of wall.children){
        if(!['牆','過梁','窗台牆','窗玻璃'].includes(mesh.name)) continue;
        colliders.push(new T.Box3().setFromObject(mesh));
      }
    }
    level.group.traverse(object=>{
      if(object.isGroup && furniture.has(object.name)){
        colliders.push(new T.Box3().setFromObject(object));
      }
      if(object.isMesh && object.name==='玻璃欄杆') colliders.push(new T.Box3().setFromObject(object));
    });
  }
  const blocksStatic=staticCollision(colliders);

  const concrete=textureMaterial('concrete',0xa9a18d);
  const tile=textureMaterial('tile',0x9d987c);
  tile.bumpMap=tile.map;
  tile.bumpScale=.021;
  const wood=textureMaterial('wood',0x795c3f);
  const materials=new Map(), bins=new Map();
  const scale=new T.Vector3();
  root.traverse(object=>{
    if(!object.isMesh) return;
    if(!materials.has(object.material)) materials.set(object.material,materialForScene(object.material,concrete,tile,wood));
    const material=materials.get(object.material);
    const part=object.geometry.index?object.geometry.toNonIndexed():object.geometry.clone();
    part.applyMatrix4(object.matrixWorld);
    object.matrixWorld.decompose(new T.Vector3(),new T.Quaternion(),scale);
    // Flip winding for the mirrored survey model before merging it under an identity transform.
    if(scale.x*scale.y*scale.z<0) {
      for(const attr of Object.values(part.attributes)){
        for(let i=0;i<attr.count;i+=3) for(let c=0;c<attr.itemSize;c++){
          const a=(i+1)*attr.itemSize+c,b=(i+2)*attr.itemSize+c;
          const value=attr.array[a];
          attr.array[a]=attr.array[b];
          attr.array[b]=value;
        }
      }
    }
    if(material.map && material!==wood){
      const p=part.attributes.position,n=part.attributes.normal,u=part.attributes.uv;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        if(Math.abs(n.getY(i))>.55) u.setXY(i,x*.9,z*.9);
        else if(Math.abs(n.getX(i))>.55) u.setXY(i,z*.9,y*.9);
        else u.setXY(i,x*.9,y*.9);
      }
    }
    if(!bins.has(material)) bins.set(material,[]);
    bins.get(material).push(part);
  });
  for(const [material,parts] of bins){
    const mesh=new T.Mesh(mergeGeometries(parts),material);
    mesh.receiveShadow=true;
    mesh.castShadow=false;
    scene.add(mesh);
    parts.forEach(geometry=>geometry.dispose());
  }

  const hinge=new T.Group();
  hinge.position.set(door.x-.46,0,door.z);
  scene.add(hinge);
  box(hinge,wood,.46,1.04,0,.92,2.07,.087);
  box(hinge,solid(0x79715a),.76,.97,.083,.12,.047,.076);
  box(hinge,solid(0x5d675b,{roughness:.51}),.46,1.49,.048,.213,.48,.013);
  const fixture=solid(0xd6ab78,{emissive:0xd7792e,emissiveIntensity:1.9});
  box(scene,fixture,door.x,2.22,5.27,.26,.067,.14);
  const porch=lantern(scene,door.x,2.17,5.58,18);
  lantern(scene,-2.52,1.95,2.44,7,0xe9a96b);
  const bulb=box(scene,fixture,2.32,1.12,2.78,.65,.033,.12);
  const cellar=lantern(scene,2.06,.87,2.75,16,0xf9c77e);
  lantern(scene,1.0,-.20,.53,8,0xb8a875);
  for(const [x,y,z,power] of [[2.12,2.20,4.14,3.9],[-1.38,3.79,2.14,3.3],
    [2.12,5.2,3.93,3.8],[-1.90,9.83,1.0,3.1]]){
    lantern(scene,x,y,z,power,0xdeb080);
  }
  const hallLight=lantern(scene,-1.56,6.83,1.14,4.6,0xdeb080);
  lantern(scene,-.41,1.14,3.47,3.4,0xe7bd81);
  const plaqueEdge=solid(0x3d4038,{roughness:.74});
  mountPlaque(scene,floors[0].walls[0],'廚房',[-.49,1.43,.56],[0,0,-1],plaqueEdge);
  for(const [level,label] of ['2F','3F','4F'].entries()){
    mountPlaque(scene,floors[level+1].walls[1],label,[2.15,2.91+level*3,3.84],[1,0,0],plaqueEdge);
  }

  const counter={x:2.50,y:-.57,z:2.60};
  const book=box(scene,solid(0x534537),counter.x,counter.y,counter.z,.28,.038,.35);
  book.rotation.y=.21;
  const leaf=box(scene,solid(0xb8a27a),counter.x,counter.y+.023,counter.z,.247,.009,.317);
  leaf.rotation.y=.21;
  const handlamp=box(scene,fixture,2.60,-.41,3.1,.115,.25,.115);
  const cabinet=new T.Group();
  cabinet.position.set(2.354,-1.065,4.90);
  scene.add(cabinet);
  box(cabinet,wood,-.011,0,-.28,.045,.67,.54);
  box(cabinet,solid(0x6e6556),-.047,.147,-.488,.036,.036,.103);
  let cabinetAt=-Infinity;
  let hallAt=-Infinity;
  let open=false;
  let lampOn=true;
  let hingeSine=0,hingeCosine=1;
  return {
    isOpen:()=>open,
    toggleDoor(){ open=!open;return open; },
    toggleLight(){lampOn=!lampOn;return lampOn;},
    stirCabinet(time){cabinetAt=time;},
    flickerHall(time){hallAt=time;},
    blocks(x,z,height){
      if(height<2.07 && height>-.5 && Math.abs(x-door.x)<1.0 && Math.abs(z-door.z)<1.1){
        const dx=x-hinge.position.x,dz=z-hinge.position.z;
        const localX=dx*hingeCosine-dz*hingeSine, localZ=dx*hingeSine+dz*hingeCosine;
        if(circleTouchesBox(localX,localZ,0,.92,-.047,.047)) return true;
      }
      return blocksStatic(x,z,height);
    },
    update(time,dt){
      hinge.rotation.y=T.MathUtils.damp(hinge.rotation.y,open?1.57:0,7,dt);
      hingeSine=Math.sin(hinge.rotation.y);
      hingeCosine=Math.cos(hinge.rotation.y);
      porch.intensity=16.5+Math.sin(time*14)*.59;
      cellar.intensity=lampOn?15.5+Math.sin(time*12)*1.5+Math.sin(time*31)*.9:2.8;
      handlamp.visible=lampOn;
      bulb.material.emissiveIntensity=lampOn?1.55:.12;
      const age=time-cabinetAt;
      cabinet.rotation.y=.16*T.MathUtils.smoothstep(age,0,.42)*(1-T.MathUtils.smoothstep(age,4.3,6.0))
        +(age>2.75&&age<4.2?.038*Math.sin(age*31):0);
      const flicker=time-hallAt;
      hallLight.intensity=flicker<2.2&&Math.sin(flicker*18)<-.06?1.05:4.6;
    },
  };
}

function faceGeometry() {
  const points=[],uv=[],indices=[];
  const rings=64, columns=128;
  for(let row=0;row<=rings;row++){
    const v=row/rings;
    const lat=(v-.5)*Math.PI;
    for(let col=0;col<=columns;col++){
      const u=col/columns, angle=(u-.5)*2*Math.PI;
      const y=Math.sin(lat)*.35;
      const front=Math.max(0,Math.cos(angle));
      const x=Math.sin(angle)*Math.cos(lat)*(.24+.024*Math.sin(lat*2));
      const nose=Math.exp(-((x/.057)**2+((y+.013)/.09)**2))*.105*front**12;
      const cheek=Math.sin(angle*2+.3)*.015*Math.cos(lat)*front;
      const z=Math.cos(angle)*Math.cos(lat)*.195+nose+cheek;
      const worn=.004*Math.sin(angle*17+lat*6)*Math.sin(lat*13)*front;
      points.push(x,y,z+worn);
      uv.push(u,v);
    }
  }
  function eye(a,b,c){
    const x=(points[a*3]+points[b*3]+points[c*3])/3;
    const y=(points[a*3+1]+points[b*3+1]+points[c*3+1])/3;
    const z=(points[a*3+2]+points[b*3+2]+points[c*3+2])/3;
    const dx=Math.abs(x)-.106;
    return z>.11 && (dx/.069)**2+((y-.078+(x>.0?-.22:.15)*dx)/.031)**2<1;
  }
  for(let row=0;row<rings;row++) for(let col=0;col<columns;col++){
    const a=row*(columns+1)+col,b=a+columns+1;
    for(const [i,j,k] of [[a,a+1,b],[a+1,b+1,b]]) if(!eye(i,j,k)) indices.push(i,j,k);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function buildVisitor(scene,{cloth=0x5e5849}={}){
  const ceramic=textureMaterial('ceramic',0xb9b09c,2);
  ceramic.side=T.DoubleSide;
  ceramic.bumpMap=ceramic.map;
  ceramic.bumpScale=.045;
  const burlap=textureMaterial('linen',cloth,4);
  const mask=faceGeometry();
  const robe=new T.CylinderGeometry(.22,.49,1.53,37,9,true);
  const p=robe.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const a=Math.atan2(x,z), wave=.066*Math.sin(a*11+y*1.45)+.033*Math.sin(a*19+y*4);
    p.setXYZ(i,x+Math.sin(a)*wave,y+.051*Math.sin(a*6)*(1-y),z+Math.cos(a)*wave);
  }
  robe.computeVertexNormals();
  function create(){
    const figure=new T.Group(), face=new T.Group();
    face.position.set(0,1.57,.122);
    face.rotation.z=-.14;
    const head=new T.Mesh(mask,ceramic);
    const shadows=new T.Mesh(new T.SphereGeometry(.174,20,13),new T.MeshBasicMaterial({color:0x090705}));
    shadows.scale.set(1.13,1.36,.77);
    shadows.position.z=-.024;
    face.add(head,shadows);
    const fissure=[
      [.019,.35,.019],[.027,.284,.107],[.059,.218,.159],[.036,.161,.183],[.069,.109,.184],
      [.043,.044,.244],[.064,.006,.231],[.046,-.063,.232],[.075,-.122,.183],[.098,-.232,.144],[.081,-.29,.104],
    ].map(v=>new T.Vector3(...v));
    const fracture=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(fissure),36,.0037,4,false),solid(0x312619));
    face.add(fracture);
    const split=[fissure[5],[.076,.019,.213],[.137,-.016,.171],[.157,-.015,.148]]
      .map(p=>p.isVector3?p:new T.Vector3(...p));
    face.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(split),16,.0023,4,false),solid(0x32281d)));
    const socket=new T.Mesh(new T.SphereGeometry(1,16,12),solid(0x100a08));
    socket.position.set(.017,-.173,.171);
    socket.scale.set(.078,.041,.022);
    face.add(socket);
    const jaw=new T.Group();
    jaw.position.set(.017,-.164,.179);
    const chin=new T.Mesh(new T.SphereGeometry(1,15,9),ceramic);
    chin.position.set(0,-.057,-.019);
    chin.scale.set(.101,.054,.055);
    jaw.add(chin);
    const enamel=solid(0x8b7960);
    for(let j=0;j<8;j++){
      const x=(j-3.7)*.018;
      const z=.023-Math.abs(x)*.35;
      if(j!==4) box(jaw,enamel,x,-.022+j%3*.006,z,.013,.023+j%2*.014,.020).rotation.z=(j-3)*.097;
      if(j!==1) box(face,enamel,x+.016,-.167+(j-3)*.004,.184+z,.012,.016+j%3*.008,.019).rotation.z=(3-j)*.08;
    }
    face.add(jaw);
    const veil=new T.Mesh(new T.SphereGeometry(.29,28,14,0,Math.PI*2,0,Math.PI*.64),burlap);
    veil.scale.set(1.03,1.28,.81);
    veil.position.set(0,.074,-.079);
    face.add(veil);
    for(const sign of [-1,1]) for(let i=0;i<3;i++){
      const fabric=box(face,burlap,sign*(.212+i*.027),-.331-i*.049,-.056+i*.023,.058+i*.06,.68+i*.13,.10);
      fabric.rotation.z=sign*(.16+i*.053);
      fabric.rotation.y=sign*.29;
    }
    const mantle=new T.Mesh(robe,burlap);
    mantle.position.y=.69;
    figure.add(mantle,face);
    const arms=[];
    for(const sign of [-1,1]){
      const arm=new T.Group(), hand=new T.Group();
      arm.position.set(sign*.27,1.27,0);
      arm.rotation.z=sign*.14;
      const sleeve=new T.Mesh(new T.CylinderGeometry(.115,.064,.58,9,3),burlap);
      sleeve.position.y=-.283;
      sleeve.rotation.z=-sign*.07;
      arm.add(sleeve);
      hand.position.set(sign*.019,-.58,.009);
      box(hand,ceramic,0,-.018,0,.097,.13,.060);
      for(let i=0;i<5;i++){
        const finger=box(hand,ceramic,(i-2)*.022,-.115,-.009,.015,.169-Math.abs(i-2)*.019,.024);
        finger.rotation.z=sign*(i-1.7)*.163;
        finger.rotation.x=-.53+i*.09;
      }
      arm.add(hand);
      figure.add(arm);
      arms.push({arm,hand});
    }
    scene.add(figure);
    return {figure,face,jaw,socket,arms};
  }
  const {figure,face,jaw,socket,arms}=create();
  return {
    figure,
    hand:arms[1].hand,
    pose(time,attack=0,offering=0){
      const jerk=Math.sin(time*53)*attack;
      face.rotation.set(-.082-attack*.21,Math.sin(time*2.3)*.15+jerk*.19,-.14+Math.sin(time*2.4)*.093+attack*.36);
      face.position.y=1.60+Math.sin(time*3.1)*.027;
      jaw.rotation.x=-attack*.55-offering*.14;
      jaw.position.y=-.19-attack*.123;
      socket.scale.y=.039+attack*.078;
      for(const [i,{arm,hand}] of arms.entries()){
        const sign=i===0?-1:1;
        arm.rotation.set(-.10-attack*(1.32+i*.25)-i*offering*.88+jerk*.16,sign*.15,sign*(.16+attack*.28));
        hand.rotation.x=attack*.57+Math.sin(time*5+i)*.10;
      }
    },
  };
}

export function buildHaunting(scene,audio,onImpact,canAppear){
  const {figure,pose}=buildVisitor(scene);
  const rim=new T.PointLight(0xe1bb96,0,5.3,2);
  const anchor=new T.Vector3(), approach=new T.Vector3(), lateral=new T.Vector3();
  scene.add(rim);
  figure.visible=false;
  let cue=null;

  return {
    get active(){return Boolean(cue?.started);},
    queue(when,side,inside=false,aftermath='wet'){
      if(!cue) cue={when,side,inside,aftermath,started:false,reacted:false};
    },
    update(time,camera,player,forward){
      if(!cue || time<cue.when) return 0;
      const age=time-cue.when;
      if(age>.91){
        cue=null;
        rim.intensity=0;
        figure.visible=false;
        return 0;
      }
      if(!cue.started){
        anchor.set(player.x,player.y,player.z);
        approach.set(forward.x,0,forward.z).normalize();
        const width=camera.getFilmWidth()/(camera.getFocalLength()*2);
        let clear=false;
        for(const [reach,side] of [[cue.inside?1.82:2.52,cue.side],[1.42,-cue.side],[1.07,0]]){
          lateral.set(-approach.z,0,approach.x).multiplyScalar(side*width*reach*.68);
          cue.reach=reach;
          const x=anchor.x+approach.x*reach+lateral.x,z=anchor.z+approach.z*reach+lateral.z;
          if(canAppear(x,z,anchor.y) && canAppear((anchor.x+x)*.5,(anchor.z+z)*.5,anchor.y)){
            clear=true;
            break;
          }
        }
        if(!clear && (cue.tries??0)<5){
          cue.tries=(cue.tries??0)+1;
          cue.when=time+.24;
          return 0;
        }
        cue.started=true;
        audio.event('apparition',{x:anchor.x+approach.x+lateral.x*.74,y:camera.position.y,z:anchor.z+approach.z+lateral.z*.74});
        figure.visible=true;
      }
      const lunge=T.MathUtils.smoothstep(age,.036,.24);
      const dist=cue.reach-lunge*(cue.reach-1.13);
      const retreat=T.MathUtils.smoothstep(age,.66,.91);
      figure.position.set(player.x,player.y,player.z).addScaledVector(approach,dist+retreat*.62)
        .addScaledVector(lateral,1-lunge*.76+retreat*.66);
      figure.position.y+=.09*Math.sin(age*12)-.06+T.MathUtils.clamp(forward.y,-.42,.42)*dist;
      figure.rotation.set(.06+lunge*.18,Math.atan2(camera.position.x-figure.position.x,camera.position.z-figure.position.z),cue.side*(.25-lunge*.31));
      figure.scale.set(.95,1.03+.13*lunge,.95);
      pose(time,.29+lunge*.71);
      rim.position.copy(camera.position).addScaledVector(lateral,.43);
      rim.intensity=(cue.inside?10:15)*(1-retreat)*(.87+.13*Math.sin(age*29));
      if(age>.69 && !cue.reacted){
        cue.reacted=true;
        onImpact(player,forward,cue.aftermath);
      }
      return Math.sin(age*26)*Math.max(0,1-age/.76);
    },
  };
}
