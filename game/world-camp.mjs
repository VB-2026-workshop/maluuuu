import * as T from 'three';
import { box } from './world-coast.mjs';
import { beachCamp, camp, campSeats, campTable, groundHeight } from './world-layout.mjs';
import { solid, textureMaterial } from './world-materials.mjs';

export const companions=[
  {seat:1,name:'柏川',look:'bucket',width:.91,jacket:0xb2844d,hat:0x84745a,lines:[
    '台北那群還卡在雪隧。我們先吃，盤子在桌上。',
    '剛才我往林子裡喊『到了』，裡面有人也說『到了』。聲音跟我一樣。',
    '有一路是木樁，有一路沿著舊網走。起霧的時候，走過的地方看起來都一樣。',
  ]},
  {seat:2,name:'夏禾',look:'ponytail',width:.83,jacket:0x894d48,hat:0x392a29,lines:[
    '我阿嬤說過，颱風天那棟屋會亮五盞燈。第五盞是留給從海裡回來的人。',
    '上一次有人問屋裡住誰，我阿嬤說，別站在窗前問。裡頭聽得見。',
    '如果看見林裡那個戴面具的，先別叫他。他會用你朋友的聲音回你。',
  ]},
  {seat:4,name:'山仔',look:'knit',width:1.19,jacket:0x687454,hat:0x665044,lines:[
    '桌上還有烤飯糰跟啤酒。幫我留一口就好。',
    '火剛才自己矮了一截。你也有聽到海風裡那聲咳嗽嗎？',
    '我本來擺了四張椅子。你回頭數一下。',
  ]},
];

export function createPerson(scene,seat,person,faceToward=camp){
  const body=new T.Group(), head=new T.Group(), legs=[];
  const fabric=solid(person.jacket,{flatShading:true}), pants=solid(0x2c3330);
  const skin=solid(0x9c7460), hair=solid(person.hat);
  const ellipsoid=new T.IcosahedronGeometry(1,1);
  function shape(parent,material,x,y,z,sx,sy,sz){
    const mesh=new T.Mesh(ellipsoid,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(sx,sy,sz);
    parent.add(mesh);
    return mesh;
  }
  body.position.set(seat.x,groundHeight(seat.x,seat.z),seat.z);
  body.rotation.y=Math.atan2(faceToward.x-seat.x,faceToward.z-seat.z);
  body.scale.x=person.width??1;
  const stature=1.85/(person.look==='bucket'||person.look==='knit'?1.673:1.672);
  const torso=shape(body,fabric,0,.70,-.06,.25,.29,.15);
  for(const side of [-1,1]){
    const thigh=shape(body,pants,side*.118,.48,.12,.115,.10,.24);
    const shin=shape(body,pants,side*.125,.25,.30,.085,.24,.085);
    const foot=shape(body,hair,side*.125,.07,.36,.10,.068,.16);
    const upper=shape(body,fabric,side*.24,.67,.065,.078,.194,.084);
    const forearm=shape(body,fabric,side*.20,.53,.18,.079,.075,.151);
    forearm.rotation.y=-side*.28;
    const hand=shape(body,skin,side*.15,.52,.31,.066,.044,.081);
    legs.push({thigh,shin,foot,upper,forearm,hand});
  }
  head.position.set(0,1.015,-.025);
  shape(head,skin,0,0,0,.122,.158,.116);
  shape(head,skin,.003,-.002,.106,.034,.043,.045);
  shape(head,hair,0,.082,-.012,.131,.095,.122);
  if(person.look==='bucket'){
    shape(head,hair,0,.100,.007,.174,.028,.176);
    shape(head,hair,0,.133,-.011,.112,.044,.110);
  }else if(person.look==='knit'){
    shape(head,hair,0,.100,-.004,.136,.073,.121);
    shape(head,hair,0,-.079,.053,.105,.065,.071);
  }else if(person.look==='ponytail'){
    shape(head,hair,.042,-.104,-.116,.054,.155,.055).rotation.z=.21;
  }else if(person.look==='glasses'){
    for(const side of [-1,1]){
      shape(head,hair,side*.086,-.068,-.020,.047,.125,.080);
      const lens=new T.Mesh(new T.TorusGeometry(.035,.006,7,15),solid(0x544038));
      lens.position.set(side*.046,.024,.120);
      head.add(lens);
    }
    box(head,hair,0,.027,.125,.038,.007,.011);
    box(head,solid(0xa46c58),0,-.132,-.036,.235,.074,.186);
  }else if(person.cap!==false){
    shape(head,hair,0,.064,.058,.126,.019,.122);
  }else{
    for(const sign of [-1,1]) shape(head,hair,sign*.082,-.06,-.036,.064,.126,.078);
    shape(head,hair,.054,.067,.068,.060,.038,.057);
  }
  for(const sign of [-1,1]) {
    shape(head,hair,sign*.049,.027,.101,.025,.008,.012);
    shape(head,hair,sign*.049,.047,.094,.035,.006,.013);
  }
  shape(head,solid(0x4b3326),0,-.074,.099,.030,.008,.010);
  body.add(head);
  scene.add(body);
  return {body,head,pose(standing,time,stride){
    body.scale.y=T.MathUtils.lerp(1,stature,standing);
    torso.position.y=.70+standing*.47;
    head.position.y=1.015+standing*.48+Math.abs(stride)*.016;
    for(const [i,{thigh,shin,foot,upper,forearm,hand}] of legs.entries()){
      const step=i===0?stride:-stride;
      thigh.position.set((i-.5)*.236,.48+standing*.21,.12*(1-standing)+step*.11);
      thigh.rotation.x=(Math.PI*.5-step*.55)*standing;
      shin.position.set((i-.5)*.25,.25+standing*.038,.30*(1-standing)+step*.25);
      shin.rotation.x=-.18+standing*(.18-step*.44);
      foot.position.set((i-.5)*.25,.07+Math.max(0,step)*.09,.36*(1-standing)+step*.30+standing*.055);
      upper.position.y=.67+standing*.43;
      upper.rotation.x=-.42+standing*(.42+step*.39);
      forearm.position.set((i-.5)*.40,.53+standing*.34,.18*(1-standing)-step*.10);
      forearm.rotation.x=standing*Math.PI/2;
      hand.position.set((i-.5)*(.30+standing*.14),.52+standing*.19,.31*(1-standing)-step*.19+.017*Math.sin(time+i));
    }
  }};
}

export function buildCampParty(scene){
  const cloth=textureMaterial('linen',0x796c50,1.8);
  const metal=solid(0x4f544d), enamel=solid(0xc2b09a), dark=solid(0x5b5d46);
  const table=new T.Group();
  table.position.set(campTable.x,groundHeight(campTable.x,campTable.z),campTable.z);
  box(table,cloth,0,.68,0,2.64,.10,.74);
  for(const x of [-1.12,1.12]) for(const z of [-.25,.25]){
    box(table,metal,x,.35,z,.049,.64,.049).rotation.z=x*.07;
  }
  scene.add(table);

  const cylinder=(material,x,y,z,radius,height,top=radius)=>{
    const mesh=new T.Mesh(new T.CylinderGeometry(top,radius,height,12),material);
    mesh.position.set(x,y,z);
    table.add(mesh);
    return mesh;
  };
  const grains=textureMaterial('sand',0xd2ac70);
  const seaweed=solid(0x2d352a);
  const foodX=-.98,drinksX=.28,front=.12;
  const tray=cylinder(enamel,foodX,.748,front,.244,.047);
  const rice=Array.from({length:4},(_,i)=>{
    const portion=new T.Group();
    portion.position.set(foodX+(i%2-.5)*.18,.802,(Math.floor(i/2)-.5)*.17+front);
    portion.rotation.y=i*.3-.48;
    box(portion,grains,0,0,0,.15,.067,.119);
    box(portion,seaweed,0,.031,.007,.088,.01,.122);
    table.add(portion);
    return portion;
  });
  const glass=solid(0x72582d,{roughness:.35,metalness:.25}), label=solid(0xd5bf80);
  const bottle=cylinder(glass,drinksX,.85,front,.052,.23);
  cylinder(glass,drinksX,1.005,front,.048,.08,.026);
  cylinder(glass,drinksX,1.09,front,.026,.104);
  cylinder(enamel,drinksX,1.145,front,.028,.014);
  cylinder(label,drinksX,.85,front,.053,.075);
  const radio={x:23.96,z:54.62};
  const radioBase=groundHeight(radio.x,radio.z);
  radio.promptY=radioBase+.57;
  const wood=textureMaterial('wood',0x6d5234);
  box(scene,wood,radio.x,radioBase+.23,radio.z,.48,.46,.36);
  box(scene,dark,radio.x,radioBase+.57,radio.z,.29,.20,.17);
  const radioFace=solid(0x8d8166), radioPilot=solid(0x644b28,{emissive:0xd68537,emissiveIntensity:.16});
  for(let i=0;i<5;i++) box(scene,radioFace,radio.x-.12+i*.025,radioBase+.58,radio.z+.091,.011,.080,.010);
  box(scene,radioPilot,radio.x+.083,radioBase+.587,radio.z+.092,.073,.029,.012);
  box(scene,metal,radio.x+.111,radioBase+.775,radio.z-.027,.013,.36,.013).rotation.z=-.28;
  const film={x:27.08,z:55.33};
  const print=box(table,enamel,film.x-table.position.x,.743,film.z-table.position.z,.139,.006,.110);
  print.rotation.y=.27;
  const photo=box(table,solid(0x515d53),film.x-table.position.x,.749,film.z-table.position.z+.009,.111,.004,.079);
  photo.rotation.y=.27;
  const toast={x:28.45,z:55.31};
  const breadBag=new T.Group();
  breadBag.position.set(toast.x-table.position.x,.736,toast.z-table.position.z);
  breadBag.rotation.y=-.28;
  table.add(breadBag);
  const crust=solid(0xae7743),crumb=solid(0xd8b984);
  for(let slice=0;slice<5;slice++){
    const x=(slice-2)*.032;
    box(breadBag,crust,x,.064,0,.027,.126,.128);
    box(breadBag,crumb,x,.124,0,.025,.011,.105);
  }
  box(breadBag,solid(0xdad4b5,{transparent:true,opacity:.27,depthWrite:false,roughness:.29}),0,.066,0,.175,.144,.141);
  box(breadBag,solid(0x593c2f),.096,.086,.014,.041,.035,.061).rotation.x=.37;
  const cooler={x:27.88,z:56.18};
  const iceY=groundHeight(cooler.x,cooler.z);
  cooler.promptY=iceY+.41;
  box(scene,solid(0x725b44),cooler.x,iceY+.20,cooler.z,.57,.37,.44);
  const lid=box(scene,enamel,cooler.x,iceY+.411,cooler.z,.60,.052,.46);
  table.updateWorldMatrix(true,true);
  const hit=(item,extra)=>new T.Box3().setFromObject(item).expandByScalar(extra);
  film.clickBox=hit(print,.10);
  toast.clickBox=hit(breadBag,.08);
  const food={x:table.position.x+foodX,z:table.position.z+front,clickBox:hit(tray,.13)};
  const drinks={x:table.position.x+drinksX,z:table.position.z+front,clickBox:hit(bottle,.145)};

  const people=companions.map(({seat,...person})=>({
    ...person,...campSeats[seat],...createPerson(scene,campSeats[seat],person),
    line:0,speakingUntil:0,standing:0,route:[],leaving:false,
  }));
  const beachSeat={x:beachCamp.x-.58,z:beachCamp.z-.88};
  const visitor={name:'若晴',look:'glasses',width:.98,jacket:0x456976,hat:0x302b2d};
  const guest={...visitor,...beachSeat,...createPerson(scene,beachSeat,visitor,beachCamp),
    speakingUntil:0,standing:0,route:[],leaving:false,joined:false,y:groundHeight(beachSeat.x,beachSeat.z)};
  box(scene,wood,beachSeat.x,guest.y+.19,beachSeat.z,.76,.39,.58);
  const guestLight=new T.PointLight(0xe0ae73,0,3.8,2);
  guestLight.position.set(.19,.89,.13);
  guest.body.add(guestLight);
  const allPeople=[...people,guest];
  const caller=people[2];
  const lostPhone={x:caller.x+.13,z:caller.z+.14};
  const phoneBase=groundHeight(caller.x,caller.z)+.455;
  const phone=new T.Group();
  phone.position.set(lostPhone.x,phoneBase,lostPhone.z);
  phone.rotation.y=.34;
  phone.visible=false;
  box(phone,metal,0,0,0,.076,.025,.133);
  const screenCanvas=document.createElement('canvas');
  screenCanvas.width=96;
  screenCanvas.height=164;
  const screenPaint=screenCanvas.getContext('2d');
  const screenTexture=new T.CanvasTexture(screenCanvas);
  screenTexture.colorSpace=T.SRGBColorSpace;
  const phoneScreen=solid(0x191e24,{emissive:0xffffff,emissiveMap:screenTexture,emissiveIntensity:1.28});
  const screen=new T.Mesh(new T.PlaneGeometry(.067,.117),phoneScreen);
  screen.rotation.x=-Math.PI/2;
  screen.position.y=.014;
  phone.add(screen);
  scene.add(phone);
  phone.updateWorldMatrix(true,true);
  lostPhone.clickBox=new T.Box3().setFromObject(phone).expandByScalar(.056);
  let phoneWallpaper,phoneState='locked';
  function paintPhone(){
    const {width,height}=screenCanvas;
    screenPaint.fillStyle='#16252a';
    screenPaint.fillRect(0,0,width,height);
    if(phoneWallpaper) screenPaint.drawImage(phoneWallpaper,0,27,width,height-27);
    screenPaint.fillStyle=phoneState==='ringing'?'#204653d9':'#101c24ad';
    screenPaint.fillRect(0,0,width,height);
    screenPaint.fillStyle='#eff3ee';
    screenPaint.textAlign='center';
    screenPaint.font='22px sans-serif';
    screenPaint.fillText(phoneState==='ringing'?'夏禾':'23:41',width/2,43);
    if(phoneState!=='locked'){
      screenPaint.fillStyle='#dae4dc';
      screenPaint.font='12px sans-serif';
      screenPaint.fillText(phoneState==='ringing'?'來電中':'未接來電',width/2,65);
    }
    screenTexture.needsUpdate=true;
  }
  const sideLight=new T.PointLight(0xf8bea0,3.3,4.0,2);
  sideLight.position.set(table.position.x,table.position.y+1.5,table.position.z-.45);
  scene.add(sideLight);
  const tracks=new T.Group();
  tracks.visible=false;
  const printMaterial=new T.MeshStandardMaterial({color:0x212524,roughness:.81,transparent:true,opacity:.65,polygonOffset:true,polygonOffsetFactor:-2});
  const sole=new T.CircleGeometry(1,10);
  for(let i=0;i<7;i++){
    const x=28.65+(i%2)*.26+i*.09, z=54.9-i*.45;
    const mark=new T.Mesh(sole,printMaterial);
    mark.position.set(x,groundHeight(x,z)+.025,z);
    mark.rotation.set(-Math.PI/2,0,.31+i%2*.23);
    mark.scale.set(.081,.142,1);
    tracks.add(mark);
  }
  scene.add(tracks);

  return {
    people,guest,
    radio,film,toast,cooler,lostPhone,
    food,drinks,
    revealTracks(){tracks.visible=true;},
    tuneRadio(on){radioPilot.emissiveIntensity=on?1.65:.06;},
    recruitGuest(){guest.joined=true;guest.standing=.55;guestLight.intensity=1.55;},
    leavePhone(){phone.visible=true;paintPhone();},
    setPhoneWallpaper(image){phoneWallpaper=image;paintPhone();},
    setPhoneState(state){phoneState=state;paintPhone();},
    openCooler(){lid.rotation.x=-.42;lid.position.y=iceY+.47;},
    returnToSeat(person){
      const seat=campSeats[companions.find(companion=>companion.name===person.name).seat];
      person.x=seat.x;
      person.z=seat.z;
      person.route=[];
      person.leaving=false;
      person.standing=0;
      person.body.visible=true;
      person.body.rotation.y=Math.atan2(camp.x-seat.x,camp.z-seat.z);
    },
    walk(person,path,leaving=false){
      person.route=path.slice();
      person.leaving=leaving;
    },
    blocks(x,z,player){
      return Math.abs(x-table.position.x)<1.44 && Math.abs(z-table.position.z)<.48
        || allPeople.some(person=>{
          if(!person.body.visible || person===guest && guest.joined) return false;
          const next=Math.hypot(x-person.x,z-person.z);
          return next<.38 && next<Math.hypot(player.x-person.x,player.z-person.z);
        });
    },
    takeFood(){
      const serving=rice.find(portion=>portion.visible);
      if(serving) serving.visible=false;
      return Boolean(serving);
    },
    update(time,dt,player,stepGuest){
      if(phone.visible) phoneScreen.emissiveIntensity=phoneState==='ringing'?1.65:1.12;
      for(const [i,person] of allPeople.entries()){
        if(!person.body.visible) continue;
        const target=person.route[0];
        if(target && person===guest && guest.joined){
          const [tx,tz]=target;
          const dx=tx-guest.x,dz=tz-guest.z, distance=Math.hypot(dx,dz);
          if(distance<.035) guest.route.shift();
          else{
            const fraction=Math.min(1,3.39*dt/distance);
            const nextX=guest.x+dx*fraction,nextZ=guest.z+dz*fraction;
            const closest=Math.hypot(nextX-player.x,nextZ-player.z);
            if(closest>1.03 || closest>Math.hypot(guest.x-player.x,guest.z-player.z)){
              stepGuest(nextX,guest.z);
              stepGuest(guest.x,nextZ);
              guest.body.rotation.y=Math.atan2(dx,dz);
            }
          }
        }else if(target){
          const [tx,tz,ty]=target;
          const dx=tx-person.x,dz=tz-person.z,distance=Math.hypot(dx,dz);
          const amount=Math.min(distance,(person.leaving?2.24:2.81)*dt);
          if(distance>.03){
            const nextX=person.x+dx/distance*amount, nextZ=person.z+dz/distance*amount;
            const closest=Math.hypot(nextX-player.x,nextZ-player.z);
            if(person.leaving || closest>.71 || closest>Math.hypot(person.x-player.x,person.z-player.z)){
              person.x=nextX;
              person.z=nextZ;
              if(Number.isFinite(ty)) person.y=T.MathUtils.lerp(person.y,ty,amount/distance);
            }
            person.body.rotation.y=Math.atan2(dx,dz);
          }
          if(distance<.10){
            if(Number.isFinite(ty)) person.y=ty;
            person.route.shift();
            if(person.leaving && !person.route.length) person.body.visible=false;
          }
        }
        if(!person.body.visible) continue;
        const {x,z,body,head,speakingUntil}=person;
        person.standing=T.MathUtils.damp(person.standing,target||person.standing>.5?1:0,6,dt);
        body.position.set(x,person===guest?person.y:groundHeight(x,z),z);
        person.pose(person.standing,time,target?Math.sin(time*12+i):0);
        const close=Math.hypot(player.x-x,player.z-z)<3;
        const turn=Math.atan2(player.x-x,player.z-z)-body.rotation.y;
        const wrapped=Math.atan2(Math.sin(turn),Math.cos(turn));
        const speaking=speakingUntil>time;
        head.rotation.y=T.MathUtils.damp(head.rotation.y,close?T.MathUtils.clamp(wrapped,-.9,.9):Math.sin(time*.85+i)*.24,6,dt);
        head.rotation.x=(speaking?.084:.023)*Math.sin(time*(speaking?15:1.37)+i);
        body.rotation.z=Math.sin(time*.95+i)*.017;
      }
    },
  };
}
