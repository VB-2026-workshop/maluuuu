import * as T from 'three';
import { addRoundEyesBody,addRoundEyesHair } from './world-roundeyes-silhouette.mjs';

export const roundEyesGhost={
  id:'round-eyes',name:'圓眼裂嘴女鬼',shape:[1,1,1],galleryTarget:1.62,galleryDistance:1.56,
  encounterAnchor:[0,1.54,.19],
};

// Each row gives the height, silhouette width, front depth, and back depth.
const bands=[
  [-.312,.001,.020,.032],[-.300,.074,.109,-.047],[-.272,.126,.154,-.090],
  [-.225,.168,.180,-.126],[-.157,.198,.185,-.149],[-.090,.219,.183,-.167],
  [-.005,.230,.182,-.172],[.090,.229,.191,-.179],[.170,.222,.199,-.181],
  [.232,.205,.183,-.173],[.276,.169,.153,-.155],[.311,.106,.102,-.116],
  [.331,.001,-.004,-.007],
];
const eyes=[{x:-.112,y:.040,scale:1},{x:.114,y:.030,scale:1.037}];
const mouthWidth=.210;
const gaussian=(value,spread)=>Math.exp(-((value/spread)**2));

function profile(y){
  const next=bands.findIndex(row=>row[0]>y);
  const i=next<0?bands.length-2:Math.max(0,next-1);
  const a=bands[i],b=bands[i+1],before=bands[Math.max(0,i-1)],after=bands[Math.min(bands.length-1,i+2)];
  const span=b[0]-a[0],t=T.MathUtils.clamp((y-a[0])/span,0,1),t2=t*t,t3=t2*t;
  return [1,2,3].map(k=>{
    const m0=(b[k]-before[k])/(b[0]-before[0])*span;
    const m1=(after[k]-a[k])/(after[0]-a[0])*span;
    return (2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b[k]+(t3-t2)*m1;
  });
}

function smile(x){
  const u=T.MathUtils.clamp(x/mouthWidth,-1,1);
  return -.231+.128*Math.abs(u)**1.78-.004*u+.004*Math.sin(u*3.6);
}

function faceDepth(x,y,cosine,front,back){
  const mid=.012+Math.max(0,-y)*.043;
  if(cosine<=0) return mid+(back-mid)*(-cosine)**.82;
  let relief=0;
  for(const eye of eyes){
    relief-=.028*gaussian(x-eye.x,.061)*gaussian(y-eye.y,.066);
    relief+=.009*gaussian(x-eye.x,.067)*gaussian(y-eye.y-.073,.031);
  }
  relief+=.024*gaussian(x,.027)*gaussian(y+.035,.102);
  relief+=.025*gaussian(x,.036)*gaussian(y+.105,.044);
  relief+=.012*gaussian(Math.abs(x)-.029,.016)*gaussian(y+.115,.027);
  relief-=.012*gaussian(Math.abs(x)-.017,.009)*gaussian(y+.126,.012);
  relief+=.022*gaussian(Math.abs(x)-.145,.043)*gaussian(y+.073,.038);
  relief+=.008*gaussian(y-smile(x)+.019,.015)*gaussian(x,.169);
  relief-=.006*gaussian(y-smile(x),.010)*gaussian(x,.18);
  return mid+(front-mid)*cosine**.70+relief*cosine;
}

function skinZ(x,y){
  const [width,front,back]=profile(y);
  const normalized=T.MathUtils.clamp(x/Math.max(.001,width),-1,1);
  return faceDepth(x,y,Math.sqrt(1-normalized*normalized),front,back);
}

function sheet(rows,columns,vertex){
  const position=[],color=[],triangles=[];
  for(let row=0;row<=rows;row++) for(let col=0;col<=columns;col++){
    const sample=vertex(row/rows,col/columns);
    position.push(sample.x,sample.y,sample.z);
    color.push(sample.color.r,sample.color.g,sample.color.b);
    if(row && col){
      const d=position.length/3-1,c=d-1,b=d-columns-1,a=b-1;
      triangles.push(a,b,c,b,d,c);
    }
  }
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(position,3));
  mesh.setAttribute('color',new T.Float32BufferAttribute(color,3));
  mesh.setIndex(triangles);
  mesh.computeVertexNormals();
  const normals=mesh.attributes.normal;
  for(let i=0;i<normals.count;i++){
    if(normals.getX(i)===0 && normals.getY(i)===0 && normals.getZ(i)===0) normals.setXYZ(i,0,0,1);
  }
  return mesh;
}

const colorMaterial=(roughness,side=T.FrontSide)=>new T.MeshStandardMaterial({
  vertexColors:true,roughness,side,
});
const makeColor=hex=>new T.Color(hex);
const skin=makeColor(0xcb9e8d),eyeShadow=makeColor(0x483133),blush=makeColor(0xa2645e),darker=makeColor(0x7b5453);

function headShell(head){
  const color=new T.Color();
  const geometry=sheet(80,112,(v,u)=>{
    const y=T.MathUtils.lerp(bands[0][0],bands.at(-1)[0],v);
    const [width,front,back]=profile(y);
    const angle=(u-.5)*2*Math.PI,x=Math.sin(angle)*width,cosine=Math.cos(angle);
    const wear=Math.sin(x*187+y*107+cosine*14)*Math.sin(y*176-cosine*29)*.00068;
    const z=faceDepth(x,y,cosine,front,back)+wear;
    color.copy(skin).multiplyScalar(.95+.078*v+.022*Math.sin(x*39+y*14)*Math.sin(y*22));
    if(cosine>0){
      for(const eye of eyes){
        const around=gaussian(x-eye.x,.078)*gaussian(y-eye.y+.013,.073);
        color.lerp(eyeShadow,around*.83);
      }
      color.lerp(blush,gaussian(Math.abs(x)-.153,.081)*gaussian(y+.106,.064)*.49);
      color.lerp(darker,gaussian(y-smile(x),.026)*gaussian(Math.abs(x)-.152,.069)*.34);
      color.lerp(blush,gaussian(x,.048)*gaussian(y+.120,.044)*.21);
    }else color.multiplyScalar(.82);
    color.multiplyScalar(1+wear*28);
    return {x,y,z,color};
  });
  const mesh=new T.Mesh(geometry,colorMaterial(.69));
  mesh.name='拉長的臉與眼窩';
  head.add(mesh);
}

function sculptSmile(head){
  const seam=makeColor(0x130f14),edge=makeColor(0x814d4c),lip=makeColor(0xa8736d);
  const color=new T.Color();
  const mesh=new T.Mesh(sheet(13,96,(v,u)=>{
    const x=(u*2-1)*mouthWidth;
    const fade=Math.max(0,1-Math.abs(2*u-1)**2.05)**.49;
    const width=(v<.5?.036:.024)*fade+.001;
    const y=smile(x)+(v-.5)*2*width;
    const d=Math.abs(v-.5)*2;
    const center=1-T.MathUtils.smoothstep(d,.13,.37);
    color.copy(lip).lerp(edge,gaussian(d-.44,.23)*.67).lerp(seam,center);
    color.lerp(skin,1-fade*(1-T.MathUtils.smoothstep(d,.56,1)));
    const z=skinZ(x,y)+.0015+gaussian(d-.49,.24)*.0014*fade;
    return {x,y,z,color};
  }),colorMaterial(.66,T.DoubleSide));
  mesh.name='從兩頰揚起的嘴與唇線';
  head.add(mesh);
}

function nostrils(head){
  const dark=makeColor(0x271920),rim=makeColor(0x805052),color=new T.Color();
  for(const sign of [-1,1]){
    const patch=new T.Mesh(sheet(9,34,(v,u)=>{
      const angle=u*Math.PI*2,skew=sign*.31;
      const dx=Math.cos(angle)*.0102*v,dy=Math.sin(angle)*.0164*v;
      const x=sign*.017+dx+dy*skew,y=-.125+dy;
      color.copy(dark).lerp(rim,T.MathUtils.smoothstep(v,.48,.87)).lerp(skin,T.MathUtils.smoothstep(v,.79,1));
      return {x,y,z:skinZ(x,y)+.0013,color};
    }),colorMaterial(.80,T.DoubleSide));
    patch.name='鼻孔與鼻翼';
    head.add(patch);
  }
}

function makeEye(head,{x,y,scale},index){
  const socketInner=makeColor(0x2f2325),socketFold=makeColor(0x624045),color=new T.Color();
  const socketEdge=makeColor(0x795354);
  const socket=new T.Mesh(sheet(12,72,(v,u)=>{
    const angle=u*2*Math.PI;
    const r=T.MathUtils.lerp(.049,.071,v)*scale;
    const xx=x+Math.cos(angle)*r,yy=y+Math.sin(angle)*r*(1.01+.07*v);
    const atSkin=skinZ(xx,yy);
    const zz=T.MathUtils.lerp(.190,atSkin+.0008,T.MathUtils.smoothstep(v,0,1))+Math.sin(v*Math.PI)*.010;
    color.copy(socketInner).lerp(socketFold,T.MathUtils.smoothstep(v,.15,.52)).lerp(socketEdge,T.MathUtils.smoothstep(v,.52,1));
    return {x:xx,y:yy,z:zz,color};
  }),colorMaterial(.88,T.DoubleSide));
  socket.name='深色圓眼眶';
  head.add(socket);

  const ballZ=.173,rx=.052*scale,ry=.053*scale,rz=.056*scale;
  const eyeball=new T.Mesh(new T.SphereGeometry(1,36,26),new T.MeshStandardMaterial({color:0xafb2a8,roughness:.31}));
  eyeball.name='突出的灰白眼球';
  eyeball.scale.set(rx,ry,rz);
  eyeball.position.set(x,y,ballZ);
  head.add(eyeball);

  const irisX=index===0?.004:-.003,irisY=.0012;
  const pupil=makeColor(0x111517),iris=makeColor(0x555a51),fiber=makeColor(0x777b6b),limb=makeColor(0x303531);
  const radius=.034*scale;
  const globe=(dx,dy)=>ballZ+rz*Math.sqrt(Math.max(0,1-(dx/rx)**2-(dy/ry)**2));
  const detail=new T.Mesh(sheet(18,96,(v,u)=>{
    const angle=u*Math.PI*2;
    const dx=irisX+Math.cos(angle)*v*radius,dy=irisY+Math.sin(angle)*v*radius;
    const streak=(Math.sin(angle*67+Math.sin(angle*11)*2.7)+Math.cos(angle*41))* .15+.42;
    color.copy(iris).lerp(fiber,streak+Math.sin(v*53)*.09)
      .lerp(limb,T.MathUtils.smoothstep(v,.88,1))
      .lerp(pupil,1-T.MathUtils.smoothstep(v,.62,.70));
    return {x:x+dx,y:y+dy,z:globe(dx,dy)+.0008,color};
  }),colorMaterial(.30,T.DoubleSide));
  detail.name='虹膜纖維與黑色瞳孔';
  head.add(detail);

  for(const [dx,dy,w,h,shade] of [[-.011,.016,.0034,.0021,0xa9b1aa],[-.005,.019,.0019,.0013,0x777f74]]){
    const glint=new T.Mesh(new T.CircleGeometry(1,16),new T.MeshBasicMaterial({color:shade}));
    glint.position.set(x+dx,y+dy,globe(dx,dy)+.0012);
    glint.scale.set(w,h,1);
    glint.rotation.z=.36;
    head.add(glint);
  }
}

export function buildRoundEyesGhost(scene){
  const figure=new T.Group();
  figure.name=roundEyesGhost.name;
  const head=new T.Group();
  head.name='頭部';
  head.position.set(0,1.61,.028);
  addRoundEyesBody(figure);
  figure.add(head);
  headShell(head);
  sculptSmile(head);
  nostrils(head);
  eyes.forEach((eye,index)=>makeEye(head,eye,index));
  addRoundEyesHair(head,skinZ);
  scene.add(figure);

  return {figure,pose(time,impact=0){
    head.position.y=1.61+Math.sin(time*2.1)*.010-impact*.025;
    head.rotation.set(-.045+impact*.10,.02+Math.sin(time*1.77)*.042,-.037-impact*.052);
  }};
}
