import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { buildGhost, ghostModels } from './world-ghosts.mjs';

export function showGhostGallery(world,modelId){
  const byId=id=>document.getElementById(id);
  const gallery=byId('ghost-gallery');
  const stage=byId('ghost-stage'),list=byId('ghost-models'),caption=byId('ghost-name');
  const single=byId('ghost-download'),all=byId('ghost-download-all'),status=byId('ghost-status');
  const full=byId('ghost-full'),closeup=byId('ghost-closeup');
  world.classList.add('gallery-mode');
  byId('intro').hidden=true;
  gallery.hidden=false;
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.13;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
  renderer.domElement.setAttribute('aria-hidden','true');
  stage.prepend(renderer.domElement);

  const scene=new T.Scene();
  scene.background=new T.Color(0x171b1a);
  scene.fog=new T.FogExp2(0x171b1a,.086);
  scene.add(new T.HemisphereLight(0xb9cccb,0x695441,1.49));
  const key=new T.DirectionalLight(0xffd7a9,3.04);
  key.position.set(-3.6,3.8,3.2);
  const back=new T.DirectionalLight(0xb9d8d4,2.2);
  back.position.set(2.8,2.1,-2.5);
  scene.add(key,back);
  const base=new T.Mesh(new T.CylinderGeometry(1.16,1.21,.10,64),new T.MeshStandardMaterial({color:0x343936,roughness:.86}));
  base.position.y=-.098;
  scene.add(base);
  const camera=new T.PerspectiveCamera(31,1,.05,30);
  const models=new Map();
  const initialIndex=ghostModels.findIndex(model=>model.id===modelId);
  let selected,yaw=initialIndex<0?.25:0,elevation=initialIndex<0?.11:0,drag=null,detail=initialIndex>=0;
  all.textContent=`下載全部 ${ghostModels.length} 款 GLB`;

  function getModel(id){
    if(!models.has(id)){
      const model=buildGhost(scene,id);
      model.pose(.4,.14);
      model.figure.visible=false;
      models.set(id,model.figure);
    }
    return models.get(id);
  }

  function draw(){
    const height=Math.max(1,stage.clientHeight),width=Math.max(1,stage.clientWidth);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
    const closeDistance=selected.galleryDistance??2.16*Math.max(1,(selected.headSize?.[1]??1)*.83);
    const distance=detail?closeDistance:5.35;
    const radius=distance*Math.max(1,.72/camera.aspect);
    const target=detail?(selected.galleryTarget??1.60*selected.shape[1]):1.05;
    camera.position.set(Math.sin(yaw)*radius,target+Math.sin(elevation)*radius,Math.cos(yaw)*radius);
    camera.lookAt(0,target,0);
    renderer.setSize(width,height,false);
    renderer.render(scene,camera);
  }

  function select(model,button){
    if(selected) getModel(selected.id).visible=false;
    selected=model;
    getModel(model.id).visible=true;
    for(const choice of list.children) choice.setAttribute('aria-pressed',String(choice===button));
    caption.textContent=model.name;
    status.textContent='';
    draw();
  }
  for(const model of ghostModels){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=model.name;
    button.setAttribute('aria-pressed','false');
    button.onclick=()=>select(model,button);
    list.append(button);
  }
  const openingIndex=Math.max(0,initialIndex);
  select(ghostModels[openingIndex],list.children[openingIndex]);
  full.setAttribute('aria-pressed',String(!detail));
  closeup.setAttribute('aria-pressed',String(detail));
  new ResizeObserver(draw).observe(stage);
  function frameModel(close){
    detail=close;
    full.setAttribute('aria-pressed',String(!detail));
    closeup.setAttribute('aria-pressed',String(detail));
    draw();
  }
  full.onclick=()=>frameModel(false);
  closeup.onclick=()=>frameModel(true);
  stage.addEventListener('pointerdown',event=>{
    if(event.button!==0) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    stage.setPointerCapture(drag.id);
  });
  stage.addEventListener('pointermove',event=>{
    if(event.pointerId!==drag?.id) return;
    yaw-=(event.clientX-drag.x)*.012;
    elevation=T.MathUtils.clamp(elevation+(event.clientY-drag.y)*.009,-.30,.62);
    drag.x=event.clientX;
    drag.y=event.clientY;
    draw();
  });
  stage.addEventListener('lostpointercapture',()=>{drag=null;});
  stage.addEventListener('keydown',event=>{
    const angles={ArrowLeft:[.16,0],ArrowRight:[-.16,0],ArrowUp:[0,.10],ArrowDown:[0,-.10]}[event.key];
    if(!angles) return;
    event.preventDefault();
    yaw+=angles[0];
    elevation=T.MathUtils.clamp(elevation+angles[1],-.30,.62);
    draw();
  });

  async function exportModels(pack){
    single.disabled=all.disabled=true;
    status.textContent='正在匯出 GLB…';
    try{
      const root=new T.Group();
      root.name=pack?'第五盞燈｜鬼魂模型':selected.name;
      const entries=pack?ghostModels:[selected];
      for(const [i,{id}] of entries.entries()){
        const figure=getModel(id).clone(true);
        figure.visible=true;
        if(pack) figure.position.set((i%5-2)*2.55,0,Math.floor(i/5)*2.9);
        root.add(figure);
      }
      const buffer=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true,maxTextureSize:512});
      const url=URL.createObjectURL(new Blob([buffer],{type:'model/gltf-binary'}));
      const link=document.createElement('a');
      link.href=url;
      link.download=`${pack?'the-fifth-lamp-ghost-collection':entries[0].id}.glb`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      status.textContent='GLB 已匯出。';
    }catch(error){
      status.textContent='匯出失敗，請再試一次。';
      console.error(error);
    }finally{
      single.disabled=all.disabled=false;
    }
  }
  single.onclick=()=>void exportModels(false);
  all.onclick=()=>void exportModels(true);
}
