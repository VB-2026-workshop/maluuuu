import * as T from 'three';
import { beachCamp, beachTrackDistance, bounds, camp, campSeats, excavation, forestPathDistance, groundHeight, kitchen, seaLevel, shoreLine, shoreWaves, shortcut, spawn, stairs, trail, trailDistance } from './world-layout.mjs';
import { glowMaterial, randomSeed, solid, textureMaterial } from './world-materials.mjs';

const rnd=randomSeed(56191);
const unit=new T.BoxGeometry();
export function box(parent,material,x,y,z,w,h,d){
  const mesh=new T.Mesh(unit,material);
  mesh.position.set(x,y,z);
  mesh.scale.set(w,h,d);
  mesh.receiveShadow=true;
  parent.add(mesh);
  return mesh;
}

function terrain(scene) {
  const xs=Array.from({length:121},(_,i)=>i-60);
  const zs=Array.from({length:139},(_,i)=>i-45);
  for(let x=63;x<=253;x+=3) xs.push(-x,x);
  for(let z=48;z<160;z+=4) zs.push(-z);
  xs.push(stairs.left,stairs.right,kitchen.right);
  zs.push(stairs.near,stairs.far,kitchen.near,kitchen.far);
  xs.sort((a,b)=>a-b);
  zs.sort((a,b)=>a-b);
  const points=[], indices=[], colors=[], uv=[];
  const forest=new T.Color(0x68674a);
  const sand=new T.Color(0xb6a081);
  const wet=new T.Color(0x6f7770);
  const color=new T.Color();
  for(const z of zs) for(const x of xs){
    const y=groundHeight(x,z)-.018;
    points.push(x,y,z);
    uv.push(x/4,z/4);
    const track=Math.max(
      1-T.MathUtils.smoothstep(trailDistance(x,z),.32,1.32),
      .46*(1-T.MathUtils.smoothstep(trailDistance(x,z,shortcut),.23,.98)),
      .43*(1-T.MathUtils.smoothstep(beachTrackDistance(x,z),.35,1.2)),
    );
    const aboveWater=shoreLine(x)-z;
    const shore=1-T.MathUtils.smoothstep(aboveWater,4,20);
    const washing=1-T.MathUtils.smoothstep(aboveWater,.65,4.6);
    color.copy(forest).lerp(sand,Math.max(track*.85,shore*.91)).lerp(wet,washing*.91)
      .multiplyScalar(.92+rnd()*.14);
    colors.push(color.r,color.g,color.b);
  }
  for(let j=0;j<zs.length-1;j++) for(let i=0;i<xs.length-1;i++){
    if(excavation((xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2)) continue;
    const a=j*xs.length+i, b=a+xs.length;
    indices.push(a,b,a+1,a+1,b,b+1);
  }
  const patch=new T.BufferGeometry();
  patch.setIndex(indices);
  patch.setAttribute('position',new T.Float32BufferAttribute(points,3));
  patch.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  patch.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  patch.computeVertexNormals();
  const dust=textureMaterial('sand',0xffffff,1);
  dust.vertexColors=true;
  const mesh=new T.Mesh(patch,dust);
  mesh.receiveShadow=true;
  scene.add(mesh);
}

function surroundings(scene){
  const day={value:0};
  const sky=new T.Mesh(new T.SphereGeometry(165,32,20),new T.ShaderMaterial({
    uniforms:{day},
    side:T.BackSide, depthWrite:false,
    vertexShader:`varying vec3 ray; void main(){ ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec3 ray; uniform float day;
      void main(){
        vec3 v=normalize(ray);
        float y=max(0.,v.y);
        vec3 color=mix(vec3(.017,.021,.025),vec3(.005,.009,.014),smoothstep(0.,.88,y));
        float moon=dot(v,normalize(vec3(-.53,.39,.79)));
        color+=vec3(.022,.027,.039)*pow(max(0.,moon),34.);
        color=mix(color,vec3(1.8,2.0,2.2),smoothstep(.99946,.99958,moon));
        vec3 morning=mix(vec3(.41,.25,.17),vec3(.12,.22,.33),smoothstep(0.,.75,y));
        color=mix(color,morning,day);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder=-4;
  scene.add(sky);
  const clock={value:0};
  const coastline='70.0 '+shoreWaves.map(([height,frequency,phase])=>
    '+ '+height.toFixed(3)+'*sin(p.x*'+frequency.toFixed(3)+(phase<0?'-':'+')+Math.abs(phase).toFixed(3)+')').join(' ');
  const water=new T.Mesh(new T.PlaneGeometry(524,240),new T.ShaderMaterial({
    uniforms:{clock,day},
    vertexShader:`varying vec3 p; void main(){ vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`varying vec3 p; uniform float clock; uniform float day;
      void main(){
        float depth=p.z-(${coastline});
        float dist=distance(cameraPosition,p);
        float tides=depth*1.88+clock*1.29+sin(p.x*.22)*.62;
        float small=depth*4.54+p.x*.71+sin(p.x*.15+clock*.5)-clock*2.06;
        float ripple=sin(small)*(1.-smoothstep(.30,1.63,fwidth(small)));
        float moving=sin(tides);
        float antialias=1.-smoothstep(.17,1.55,fwidth(tides));
        float scallop=depth-.30-.22*sin(p.x*.60+clock*1.7)-.18*sin(p.x*.15-clock*1.1);
        float margin=max(.08,fwidth(scallop));
        float edge=1.-smoothstep(.16,.28+margin,abs(scallop));
        float foam=(smoothstep(.85,1.,moving)*antialias*.68+edge*.9)
          *smoothstep(-.31,.22,depth)*(1.-smoothstep(1.,10.,depth));
        float fog=smoothstep(22.,123.,dist);
        vec3 color=vec3(.017,.033,.040)+vec3(.005,.008,.008)*ripple;
        color=mix(color,vec3(.083,.112,.121),foam);
        color=mix(color,color*1.6+vec3(.029,.036,.04),day);
        color=mix(color,mix(vec3(.017,.021,.025),vec3(.41,.25,.17),day),fog);
        if(depth<-.34) discard;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  water.position.set(0,seaLevel,178);
  water.rotation.x=-Math.PI/2;
  scene.add(water);
  return { sky,clock,day };
}

function woodland(scene) {
  const trees=[];
  function addTree(x,z,coastal=false){
    const height=coastal?2.5+rnd()*4.7:3.6+rnd()*5.0;
    trees.push([x,groundHeight(x,z),z,height,.09+height*.017]);
  }
  for(let x=-40;x<53;x+=2.6) for(let z=-31;z<55;z+=2.6){
    const px=x+(rnd()-.5)*2.55, pz=z+(rnd()-.5)*2.55;
    if((Math.abs(px)<6.3&&Math.abs(pz)<9.5) || Math.hypot(px-camp.x,pz-camp.z)<7.6) continue;
    if(forestPathDistance(px,pz)<1.24 || rnd()<.18 || pz>52+.7*Math.sin(px*.17)) continue;
    addTree(px,pz);
  }
  for(let x=-155;x<=163;x+=2.85) for(let setback=7.3;setback<46;setback+=3.35){
    const px=x+(rnd()-.5)*2.27;
    const edge=shoreLine(px);
    const pz=edge-setback+(rnd()-.5)*2.75;
    const alreadyWooded=px>-40 && px<53 && pz<53.1;
    if(alreadyWooded || forestPathDistance(px,pz)<1.5 || beachTrackDistance(px,pz)<1.22 ||
      Math.hypot(px-camp.x,pz-camp.z)<8.4 || Math.hypot(px-beachCamp.x,pz-beachCamp.z)<4.35) continue;
    if(edge-pz<6.6+.93*Math.sin(px*.12) || rnd()<.18) continue;
    addTree(px,pz,true);
  }
  const twigs=new T.InstancedMesh(new T.CylinderGeometry(.42,1,1,6),textureMaterial('bark',0x6a6551),trees.length*3);
  const leaves=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),solid(0x9c9f79,{flatShading:true}),trees.length*6);
  const dummy=new T.Object3D();
  const shade=new T.Color();
  function place(mesh,i,x,y,z,w,h,d,turn,lean){
    dummy.position.set(x,y,z);
    dummy.scale.set(w,h,d);
    dummy.rotation.set(0,turn,lean);
    dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);
  }
  trees.forEach(([x,y,z,h,r],i)=>{
    const bend=.105+rnd()*.22;
    place(twigs,i*3,x-h*bend*.47,y+h*.45,z,r,h*.93,r,0,bend);
    for(let branch=0;branch<2;branch++){
      place(twigs,i*3+branch+1,x-h*bend*.68,y+h*(.66+branch*.12),z,r*.46,h*.46,r*.45,rnd()*6,.4+branch*.22);
    }
    for(let j=0;j<6;j++){
      const angle=rnd()*6.28;
      const size=.27+rnd()*.65;
      place(leaves,i*6+j,x-h*bend*.68+Math.cos(angle)*size,y+h*(.65+j*.066),z+Math.sin(angle)*size,
        size,h*(.19+rnd()*.08),size*.77,angle,.29);
      leaves.setColorAt(i*6+j,shade.setHex([0x465248,0x53614a,0x46553c,0x59614c][j%4]).multiplyScalar(.72+rnd()*.7));
    }
  });
  twigs.receiveShadow=leaves.receiveShadow=true;
  scene.add(twigs,leaves);

  const shrubs=[];
  for(let x=-140;x<=151;x+=1.8) for(let setback=3.5;setback<21;setback+=2.15){
    const px=x+(rnd()-.5)*1.64;
    const pz=shoreLine(px)-setback+(rnd()-.5)*1.85;
    if(forestPathDistance(px,pz)<.98 || beachTrackDistance(px,pz)<.81 ||
      Math.hypot(px-camp.x,pz-camp.z)<5.4 || Math.hypot(px-beachCamp.x,pz-beachCamp.z)<3.25) continue;
    if(setback<5 && rnd()<.42) continue;
    shrubs.push([px,pz,setback,.22+rnd()*.53]);
  }
  const scrub=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),solid(0xc0be9d,{flatShading:true}),shrubs.length*2);
  for(const [i,[x,z,setback,size]] of shrubs.entries()){
    const y=groundHeight(x,z);
    for(let spray=0;spray<2;spray++){
      const lobe=rnd()*.35;
      const h=size*(setback<6?.38:.66);
      place(scrub,i*2+spray,x+lobe*(spray===0?-1:1),y+h*.61,z-lobe*.71,
        size*(1.25+spray*.27),h,size*(.57+spray*.19),rnd()*6.28,.13);
      scrub.setColorAt(i*2+spray,shade.setHex([0x7c8060,0x606d51,0x858061,0x586750][i%4]).multiplyScalar(.84+rnd()*.26));
    }
  }
  scene.add(scrub);

  const blades=new T.BufferGeometry();
  const points=[];
  for(let i=0;i<8;i++){
    const a=i*2.4;
    const x=Math.cos(a),z=Math.sin(a);
    points.push(-z*.038,0,x*.038,z*.038,0,-x*.038,x*.32,.37+i%3*.13,z*.27);
  }
  blades.setAttribute('position',new T.Float32BufferAttribute(points,3));
  blades.computeVertexNormals();
  const grassMaterial=solid(0xffffff,{side:T.DoubleSide,flatShading:true});
  const wind={value:0};
  grassMaterial.onBeforeCompile=shader=>{
    shader.uniforms.wind=wind;
    shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.x += sin(wind*2.1 + instanceMatrix[3].x*0.7 + instanceMatrix[3].z*.35) * position.y * .20;');
  };
  const grass=new T.InstancedMesh(blades,grassMaterial,8900);
  for(let i=0;i<grass.count;i++){
    const x=-49+rnd()*111,z=-35+rnd()*109;
    if((Math.abs(x)<3.7 && Math.abs(z)<6.5) || (forestPathDistance(x,z)<.53 && rnd()<.90) || shoreLine(x)-z<3.8) {i--;continue;}
    const s=.32+rnd()*1.12;
    place(grass,i,x,groundHeight(x,z)-.02,z,s,s,s,rnd()*6,0);
    grass.setColorAt(i,shade.setHex([0x6d7152,0x797957,0x676c55,0x9d8b61][i%4]).multiplyScalar(.51+rnd()*.50));
  }
  scene.add(grass);
  const colliders=trees.filter(([x,,z])=>x>bounds.left-2 && x<bounds.right+2 && z<bounds.beach+2);
  return { trees:colliders,wind };
}

function undergrowth(scene,wind){
  const rng=randomSeed(314565), stems=[], creepers=[];
  for(let ix=0;ix<=88;ix++) for(let iz=0;iz<=70;iz++){
    const x=ix*.71-28+(rng()-.5)*.78;
    const z=iz*.71+9.4+(rng()-.5)*.94;
    const path=forestPathDistance(x,z);
    if(path<1.13 || Math.hypot(x-camp.x,z-camp.z)<5.7 ||
      Math.hypot(x-spawn.x,z-spawn.z)<1.85 || shoreLine(x)-z<5) continue;
    const edge=path<3.7;
    if(!edge && rng()>.30+.22*Math.sin(x*.37+z*.31)) continue;
    const height=(edge?.72:.58)+rng()*(edge?1.40:1.26);
    stems.push([x,z,height]);
    if(rng()<.43) creepers.push([x,z,height]);
  }
  const ribbons=[],ribbonColors=[],bladeIndices=[];
  const dark=new T.Color(0x253018),leaf=new T.Color(0x71834a),color=new T.Color();
  for(let blade=0;blade<13;blade++){
    const ang=blade*2.399, spread=.42+rng()*.78, rise=.46+rng()*.59;
    const first=ribbons.length/3;
    for(let seg=0;seg<=5;seg++){
      const t=seg/5, slant=t*t*spread;
      const y=rise*(Math.sin(t*2.05)*.93+t*.08);
      const width=(.017+Math.sin(t*Math.PI)*.027)*(1-t*.94);
      color.copy(dark).lerp(leaf,t*.87+.09);
      for(const sign of [-1,1]){
        ribbons.push(Math.cos(ang)*slant+Math.sin(ang)*width*sign,y,Math.sin(ang)*slant-Math.cos(ang)*width*sign);
        ribbonColors.push(color.r,color.g,color.b);
      }
      if(seg<5){
        const a=first+seg*2;
        bladeIndices.push(a,a+1,a+2,a+1,a+3,a+2);
      }
    }
  }
  const foliage=new T.BufferGeometry();
  foliage.setAttribute('position',new T.Float32BufferAttribute(ribbons,3));
  foliage.setAttribute('color',new T.Float32BufferAttribute(ribbonColors,3));
  foliage.setIndex(bladeIndices);
  foliage.computeVertexNormals();
  const material=solid(0xffffff,{side:T.DoubleSide,vertexColors:true});
  material.onBeforeCompile=shader=>{
    shader.uniforms.wind=wind;
    shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.x+=sin(wind*2.6+instanceMatrix[3].x*.8+instanceMatrix[3].z*.35)*position.y*position.y*.26;');
  };
  const longLeaves=new T.InstancedMesh(foliage,material,stems.length);
  const leafMat=solid(0xffffff,{side:T.DoubleSide,flatShading:true});
  const vineLeaves=new T.InstancedMesh(new T.SphereGeometry(1,7,4),leafMat,creepers.length*5);
  const node=new T.Object3D();
  for(const [i,[x,z,h]] of stems.entries()){
    node.position.set(x,groundHeight(x,z),z);
    node.scale.set(.74+rng()*.55,h,.74+rng()*.46);
    node.rotation.set(-.14,rng()*6.28,-.24);
    node.updateMatrix();
    longLeaves.setMatrixAt(i,node.matrix);
    longLeaves.setColorAt(i,color.setRGB(.72+rng()*.26,.76+rng()*.24,.73+rng()*.19));
  }
  for(const [i,[x,z,h]] of creepers.entries()) for(let j=0;j<5;j++){
    const ang=j*2.4+rng(),radius=.14+j*.12;
    node.position.set(x+Math.cos(ang)*radius,groundHeight(x,z)+h*(.24+j*.045),z+Math.sin(ang)*radius);
    node.scale.set(.34+rng()*.24,.13+rng()*.19,.31+rng()*.25);
    node.rotation.set(.41,ang,.38);
    node.updateMatrix();
    vineLeaves.setMatrixAt(i*5+j,node.matrix);
    vineLeaves.setColorAt(i*5+j,color.setHex([0x3d512b,0x4b6030,0x576439][j%3]));
  }
  scene.add(longLeaves,vineLeaves);
}

function coastalPowerLine(scene){
  const pole=textureMaterial('concrete',0x77776c);
  const fittings=solid(0x555349);
  const anchors=[];
  for(const [x,z] of [[21.8,47.85],[11,37.0],[-1.17,24]]){
    const y=groundHeight(x,z);
    const mast=new T.Mesh(new T.CylinderGeometry(.087,.155,6.65,9),pole);
    mast.position.set(x,y+3.32,z);
    mast.rotation.z=-.03;
    scene.add(mast);
    box(scene,fittings,x+.085,y+6.1,z,.57,.095,.084);
    box(scene,fittings,x,y+4.7,z-.15,.23,.39,.16);
    anchors.push([x+.10,y+6.14,z]);
  }
  const cableMaterial=new T.LineBasicMaterial({color:0x151917});
  for(const offset of [-.23,.23]){
    const vertices=[];
    for(let i=0;i<anchors.length-1;i++){
      const [x1,y1,z1]=anchors[i],[x2,y2,z2]=anchors[i+1];
      for(let j=0;j<=12;j++){
        const t=j/12;
        vertices.push(new T.Vector3(T.MathUtils.lerp(x1,x2,t)+offset,
          T.MathUtils.lerp(y1,y2,t)-Math.sin(t*Math.PI)*.55,T.MathUtils.lerp(z1,z2,t)));
      }
    }
    scene.add(new T.Line(new T.BufferGeometry().setFromPoints(vertices),cableMaterial));
  }
}

function tent(scene,x,z,turn,material,size){
  const roof=new T.BufferGeometry();
  const base=[[-1.65,0,-1.35],[1.65,0,-1.35],[1.65,0,1.35],[-1.65,0,1.35]];
  const top=[[0,1.64,-1.15],[0,1.64,1.12]];
  const vertices=[],uv=[];
  for(const facet of [[base[0],top[0],base[1]],[base[3],base[2],top[1]],[base[0],base[3],top[1]],[base[0],top[1],top[0]],[base[1],top[0],top[1]],[base[1],top[1],base[2]]]){
    vertices.push(...facet.flat());
    uv.push(0,1,.5,0,1,1);
  }
  roof.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  roof.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  roof.computeVertexNormals();
  const mesh=new T.Mesh(roof,material);
  mesh.scale.setScalar(size);
  mesh.rotation.y=turn;
  mesh.position.set(x,groundHeight(x,z),z);
  scene.add(mesh);
  const seams=new T.LineSegments(new T.EdgesGeometry(roof),new T.LineBasicMaterial({color:0x776347}));
  mesh.add(seams);
}

function light(scene, x,y,z, intensity, distance){
  const lantern=new T.PointLight(0xffa456,intensity,distance,2);
  lantern.position.set(x,y,z);
  scene.add(lantern);
  return lantern;
}

function camping(scene) {
  const {x,z}=camp;
  const wood=textureMaterial('wood',0x936d45);
  const fabric=textureMaterial('linen',0x8d8361);
  fabric.side=T.DoubleSide;
  const dark=solid(0x292d24);
  tent(scene,x+4.6,z+.6,-.65,fabric,1);
  tent(scene,x-3.7,z+1.2,.43,fabric,.92);
  tent(scene,x-4.5,z-3.9,1.04,fabric,.79);
  const y=groundHeight(x,z);
  const shelter=new T.BufferGeometry();
  const tarp=[-3,2.17,-3.1, 3,2.6,-3.2, 2.9,1.88,1.3, -3,2.17,-3.1, 2.9,1.88,1.3, -2.8,2.01,1.5];
  shelter.setAttribute('position',new T.Float32BufferAttribute(tarp,3));
  shelter.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,1,0,0,1,1,0,0,0],2));
  shelter.computeVertexNormals();
  const tarpMesh=new T.Mesh(shelter,solid(0x413b28,{side:T.DoubleSide,map:fabric.map}));
  tarpMesh.position.set(x,y,z);
  scene.add(tarpMesh);
  for(const [dx,dy,dz] of [[-3,2.17,-3.1],[3,2.6,-3.2],[2.9,1.88,1.3],[-2.8,2.01,1.5]]){
    box(scene,wood,x+dx,y+dy*.5,z+dz,.07,dy,.07);
  }
  for(const {angle:a,x:cx,z:cz} of campSeats){
    const group=new T.Group();
    group.position.set(cx,groundHeight(cx,cz),cz);
    group.rotation.y=-a-Math.PI*.5;
    const cloth=a===.15?solid(0x52564b):dark;
    box(group,cloth,0,.41,0,.52,.048,.46);
    box(group,cloth,0,.65,-.23,.52,.45,.047).rotation.x=-.16;
    for(const dx of [-.21,.21]) for(const dz of [-.17,.17]) box(group,wood,dx,.21,dz,.027,.43,.027);
    scene.add(group);
  }
  const stone=new T.DodecahedronGeometry(.21,0);
  for(let i=0;i<11;i++){
    const a=i*.571;
    const mesh=new T.Mesh(stone,solid(0x5d5948));
    mesh.position.set(x+Math.cos(a)*.58,y+.086,z+Math.sin(a)*.58);
    mesh.scale.set(.96,.72,1.08);
    mesh.rotation.y=a;
    scene.add(mesh);
  }
  for(let i=0;i<5;i++) box(scene,wood,x,y+.10+i*.03,z,.11,.10,.70).rotation.y=i*.81;
  const flames=[];
  for(let i=0;i<7;i++){
    const flame=new T.Mesh(new T.ConeGeometry(.11+i%2*.08,.51+i*.036,6),new T.MeshBasicMaterial({color:[0xffa24e,0xe66a27,0xffd38b][i%3],transparent:true,opacity:.81,depthWrite:false}));
    flame.position.set(x+Math.cos(i)*.22,y+.37,z+Math.sin(i)*.17);
    scene.add(flame);
    flames.push(flame);
  }
  const embers=new Float32Array(44*3);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(embers,3));
  const sparks=new T.Points(geometry,new T.PointsMaterial({color:0xff9b56,size:.037,transparent:true,opacity:.79,depthWrite:false}));
  sparks.frustumCulled=false;
  scene.add(sparks);
  const firelight=light(scene,x,y+.65,z,31,12);
  const haze=new T.Sprite(glowMaterial(0xb75a24));
  haze.position.set(x,y+.59,z);
  haze.scale.set(3.6,3.2,1);
  scene.add(haze);
  return (time,disturbed)=>{
    const pulse=disturbed?.37+Math.max(0,Math.sin(time*19))*.44:1;
    firelight.intensity=(33+Math.sin(time*12.61)*3.2+Math.sin(time*26.75)*2.0)*pulse;
    flames.forEach((flame,i)=>{
      flame.scale.set(.81+Math.sin(time*10.9+i)*.19,(.51+Math.sin(time*12.8+i*.61)*.36+.23)*pulse,1);
      flame.rotation.z=Math.sin(time*7.4+i)*.33-.11;
      flame.material.color.setHex([0xffa24e,0xe66a27,0xffd38b][i%3])
        .multiplyScalar(1.25+(i%3===2?1.32:.48)+Math.sin(time*15+i)*.13);
    });
    for(let i=0;i<embers.length;i+=3){
      const s=(time*.62+i*.093)%1;
      embers[i]=x+Math.sin(i*7.9)*(.22+s*.43)-s*.48;
      embers[i+1]=y+.29+s*2.92;
      embers[i+2]=z+Math.cos(i*8.1)*(.20+s*.27);
    }
    geometry.attributes.position.needsUpdate=true;
  };
}

function beachCamping(scene){
  const {x,z}=beachCamp;
  const fabric=textureMaterial('linen',0x626b58);
  fabric.side=T.DoubleSide;
  tent(scene,x+1.38,z-.26,-.99,fabric,.90);
  const y=groundHeight(x,z);
  const metal=solid(0x4e4e41), glass=solid(0xe4b781,{emissive:0xc58440,emissiveIntensity:1.39});
  box(scene,metal,x,y+.133,z,.32,.26,.276);
  box(scene,glass,x,y+.34,z,.139,.172,.116);
  box(scene,metal,x,y+.44,z,.175,.051,.150);
  light(scene,x,y+.46,z,14,8.7);
  const glow=new T.Sprite(glowMaterial(0xd69152));
  glow.position.set(x,y+.36,z);
  glow.scale.set(1.14,1.14,1);
  scene.add(glow);
}

function markTrail(scene) {
  const wood=textureMaterial('wood',0x67513d);
  const dead=new T.MeshBasicMaterial({color:0x685747});
  const glow=glowMaterial(0xa26631);
  const active=[];
  for(const [i,[x,z]] of trail.slice(2,-1).entries()){
    const y=groundHeight(x+.83,z);
    const height=i%2===1?.28:.62;
    const post=box(scene,wood,x+.83,y+height*.5,z,.075,height,.075);
    if(i%2===1){
      post.rotation.z=-.38;
      box(scene,dead,x+.88,y+.18,z,.07,.052,.07);
      continue;
    }
    const ember=new T.MeshBasicMaterial({color:0xb57c45});
    box(scene,ember,x+.83,y+height,z,.07,.037,.07);
    const lamp=new T.Sprite(glow.clone());
    lamp.position.set(x+.83,y+height,z);
    lamp.scale.set(.33,.33,1);
    scene.add(lamp);
    active.push({lamp,ember,x,z});
  }
  return (time,player,disturbed)=>{
    for(const [i,{lamp,ember,x,z}] of active.entries()){
      const signal=Math.sin(time*7.8+i*1.6)+Math.sin(time*15.1+i);
      const close=Math.hypot(player.x-x,player.z-z)<5;
      const out=disturbed && close || i>0 && signal<-1.16;
      lamp.material.opacity=out?.035:.53+signal*.16;
      ember.color.setHex(out?0x30251d:i===0?0xc18a55:0x9d7148);
    }
  };
}

function abandonedNet(scene){
  const x=14.6,z=46.8;
  const wood=textureMaterial('wood',0x67513d);
  for(const [dx,dz,h] of [[0,0,1.18],[-4.0,-2.35,.77]]){
    const post=box(scene,wood,x+dx,groundHeight(x+dx,z+dz)+h*.5,z+dz,.125,h,.105);
    post.rotation.z=-.19;
  }
  const strand=(u,v)=>{
    const xx=x-u*4.0;
    const zz=z-u*2.35-Math.sin(u*Math.PI)*v*.27;
    return [xx,groundHeight(xx,zz)+1.1-u*.4-Math.sin(u*Math.PI)*.41-v*.48,zz];
  };
  const points=[];
  for(let i=0;i<20;i++) for(let j=0;j<5;j++){
    if(i===7 && j>1 || i===8 && j>2 || i===15 && j===3) continue;
    points.push(...strand(i/20,j/5),...strand((i+1)/20,(j+1)/5));
    points.push(...strand(i/20,(j+1)/5),...strand((i+1)/20,j/5));
  }
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const net=new T.LineSegments(mesh,new T.LineBasicMaterial({color:0x646657,transparent:true,opacity:.77}));
  scene.add(net);
  for(const u of [.03,.31,.63,.93]){
    const [xx,yy,zz]=strand(u,0);
    box(scene,solid(0x716248),xx,yy,zz,.15,.086,.089).rotation.z=.38;
  }
  return net;
}

export function buildLandscape(scene) {
  scene.fog=new T.FogExp2(0x11191d,.043);
  const moon=new T.DirectionalLight(0x9eafc7,.79);
  moon.position.set(-19,24,-10);
  const ambient=new T.HemisphereLight(0xb7c5cb,0x493722,.34);
  scene.add(moon,ambient);
  terrain(scene);
  const { sky,clock,day }=surroundings(scene);
  const { trees,wind }=woodland(scene);
  undergrowth(scene,wind);
  coastalPowerLine(scene);
  const updateFire=camping(scene);
  beachCamping(scene);
  const updateTrail=markTrail(scene);
  const net=abandonedNet(scene);
  const nightFog=new T.Color(0x11191d), morningFog=new T.Color(0xa58b79);
  let now=0, tugAt=-Infinity;
  return {trees, tugNet(){tugAt=now;}, update(time,camera,disturbed,daybreak=0){
    now=time;
    sky.position.copy(camera.position);
    clock.value=wind.value=time;
    day.value=daybreak;
    moon.intensity=.79+.64*daybreak;
    ambient.intensity=.34+.44*daybreak;
    scene.fog.color.copy(nightFog).lerp(morningFog,daybreak);
    scene.fog.density=.043-daybreak*.010;
    const t=time-tugAt;
    net.position.y=t<1.72?Math.sin(t*10.3)*Math.max(0,1-t/1.72)*.12:0;
    updateFire(time,disturbed);
    updateTrail(time,camera.position,disturbed);
  }};
}
