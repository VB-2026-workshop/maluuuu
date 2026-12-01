import * as T from 'three';
import { bounds, homes, hitsHome, shoreX, trailDistance } from './coast-layout.mjs';

const { sin, cos, exp, hypot, PI } = Math;
const smooth = T.MathUtils.smoothstep;
const dusk = new T.Vector3(-.74,.13,.55).normalize();
const rock = new T.IcosahedronGeometry(1,0);

export function groundAt(x,z) {
  const inland = shoreX(z)-x;
  const rolling = .71 + .29*sin(.064*z+.043*x) + .18*cos(.12*x-.08*z);
  const duneOffset=(inland-11.5+.85*sin(.083*z))/6.75;
  const dune=2.75*exp(-duneOffset*duneOffset)*(.76+.24*cos(.10*z));
  let y = -.16 + .061*inland + .024*sin(z*.18+x*.2);
  if (inland > 0) y = T.MathUtils.lerp(y,rolling+dune,smooth(inland,2,14));
  for (const home of homes) {
    const distance = hypot(x-home.x,z-home.z);
    if (distance < 11) y = T.MathUtils.lerp(.80,y,smooth(distance,7*home.scale,11));
  }
  return y;
}

export function standard(color, options = {}) {
  return new T.MeshStandardMaterial({ color, roughness: .9, ...options });
}

export function addMesh(parent, geometry, material, x,y,z) {
  const mesh = new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const noise = `
  float noise(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.0-2.0*f);
    vec2 c=vec2(127.1,311.7);
    vec4 n=fract(sin(vec4(dot(i,c),dot(i+vec2(1,0),c),dot(i+vec2(0,1),c),dot(i+1.0,c)))*43758.5453);
    return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
  }
`;

function atmosphere(scene) {
  const sky = new T.Mesh(new T.SphereGeometry(380,48,24),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, uniforms:{ sun:{value:dusk} },
    vertexShader:`varying vec3 ray; void main(){ ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader:`
      uniform vec3 sun;
      varying vec3 ray;
      ${noise}
      void main(){
        vec3 d=normalize(ray);
        float h=max(0.0,d.y);
        float u=dot(d,sun);
        vec3 seaGlow=mix(vec3(.84,.62,.55),vec3(.99,.63,.43),pow(max(0.,u),4.));
        vec3 col=mix(seaGlow,vec3(.30,.43,.54),smoothstep(-.035,.62,h));
        vec2 uv=vec2(atan(d.z,d.x),d.y);
        float cloud = .68*noise(uv*vec2(7.,61.))+.23*noise(uv*vec2(21.,119.))+.09*noise(uv*vec2(51.,257.));
        float band=smoothstep(.49,.74,cloud)*smoothstep(.025,.09,h)*(1.-smoothstep(.24,.52,h));
        col=mix(col,mix(vec3(.53,.45,.48),vec3(.72,.40,.33),pow(max(0.,u),3.)),band*.63);
        col+=vec3(.23,.11,.045)*pow(max(0.,u),66.);
        col=mix(col,vec3(1.,.89,.67),smoothstep(.99950,.99964,u));
        gl_FragColor=vec4(col,1.);
      }`,
  }));
  sky.renderOrder=-3;
  scene.add(sky);
  const sea = new T.Mesh(new T.PlaneGeometry(710,730),new T.ShaderMaterial({
    uniforms:{time:{value:0}},
    vertexShader:`varying vec3 p; void main(){ vec4 w=modelMatrix*vec4(position,1.); p=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`
      uniform float time;
      varying vec3 p;
      ${noise}
      void main(){
        float shore=63.+2.55*sin(p.z*.040)+1.35*sin(p.z*.084-.7);
        float x=p.x-shore;
        float distanceToEye=distance(cameraPosition,p);
        float normal=noise(p.xz*vec2(1.16,.22)+vec2(time*.32,time*.1));
        float ripples=sin(3.15*x+1.75*normal+time*1.9);
        float wash=sin(x*1.04+time*1.57+noise(vec2(p.z*.052,1.0))*2.);
        float foam=smoothstep(.62,.99,wash)*(1.-smoothstep(1.,14.,x))*smoothstep(-1.1,.4,x);
        vec3 col=mix(vec3(.18,.39,.43),vec3(.66,.56,.59),smoothstep(42.,340.,distanceToEye));
        col=mix(col,vec3(.40,.57,.56),.63*(1.-smoothstep(0.,27.,x)));
        col+=(normal-.43)*.09+pow(max(0.,ripples),10.)*.044;
        col=mix(col,vec3(.82,.81,.72),foam*.78);
        gl_FragColor=vec4(col,1.);
      }`,
  }));
  sea.position.set(284,-.16,0);
  sea.rotation.x=-PI/2;
  scene.add(sea);
  return { sky, sea };
}

function terrain(scene) {
  const geometry = new T.PlaneGeometry(219,252,214,240);
  geometry.rotateX(-PI/2);
  const positions = geometry.attributes.position;
  const color = new T.Color();
  const soil = new T.Color(0x6c7651);
  const dune = new T.Color(0xbaab83);
  const track = new T.Color(0xb4a17a);
  const wet = new T.Color(0x9b8f79);
  const colors = [];
  for (let i=0; i<positions.count; i++) {
    const x = positions.getX(i)-17;
    const z = positions.getZ(i);
    const y = groundAt(x,z);
    positions.setXYZ(i,x,y,z);
    const inland = shoreX(z)-x;
    const onTrack = 1-smooth(trailDistance(x,z)+.22*sin(x*.9+z*.8),.55,1.70);
    color.copy(soil).lerp(dune,1-smooth(inland,9,29)).lerp(track,onTrack*.87)
      .lerp(wet,1-smooth(inland,1.5,5.5))
      .multiplyScalar(.89+.14*sin(x*1.27+sin(z*1.31))*cos(z*1.58)+.12*sin(x*.16-z*.12));
    colors.push(color.r,color.g,color.b);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const ground=addMesh(scene,geometry,standard(0xffffff,{vertexColors:true,flatShading:true}),0,0,0);
  ground.castShadow=false;
}

function offshore(scene) {
  const subtle = standard(0x818389,{flatShading:true,fog:false});
  const face = standard(0x747984,{flatShading:true,fog:false});
  for (const [x,y,z,w,h,d,angle,material] of [
    [269,-2.7,-104,39,12.2,14,-.32,subtle],
    [267,-2.5,-109,30,15,13,-.36,face],
    [297,-2.1,-90,17,5.3,10,-.30,subtle],
    [310,-2.7,-89,10,4,7,-.42,face],
  ]) {
    const island = addMesh(scene,rock,material,x,y,z);
    island.scale.set(w,h,d);
    island.rotation.y=angle;
    island.castShadow=island.receiveShadow=false;
  }
  const hills = standard(0x7d7d7f,{flatShading:true,fog:false});
  for (let i=0; i<16; i++) {
    const hill = addMesh(scene,rock,hills,-166-i%4*10,-3,i*25-180);
    hill.scale.set(31,11+8*(.5+.5*sin(i*1.4)),42);
    hill.castShadow=hill.receiveShadow=false;
  }
}

function woodland(scene, random) {
  const cells = new Map();
  const gridKey = (x,z) => x*1024+z;
  const trees=[];
  for (let gx=-102; gx<58; gx+=2.5) for (let gz=-101; gz<101; gz+=2.5) {
    const x=gx+(random()-.5)*2.3;
    const z=gz+(random()-.5)*2.3;
    const inland=shoreX(z)-x;
    const stand=.58+.25*sin(.125*x+.095*z)+.11*cos(.22*x-.08*z);
    const mainApproach = x < -24 && x > -77 && Math.abs(z-(29-(x+65)*.54)) < 3.2;
    if (inland<9+3*sin(z*.12) || mainApproach || trailDistance(x,z)<2.12 || hitsHome(x,z,2.3) || random()>stand) continue;
    const height=3.5+random()*2.6+Math.pow(random(),4)*4.2;
    const radius=.093+height*.016;
    trees.push({x,z,height,radius});
    const key=gridKey(Math.floor(x/3),Math.floor(z/3));
    if (!cells.has(key)) cells.set(key,[]);
    cells.get(key).push({x,z,radius});
  }
  const plant=new T.Object3D();
  const color=new T.Color();
  function place(mesh,i,x,y,z,w,h,d,angle,tilt=0) {
    plant.position.set(x,y,z);
    plant.scale.set(w,h,d);
    plant.rotation.set(0,angle,tilt);
    plant.updateMatrix();
    mesh.setMatrixAt(i,plant.matrix);
  }
  const bark=new T.InstancedMesh(new T.CylinderGeometry(.55,1,1,5),standard(0x65594b),trees.length*3);
  const crown=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),standard(0xffffff,{flatShading:true}),trees.length*5);
  const pathView={value:new T.Vector3()};
  const clearForeground={value:0};
  function keepViewClear(material) {
    material.onBeforeCompile=shader=>{
      shader.uniforms.pathView=pathView;
      shader.uniforms.clearForeground=clearForeground;
      shader.vertexShader='varying vec2 treeCenter;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ntreeCenter=(modelMatrix*instanceMatrix[3]).xz;');
      shader.fragmentShader='uniform vec3 pathView; uniform float clearForeground; varying vec2 treeCenter;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
        #include <clipping_planes_fragment>
        if (clearForeground>.5) {
          vec2 sight=pathView.xz-cameraPosition.xz;
          vec2 delta=treeCenter-cameraPosition.xz;
          float along=clamp(dot(delta,sight)/max(.01,dot(sight,sight)),0.,.83);
          float dist=length(delta-sight*along);
          float visibleFraction=smoothstep(.90,1.63,dist);
          float dither=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.55);
          if (dither>visibleFraction) discard;
        }
      `);
    };
  }
  keepViewClear(bark.material);
  keepViewClear(crown.material);
  const foliage=[0x415144,0x4a624b,0x566b51,0x3d523e,0x61705a];
  trees.forEach(({x,z,height,radius},i) => {
    const ground=groundAt(x,z);
    const lean=.08+random()*.11;
    const turn=random()*2*PI;
    place(bark,i*3,x-height*lean*.44,ground+height*.405,z,radius,height*.86,radius,0,lean);
    for (let j=0; j<2; j++) {
      place(bark,i*3+j+1,x-height*lean*.48,ground+height*(.55+j*.17),z,radius*.51,height*.43,radius*.51,turn+PI*j,.40+j*.12);
    }
    for (let j=0; j<5; j++) {
      const a=turn+j*2.4;
      const w=height*(.15+random()*.075);
      place(crown,i*5+j,x-height*lean*.77+cos(a)*w*.68,ground+height*(.61+j*.078),z+sin(a)*w*.71,
        w,height*(.17+random()*.10),w*.72,a,.20);
      crown.setColorAt(i*5+j,color.setHex(foliage[Math.floor(random()*foliage.length)]).multiplyScalar(.86+random()*.27));
    }
  });
  bark.castShadow=crown.castShadow=crown.receiveShadow=true;
  scene.add(bark,crown);

  const leaves=new T.BufferGeometry();
  const blades=[];
  for (let i=0; i<7; i++) {
    const a=i*2.4;
    const w=.10+.028*(i%3);
    const x=cos(a),z=sin(a);
    blades.push(0,0,0,x*.53-z*w,.50,z*.53+x*w,x*.94,.33,z*.94,
      0,0,0,x*.53+z*w,.50,z*.53-x*w,x*.94,.33,z*.94);
  }
  leaves.setAttribute('position',new T.Float32BufferAttribute(blades,3));
  leaves.computeVertexNormals();
  const pandanus=new T.InstancedMesh(leaves,standard(0xffffff,{side:T.DoubleSide,flatShading:true}),1120);
  const hibiscus=new T.InstancedMesh(rock,standard(0xffffff,{flatShading:true}),940);
  for (const [shrub,palette] of [[pandanus,[0x7b8253,0x546346,0x889060]],[hibiscus,[0x526643,0x59674a,0x68754d]]]) {
    for (let i=0; i<shrub.count; i++) {
      const z=(random()-.5)*199;
      const x=-101+random()*161;
      const inland=shoreX(z)-x;
      if (inland<6.4 || trailDistance(x,z)<1.49 || hitsHome(x,z,1.45)) { i--; continue; }
      const size=.25+random()*1.03+(inland<19?.2:0);
      const round=shrub===hibiscus;
      place(shrub,i,x,groundAt(x,z)+(round?size*.29:0),z,size,round?size*.60:size*1.67,size,random()*2*PI);
      shrub.setColorAt(i,color.setHex(palette[i%palette.length]).multiplyScalar(.83+random()*.27));
    }
    shrub.receiveShadow=true;
    scene.add(shrub);
  }

  const bladesGeometry=new T.BufferGeometry();
  bladesGeometry.setAttribute('position',new T.Float32BufferAttribute([
    -.062,0,0,.062,0,0,.23,.67,.02,0,0,-.07,0,0,.07,.047,.85,.08,
    -.17,0,.12,-.065,0,.135,-.19,.51,.15,
  ],3));
  bladesGeometry.computeVertexNormals();
  const wind={value:0};
  const grassMaterial=standard(0xffffff,{side:T.DoubleSide,flatShading:true});
  grassMaterial.onBeforeCompile=shader=>{
    shader.uniforms.coastWind=wind;
    shader.vertexShader='uniform float coastWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.x += sin(coastWind*2.5 + instanceMatrix[3].x*.39 + instanceMatrix[3].z*.53)*position.y*position.y*.29;');
  };
  const grass=new T.InstancedMesh(bladesGeometry,grassMaterial,20500);
  const greens=[0x7d8454,0x67704a,0x9a905d,0x526147,0x9f9c68];
  for (let i=0; i<grass.count; i++) {
    const x=-100+random()*163;
    const z=(random()-.5)*206;
    const d=shoreX(z)-x;
    if (d<4 || (trailDistance(x,z)<1.03 && random()<.985) || hitsHome(x,z,.20)) { i--; continue; }
    const size=(.31+random()*.76)*(d<19?.83:1);
    place(grass,i,x,groundAt(x,z)-.012,z,size,.40+size*.63,size,random()*2*PI);
    grass.setColorAt(i,color.setHex(greens[i%greens.length]));
  }
  grass.receiveShadow=true;
  scene.add(grass);
  return { wind, clearForeground, pathView, obstructed(x,z,radius) {
    const gx=Math.floor(x/3);
    const gz=Math.floor(z/3);
    for (let i=-1; i<=1; i++) for (let j=-1; j<=1; j++) {
      const cell=cells.get(gridKey(gx+i,gz+j));
      if (cell?.some(tree=>hypot(x-tree.x,z-tree.z)<radius+tree.radius)) return true;
    }
    return false;
  } };
}

export function buildCoast(scene) {
  let seed=679943;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  scene.fog=new T.FogExp2(0xb4a396,.0085);
  scene.add(new T.HemisphereLight(0xcbdeeb,0xb0a47e,2.15));
  const sun=new T.DirectionalLight(0xffd1a0,2.85);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:132});
  sun.shadow.bias=-.00022;
  sun.shadow.normalBias=.045;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun,sun.target);
  const { sky,sea }=atmosphere(scene);
  terrain(scene);
  offshore(scene);
  const woods=woodland(scene,random);
  return { sky,sea,sun, ...woods };
}

export function canWalk(x,z) {
  return x>bounds.west && x<bounds.east && z>bounds.north && z<bounds.south && x<shoreX(z)+1.05;
}
