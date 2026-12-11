import * as T from 'three';
import { box } from './world-coast.mjs';
import { buildVisitor } from './world-visitor.mjs';
import { glowMaterial, solid, textureMaterial } from './world-materials.mjs';

export function buildDream(){
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(60,1,.05,70);
  const clock={value:0};
  const sky=new T.Mesh(new T.SphereGeometry(44,40,24),new T.ShaderMaterial({
    side:T.BackSide,
    uniforms:{clock},
    vertexShader:`varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float clock; varying vec3 ray;
      float noise(vec2 uv){ return fract(sin(dot(uv,vec2(127.1,311.7)))*43758.54); }
      void main(){
        vec3 axis=normalize(ray);
        float theta=atan(axis.x,-axis.z);
        float y=axis.y;
        float t=clock*.57;
        float twist=sin(theta*3.0-t)*.19+sin(theta*7.0+y*6.0+t*.38)*.048;
        float waves=abs(y+twist+.09*cos(t+theta))*37.0-t*2.8;
        float dust=noise(floor(vec2(theta,y)*vec2(375.,180.))+floor(clock*8.)*.189);
        float lines=sin(waves);
        vec3 spectrum=.49+.46*cos(waves*.55+vec3(.1,2.14,4.19));
        float vein=smoothstep(-.66,.46,lines)*.64+.12;
        vec3 color=spectrum*(vein*.48+dust*.24);
        color.r+=dust*.11*max(0.,sin(waves*.8));
        color*=.74+.21*cos(theta*2.0+t*.6);
        gl_FragColor=vec4(pow(clamp(color,0.,1.),vec3(2.05))*.83,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(sky,new T.HemisphereLight(0x93a4fe,0x8c3c42,1.9));
  const light=new T.PointLight(0xffad67,18,12,2);
  light.position.set(-.68,1.31,2.86);
  scene.add(light);
  const violet=new T.PointLight(0x7c39ff,13,10,2);
  violet.position.set(1.28,1.15,1.39);
  scene.add(violet);

  const boards=textureMaterial('wood',0x584235,2.8);
  box(scene,boards,0,-.11,2.77,1.87,.10,.88);
  const visitor=buildVisitor(scene);
  visitor.figure.position.set(0,-.61,2.10);
  visitor.figure.scale.setScalar(1.2);
  const prop=new T.Group();
  prop.position.set(.007,-.14,.026);
  prop.rotation.z=.84;
  box(prop,solid(0xb99f75),0,.058,0,.027,.14,.025);
  box(prop,new T.MeshBasicMaterial({color:0xec8050}),0,.13,0,.03,.027,.027);
  visitor.hand.add(prop);

  const smokePositions=new Float32Array(48*3);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(smokePositions,3));
  const smoke=new T.Points(geometry,new T.PointsMaterial({
    color:0xe5a9eb,map:glowMaterial(0xffffff).map,size:.24,transparent:true,opacity:.53,depthWrite:false,
  }));
  smoke.frustumCulled=false;
  scene.add(smoke);

  return { scene,camera,offer:prop, update(age,acceptedAt,reducedMotion) {
    const moment=age-acceptedAt;
    const pulling=Number.isFinite(acceptedAt)?T.MathUtils.smoothstep(moment,0,.9):0;
    clock.value=reducedMotion?age*.38:age;
    camera.position.set(.03*Math.sin(age),1.29,4.82-pulling*.53);
    camera.lookAt(0,1.23,2.10);
    camera.rotateZ((reducedMotion?.02:.09)*Math.sin(age*1.35)+pulling*.21);
    visitor.figure.rotation.y=.13*Math.sin(age*.8);
    visitor.pose(age,pulling*.25,.72+Math.sin(age*1.5)*.13+pulling*.57);
    scene.updateMatrixWorld(true);
    prop.getWorldPosition(smoke.position);
    smoke.position.y+=.12;
    if(pulling>.70){
      smoke.position.x-=.29*pulling;
      smoke.position.y+=.21*pulling;
    }
    for(let i=0;i<smokePositions.length;i+=3){
      const lifetime=(age*.52+i*.075)%1;
      const offset=Math.sin(age*2.7+i*.61);
      smokePositions[i]=lifetime*lifetime*.46+offset*lifetime*.23;
      smokePositions[i+1]=lifetime*1.08;
      smokePositions[i+2]=lifetime*(.31+.54*pulling)+Math.cos(age*2+i)*lifetime*.31;
    }
    geometry.attributes.position.needsUpdate=true;
  }};
}
