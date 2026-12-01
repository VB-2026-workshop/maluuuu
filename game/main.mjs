import * as T from 'three';
import { placeHouses } from './architecture.mjs';
import { buildCoast, canWalk, groundAt } from './coast.mjs';
import { hitsHome, shoreX, trailhead } from './coast-layout.mjs';
import { makeMap } from './coast-map.mjs';
import { advanceSurvival, eelSize, finishMeal, growEel, newSurvival, takePiece } from './survival.mjs';
import { addEel, addExplorer, addMealProp, makeFire, makeSound } from './survival-visuals.mjs';

const ui=Object.fromEntries([
  'view','intro','start','sound','hud','zone','health','health-value','hunger','hunger-value','eel',
  'map','map-canvas','map-toggle','touch','actions','fire','eat','inspect','notice','inspection',
  'house-name','floors','exit-house','ending','restart','error',
].map(id=>[id,document.getElementById(id)]));
const { sin,cos,hypot,PI,atan2 }=Math;
const { clamp, smoothstep, euclideanModulo }=T.MathUtils;
const movement=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight']);
const maxFires=6;
const mealDuration=3.20;

function play() {
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.30));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.13;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const canvas=renderer.domElement;
  canvas.tabIndex=-1;
  canvas.setAttribute('aria-label','壯圍海岸第三人稱探索場景');
  ui.view.append(canvas);
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(55,1,.10,455);
  const coast=buildCoast(scene);
  const homes=placeHouses(scene);
  const player=addExplorer(scene);
  const eel=addEel(scene);
  const meal=addMealProp(scene);
  const campLight=new T.PointLight(0xff934d,0,14,2);
  scene.add(campLight);
  const sound=makeSound();
  const drawMap=makeMap(ui['map-canvas']);

  const keys=new Set();
  const touchKeys=new Map();
  const coarse=matchMedia('(pointer: coarse)');
  const introEye=new T.Vector3(-70,8.1,35);
  const introLook=new T.Vector3(-31,5.0,11.8);
  const eye=new T.Vector3();
  const focus=new T.Vector3();
  const cameraLook=introLook.clone();
  const pos=new T.Vector3(trailhead.x,groundAt(trailhead.x,trailhead.z),trailhead.z);
  const foodPoint=new T.Vector3();
  const hand=new T.Vector3();
  const grill=new T.Vector3();
  const mouth=new T.Vector3();
  const shadowAnchor=new T.Vector3();
  const fires=[];
  let vitals=newSurvival();
  let mode='intro';
  let cooking=null;
  let inspected=null;
  let mapBig=false;
  let yaw=1.04;
  let pitch=0;
  let inspectYaw=-.8;
  let inspectPitch=0;
  let time=0;
  let lastFrame=0;
  let mapAt=-1;
  let noticeUntil=0;
  let frameCount=0;
  let drag=null;
  let shownPieces=-1;
  let shownHealth=-1;
  let shownHunger=-1;
  const eelDots=Array.from({length:eelSize},()=>{
    const dot=document.createElement('i');
    dot.setAttribute('aria-hidden','true');
    ui.eel.append(dot);
    return dot;
  });
  player.body.position.copy(pos);
  player.body.rotation.y=PI-yaw;
  eel.snap(pos.x+.9,pos.z);
  camera.position.copy(introEye);

  function feedback(text,seconds=2.6) {
    if (ui.notice.textContent!==text) ui.notice.textContent=text;
    ui.notice.hidden=false;
    noticeUntil=time+seconds;
  }

  function toggleMap(value=!mapBig) {
    if (mode!=='playing' && value===true) return;
    mapBig=value;
    ui.map.classList.toggle('big',mapBig);
    ui['map-toggle'].setAttribute('aria-expanded',String(mapBig));
    mapAt=-1;
  }

  function updatePanels() {
    const playing=mode==='playing';
    const inspecting=mode==='inspect';
    ui.intro.hidden=mode!=='intro';
    ui.hud.hidden=ui.map.hidden=ui.actions.hidden=!playing;
    ui.touch.hidden=!playing || !coarse.matches;
    ui.inspection.hidden=!inspecting;
    ui.ending.hidden=mode!=='failed';
    player.body.visible=eel.group.visible=!inspecting;
    ui.notice.hidden=true;
    document.body.className=inspecting?'inspecting':mode;
  }

  function restart() {
    mode='playing';
    homes.exit();
    while (fires.length) fires.pop().remove();
    cooking=null;
    inspected=null;
    vitals=newSurvival();
    pitch=0;
    yaw=1.04;
    pos.set(trailhead.x,groundAt(trailhead.x,trailhead.z),trailhead.z);
    player.body.position.copy(pos);
    player.body.rotation.y=PI-yaw;
    eel.snap(pos.x+.9,pos.z);
    meal.group.visible=false;
    keys.clear();
    touchKeys.clear();
    toggleMap(false);
    updatePanels();
    canvas.focus({preventScroll:true});
  }

  function withinCamp(radius) {
    let nearest=null;
    let closest=radius;
    for (const fire of fires) {
      const distance=hypot(fire.position.x-pos.x,fire.position.z-pos.z);
      if (distance<closest) {
        closest=distance;
        nearest=fire;
      }
    }
    return nearest;
  }

  function nearbyHome() {
    return homes.buildings.find(home=>hypot(home.x-pos.x,home.z-pos.z)<9.3*home.scale+1.1);
  }

  function fireClear(x,z) {
    return canWalk(x,z) && x<shoreX(z)-3 && !hitsHome(x,z,1.0) && !coast.obstructed(x,z,.83);
  }

  function lightCamp() {
    if (mode!=='playing' || cooking) return;
    if (withinCamp(2.9)) {
      feedback('這裡已有營火，按 E 烤鰻魚。');
      return;
    }
    const heading=player.body.rotation.y;
    const place=[0,PI*.5,-PI*.5,PI].map(offset=>[
      pos.x+sin(heading+offset)*1.45,pos.z+cos(heading+offset)*1.45,
    ]).find(([x,z])=>fireClear(x,z));
    if (!place) {
      feedback('找一處離樹幹和潮線遠一點的空地。');
      return;
    }
    if (fires.length===maxFires) fires.shift().remove();
    fires.push(makeFire(scene,...place));
    sound.note(174.6);
    feedback('營火已點燃。');
    mapAt=-1;
  }

  function eat() {
    if (mode!=='playing' || cooking) return;
    const camp=withinCamp(2.7);
    if (!camp) {
      feedback('靠近營火，或按 F 在空地生火。');
      return;
    }
    const index=takePiece(vitals);
    if (index===null) {
      feedback(vitals.hunger<1?'現在還不餓。':'等鰻魚長回來。');
      return;
    }
    const from=eel.piece(index,new T.Vector3());
    const dx=camp.position.x-pos.x;
    const dz=camp.position.z-pos.z;
    const facing=hypot(dx,dz)>.06?atan2(dx,dz):player.body.rotation.y;
    cooking={camp,from,facing,elapsed:0,step:-1};
    sound.note(392);
  }

  function rotateExplorer(target,dt) {
    const delta=euclideanModulo(target-player.body.rotation.y+PI,2*PI)-PI;
    player.body.rotation.y+=delta*(1-Math.exp(-dt*13));
  }

  function cook(dt) {
    if (!cooking) return null;
    const {camp,from,facing}=cooking;
    const t=cooking.elapsed+=dt;
    if (t>=mealDuration) {
      finishMeal(vitals);
      cooking=null;
      meal.group.visible=false;
      sound.note(587.3,.47);
      feedback(vitals.pieces===0?'吃完最後一節。鰻魚正在長回來。':'吃了一節鰻魚，飢餓下降。');
      return null;
    }
    rotateExplorer(facing,dt);
    const s=sin(facing), c=cos(facing);
    hand.set(pos.x+s*.48+c*.31,pos.y+.83,pos.z+c*.48-s*.31);
    grill.copy(camp.position);
    grill.y+=.82+sin(t*8)*.055;
    grill.x-=s*.05;
    grill.z-=c*.05;
    mouth.set(pos.x+s*.20,pos.y+1.42,pos.z+c*.20);
    let progress=0;
    if (t<.58) {
      foodPoint.copy(from).lerp(hand,smoothstep(t,0,.58));
      foodPoint.y+=.18*sin((t/.58)*PI);
    } else if (t<2.13) {
      foodPoint.copy(hand).lerp(grill,smoothstep(t,.58,1.15));
      progress=smoothstep(t,1.0,2.13);
    } else {
      foodPoint.copy(grill).lerp(mouth,smoothstep(t,2.13,2.94));
      progress=1;
    }
    const step=t<.62?0:t<2.13?1:2;
    if (cooking.step!==step) {
      cooking.step=step;
      feedback(['取下一節鰻魚','在營火上烤熟','吃一口'][step],1.75);
    }
    meal.update(foodPoint,facing+sin(t*3.4)*.19,progress,t>.68 && t<2.83,1-smoothstep(t,2.88,3.19));
    return t;
  }

  function toggleHouse() {
    if (mode==='inspect') {
      homes.exit();
      inspected=null;
      mode='playing';
      updatePanels();
      canvas.focus({preventScroll:true});
      return;
    }
    if (mode!=='playing' || cooking) return;
    const found=nearbyHome();
    if (!found) return;
    toggleMap(false);
    inspected=found;
    mode='inspect';
    inspectYaw=found.angle+2.64;
    inspectPitch=0;
    keys.clear();
    touchKeys.clear();
    homes.enter(found);
    ui['house-name'].textContent=found.name;
    const buttons=Array.from({length:found.levels+1},(_,i)=>{
      const button=document.createElement('button');
      button.type='button';
      button.textContent=i===0?'全棟':i+'F';
      button.setAttribute('aria-pressed',String(i===0));
      button.onclick=()=>{
        homes.setFloor(i-1);
        buttons.forEach((item,index)=>item.setAttribute('aria-pressed',String(index===i)));
      };
      return button;
    });
    ui.floors.replaceChildren(...buttons);
    updatePanels();
    buttons[0].focus();
  }

  function allowed(x,z) {
    return canWalk(x,z) && !hitsHome(x,z,.28) && !coast.obstructed(x,z,.28)
      && !fires.some(fire=>hypot(x-fire.position.x,z-fire.position.z)<.49);
  }

  function walk(dt) {
    const pressed=(...codes)=>codes.some(code=>keys.has(code) || [...touchKeys.values()].includes(code));
    const horizontal=Number(pressed('KeyD','ArrowRight'))-Number(pressed('KeyA','ArrowLeft'));
    const vertical=Number(pressed('KeyW','ArrowUp'))-Number(pressed('KeyS','ArrowDown'));
    if (!horizontal && !vertical) return 0;
    const angle=atan2(horizontal,vertical)+yaw;
    const pace=pressed('ShiftLeft','ShiftRight')?7.9:4.65;
    const x=pos.x+sin(angle)*pace*dt;
    const z=pos.z-cos(angle)*pace*dt;
    const oldX=pos.x;
    const oldZ=pos.z;
    if (allowed(x,pos.z)) pos.x=x;
    if (allowed(pos.x,z)) pos.z=z;
    pos.y=groundAt(pos.x,pos.z);
    rotateExplorer(PI-angle,dt);
    return dt>0?hypot(pos.x-oldX,pos.z-oldZ)/dt:0;
  }

  function updateCamera(dt) {
    const blend=1-Math.exp(-dt*5.3);
    if (mode==='intro') {
      eye.copy(introEye);
      eye.z+=sin(time*.17)*.72;
      focus.copy(introLook);
    } else if (mode==='inspect') {
      homes.focus(focus);
      const distance=(camera.aspect<.8?22:17.5)*inspected.scale+1.1;
      eye.set(focus.x-sin(inspectYaw)*distance,focus.y+9.1+inspectPitch,focus.z+cos(inspectYaw)*distance);
    } else {
      const distance=cooking?4.12:5.72;
      const viewYaw=yaw+(cooking?.56:0);
      const dx=-sin(viewYaw), dz=cos(viewYaw);
      let actual=distance;
      for (let offset=1.6; offset<distance; offset+=.70) {
        const x=pos.x+dx*offset, z=pos.z+dz*offset;
        if (hitsHome(x,z,.09) || coast.obstructed(x,z,.32)) {
          actual=offset-.46;
          break;
        }
      }
      const x=pos.x+dx*actual, z=pos.z+dz*actual;
      eye.set(x,Math.max(pos.y+(cooking?2.33:2.75)+pitch,groundAt(x,z)+1.02),z);
      if (cooking) {
        const fire=cooking.camp.position;
        focus.set((pos.x+fire.x)*.5,pos.y+.89,(pos.z+fire.z)*.5);
      } else focus.set(pos.x-dx*2.1,pos.y+1.41,pos.z-dz*2.1);
    }
    camera.position.lerp(eye,blend);
    cameraLook.lerp(focus,blend);
    camera.lookAt(cameraLook);
    coast.pathView.value.copy(pos);
    if (cooking) coast.pathView.value.lerp(cooking.camp.position,.46);
    coast.clearForeground.value=mode==='playing'?1:0;
    coast.sky.position.copy(camera.position);
  }

  function updateUI() {
    if (mode!=='playing') return;
    const h=Math.ceil(vitals.health);
    const g=Math.floor(vitals.hunger);
    if (h!==shownHealth) {
      ui.health.value=h;
      ui['health-value'].value=String(h);
      shownHealth=h;
    }
    if (g!==shownHunger) {
      ui.hunger.value=g;
      ui['hunger-value'].value=String(g);
      shownHunger=g;
    }
    if (shownPieces!==vitals.pieces) {
      shownPieces=vitals.pieces;
      eelDots.forEach((dot,i)=>{dot.className=i<shownPieces?'':'missing';});
      ui.eel.setAttribute('aria-label','鰻魚剩下 '+shownPieces+' 節');
    }
    ui.notice.hidden=time>noticeUntil;
    const home=nearbyHome();
    const inland=shoreX(pos.z)-pos.x;
    const zone=home?.name ?? (inland<6?'潮線':inland<19?'沙丘':'海岸防風林');
    if (ui.zone.textContent!==zone) ui.zone.textContent=zone;
    ui.inspect.hidden=!home;
    ui.inspect.disabled=!!cooking;
    ui.fire.disabled=!!cooking;
    ui.eat.disabled=!!cooking || !withinCamp(2.7) || vitals.pieces===0 || vitals.regrow!==null || vitals.hunger<1;
    document.body.classList.toggle('starving',vitals.hunger>76);
    if (time>=mapAt) {
      drawMap(pos,player.body.rotation.y,fires,mapBig);
      mapAt=time+.12;
    }
  }

  function updateLight() {
    const fire=withinCamp(10);
    campLight.intensity=fire?26+sin(time*8.9)*2.9+sin(time*15.8)*2.1:0;
    if (fire) campLight.position.set(fire.position.x,fire.position.y+.82,fire.position.z);
    const anchor=mode==='inspect'?inspected:pos;
    shadowAnchor.set(Math.round(anchor.x),groundAt(anchor.x,anchor.z),Math.round(anchor.z));
    coast.sun.target.position.copy(shadowAnchor);
    coast.sun.position.set(shadowAnchor.x-39,shadowAnchor.y+53,shadowAnchor.z+24);
    if (frameCount%4===0) renderer.shadowMap.needsUpdate=true;
  }

  function frame(now) {
    const dt=lastFrame?Math.min(.09,(now-lastFrame)/1000):0;
    lastFrame=now;
    time+=dt;
    let speed=0;
    let mealTime=null;
    if (mode==='playing') {
      if (cooking) mealTime=cook(dt);
      else speed=walk(dt);
      advanceSurvival(vitals,dt,speed);
      if (growEel(vitals,dt)) {
        sound.note(659.25,.58);
        feedback('鰻魚長回來了。');
      }
      if (vitals.health<=0) {
        mode='failed';
        cooking=null;
        meal.group.visible=false;
        toggleMap(false);
        updatePanels();
        ui.restart.focus();
      }
    }
    player.body.position.copy(pos);
    if (mealTime!==null) player.body.position.y-=.29*sin(PI*smoothstep(mealTime,0,mealDuration));
    player.pose(time,speed,mealTime);
    eel.update(time,dt,pos,player.body.rotation.y,vitals.pieces);
    fires.forEach(fire=>fire.update(time));
    coast.wind.value=time;
    coast.sea.material.uniforms.time.value=time;
    updateCamera(dt);
    updateLight();
    updateUI();
    renderer.render(scene,camera);
    frameCount++;
  }

  function resize() {
    const w=Math.max(1,ui.view.clientWidth), h=Math.max(1,ui.view.clientHeight);
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.fov=camera.aspect<.78?66:55;
    camera.updateProjectionMatrix();
  }

  window.addEventListener('keydown',event=>{
    const code=event.code;
    if (mode==='playing' && movement.has(code)) {
      keys.add(code);
      if (!code.startsWith('Shift')) event.preventDefault();
    }
    if (event.repeat) return;
    if (code==='KeyF') lightCamp();
    if (code==='KeyE') eat();
    if (code==='KeyQ') toggleHouse();
    if (code==='KeyM') toggleMap();
    if (code==='Escape' && mode==='inspect') toggleHouse();
    else if (code==='Escape' && mapBig) toggleMap(false);
  });
  window.addEventListener('keyup',event=>keys.delete(event.code));
  window.addEventListener('blur',()=>{keys.clear();touchKeys.clear();});
  canvas.addEventListener('pointerdown',event=>{
    if ((mode!=='playing' && mode!=='inspect') || drag) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove',event=>{
    if (event.pointerId!==drag?.id) return;
    const x=(event.clientX-drag.x)*.006;
    const y=(event.clientY-drag.y)*.018;
    if (mode==='inspect') {
      inspectYaw-=x;
      inspectPitch=clamp(inspectPitch+y,-4.4,10);
    } else {
      yaw-=x;
      pitch=clamp(pitch+y,-1.28,4.3);
    }
    drag.x=event.clientX;
    drag.y=event.clientY;
  });
  canvas.addEventListener('lostpointercapture',()=>{
    drag=null;
    canvas.classList.remove('dragging');
  });
  ui.touch.querySelectorAll('[data-move]').forEach(button=>{
    button.addEventListener('pointerdown',event=>{
      button.setPointerCapture(event.pointerId);
      touchKeys.set(event.pointerId,button.dataset.move);
    });
    button.addEventListener('lostpointercapture',event=>touchKeys.delete(event.pointerId));
  });
  coarse.addEventListener('change',()=>{ui.touch.hidden=mode!=='playing' || !coarse.matches;});
  ui.sound.onclick=async ()=>{
    try {
      const on=await sound.toggle();
      ui.sound.textContent=on?'聲音開啟':'聲音關閉';
      ui.sound.setAttribute('aria-pressed',String(on));
    } catch {
      ui.sound.disabled=true;
      ui.sound.textContent='聲音無法啟動';
    }
  };
  ui.start.onclick=ui.restart.onclick=restart;
  ui.fire.onclick=lightCamp;
  ui.eat.onclick=eat;
  ui.inspect.onclick=ui['exit-house'].onclick=toggleHouse;
  ui['map-toggle'].onclick=()=>toggleMap();
  window.addEventListener('resize',resize);
  resize();
  frame(performance.now());
  renderer.setAnimationLoop(frame);
  ui.start.disabled=false;
  ui.start.textContent='走進防風林';
}

try {
  play();
} catch (error) {
  ui.error.hidden=false;
  ui.start.textContent='場景無法載入';
  console.error(error);
}
