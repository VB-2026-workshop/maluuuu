import * as T from 'three';
import { box } from './world-coast.mjs';
import { solid,textureMaterial } from './world-materials.mjs';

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

let sharedMask;

export function buildVisitor(scene,{cloth=0x5e5849,maskColor=0xb9b09c}={}){
  const ceramic=textureMaterial('ceramic',maskColor,2);
  ceramic.side=T.DoubleSide;
  ceramic.bumpMap=ceramic.map;
  ceramic.bumpScale=.045;
  const burlap=textureMaterial('linen',cloth,4);
  const mask=sharedMask??=faceGeometry();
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
    face.name='面具';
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
    mantle.name='長袍';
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
    return {figure,face,head,jaw,socket,mantle,veil,arms};
  }
  const {figure,face,head,jaw,socket,mantle,veil,arms}=create();
  return {
    figure,
    parts:{face,head,jaw,mantle,veil,arms,ceramic,burlap},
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
