import * as T from 'three';
import { buildCampParty } from './world-camp.mjs';
import { createSceneCues } from './world-cues.mjs';
import { buildLandscape } from './world-coast.mjs';
import { buildDream } from './world-dream.mjs';
import { buildHaunting,buildHouse } from './world-house.mjs';
import { areaAt,beachCamp,bounds,camp,door,groundFloor,groundHeight,nextSurface,shoreLine,spawn } from './world-layout.mjs';
import { buildPanicReaction } from './world-panic.mjs';
import { buildOutdoorClues } from './world-outdoors.mjs';
import { createWorldRenderer } from './world-render.mjs';
import { worldAudio } from './world-sound.mjs';
import { buildStory } from './world-story.mjs';
import { siteMap } from './show-map.mjs';

const ui=Object.fromEntries([
  'world','intro','start','playing','area','hint','sound','quality','map-button','map-panel','map-view','close-map',
  'notice','touch','torch','action','verb','error','dream','dream-line','immersive','exit-immersive',
].map(id=>[id,document.getElementById(id)]));
const keys=new Set();
const pointerKeys=new Map();
const touch=matchMedia('(pointer: coarse)');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const areaNames=['海邊營地','海岸防風林','度假屋外','一樓入口','右側半地下廚房','二樓','三樓','四樓'];
const clamp=T.MathUtils.clamp;

function beginWorld(){
  const pipeline=createWorldRenderer();
  const render=pipeline.renderer;
  render.domElement.setAttribute('aria-label','壯圍海岸、營地與錯層度假屋的 3D 場景');
  ui.world.prepend(render.domElement);
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(undefined,1,.047,185);
  camera.filmGauge=36;
  scene.add(camera);
  const landscape=buildLandscape(scene);
  const house=buildHouse(scene);
  const media=JSON.parse(document.getElementById('show-media').textContent);
  const audio=worldAudio(camp,media.voices);
  const party=buildCampParty(scene);
  const panic=buildPanicReaction(scene,audio);
  const haunting=buildHaunting(scene,audio,(position,forward,kind)=>{
    panic.react(position,forward,kind);
    notify(kind==='soil'?'你往後縮了一下，腳邊傳來一聲悶響。':'你屏住氣，才發現褲管已經濕了。',4.9);
  },(x,z,y)=>!house.blocks(x,z,y) && (z<9 ||
    !landscape.trees.some(([tx,,tz,,r])=>(tx-x)**2+(tz-z)**2<(r+.26)**2)));
  let nightmare;
  const plot=siteMap(ui['map-view'],media.contours,{branched:true});
  const flashlight=new T.SpotLight(0xffdbad,0,25,.38,.67,1.85);
  const aim=new T.Object3D();
  camera.add(aim,flashlight);
  aim.position.set(.10,-.22,-7);
  flashlight.position.set(.17,-.15,.02);
  flashlight.target=aim;

  const player={x:spawn.x,z:spawn.z,y:groundHeight(spawn.x,spawn.z),surface:groundFloor};
  const direction=new T.Vector3();
  let yaw=-.53;
  let pitch=-.135;
  let drag=null;
  let start=false;
  let coarse=false;
  let torch=false;
  let soundChosen=false;
  let noticeUntil=0;
  let seconds=0;
  let last=0;
  let steps=0;
  let walkTime=0;
  let area=-1;
  let branch=false;
  let grove=false;
  let cellar=false;
  let selected=null;
  let drinks=0;
  let courage=false;
  let knowsGuest=false;
  const guestTrail=[];
  let dreamAt=Infinity;
  let acceptedAt=Infinity;
  let dreaming=false;
  let disturbedUntil=0;
  let upstairsScare=false;
  let immersive=false;
  const cues=createSceneCues(audio,notify);
  const story=buildStory(scene,party,audio,notify,cues);
  const outdoorClues=buildOutdoorClues(scene,landscape,audio,notify,cues);

  const interactors=[
    {
      ...party.food,reach:1.45,focus:true,label:()=>'拿一顆烤飯糰',
      use(){
        if(!party.takeFood()){notify('盤子空了，只剩烤焦的海苔。');return;}
        audio.event('food',{...party.food,y:player.y+.83});
        notify('飯糰還熱，海苔邊烤得有點焦。');
      },
    },
    {
      ...party.drinks,reach:1.52,focus:true,label:()=>drinks?'再喝一口啤酒':'喝一口啤酒',
      use(){
        if(Number.isFinite(dreamAt)) return;
        drinks+=1;
        courage=true;
        audio.event('drink',{...party.drinks,y:player.y+.85});
        notify(['啤酒很冰。沙灘另一頭有一頂帳篷亮著燈。','第二口喝下去，火光晃了一下。','說話聲越來越遠。'][drinks-1]);
        if(drinks===3) dreamAt=seconds+1.1;
      },
    },
    ...party.people.map(person=>({
      get x(){return person.x;},get z(){return person.z;},
      reach:1.63,area:[0,1,2,3],focus:true,active:()=>person.body.visible,
      label:()=>`跟${person.name}聊天`,
      use(){
        person.speakingUntil=seconds+1.25;
        if(story.greeted(person)) return;
        notify(`${person.name}：「${person.lines[person.line]}」`,6.2);
        person.line=(person.line+1)%person.lines.length;
      },
    })),
    {
      get x(){return party.guest.x;},get z(){return party.guest.z;},get y(){return party.guest.y;},
      reach:1.70,focus:true,
      label:()=>party.guest.joined?'跟家寧說話':courage?'邀隔壁營客一起探險':knowsGuest?'跟家寧打招呼':'跟隔壁營客打招呼',
      use(){
        const guest=party.guest;
        guest.speakingUntil=seconds+1.5;
        knowsGuest=true;
        if(guest.joined){notify(story.guestLine(),7.1);return;}
        if(!courage){
          notify('家寧：「你好，我在等潮退下去。你們等一下要進林子嗎？」你一時不知道怎麼開口。',7.4);
          return;
        }
        party.recruitGuest();
        notify('家寧拿起手電筒。「我也看到林子裡有人拿燈。我跟你一起，至少路上有人可以說話。」',8.1);
      },
    },
    {
      x:26.65,z:53.14,reach:2.3, label:()=>'查看濕椅子',
      use(){notify('只有這張椅子是濕的。椅腳沾著一點磁磚灰。');},
    },
    {
      x:20,z:47,reach:1.5,label:()=>'停下來聽',
      use(){
        const position={x:16,y:groundHeight(16,45)+1,z:45};
        cues.play([
          {at:0,text:'左邊的漁網突然繃緊。停一下，有東西在拖它。',hold:2.9},
          {at:2.65,sound:'branch',position},
          {at:3.3,text:'聲音往舊漁網那條路去了。右邊的木樁還亮著。',hold:5.6},
        ],{valid:()=>area<=1 && player.z>43,duration:4.4});
      },
    },
    {
      ...door,reach:1.88,area:[2,3],label:()=>house.isOpen()?'帶上門':story.mayEnter()?'用銅牌打開大門':'查看門鎖',
      use(){
        if(!story.mayEnter()){
          notify('門鎖上有一個方形銅牌的凹槽。回林徑匯合處找找阿魁。',6.3);
          return;
        }
        const opened=house.toggleDoor();
        audio.event('door',{x:door.x,y:.86,z:door.z});
        if(opened) notify('右側樓梯往下半層。');
      },
    },
    {
      x:2.60,z:3.1,reach:1.37,area:4,label:()=>'碰一下廚房窗燈',
      use(){
        const on=house.toggleLight();
        if(on){
          notify('燈亮了。你看見窗上的倒影。');
        }else{
          cues.play([
            {at:0,text:'燈滅了。窗邊的玻璃起了一小塊霧，像有人對著它呼氣。',hold:3.4},
            {at:3.05,sound:'breath',position:{x:2.10,y:-.13,z:4.65}},
          ],{valid:()=>area===4,duration:4.3});
        }
      },
    },
    ...story.points,
    ...outdoorClues,
  ];

  function resize(){
    const w=Math.max(1,ui.world.clientWidth),h=Math.max(1,ui.world.clientHeight);
    const factor=Math.min(coarse?.55:1,(coarse?650:1270)/w,(coarse?480:960)/h);
    pipeline.resize(Math.max(1,Math.floor(w*factor)),Math.max(1,Math.floor(h*factor)));
    ui.quality.textContent=coarse?'畫質：粗粒':pipeline.hdr?'畫質：HDR':'畫質：電影';
    camera.aspect=w/h;
    camera.setFocalLength(32);
    if(nightmare){
      nightmare.camera.aspect=camera.aspect;
      nightmare.camera.updateProjectionMatrix();
    }
  }

  function notify(text,hold=3.9){
    ui.notice.hidden=false;
    ui.notice.textContent=text;
    noticeUntil=seconds+hold;
  }

  async function soundToggle(){
    soundChosen=true;
    try{
      const on=await audio.toggle();
      ui.sound.setAttribute('aria-pressed',String(on));
      ui.sound.textContent=on?'聲音開啟':'聲音關閉';
    }catch{
      ui.sound.disabled=true;
      ui.sound.textContent='聲音無法啟用';
    }
  }

  function torchToggle(){
    if(!start || dreaming) return;
    torch=!torch;
    ui.torch.setAttribute('aria-pressed',String(torch));
    flashlight.intensity=torch?60:0;
  }

  function setImmersive(active){
    immersive=active;
    ui.world.classList.toggle('immersive',active);
    ui.immersive.setAttribute('aria-pressed',String(active));
    ui['exit-immersive'].hidden=!active;
    resize();
  }

  async function toggleImmersive(){
    if(!start) return;
    if(immersive){
      if(document.fullscreenElement===ui.world){
        try{
          await document.exitFullscreen();
        }catch{
          if(!document.fullscreenElement && immersive) setImmersive(false);
        }
      }else{
        setImmersive(false);
      }
      return;
    }
    setImmersive(true);
    if(document.fullscreenEnabled && ui.world.requestFullscreen){
      try{
        await ui.world.requestFullscreen();
      }catch{
        // The compact HUD also works inside containers that prevent fullscreen.
      }
    }
  }

  function tryStep(x,z){
    if(x<bounds.left||x>bounds.right||z<bounds.near||z>Math.min(bounds.beach,shoreLine(x)+.55)) return;
    const surface=nextSurface(player.surface,x,z);
    if(!surface) return;
    const height=surface.height(x,z);
    if(Math.abs(height-player.y)>.30 || house.blocks(x,z,height) || (z>49 && party.blocks(x,z,player))) return;
    if(z>9 && landscape.trees.some(([tx,,tz,,radius])=>(tx-x)**2+(tz-z)**2<(radius+.17)**2)) return;
    Object.assign(player,{x,y:height,z,surface});
  }

  function move(dt){
    if(!start || Number.isFinite(dreamAt) || ui['map-panel'].open) return 0;
    const held=[...pointerKeys.values()];
    const pressing=(...codes)=>codes.some(code=>keys.has(code)||held.includes(code));
    const fore=Number(pressing('KeyW','ArrowUp'))-Number(pressing('KeyS','ArrowDown'));
    const side=Number(pressing('KeyD','ArrowRight'))-Number(pressing('KeyA','ArrowLeft'));
    if(!fore&&!side) return 0;
    const running=pressing('ShiftLeft','ShiftRight');
    const indoor=area>=3 || player.surface.span;
    const speed=indoor?(running?3.15:2.16):(running?4.3:2.92);
    const amount=speed*dt*(haunting.active?.47:1)/Math.hypot(fore,side);
    const dx=(Math.sin(yaw)*fore+Math.cos(yaw)*side)*amount;
    const dz=(-Math.cos(yaw)*fore+Math.sin(yaw)*side)*amount;
    const beforeX=player.x,beforeZ=player.z;
    const subdivisions=Math.max(1,Math.ceil(Math.hypot(dx,dz)/(indoor?.075:.11)));
    for(let i=0;i<subdivisions;i++){
      tryStep(player.x+dx/subdivisions,player.z);
      tryStep(player.x,player.z+dz/subdivisions);
    }
    return Math.hypot(player.x-beforeX,player.z-beforeZ);
  }

  function checkArea(){
    const next=areaAt(player.x,player.z,player.surface);
    if(area!==next){
      area=next;
      ui.area.textContent=areaNames[area];
    }
    if(area===1 && !branch && player.z<44 && player.z>37){
      const position={x:player.x-3.5,y:player.y+1.08,z:player.z-3.7};
      branch=cues.play([
        {at:0,text:'前面一小片草逆著海風抖了兩下。',hold:3.2},
        {at:2.75,sound:'branch',position},
      ],{valid:()=>area===1 && player.z>36,duration:4.05});
    }
    if(area===1 && !grove && player.z<37 && story.searching() && !story.responding()){
      const x=player.x-2.3,z=player.z-1.8;
      const position={x,y:groundHeight(x,z)+1.42,z};
      grove=cues.play([
        {at:0,text:party.guest.joined?'家寧低聲說：「等等。你聽，哭聲從我們剛走過的方向過來了。」'
          :'小羽低聲說：「停一下。剛才那一聲，離我們更近了。」',hold:4.1},
        {at:3.15,sound:'forestSobs',position},
        {at:6.95,sound:'branch',position,effect(){disturbedUntil=seconds+2.0;}},
        {at:7.82,effect(){haunting.queue(seconds,player.x>14?-1:1);}},
      ],{valid:()=>area===1,duration:8.8});
    }
    if(area===4 && !cellar && player.x>1.54){
      const position={x:1.92,y:-.11,z:4.68};
      cellar=cues.play([
        {at:0,text:party.guest.joined?'家寧：「剛才是你碰到櫃門嗎？我看到它動了。」'
          :'樓上的腳步停了。廚房裡，一扇櫃門自己開了一點。',hold:3.5,
          effect(){house.stirCabinet(seconds);}},
        {at:2.9,sound:'knocks',position},
        {at:4.32,text:'最後一下停住了。櫃子另一側有人吸著氣。',hold:3.6},
        {at:5.42,sound:'cellarCry',position},
        {at:9.38,effect(){haunting.queue(seconds,1,true);}},
      ],{valid:()=>area===4,duration:10.4});
    }
    if(area===6 && !upstairsScare && story.heardRecording() && player.y>=5.93 && player.x<-1.1){
      const position={x:-2.12,y:6.89,z:-1.66};
      upstairsScare=cues.play([
        {at:0,text:'錄音機留在二樓。三樓的燈卻自己閃了起來。你停下來，等走廊那頭的動靜。',hold:3.7,
          effect(){house.flickerHall(seconds);}},
        {at:2.85,sound:'knocks',position},
        {at:4.19,sound:'upstairsCry',position},
        {at:8.20,effect(){haunting.queue(seconds,-1,true,'soil');}},
      ],{valid:()=>area===6,duration:9.2});
    }
    let found=null,closest=Infinity;
    for(const point of interactors){
      if(point.active && !point.active()) continue;
      if(point.area!==undefined && point.area!==area && !point.area.includes?.(area)) continue;
      if(point.y!==undefined && Math.abs(point.y-player.y)>.32) continue;
      const dx=point.x-player.x,dz=point.z-player.z;
      const distance=Math.hypot(dx,dz);
      if(distance>=point.reach) continue;
      const facing=(dx*Math.sin(yaw)-dz*Math.cos(yaw))/Math.max(.15,distance);
      if(point.focus && facing<-.18 && distance>.55) continue;
      const score=point.focus?distance-facing*.68:distance+.30;
      if(score<closest){found=point;closest=score;}
    }
    if(selected!==found || (selected&&ui.verb.textContent!==selected.label())){
      selected=found;
      ui.action.hidden=!found;
      ui.verb.textContent=found?.label()??'';
    }
  }

  function followGuest(){
    const guest=party.guest;
    if(!guest.joined) return;
    const [x,z,y]=guestTrail.at(-1)??[guest.x,guest.z,guest.y];
    if(Math.hypot(player.x-x,player.z-z,player.y-y)>.53){
      guestTrail.push([player.x,player.z,player.y]);
    }
    if(Math.hypot(player.x-guest.x,player.z-guest.z,player.y-guest.y)<1.65) return;
    const next=guestTrail[0];
    if(next && Math.hypot(guest.x-next[0],guest.z-next[1],guest.y-next[2])<.15) guestTrail.shift();
    if(!guest.route.length && guestTrail.length) party.walk(guest,guestTrail.slice(0,1));
  }

  function wake(){
    dreamAt=acceptedAt=Infinity;
    drinks=0;
    dreaming=false;
    selected=null;
    ui.dream.hidden=true;
    ui.world.classList.remove('dreaming');
    ui['map-button'].hidden=false;
    ui.action.hidden=true;
    ui.notice.hidden=true;
    party.revealTracks();
    audio.event('breath',{x:player.x,y:player.y+1.35,z:player.z-1.1});
    notify('火還亮著。桌邊多了一道濕腳印。',5.4);
  }

  function dreamFrame(dt){
    const age=seconds-dreamAt;
    if(!dreaming){
      cues.clear();
      nightmare??=buildDream();
      resize();
      dreaming=true;
      keys.clear();
      pointerKeys.clear();
      drag=null;
      ui.dream.hidden=false;
      ui['dream-line'].textContent='火還在。海不見了。';
      ui.world.classList.add('dreaming');
      ui['map-button'].hidden=true;
      ui.notice.hidden=true;
      ui.action.hidden=true;
      audio.event('dream',camera.position);
    }
    if(age>20 || age-acceptedAt>4.2){wake();return;}
    if(age>1.45 && !Number.isFinite(acceptedAt) && ui.action.hidden){
      ui['dream-line'].textContent='戴面具的人坐到你對面，遞過來一支大麻菸。';
      ui.verb.textContent='接過菸，和祂抽一口';
      ui.action.hidden=false;
    }
    nightmare.update(age,acceptedAt,reducedMotion.matches);
    nightmare.camera.getWorldDirection(direction);
    audio.listen(nightmare.camera.position,direction,-2);
    pipeline.draw(nightmare.scene,nightmare.camera,1.04,dt);
  }

  function frame(now){
    const dt=last?Math.min(.066,(now-last)/1000):0;
    last=now;
    if(!ui['map-panel'].open) seconds+=dt;
    if(seconds>=dreamAt){dreamFrame(dt);return;}
    const moved=move(dt);
    if(start){
      checkArea();
      if(!ui['map-panel'].open){
        story.update(dt,player,area);
        cues.tick(dt);
      }
      const nearBeachCamp=Math.hypot(player.x-beachCamp.x,player.z-beachCamp.z)<7;
      const objective=nearBeachCamp&&!party.guest.joined
        ? courage?'提燈旁有人。走近就能邀她一起探險。':'另一頂帳篷有營客。可以回去喝一口酒壯膽。'
        : story.objective(area);
      if(ui.hint.textContent!==objective) ui.hint.textContent=objective;
      if(moved){
        walkTime+=moved*12;
        steps+=moved;
        if(steps>.69){
          steps%=.69;
          audio.step(player,area>=3,moved/Math.max(.011,dt)*.45);
        }
      }
      ui.notice.hidden=seconds>noticeUntil;
    }
    const bob=moved?Math.sin(walkTime)*.023:0;
    const dip=story.aidDip();
    camera.position.x=player.x;
    camera.position.z=player.z;
    camera.position.y=T.MathUtils.damp(camera.position.y,player.y+1.60+bob-dip,17,dt);
    panic.follow(player,yaw);
    const haze=Number.isFinite(dreamAt)?Math.sin(seconds*6)*.076:0;
    camera.rotation.set(pitch-dip*.86,-yaw,haze,'YXZ');
    camera.getWorldDirection(direction);
    audio.listen(camera.position,direction,area);
    landscape.update(seconds,camera,seconds<disturbedUntil||story.fireFlicker(),story.daybreak());
    house.update(seconds,dt);
    followGuest();
    party.update(seconds,dt,player);
    const jolt=haunting.update(seconds,camera,player,direction);
    if(!reducedMotion.matches) camera.rotateZ(jolt*.085);
    pipeline.draw(scene,camera,area>=3?1.31:1.18,dt);
  }

  function map(){
    if(!start || Number.isFinite(dreamAt) || ui['map-panel'].open) return;
    plot(area>=4?5:area>=2?4:area===1?3:1);
    ui['map-panel'].showModal();
    keys.clear();
    pointerKeys.clear();
  }

  ui.start.onclick=()=>{
    start=true;
    ui.intro.hidden=true;
    ui.playing.hidden=false;
    ui['map-button'].hidden=false;
    ui.immersive.hidden=false;
    ui.touch.hidden=!touch.matches;
    if(!soundChosen) void soundToggle();
    notify('走近桌子或旅伴，按 E 互動。',4.8);
  };
  ui.sound.onclick=soundToggle;
  ui.torch.onclick=torchToggle;
  ui.immersive.onclick=ui['exit-immersive'].onclick=toggleImmersive;
  ui.quality.onclick=()=>{
    coarse=!coarse;
    ui.quality.setAttribute('aria-pressed',String(coarse));
    ui.world.classList.toggle('grain',coarse);
    resize();
  };
  ui['map-button'].onclick=map;
  ui['close-map'].onclick=()=>ui['map-panel'].close();
  ui.action.onclick=()=>{
    if(ui['map-panel'].open || ui.action.hidden) return;
    if(dreaming){
      acceptedAt=seconds-dreamAt;
      ui.action.hidden=true;
      ui['dream-line'].textContent='你們共抽了一口。煙裡有人用阿岑的聲音叫你。';
      audio.event('breath',nightmare.camera.position);
      return;
    }
    if(!Number.isFinite(dreamAt)) selected?.use();
  };

  window.addEventListener('keydown',event=>{
    if(!start || ui['map-panel'].open || event.altKey || event.ctrlKey || event.metaKey) return;
    const c=event.code;
    if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight'].includes(c)){
      keys.add(c);
      if(c.startsWith('Arrow')) event.preventDefault();
    }
    if(event.repeat) return;
    if(c==='KeyE') ui.action.click();
    if(c==='KeyF') torchToggle();
    if(c==='KeyM') map();
    if(c==='KeyI') void toggleImmersive();
    if(c==='Escape' && immersive && !document.fullscreenElement) setImmersive(false);
  });
  document.addEventListener('fullscreenchange',()=>{
    if(immersive && document.fullscreenElement!==ui.world) setImmersive(false);
    else resize();
  });
  window.addEventListener('keyup',event=>keys.delete(event.code));
  window.addEventListener('blur',()=>{keys.clear();pointerKeys.clear();});
  render.domElement.addEventListener('pointerdown',event=>{
    if(!start || dreaming || drag || ui['map-panel'].open) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    render.domElement.setPointerCapture(event.pointerId);
  });
  render.domElement.addEventListener('pointermove',event=>{
    if(event.pointerId!==drag?.id) return;
    yaw+=(event.clientX-drag.x)*.0047;
    pitch=clamp(pitch-(event.clientY-drag.y)*.0039,-1.04,1.08);
    drag.x=event.clientX;drag.y=event.clientY;
  });
  render.domElement.addEventListener('lostpointercapture',()=>{drag=null;});
  ui.touch.querySelectorAll('[data-key]').forEach(button=>{
    button.addEventListener('pointerdown',event=>{
      button.setPointerCapture(event.pointerId);
      pointerKeys.set(event.pointerId,button.dataset.key);
    });
    button.addEventListener('lostpointercapture',event=>pointerKeys.delete(event.pointerId));
  });
  touch.addEventListener('change',()=>{ui.touch.hidden=!start||!touch.matches;});
  window.addEventListener('resize',resize);
  resize();
  camera.position.set(player.x,player.y+1.6,player.z);
  frame(performance.now());
  render.setAnimationLoop(frame);
  ui.start.disabled=false;
  ui.start.textContent='走進營地';
}

try{
  beginWorld();
}catch(error){
  ui.error.hidden=false;
  ui.start.textContent='場景無法載入';
  console.error(error);
}
