import * as T from 'three';
import { basementArea,basementKey,basementLanding,basementSurface,buildBasement,hatch } from './world-basement.mjs';
import { buildCampParty } from './world-camp.mjs';
import { classroomAt } from './world-classroom.mjs';
import { buildCoda,codaEnd } from './world-coda.mjs';
import { createSceneCues } from './world-cues.mjs';
import { captionSpeech } from './world-dialogue.mjs';
import { buildLandscape } from './world-coast.mjs';
import { buildDream } from './world-dream.mjs';
import { showGhostGallery } from './world-gallery.mjs';
import { buildHaunting,buildHouse } from './world-house.mjs';
import { createGamepad } from './world-gamepad.mjs';
import { moonHitAt } from './world-moon.mjs';
import { areaAt,beachCamp,bounds,camp,door,floorAt,floorName,groundFloor,groundHeight,kitchenStair,nextSurface,playerChair,shoreLine,spawn,terraceDoor } from './world-layout.mjs';
import { createWorldMap } from './world-map.mjs';
import { buildPanicReaction } from './world-panic.mjs';
import { buildOutdoorClues } from './world-outdoors.mjs';
import { buildForestOmen } from './world-omens.mjs';
import { createPhoneInspector } from './world-phone.mjs';
import { createWorldRenderer } from './world-render.mjs';
import { buildRescue, rescueEnd } from './world-rescue.mjs';
import { worldAudio } from './world-sound.mjs';
import { statueEncounter } from './world-statue-encounter.mjs';
import { buildStory } from './world-story.mjs';
import { siteMap } from './show-map.mjs';

const ui=Object.fromEntries([
  'world','intro','start','playing','area','hint','sound','quality','map-button','map-panel','map-view','close-map','phone-view',
  'world-map','world-map-view','world-map-player','world-map-area','fold-map','survey-map',
  'notice','touch','torch','torch-verb','interaction-prompt','action','verb','stand','error','dream','dream-line','immersive','exit-immersive','ending','restart','wake-veil','statue-view','torch-guide','pad-status',
].map(id=>[id,document.getElementById(id)]));
const keys=new Set();
const pointerKeys=new Map();
const touch=matchMedia('(pointer: coarse)');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const areaNames=['海邊營地','海岸防風林','度假屋外','入口','半地下廚房','右廊','客廳','上層','B1 地下室'];
const qualityNames={hdr:'HDR',film:'電影',grain:'粗粒'};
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
  const tent=landscape.shelterTent;
  const house=buildHouse(scene);
  let basement;
  const media=JSON.parse(document.getElementById('show-media').textContent);
  const audio=worldAudio(camp,media.voices);
  const party=buildCampParty(scene);
  const panic=buildPanicReaction(scene,audio,(actor,x,z)=>nextSurface(actor.surface,x,z)===actor.surface && !house.blocks(x,z,actor.y,actor.surface));
  const haunting=buildHaunting(scene,audio,(position,forward,kind)=>{
    panic.react(position,forward,kind,seconds);
    notify(kind==='soil'?'你往後縮了一下，腳邊傳來一聲悶響。':'你屏住氣，才發現褲管已經濕了。',4.9);
  },(x,z,y)=>!house.blocks(x,z,y) && (z<9 ||
    !landscape.trees.some(([tx,,tz,,r])=>(tx-x)**2+(tz-z)**2<(r+.26)**2)));
  let nightmare,rescue,coda;
  const plot=siteMap(ui['map-view'],media.contours,{branched:true});
  const drawWorldMap=createWorldMap(ui['world-map-view'],ui['world-map-player'],landscape.trees,house.mapWalls);
  const flashlight=new T.SpotLight(0xffdbad,0,25,.38,.67,1.85);
  const aim=new T.Object3D();
  camera.add(aim,flashlight);
  aim.position.set(.10,-.22,-7);
  flashlight.position.set(.17,-.15,.02);
  flashlight.target=aim;

  const player={x:spawn.x,z:spawn.z,y:groundHeight(spawn.x,spawn.z),surface:groundFloor};
  const direction=new T.Vector3();
  const markerPosition=new T.Vector3();
  const promptPosition=new T.Vector3();
  let yaw=-.53;
  let pitch=-.135;
  let drag=null;
  let start=false;
  let seated=false;
  let hasTorch=false;
  let torch=false;
  let soundChosen=false;
  let noticeUntil=0;
  let dialogueUntil=0;
  let seconds=0;
  let last=0;
  let steps=0;
  let walkTime=0;
  let area=-1;
  let branch=false;
  let kitchenTurn,basementTurn,basementPowerAt=-Infinity;
  let kitchenCleared=false,keyFound=false;
  let selected=null;
  let drinks=0;
  let courage=false;
  let knowsGuest=false;
  const guestTrail=[];
  let guestSurface=groundFloor;
  let dreamAt=Infinity;
  let acceptedAt=Infinity;
  let dreaming=false;
  let disturbedUntil=0;
  let upstairsScare=false;
  let kitchenHintUntil=0;
  let immersive=false;
  const gamepad=createGamepad();
  let pad={...gamepad.poll(),connected:false};
  let padMode=false;
  const keyName=(key,button)=>padMode?button:key;
  const cues=createSceneCues(audio,notify);
  const statue=statueEncounter(ui['statue-view'],house.statue,audio,()=>haunting.queueTurn(seconds,0,'pane',null));
  const story=buildStory(scene,party,audio,notify,cues,inspectPhone,house.loungeClue,statue.completed,{
    checkedBook:armKitchenScare,bookHitBox:house.bookHitBox,cleared:()=>kitchenCleared,
    keyFound:()=>keyFound,roomOpen:house.roomUnlocked,powerOn:house.powerIsOn,
    interactKey:()=>keyName('E','A'),
  },sitDown);
  const phone=createPhoneInspector(ui['phone-view'],render,party,audio,()=>story.markCalled());
  const outdoorClues=buildOutdoorClues(scene,landscape,audio,notify,cues);
  const omen=buildForestOmen(scene,audio,notify,side=>{
    disturbedUntil=seconds+1.3;
    haunting.queueTurn(seconds,side);
  });
  const dialogPaused=()=>ui['map-panel'].open||ui['phone-view'].open;
  const paused=()=>dialogPaused()||statue.busy();

  function clearMovement(){
    keys.clear();
    pointerKeys.clear();
    gamepad.release();
    drag=null;
  }

  function inspectPhone(){
    setWorldMap(false);
    clearMovement();
    phone.show();
  }

  function armKitchenScare(){
    if(kitchenTurn||kitchenCleared) return;
    kitchenTurn={yaw,ready:seconds+.40,side:0};
    house.stirCabinet(seconds);
    audio.event('ghostGasp',{x:2.13,y:-.10,z:4.68});
  }

  function turned(trigger){
    if(!trigger) return 0;
    const delta=yaw-trigger.yaw;
    if(!trigger.side&&Math.abs(delta)>=.97) trigger.side=Math.sign(delta);
    return seconds>=trigger.ready?trigger.side:0;
  }

  function shiftToRoom(point,surface,newYaw,destination){
    clearMovement();
    hideInteractionPrompt();
    cues.clear();
    Object.assign(player,{x:point.x,z:point.z,y:surface.height(point.x,point.z),surface});
    destination.add(camera);
    camera.position.set(player.x,player.y+1.70,player.z);
    yaw=newYaw;
    pitch=-.14;
  }

  function openBasement(){
    if(!hasTorch){notify('地下室沒有照明。回營地帳篷拿手電筒，再回來。',6);return;}
    if(house.powerIsOn()){
      house.cutPower();
      basementPowerAt=seconds;
      cues.clear();
      audio.event('powerCut',{...hatch,y:.45});
      notify('整棟屋突然停電。我：「誰他媽會把三樓的鑰匙放在地下室啊？」',5.2);
      return;
    }
    if(seconds-basementPowerAt<2.9) return;
    if(!torch){notify(`按 ${keyName('F','X')} 打開手電筒，再下樓。`,3.7);return;}
    basement??=buildBasement(house.statue.figure);
    basementKeyPoint.clickBox=basement.clickBox;
    shiftToRoom(basementLanding,basementSurface,0,basement.scene);
    notify('手電筒掃過一排排人形。油布和石灰的味道從深處飄過來。',5.4);
  }

  function takeBasementKey(){
    if(keyFound) return;
    keyFound=true;
    basement.takeKey();
    basementTurn={yaw,ready:seconds+1.66,side:0};
    const behind={x:player.x-Math.sin(yaw)*1.4,y:player.y+.20,z:player.z+Math.cos(yaw)*1.4};
    cues.play([
      {at:0,text:'你拿起鑰匙。鐵牌上刻著「3F」。',hold:4.0,sound:'tapeClick',position:basementKey},
      {at:.37,sound:'basementFootsteps',position:behind},
      {at:1.45,effect(){basement.rearrange(player);}},
      {at:2.02,sound:'ghostGasp',position:behind},
    ],{valid:()=>player.surface===basementSurface,replace:true,duration:2.18});
  }

  const basementKeyPoint={...basementKey,reach:1.45,area:basementArea,focus:true,priority:()=>true,
    clickBox:null,active:()=>Boolean(basement)&&!keyFound,label:()=>'拿起 3F 房間鑰匙',use:takeBasementKey};

  function takeTorch(item){
    if(hasTorch) return;
    hasTorch=true;
    item.take();
    ui['torch-verb'].textContent='手電筒';
    torchToggle();
    audio.event('shellPickup',{x:item.x,y:item.height,z:item.z});
    notify(`手電筒亮了。按 ${keyName('F','X')} 可以開關。`,5.6);
  }

  const interactors=[
    omen.point,
    {...hatch,clickBox:house.hatchHitBox,reach:1.45,area:4,focus:true,priority:()=>true,
      active:()=>kitchenCleared,label:()=>house.powerIsOn()?'查看 B1 地下室入口'
        :seconds-basementPowerAt<2.9?'等眼睛適應黑暗':'下樓到 B1 地下室',use:openBasement},
    {...basementLanding,promptY:basementSurface.height(basementLanding.x,basementLanding.z)+.84,
      area:basementArea,reach:1.09,focus:false,priority:()=>true,label:()=>'回到 0.5F 廚房',
      use(){shiftToRoom({x:hatch.x,z:hatch.z-.43},kitchenStair.right,Math.PI,scene);}},
    basementKeyPoint,
    {...house.roomDoor,area:6,reach:1.52,focus:true,priority:()=>true,
      active:()=>!house.roomUnlocked(),label:()=>keyFound?'用鑰匙打開 3F 房間':'查看 3F 房間門鎖',
      use(){
        if(!keyFound){notify('門鎖刻著「3F」。住宿簿提到，鑰匙收在地下室。',5);return;}
        house.unlockRoom();
        audio.event('door',house.roomDoor);
        notify('門鎖喀一聲打開。窗旁的茶几上擱著一本手記。',5.4);
      }},
    {x:house.statue.x,z:house.statue.z,reach:1.37,area:3,focus:true,minFacing:.55,clickBox:house.statue.hitBox,
      active:statue.available,priority:()=>true,label:()=>'靠近看細部',
      use(){
        clearMovement();
        statue.start();
      }},
    {...playerChair,reach:1.33,area:0,focus:true,clickBox:landscape.chairHitBox,active:()=>!seated,
      label:()=>'在營火旁坐下',use:sitDown},
    {...tent.door,reach:1.24,area:0,focus:true,minFacing:.45,priority:()=>true,active:()=>!tent.contains(player.x,player.z),
      label:()=>tent.isOpen()?'拉上帳篷':'拉開帳篷',
      use(){
        const isOpen=tent.toggle();
        audio.event('tentZip',{...tent.door,y:groundHeight(tent.door.x,tent.door.z)+.70});
        if(isOpen && !hasTorch) notify('帳篷裡的箱子上放著你的手電筒。');
      }},
    {...tent.torch,promptY:tent.torch.height,reach:1.47,area:0,focus:true,active:()=>!hasTorch&&tent.isOpen()&&tent.contains(player.x,player.z),
      priority:()=>true,label:()=>'拿起手電筒',
      use:()=>takeTorch(tent.torch)},
    {
      ...party.food,reach:1.80,focus:true,label:()=>'拿一顆烤飯糰',
      use(){
        if(!party.takeFood()){notify('盤子空了，只剩烤焦的海苔。');return;}
        audio.event('food',{...party.food,y:player.y+.83});
        notify('飯糰還熱，海苔邊烤得有點焦。');
      },
    },
    {
      ...party.drinks,reach:1.80,focus:true,label:()=>drinks?'再喝一口啤酒':'喝一口啤酒',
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
      get promptY(){return person.body.position.y+person.head.position.y;},
      get reach(){return seated?4.05:1.63;},get minFacing(){return seated ? .72 : -.18;},
      area:[0,1,2,3],focus:true,active:()=>person.body.visible,
      label:()=>`跟${person.name}聊天`,
      use(){
        person.speakingUntil=seconds+1.25;
        if(story.greeted(person,seated)) return;
        notify(`${person.name}：「${person.lines[person.line]}」`,6.2);
        person.line=(person.line+1)%person.lines.length;
      },
    })),
    {
      get x(){return party.guest.x;},get z(){return party.guest.z;},get y(){return party.guest.y;},
      get promptY(){return party.guest.body.position.y+party.guest.head.position.y;},
      reach:1.70,focus:true,
      label:()=>party.guest.joined?'跟若晴說話':courage?'邀隔壁營客一起探險':knowsGuest?'跟若晴打招呼':'跟隔壁營客打招呼',
      use(){
        const guest=party.guest;
        guest.speakingUntil=seconds+1.5;
        knowsGuest=true;
        if(guest.joined){notify(story.guestLine(),7.1);return;}
        if(!courage){
          notify('若晴：「你好，我在等潮退下去。你們等一下要進林子嗎？」你一時不知道怎麼開口。',7.4);
          return;
        }
        party.recruitGuest();
        notify('若晴拿起手電筒。「我也看到林子裡有人拿燈。我跟你一起，至少路上有人可以說話。」',8.1);
      },
    },
    {
      x:26.65,z:53.14,promptY:groundHeight(26.65,53.14)+.52,reach:2.3, label:()=>'查看濕椅子',
      use(){notify('只有這張椅子是濕的。椅腳沾著一點磁磚灰。');},
    },
    {
      x:20,z:47,promptY:groundHeight(20,47)+1.12,reach:1.5,label:()=>'停下來聽',
      use(){
        const position={x:16,y:groundHeight(16,45)+1,z:45};
        cues.play([
          {at:0,text:'左邊的漁網突然繃緊。停一下，有東西在拖它。',hold:2.9},
          {at:2.65,sound:'branch',position},
          {at:3.3,text:'聲音往舊漁網那條路去了。右邊還有一條插著木樁的小徑。',hold:5.6},
        ],{valid:()=>area<=1 && player.z>43,duration:4.4});
      },
    },
    {
      ...door,promptY:1.02,reach:1.88,area:[2,3],label:()=>house.isOpen()?'帶上門':story.mayEnter()?'用銅牌打開大門':'查看門鎖',
      use(){
        if(!story.mayEnter()){
          notify('門鎖上有一個方形銅牌的凹槽。回林徑匯合處找找山仔。',6.3);
          return;
        }
        const opened=house.toggleDoor();
        audio.event('door',{x:door.x,y:.86,z:door.z});
        if(opened) notify(statue.completed()?'右側樓梯往下半層。':'玻璃拉門旁立著一尊人形雕像。');
      },
    },
    {
      x:(terraceDoor.left+terraceDoor.right)/2,z:(terraceDoor.near+terraceDoor.far)/2,
      promptY:1.025,reach:1.33,area:[2,3],focus:true,label:()=>house.rearDoor.isOpen()?'關上玻璃拉門':'打開玻璃拉門',
      use(){
        if(!story.mayEnter()){notify('玻璃拉門從裡面鎖著。');return;}
        if(house.rearDoor.isOpen() && Math.abs(player.z-this.z)<.26){notify('退一步再關上玻璃拉門。');return;}
        house.rearDoor.toggle();
        audio.event('door',{x:this.x,y:.88,z:this.z});
      },
    },
    {
      x:2.60,z:3.1,promptY:-.41,reach:1.37,area:4,active:house.powerIsOn,label:()=>'碰一下廚房窗燈',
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
  const clickablePoints=interactors.filter(point=>point.clickBox||point===basementKeyPoint);

  const autoQualityOption=ui.quality.querySelector('[value="auto"]');
  const hdrQualityOption=ui.quality.querySelector('[value="hdr"]');
  function updateQualityControl(){
    hdrQualityOption.disabled=!pipeline.hdrAvailable;
    if(hdrQualityOption.disabled && ui.quality.value==='hdr') ui.quality.value='film';
    autoQualityOption.textContent=`畫質：自動（${qualityNames[pipeline.quality]}）`;
    ui.world.classList.toggle('grain',pipeline.quality==='grain');
  }

  function resize(){
    const w=Math.max(1,ui.world.clientWidth),h=Math.max(1,ui.world.clientHeight);
    pipeline.resize(w,h);
    updateQualityControl();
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
    const spoken=audio.speak?.(text)??0;
    noticeUntil=seconds+Math.max(hold,spoken+.28);
    if(spoken>0 || captionSpeech(text).length || text.startsWith('收音機｜')){
      dialogueUntil=noticeUntil;
      hideInteractionPrompt();
    }
    return spoken;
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
    if(!hasTorch){
      notify('手電筒在營地帳篷裡的箱子上。',6.5);
      return;
    }
    torch=!torch;
    ui.torch.setAttribute('aria-pressed',String(torch));
    flashlight.intensity=torch?60:0;
  }

  function showLightGuide(){
    const guide=ui['torch-guide'];
    guide.hidden=true;
    if(!start || hasTorch || rescue || paused() || area>3 || Number.isFinite(dreamAt)) return;
    let target,label,height;
    if(tent.contains(player.x,player.z)){
      target=tent.torch;
      label='手電筒';
    }else{
      target=tent.door;
      label='帳篷 · 手電筒';
      height=groundHeight(target.x,target.z)+1.31;
    }
    if(selected?.clickBox===target.clickBox) return;
    const dx=target.x-player.x,dz=target.z-player.z;
    const angle=Math.atan2(dx,-dz)-yaw;
    const bearing=Math.atan2(Math.sin(angle),Math.cos(angle));
    const range=Math.hypot(dx,dz);
    if(range>16) return;
    camera.updateMatrixWorld();
    markerPosition.set(target.x,height??target.height+.16,target.z).project(camera);
    const visible=Math.abs(bearing)<1.3&&markerPosition.z<1;
    const left=visible?clamp((markerPosition.x+1)*50,13,87):bearing<0?13:87;
    const top=visible?clamp((1-markerPosition.y)*50,27,72):53;
    guide.style.left=left+'%';
    guide.style.top=top+'%';
    const side=left<=13?'‹ ':left>=87?' ›':'';
    const caption=`${left<=13?side:''}${label} ${Math.max(1,Math.ceil(range))} m${left>=87?side:''}`;
    if(guide.textContent!==caption) guide.textContent=caption;
    guide.hidden=false;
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

  function setPadMode(active){
    if(padMode===active) return;
    padMode=active;
    ui.world.classList.toggle('using-pad',active);
    for(const key of ui.world.querySelectorAll('kbd[data-pad]')){
      key.dataset.key??=key.textContent;
      key.textContent=active?key.dataset.pad:key.dataset.key;
    }
  }

  function padDialog(dialog){
    const choices=[...dialog.querySelectorAll('button:not(:disabled)')].filter(button=>button.getClientRects().length);
    const current=choices.indexOf(document.activeElement);
    if(pad.step && choices.length){
      const next=current<0?0:(current+pad.step+choices.length)%choices.length;
      choices[next].focus();
    }else if(pad.pressed.has('a')){
      if(current<0) choices[0]?.focus();
      else choices[current].click();
    }else if(pad.pressed.has('b') || (dialog===ui['map-panel'] && pad.pressed.has('view'))){
      if(dialog.dispatchEvent(new Event('cancel',{cancelable:true}))) dialog.close();
    }
  }

  function readPad(dt){
    const wasConnected=pad.connected;
    pad=gamepad.poll();
    if(pad.engaged) setPadMode(true);
    if(pad.connected!==wasConnected){
      ui['pad-status'].hidden=!pad.connected;
      if(!pad.connected) setPadMode(false);
      if(start && !rescue && !dreaming && seconds>noticeUntil){
        notify(pad.connected?'搖桿已連線。左搖桿移動，右搖桿轉頭，按 A 互動。':'搖桿已斷線。可以改用鍵盤和滑鼠。',5);
      }
    }
    if(!pad.engaged && !pad.step) return;
    if(!start){
      if(pad.pressed.has('a')) ui.start.click();
      return;
    }
    const dialog=[ui['map-panel'],ui['phone-view'],ui['statue-view']].find(panel=>panel.open);
    if(dialog){padDialog(dialog);return;}
    if(rescue || paused()) return;
    if(pad.pressed.has('menu')) void toggleImmersive();
    if(pad.pressed.has('a')) ui.action.click();
    if(dreaming) return;
    if(pad.look.x || pad.look.y){
      yaw+=pad.look.x*Math.abs(pad.look.x)*2.7*dt;
      omen.observeTurn(yaw);
      pitch=clamp(pitch-pad.look.y*Math.abs(pad.look.y)*1.8*dt,-1.04,1.08);
    }
    if(pad.pressed.has('b')){
      if(!ui['world-map'].hidden) setWorldMap(false);
      else if(seated) standUp();
    }
    if(pad.pressed.has('x')) torchToggle();
    if(pad.pressed.has('y')) toggleWorldMap();
    if(pad.pressed.has('view')) surveyMap();
  }

  function waitForRestart(){
    pad=gamepad.poll();
    if(pad.pressed.has('a')) ui.restart.click();
    else requestAnimationFrame(waitForRestart);
  }

  function tryStep(x,z){
    if(player.surface===basementSurface){
      if(basementSurface.contains(x,z)&&!basement.blocks(x,z,player)) Object.assign(player,{x,z,y:basementSurface.height(x,z)});
      return;
    }
    if(x<bounds.left||x>bounds.right||z<bounds.near||z>Math.min(bounds.beach,shoreLine(x)+.55)) return;
    const surface=nextSurface(player.surface,x,z);
    if(!surface) return;
    const height=surface.height(x,z);
    if(Math.abs(height-player.y)>.30 || house.blocks(x,z,height,surface) || (z>49 && party.blocks(x,z,player))) return;
    if(player.surface===groundFloor && surface===kitchenStair && !statue.completed()){
      if(seconds>=kitchenHintUntil){
        notify('先看看一樓客廳玻璃拉門旁的雕像，再下廚房。',4.8);
        kitchenHintUntil=seconds+4.8;
      }
      return;
    }
    if(area===0){
      if(tent.blocks(player.x,player.z,x,z)) return;
      const chairDistance=Math.hypot(x-playerChair.x,z-playerChair.z);
      if(chairDistance<.36 && chairDistance<Math.hypot(player.x-playerChair.x,player.z-playerChair.z)) return;
    }
    if(z>9 && landscape.trees.some(([tx,,tz,,radius])=>(tx-x)**2+(tz-z)**2<(radius+.17)**2)) return;
    Object.assign(player,{x,y:height,z,surface});
  }

  function move(dt){
    if(!start || rescue || omen.busy() || panic.inspecting(seconds) || Number.isFinite(dreamAt) || paused()) return 0;
    const held=[...pointerKeys.values()];
    const pressing=(...codes)=>codes.some(code=>keys.has(code)||held.includes(code));
    const fore=Number(pressing('KeyW','ArrowUp'))-Number(pressing('KeyS','ArrowDown'))-pad.move.y;
    const side=Number(pressing('KeyD','ArrowRight'))-Number(pressing('KeyA','ArrowLeft'))+pad.move.x;
    const push=Math.hypot(fore,side);
    if(push<.001) return 0;
    if(seated) standUp();
    const running=pressing('ShiftLeft','ShiftRight')||pad.run;
    const indoor=area>=3 || player.surface.span;
    const speed=indoor?(running?3.15:2.16):(running?4.3:2.92);
    const amount=speed*dt*(haunting.active?.47:1)*Math.min(1,push)/push;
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

  function sitDown(){
    if(seated) return;
    const {x,z}=playerChair;
    const y=groundHeight(x,z);
    Object.assign(player,{x,y,z,surface:groundFloor});
    yaw=Math.atan2(camp.x-x,z-camp.z);
    pitch=-.14;
    seated=true;
    steps=0;
    keys.clear();
    pointerKeys.clear();
    gamepad.release();
    ui.stand.hidden=false;
    audio.event('chair',{x,y:y+.41,z});
  }

  function standUp(){
    seated=false;
    ui.stand.hidden=true;
  }

  function interactionDistance(point){
    if(point.active && !point.active()) return Infinity;
    if(point.area!==undefined && point.area!==area && !point.area.includes?.(area)) return Infinity;
    if(point.y!==undefined && Math.abs(point.y-player.y)>.32) return Infinity;
    return Math.hypot(point.x-player.x,point.z-player.z);
  }

  function interactionBlocked(){
    return !start || rescue || paused() || omen.busy() || panic.inspecting(seconds) ||
      seconds<dialogueUntil || story.interactionsLocked();
  }

  function hideInteractionPrompt(){
    selected=null;
    ui['interaction-prompt'].hidden=true;
  }

  function showInteractionPrompt(label,x,y){
    const prompt=ui['interaction-prompt'];
    if(ui.verb.textContent!==label) ui.verb.textContent=label;
    prompt.style.left=`${(x+1)*50}%`;
    prompt.style.top=`clamp(24px, ${(1-y)*50}%, calc(100% - 24px))`;
    prompt.classList.toggle('on-left',x>.24);
    prompt.hidden=false;
  }

  function inView(position){
    return Math.abs(position.x)<1 && Math.abs(position.y)<1 && Math.abs(position.z)<1;
  }

  function usePoint(point){
    if(!point || interactionBlocked() || Number.isFinite(dreamAt) || interactionDistance(point)>=point.reach) return;
    hideInteractionPrompt();
    point.use();
  }

  function clickProp(x,y){
    if(interactionBlocked()) return;
    const bounds=render.domElement.getBoundingClientRect();
    if(x<bounds.left || x>bounds.right || y<bounds.top || y>bounds.bottom) return;
    const cursor=new T.Vector2(2*(x-bounds.left)/bounds.width-1,1-2*(y-bounds.top)/bounds.height);
    const raycaster=new T.Raycaster();
    raycaster.setFromCamera(cursor,camera);
    let closest,nearest=Infinity;
    for(const point of clickablePoints){
      if(!point.clickBox || interactionDistance(point)>=point.reach) continue;
      const hit=raycaster.ray.intersectBox(point.clickBox,promptPosition);
      if(!hit) continue;
      const depth=hit.distanceToSquared(raycaster.ray.origin);
      if(depth<nearest){closest=point;nearest=depth;}
    }
    usePoint(closest);
  }

  function checkArea(){
    const next=areaAt(player.x,player.z,player.surface);
    area=next;
    const floor=floorAt(player.x,player.surface);
    const label=area>=3&&area<basementArea ? `${floorName(floor)} ${areaNames[area]}` : areaNames[area];
    if(ui.area.textContent!==label) ui.area.textContent=label;
    if(area===1 && !branch && player.z<44 && player.z>37){
      const position={x:player.x-3.5,y:player.y+1.08,z:player.z-3.7};
      branch=cues.play([
        {at:0,text:'前面一小片草逆著海風抖了兩下。',hold:3.2},
        {at:2.75,sound:'branch',position},
      ],{valid:()=>area===1 && player.z>36,duration:4.05});
    }
    omen.update(seconds,player,area,yaw,story.searching()&&!story.responding());
    if(area===4){
      const side=turned(kitchenTurn);
      if(side){
        kitchenTurn=null;
        kitchenCleared=true;
        haunting.queueTurn(seconds,side,'round-eyes','wet');
      }
    }else if(area===basementArea){
      const side=turned(basementTurn);
      if(side){
        basementTurn=null;
        haunting.queueTurn(seconds,side,'wax',null);
      }
    }
    if(area===6 && !upstairsScare && story.heardRecording() && player.y>=5.93 && player.x<-1.1){
      const position={x:-2.12,y:6.89,z:-1.66};
      upstairsScare=cues.play([
        {at:0,text:'錄音機留在 1.5F。3F 走廊的燈閃了兩下。',hold:3.7,
          effect(){house.flickerHall(seconds);}},
        {at:2.85,sound:'knocks',position},
        {at:4.19,sound:'upstairsCry',position},
        {at:8.20,effect(){haunting.queue(seconds,-1,true,'soil');}},
      ],{valid:()=>area===6,duration:9.2});
    }
  }

  function updateInteractionPrompt(){
    if(interactionBlocked() || Number.isFinite(dreamAt)){
      hideInteractionPrompt();
      return;
    }
    camera.updateMatrixWorld();
    const floor=area>=3?floorAt(player.x,player.surface):null;
    let found=null,closest=Infinity,preferred=false;
    let x,y;
    for(const point of interactors){
      const distance=interactionDistance(point);
      if(distance>=point.reach) continue;
      const dx=point.x-player.x,dz=point.z-player.z;
      const facing=(dx*Math.sin(yaw)-dz*Math.cos(yaw))/Math.max(.15,distance);
      if(point.focus && facing<(point.minFacing??-.18) && distance>.55) continue;
      const priority=point.priority?.()??false;
      if(preferred && !priority) continue;
      const height=point.promptY,box=point.clickBox;
      if(height===undefined && box) box.getCenter(promptPosition);
      else promptPosition.set(point.x,height??((floor?.elevation??groundHeight(point.x,point.z))+.3),point.z);
      promptPosition.project(camera);
      if(height===undefined && box && Math.abs(promptPosition.y)>1 && Math.abs(promptPosition.z)<1){
        const edge=promptPosition.y<0?box.max.y:box.min.y;
        box.getCenter(promptPosition);
        promptPosition.y=T.MathUtils.lerp(edge,promptPosition.y,.12);
        promptPosition.project(camera);
      }
      if(!inView(promptPosition)) continue;
      const score=(point.focus?distance-facing*.68:distance+.30)+Math.hypot(promptPosition.x,promptPosition.y)*.6;
      if(priority===preferred ? score<closest : priority){
        found=point;
        closest=score;
        preferred=priority;
        x=promptPosition.x;
        y=promptPosition.y;
      }
    }
    if(!found){hideInteractionPrompt();return;}
    selected=found;
    showInteractionPrompt(found.label(),x,y);
  }

  function followGuest(){
    const guest=party.guest;
    if(!guest.joined || area===basementArea) return;
    const [x,z,y]=guestTrail.at(-1)??[guest.x,guest.z,guest.y];
    const spacing=player.z<8?.12:.53;
    if(Math.hypot(player.x-x,player.z-z,player.y-y)>spacing){
      guestTrail.push([player.x,player.z,player.y]);
    }
    if(guest.route.length) return;
    while(guestTrail.length && Math.hypot(guest.x-guestTrail[0][0],guest.z-guestTrail[0][1],guest.y-guestTrail[0][2])<.07) guestTrail.shift();
    if(guestTrail.length && Math.hypot(player.x-guest.x,player.z-guest.z,player.y-guest.y)>1.65) party.walk(guest,guestTrail.slice(0,1));
  }

  function stepGuest(x,z){
    const guest=party.guest;
    if(x===guest.x && z===guest.z) return;
    const surface=nextSurface(guestSurface,x,z);
    if(!surface) return;
    const height=surface.height(x,z);
    if(Math.abs(height-guest.y)>.30 || house.blocks(x,z,height,surface)) return;
    if(z>9 && landscape.trees.some(([tx,,tz,,radius])=>(tx-x)**2+(tz-z)**2<(radius+.17)**2)) return;
    guestSurface=surface;
    Object.assign(guest,{x,y:height,z});
  }

  function wake(){
    dreamAt=acceptedAt=Infinity;
    drinks=0;
    dreaming=false;
    hideInteractionPrompt();
    ui.dream.hidden=true;
    ui.world.classList.remove('dreaming');
    ui['map-button'].hidden=false;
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
      setWorldMap(false);
      keys.clear();
      pointerKeys.clear();
      drag=null;
      ui.dream.hidden=false;
      ui['dream-line'].textContent='火還在。海不見了。';
      ui.world.classList.add('dreaming');
      ui['map-button'].hidden=true;
      ui.notice.hidden=true;
      hideInteractionPrompt();
      audio.event('dream',camera.position);
    }
    if(age>20 || age-acceptedAt>4.2){wake();return;}
    nightmare.update(age,acceptedAt,reducedMotion.matches);
    if(age>1.45 && !Number.isFinite(acceptedAt)){
      const offer='戴面具的人坐到你對面，遞過來一支大麻菸。';
      if(ui['dream-line'].textContent!==offer) ui['dream-line'].textContent=offer;
      nightmare.camera.updateMatrixWorld();
      nightmare.offer.getWorldPosition(promptPosition).project(nightmare.camera);
      if(inView(promptPosition)) showInteractionPrompt('接過菸，和祂抽一口',promptPosition.x,promptPosition.y);
      else hideInteractionPrompt();
    }
    nightmare.camera.getWorldDirection(direction);
    audio.listen(nightmare.camera.position,direction,-2);
    pipeline.draw(nightmare.scene,nightmare.camera,1.04,dt);
  }

  function frame(now){
    const elapsed=last?Math.max(0,now-last):0;
    const dt=Math.min(.066,elapsed/1000);
    last=now;
    readPad(dt);
    const dialogOpen=dialogPaused();
    if(!dialogOpen) seconds+=dt;
    if(pipeline.adapt(start&&!dialogOpen&&document.visibilityState==='visible'?elapsed:0)) updateQualityControl();
    phone.update(dt);
    if(seconds>=dreamAt){dreamFrame(dt);return;}
    const statueView=statue.update(dt,player,camera,yaw,pitch);
    if(statueView) ({yaw,pitch}=statueView);
    const moved=move(dt);
    if(start){
      if(!paused()){
        if(!rescue) checkArea();
        story.update(dt,player,area,seated);
        cues.tick(dt);
      }
      if(!ui['world-map'].hidden) updateWorldMap();
      const nearBeachCamp=Math.hypot(player.x-beachCamp.x,player.z-beachCamp.z)<7;
      const objective=nearBeachCamp&&!party.guest.joined
        ? courage?'提燈旁有人。走近就能邀她一起探險。':'另一頂帳篷有營客。可以回去喝一口酒壯膽。'
        : !hasTorch&&area===0&&story.atArrival()
          ? '跟著指示去帳篷。拉開帳篷，拿箱上的手電筒。'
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
    const dip=story.aidDip()+omen.dip();
    const easeIntoChair=seated&&!reducedMotion.matches;
    camera.position.x=easeIntoChair?T.MathUtils.damp(camera.position.x,player.x,14,dt):player.x;
    camera.position.z=easeIntoChair?T.MathUtils.damp(camera.position.z,player.z,14,dt):player.z;
    const crouched=area===0 && tent.crouch(player.x,player.z);
    const eyeHeight=seated ? 1.11 : crouched ? .91 : 1.70;
    camera.position.y=T.MathUtils.damp(camera.position.y,player.y+eyeHeight+bob-dip,seated?11:17,dt);
    panic.follow(player,yaw);
    const haze=Number.isFinite(dreamAt)?Math.sin(seconds*6)*.076:0;
    camera.rotation.set(pitch-dip*.86,-yaw,haze,'YXZ');
    panic.lookDown(camera,seconds,reducedMotion.matches);
    const rescueAge=story.rescueAge();
    if(rescueAge>=rescueEnd+codaEnd){
      ui.playing.hidden=true;
      ui.ending.hidden=false;
      ui.restart.focus();
      audio.finish();
      render.setAnimationLoop(null);
      waitForRestart();
      return;
    }
    let sequenceView;
    if(rescueAge>=0){
      if(!rescue){
        rescue=buildRescue(scene);
        setWorldMap(false);
        ui.world.classList.add('rescuing');
        keys.clear();
        pointerKeys.clear();
        drag=null;
        flashlight.intensity=0;
      }
      if(rescueAge<rescueEnd){
        sequenceView=rescue.update(rescueAge,camera,reducedMotion.matches);
        if(rescueAge>=moonHitAt){
          ui['wake-veil'].hidden=false;
          ui['wake-veil'].style.opacity=T.MathUtils.smoothstep(rescueAge,moonHitAt+.05,moonHitAt+.27);
        }
      }else{
        if(!coda){
          rescue.hide();
          for(const person of party.people) party.returnToSeat(person);
          coda=buildCoda(landscape.packShelters);
        }
        const codaAge=rescueAge-rescueEnd;
        const waking=1-T.MathUtils.smoothstep(codaAge,.10,reducedMotion.matches?.91:1.9);
        const dissolve=T.MathUtils.smoothstep(codaAge,classroomAt-.49,classroomAt)*
          (1-T.MathUtils.smoothstep(codaAge,classroomAt+.09,classroomAt+.81));
        ui['wake-veil'].style.opacity=Math.max(waking,dissolve);
        sequenceView=coda.update(codaAge,camera,reducedMotion.matches);
      }
    }
    const viewCamera=sequenceView?.camera??camera;
    viewCamera.getWorldDirection(direction);
    const mood=sequenceView?.classroom?'class':sequenceView?.moon?'moon':rescue?'rescue':area===4||area===basementArea?'cellar':area>=3?'house'
      : area>=1?'woods':story.tension();
    audio.listen(viewCamera.position,direction,sequenceView?.classroom?8:sequenceView?.moon?9:area,mood);
    landscape.update(seconds,camera,seconds<disturbedUntil||story.fireFlicker(),story.daybreak());
    house.update(seconds,dt);
    if(!ui['phone-view'].open && !statue.busy()){
      followGuest();
      party.update(seconds,dt,player,stepGuest);
    }
    const jolt=haunting.update(seconds,camera,player,direction);
    if(!rescue && !reducedMotion.matches) camera.rotateZ(jolt*.085);
    if(start) updateInteractionPrompt();
    showLightGuide();
    const exposure=sequenceView?.classroom ? .98 : sequenceView?.moon ? 1.04 : area>=3 ? 1.31 : 1.18;
    pipeline.draw(sequenceView?.scene??(area===basementArea?basement.scene:scene),viewCamera,exposure,dt,rescue?null:haunting.overlay);
  }

  function updateWorldMap(){
    const location=ui.area.textContent;
    if(ui['world-map-area'].textContent!==location) ui['world-map-area'].textContent=location;
    drawWorldMap(player,yaw,area>=3?floorAt(player.x,player.surface):null);
  }

  function setWorldMap(open){
    ui['world-map'].hidden=!open;
    ui['map-button'].setAttribute('aria-expanded',String(open));
    if(open) updateWorldMap();
  }

  function toggleWorldMap(){
    if(!start || rescue || Number.isFinite(dreamAt) || paused()) return;
    setWorldMap(ui['world-map'].hidden);
  }

  function surveyMap(){
    if(!start || rescue || Number.isFinite(dreamAt) || paused()) return;
    plot(area>=4?5:area>=2?4:area===1?3:1);
    ui['map-panel'].showModal();
    clearMovement();
  }

  ui.start.onclick=()=>{
    start=true;
    ui.intro.hidden=true;
    ui.playing.hidden=false;
    ui['map-button'].hidden=false;
    ui.immersive.hidden=false;
    ui.touch.hidden=!touch.matches;
    if(!soundChosen) void soundToggle();
    notify(`靠近物件或旅伴，看向對方，再按 ${keyName('E','A')} 互動。先跟指示去帳篷拿手電筒。`,6.3);
    if(padMode) setTimeout(()=>{
      if(audio.blocked() && !rescue && !dreaming && seconds>dialogueUntil) notify('瀏覽器還沒開放聲音。用滑鼠點一下畫面就會打開。',6);
    },6500);
  };
  ui.sound.onclick=soundToggle;
  ui.torch.onclick=torchToggle;
  ui.immersive.onclick=ui['exit-immersive'].onclick=toggleImmersive;
  ui.quality.onchange=()=>{
    pipeline.select(ui.quality.value);
    updateQualityControl();
  };
  ui['map-button'].onclick=toggleWorldMap;
  ui['fold-map'].onclick=()=>setWorldMap(false);
  ui['survey-map'].onclick=surveyMap;
  ui['close-map'].onclick=()=>ui['map-panel'].close();
  ui.restart.onclick=()=>location.reload();
  ui.stand.onclick=standUp;
  ui.action.onclick=()=>{
    if(ui['interaction-prompt'].hidden) return;
    if(dreaming){
      acceptedAt=seconds-dreamAt;
      hideInteractionPrompt();
      ui['dream-line'].textContent='你們共抽了一口。煙裡有人用柏川的聲音叫你。';
      audio.event('breath',nightmare.camera.position);
      return;
    }
    usePoint(selected);
  };

  // A controller press may not count as the gesture browsers need before playing sound.
  for(const type of ['pointerup','keydown']) window.addEventListener(type,event=>{
    if(event.target!==ui.sound) audio.unblock();
  });
  for(const type of ['pointerdown','keydown']) window.addEventListener(type,()=>setPadMode(false),true);
  window.addEventListener('keydown',event=>{
    if(!start || paused() || event.altKey || event.ctrlKey || event.metaKey) return;
    const c=event.code;
    if(event.target===ui.quality && (c.startsWith('Arrow') || c==='Space')) return;
    if(c==='Escape' && !ui['world-map'].hidden){setWorldMap(false);return;}
    if(c==='Escape' && immersive && !document.fullscreenElement) setImmersive(false);
    if(rescue) return;
    if(c==='Space' && seated && !dreaming){event.preventDefault();standUp();return;}
    if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight'].includes(c)){
      keys.add(c);
      if(c.startsWith('Arrow')) event.preventDefault();
    }
    if(event.repeat) return;
    if(c==='KeyE') ui.action.click();
    if(c==='KeyF') torchToggle();
    if(c==='Digit1' || c==='Numpad1') toggleWorldMap();
    if(c==='KeyM') surveyMap();
    if(c==='KeyI') void toggleImmersive();
  });
  document.addEventListener('fullscreenchange',()=>{
    if(immersive && document.fullscreenElement!==ui.world) setImmersive(false);
    else resize();
  });
  window.addEventListener('keyup',event=>keys.delete(event.code));
  window.addEventListener('blur',()=>{keys.clear();pointerKeys.clear();});
  document.addEventListener('visibilitychange',()=>{last=0;pipeline.adapt(0);});
  render.domElement.addEventListener('pointerdown',event=>{
    if(!start || rescue || dreaming || drag || paused()) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
    render.domElement.setPointerCapture(event.pointerId);
  });
  render.domElement.addEventListener('pointermove',event=>{
    if(event.pointerId!==drag?.id) return;
    if(!drag.moved && Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<=5) return;
    drag.moved=true;
    yaw+=(event.clientX-drag.x)*.0047;
    omen.observeTurn(yaw);
    pitch=clamp(pitch-(event.clientY-drag.y)*.0039,-1.04,1.08);
    drag.x=event.clientX;drag.y=event.clientY;
  });
  render.domElement.addEventListener('pointerup',event=>{
    if(event.pointerId!==drag?.id || drag.moved || event.button!==0 || Number.isFinite(dreamAt)) return;
    clickProp(event.clientX,event.clientY);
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
  camera.position.set(player.x,player.y+1.70,player.z);
  frame(performance.now());
  render.setAnimationLoop(frame);
  ui.start.disabled=false;
  ui.start.textContent='走進營地';
}

try{
  const galleryModel=new URLSearchParams(window.location?.search??'').get('ghosts');
  if(galleryModel!==null) showGhostGallery(ui.world,galleryModel);
  else beginWorld();
}catch(error){
  ui.error.hidden=false;
  ui.start.textContent='場景無法載入';
  console.error(error);
}
