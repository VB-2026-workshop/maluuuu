import * as T from 'three';
import { solid, textureMaterial } from './world-materials.mjs';

const sphere=new T.SphereGeometry(1,24,16);
const v=(x,y,z)=>new T.Vector3(x,y,z);

export function buildTerraceStatue(scene,{right,near,far}){
  const figure=new T.Group();
  figure.name='玻璃前的人形雕像';
  figure.position.set(right-.29,0,(near+far)/2+.49);
  figure.rotation.y=-.22;
  figure.scale.setScalar(.97);
  scene.add(figure);

  const stone=textureMaterial('ceramic',0xa8a18c);
  stone.roughness=.71;
  stone.bumpMap=stone.map;
  stone.bumpScale=.009;
  const eyes=solid(0x736b5a),crease=solid(0x605849),hair=solid(0x605b4e);
  const base=new T.Mesh(new T.BoxGeometry(.49,.15,.38),solid(0x514e43));
  base.position.y=.075;
  figure.add(base);

  function ellipsoid(parent,material,point,size){
    const mesh=new T.Mesh(sphere,material);
    mesh.position.set(...point);
    mesh.scale.set(...size);
    parent.add(mesh);
    return mesh;
  }
  function limb(material,start,end,bottom,top){
    const direction=end.clone().sub(start);
    const mesh=new T.Mesh(new T.CylinderGeometry(top,bottom,direction.length(),16),material);
    mesh.position.copy(start).lerp(end,.5);
    mesh.quaternion.setFromUnitVectors(v(0,1,0),direction.normalize());
    figure.add(mesh);
  }
  function contour(parent,material,points,radius){
    const line=new T.CatmullRomCurve3(points.map(point=>v(...point)));
    parent.add(new T.Mesh(new T.TubeGeometry(line,14,radius,6),material));
  }

  const dress=new T.LatheGeometry([
    [.17,.25],[.179,.35],[.146,.58],[.127,.82],[.169,1.01],[.158,1.17],
    [.13,1.28],[.159,1.39],[.185,1.46],[.151,1.51],[.055,1.53],
  ].map(point=>new T.Vector2(...point)),48);
  const surface=dress.attributes.position;
  for(let i=0;i<surface.count;i++){
    const x=surface.getX(i),y=surface.getY(i),z=surface.getZ(i),angle=Math.atan2(x,z);
    const fold=(.008*Math.sin(angle*9+y*7)+.004*Math.sin(angle*17-y*11));
    surface.setXYZ(i,x+Math.sin(angle)*fold,y,z*.66+Math.cos(angle)*fold);
  }
  dress.computeVertexNormals();
  figure.add(new T.Mesh(dress,stone));
  for(const side of [-1,1]) ellipsoid(figure,stone,[side*.075,.21,.029],[.058,.063,.108]);
  limb(stone,v(.146,1.448,.011),v(.188,1.215,.014),.052,.072);
  limb(stone,v(.188,1.24,.014),v(.122,1.082,.105),.046,.025);
  limb(stone,v(-.141,1.443,-.002),v(-.191,1.212,.002),.049,.068);
  limb(stone,v(-.187,1.235,.003),v(-.108,1.099,.122),.044,.025);
  for(const side of [-1,1]){
    ellipsoid(figure,stone,[side*.086,1.087,.113],[.060,.029,.026]).rotation.z=side*.28;
    for(let i=0;i<4;i++) ellipsoid(figure,stone,[side*(.043+i*.009),1.094-i*.011,.137],[.030,.005,.008]);
  }
  limb(stone,v(0,1.475,0),v(0,1.619,0),.06,.047);

  const head=new T.Group();
  head.position.set(0,1.695,.006);
  head.rotation.set(.035,.12,-.056);
  figure.add(head);
  ellipsoid(head,stone,[0,.015,0],[.087,.126,.085]);
  ellipsoid(head,stone,[0,-.064,.026],[.063,.052,.060]);
  for(const side of [-1,1]){
    ellipsoid(head,stone,[side*.082,-.016,-.001],[.013,.028,.014]);
    ellipsoid(head,stone,[side*.043,-.024,.057],[.037,.036,.026]);
    ellipsoid(head,eyes,[side*.036,.009,.077],[.022,.009,.008]);
    contour(head,stone,[[side*.015,.009,.082],[side*.035,.018,.085],[side*.055,.008,.076]],.0055);
    contour(head,crease,[[side*.017,.027,.087],[side*.037,.031,.082],[side*.056,.024,.075]],.003);
  }
  ellipsoid(head,stone,[0,-.014,.088],[.014,.030,.015]);
  ellipsoid(head,stone,[0,-.034,.100],[.018,.012,.013]);
  ellipsoid(head,stone,[0,-.061,.077],[.031,.012,.015]);
  contour(head,crease,[[-.025,-.061,.085],[0,-.060,.093],[.026,-.062,.084]],.0028);
  ellipsoid(head,hair,[0,.049,-.032],[.09,.097,.072]);
  ellipsoid(head,hair,[.039,-.014,-.098],[.043,.047,.042]);
  for(let i=0;i<7;i++){
    const x=(i-3)*.020;
    contour(head,hair,[[x,.077,.071-Math.abs(x)*.37],[x-.010,.126,.008],[x+.011,.103,-.081],[x+.032,.006,-.1]],.009);
  }
  figure.updateMatrixWorld(true);
  const collision=new T.Box3().setFromObject(base);
  collision.max.y=1.80;
  return {figure,x:figure.position.x,z:figure.position.z,hitBox:collision};
}
