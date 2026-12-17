import * as T from 'three';
import { box } from './world-coast.mjs';
import { camp, door, forestRescueSite as forestBody, groundHeight, playerChair } from './world-layout.mjs';
import { glowMaterial, randomSeed, solid, textureMaterial } from './world-materials.mjs';
import { rescueCarryAt, rescueEnd } from './world-rescue.mjs';
import { moonHitAt,moonJumpAt,moonSceneAt } from './world-moon.mjs';
import { campPackedAt, codaEnd } from './world-coda.mjs';
import { classroomAt, classroomScareAt, classroomTurnAt, emptyDeskAt, rearChair } from './world-classroom.mjs';

const upperBody={x:2.02,y:1.5,z:2.29};
const recorder={x:1.85,y:upperBody.y,z:2.99};
const register={x:2.50,y:-1.50,z:2.60};
const deed={x:-2.50,y:6,z:.21,promptY:6.83};
const lastLamp={x:-2.54,y:6,z:-1.37,promptY:6.97};

function marker(scene,x,y,z,color,strength,reach){
  const light=new T.PointLight(color,strength,reach,2);
  light.position.set(x,y,z);
  const glow=new T.Sprite(glowMaterial(color));
  glow.position.copy(light.position);
  glow.scale.set(.57,.57,1);
  const group=new T.Group();
  group.add(light,glow);
  scene.add(group);
  return group;
}

function bodyScene(scene,point,clothes,seed){
  const rng=randomSeed(seed), set=new T.Group(), body=new T.Group();
  const cloth=textureMaterial('linen',clothes);
  const skin=textureMaterial('ceramic',0x919087);
  const bruised=textureMaterial('ceramic',0x553a38);
  const shadow=solid(0x221c1b);
  const blood=solid(0x491919,{roughness:.66});
  const denim=textureMaterial('linen',0x2e3431);
  const ellipsoid=new T.IcosahedronGeometry(1,1);
  function shape(parent,mat,x,y,z,w,h,d,rot=0){
    const mesh=new T.Mesh(ellipsoid,mat);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    mesh.rotation.y=rot;
    parent.add(mesh);
    return mesh;
  }
  const outdoors=point.y===undefined;
  let netMesh;
  let impact=-Infinity, revivedAt=Infinity;
  const drops=[];
  set.position.set(point.x,point.y??groundHeight(point.x,point.z),point.z);
  set.rotation.y=outdoors?.78:.31;
  body.position.set(0,outdoors?.17:.25,0);
  body.rotation.z=outdoors?.11:-.19;
  const chest=shape(body,cloth,0,.018,.19,.26,.155,.42);
  const head=new T.Group();
  head.position.set(outdoors?-.20:.20,.04,.67);
  head.rotation.set(outdoors?.76:-.25,outdoors?-.65:1.50,1.18);
  shape(head,skin,0,0,0,.128,.154,.124);
  shape(head,shadow,.01,.048,-.059,.134,.122,.116);
  shape(head,bruised,.041,-.041,.097,.074,.092,.044);
  for(const sign of [-1,1]){
    shape(head,shadow,sign*.048,.026,.109,.030,.016,.015);
    shape(head,skin,sign*.046,.028,.114,.014,.007,.010);
    shape(body,denim,sign*.12,-.012,-.33,.12,.10,.36,sign*(outdoors?.31:.52));
    shape(body,denim,sign*.27,-.022,-.65,.089,.085,.25,-sign*.36);
    shape(body,shadow,sign*.22,-.015,-.89,.090,.077,.159,sign*.48);
    shape(body,cloth,sign*.27,.033,.26,.109,.104,.28,sign*.46);
    const raised=sign>0 && outdoors;
    shape(body,cloth,sign*.47,raised?.15:.008,sign>0?.13:.44,.076,.080,.245,sign*1.1).rotation.z=raised?.37:.03;
    shape(body,bruised,sign*.64,raised?.22:.014,sign>0?.06:.51,.068,.050,.107,sign*1.2);
  }
  body.add(head);
  set.add(body);
  const torsoTear=shape(body,shadow,-.056,chest.position.y+.124,.18,.137,.038,.181,.42);
  for(let i=0;i<5;i++){
    box(torsoTear,blood,(i-2)*.19,.29,0,.11,.41,1.56).rotation.y=.29-i*.12;
  }
  for(let i=0;i<26;i++){
    const angle=rng()*6.29, distance=rng()**1.35;
    const x=Math.cos(angle)*distance*.75, z=Math.sin(angle)*distance*.78+.44;
    const y=outdoors?groundHeight(point.x+x,point.z+z)-set.position.y+.03:.024;
    shape(set,blood,x,y+i*.0008,z,.048+(1-distance)*rng()*.23,.013,.030+rng()*.14,rng()*6.28);
  }
  if(outdoors){
    const net=[];
    for(let x=-.72;x<.64;x+=.15) for(let z=-.93;z<.92;z+=.15){
      const crown=(xx,zz)=>.07+.32*Math.exp(-xx*xx*8-zz*zz*2.1);
      net.push(x,crown(x,z),z,x+.15,crown(x+.15,z+.15),z+.15);
      if(rng()>.14) net.push(x+.15,crown(x+.15,z),z,x,crown(x,z+.15),z+.15);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(net,3));
    netMesh=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0x857360}));
    set.add(netMesh);
    box(set,solid(0xa48953,{metalness:.48}),.64,.067,.66,.14,.038,.099).rotation.y=.4;
  }else{
    for(let i=0;i<11;i++){
      const shard=shape(set,solid(0x627879,{metalness:.23}),rng()-.5,.033+rng()*.014,rng()*.60+.23,.026+rng()*.044,.018,.064,rng()*6.28);
      shard.rotation.x=rng()*.61;
    }
    for(let i=0;i<26;i++){
      const angle=rng()*Math.PI*2, speed=.26+rng()*1.08;
      const drop=shape(set,solid(0x791c20,{roughness:.30}),0,0,0,.019,.022,.019);
      drop.visible=false;
      drops.push({drop,x:Math.cos(angle)*speed,z:Math.sin(angle)*speed,y:1.05+rng()*1.45});
    }
  }
  const light=marker(scene,point.x+(outdoors?.73:-.29),set.position.y+.23,point.z+.64,outdoors?0xcc9c62:0x68a69e,outdoors?3.4:1.95,4.0);
  scene.add(set);
  set.visible=light.visible=false;
  return {
    show(){set.visible=light.visible=true;},
    hide(){set.visible=light.visible=false;},
    strike(time){impact=time;},
    revive(time){
      revivedAt=time;
      netMesh.visible=false;
      torsoTear.visible=false;
    },
    update(time){
      if(!set.visible) return;
      const hit=time-impact;
      const jolt=hit<.45?Math.sin(hit*15)*Math.max(0,1-hit/.45):0;
      const breathing=Number.isFinite(revivedAt)?.025+.031*Math.sin((time-revivedAt)*3.8):0;
      chest.scale.y=.155-jolt*.038+breathing;
      body.rotation.z=(outdoors?.11:-.19)+jolt*.087+(Number.isFinite(revivedAt)?.15:0);
      head.rotation.z=1.18+jolt*.22-(Number.isFinite(revivedAt)?.38:0);
      for(const {drop,x,z,y} of drops){
        const t=Math.min(hit,y/4.9);
        drop.visible=hit>=0&&hit<.91;
        if(drop.visible) drop.position.set(x*t,Math.max(.035,.36+y*t-4.95*t*t),.29+z*t);
      }
    },
  };
}

export function buildStory(scene,party,audio,notify,cues,inspectPhone,loungeClue,hasSeenStatue,basement,sitDown){
  const [acen,feather,kuei]=party.people;
  const corpseOutside=bodyScene(scene,forestBody,kuei.jacket,937);
  const corpseInside=bodyScene(scene,upperBody,acen.jacket,351);
  const tapeDeck=new T.Group();
  tapeDeck.position.set(recorder.x,recorder.y,recorder.z);
  tapeDeck.rotation.y=.11;
  box(tapeDeck,solid(0x333332),0,.054,0,.28,.108,.18);
  box(tapeDeck,solid(0x888071),-.045,.109,0,.14,.012,.12);
  box(tapeDeck,solid(0x3f3832),-.045,.116,0,.104,.006,.041);
  const playLight=solid(0xb19463,{emissive:0xeeb770,emissiveIntensity:0});
  box(tapeDeck,playLight,.093,.112,-.038,.043,.02,.034);
  tapeDeck.visible=false;
  scene.add(tapeDeck);
  const recorderHitBox=new T.Box3().setFromObject(tapeDeck).expandByScalar(.065);
  const paper=textureMaterial('sand',0xb7a584);
  const timber=textureMaterial('wood',0x6d523b);
  box(scene,timber,deed.x,6.41,deed.z,.48,.76,.34);
  box(scene,paper,deed.x,6.821,deed.z,.34,.024,.23).rotation.y=.29;
  const lanternFrame=solid(0x41372a,{metalness:.48});
  const lantern=box(scene,solid(0xa68957,{emissive:0xeaa34c,emissiveIntensity:.06}),
    lastLamp.x,lastLamp.promptY,lastLamp.z,.155,.226,.157);
  for(const x of [-.085,.085]) for(const z of [-.086,.086]){
    box(scene,lanternFrame,lastLamp.x+x,lastLamp.promptY,lastLamp.z+z,.025,.24,.025);
  }
  for(const y of [-.127,.127]) box(scene,lanternFrame,lastLamp.x,lastLamp.promptY+y,lastLamp.z,.214,.035,.205);
  box(scene,timber,lastLamp.x,6.42,lastLamp.z,.40,.79,.36);
  const flame=marker(scene,lastLamp.x,7.02,lastLamp.z,0xeeb481,4.7,8);
  flame.visible=false;
  const lightDeed=marker(scene,deed.x,6.89,deed.z,0x937c51,1.25,3.2);

  let beat=0, clock=0, sceneAge=0, tailTimer=0, trail=[];
  let plate=false, searchedLounge=false, names=false, foundAcen=false, confession=false, ending=false;
  let departing=false, epilogueAt=Infinity, aidUntil=-Infinity, dipAt=-Infinity;
  let forestAid=0, roomAid=0;
  let crossedDoor=false;
  let tale=0, fireEnding=false, called=false, flickerUntil=0;
  let storyLineEnds=0;
  let viewer, viewerArea;
  const playerNear=(point,radius,area)=>viewerArea===area &&
    Math.hypot(viewer.x-point.x,viewer.z-point.z)<radius;
  const recordingPosition={...recorder,y:recorder.y+.12};
  const recording=[
    {at:0,text:'你按下錄音機，磁帶卡了一下。',hold:3.5,sound:'tapeClick',position:recordingPosition},
    {at:3.38,text:'第一個女人（錄音）：「你要我叫她大嫂？你對我們兩個都說過一樣的話。」',hold:7.0,sound:'recording',position:recordingPosition},
    {at:11.0,sound:'knocks',position:recordingPosition},
    {at:12.35,text:'另一個女人（錄音）：「不要敲了……他把門鎖起來了。」',hold:6.5},
    {at:18.9,text:'她們提到的房門在 3F。用地下室的鑰匙打開門，去翻窗邊的管家手記。',hold:6.0,
      effect(){foundAcen=true;}},
  ];
  const playingRecording=()=>cues.isPlaying(recording);
  const followGap=1.95;
  const campTale=[
    '夏禾：「欸，你剛才有看到樹後面那棟房子嗎？我阿嬤以前會送米去那裡。她說平常只有四盞燈。」',
    '山仔：「先講好，誰最早被嚇到誰洗烤網。柏川，你的吐司可以等一下再拆嗎？」',
    '夏禾：「有一次颱風，樓上多亮了一盞。她從門縫看到兩個女人，都在等陳董。有一個一直敲窗。」',
    '柏川：「等等，敲窗的人在屋裡嗎？我剛才往林子裡喊『到了』，有人用我的聲音回我。」',
    '夏禾：「她還說，如果在林子裡聽到有人用你的聲音叫你，先別回話。很荒謬對吧？我現在還是不敢。」',
  ];

  function storyLine(line,hold){
    const length=notify(line,hold)??0;
    storyLineEnds=clock+Math.max(hold,length+.55);
  }
  function cue(next,line,hold=6.7){
    beat=next;
    sceneAge=clock;
    storyLine(line,hold);
  }
  function greeted(person,seated=false){
    if(beat===1){
      if(seated || clock<storyLineEnds) return true;
      storyLine(`${person.name}：「坐到營火旁吧。夏禾正要講那棟房子的故事。」`,4.6);
      return true;
    }
    if(person!==feather || !beat) return false;
    if(ending){
      if(!departing){
        departing=true;
        trail=[];
        cues.play([
          {at:0,text:'夏禾看向你身後。「柏川呢？你不是上去找他了嗎？」',hold:5.1},
          {at:4.65,text:'「我試過了。」夏禾停了好一會兒。「山仔還在林子裡。我叫了救護車。我們回營地等他們。」',hold:9.1},
        ],{replace:true,duration:5.1});
      }else{
        notify('夏禾：「先回帳篷。慢慢走，有人在你後面。」',6.1);
      }
      return true;
    }
    if(beat<4){
      if(beat===2) called=true;
      notify(beat===2?'夏禾：「山仔說去林口撿柴。他怎麼連手電筒都沒拿？」'
        :'夏禾：「柏川剛去找他。我打了兩通，兩支手機都沒人接。」',7);
    }else{
      notify(plate?'夏禾：「我在門邊守著。要是樓上有人用我的聲音叫你，先看清楚。」'
          :'夏禾：「柏川跟山仔都不見了。我跟你一起找，沿著木樁或舊漁網走。」',7);
    }
    return true;
  }

  function beginDeparture(){
    party.walk(kuei,[[21.1,50.4],[20.2,47.0],[18.1,46.7]],true);
    party.leavePhone();
    cue(2,'山仔：「那堆柴都濕了欸。我去林口撿一點乾的，你們幫我留一口喝的。」',8.1);
  }

  function closeCampTale(){
    fireEnding=true;
    sceneAge=clock;
    storyLineEnds=clock+32.0;
    party.tuneRadio(true);
    const position={...party.radio,y:groundHeight(party.radio.x,party.radio.z)+.57};
    cues.play([
      {at:0,sound:'radioBroadcast',position},
      {at:.89,text:'收音機｜這裡是宜蘭海岸廣播電臺。民國五十七年九月十六日，夜間潮汐報告。',hold:8.42},
      {at:9.93,text:'收音機｜沿海風浪轉強。晚間十一時後，請關好面海的窗。',hold:6.04},
      {at:16.63,text:'收音機｜若有人敲門，請先不要應答。',hold:3.55},
      {at:20.68,text:'收音機｜門外那一位，已經站了很久。',hold:3.63},
      {at:24.92,text:'播報停了。三下敲門聲從收音機裡傳出來。',hold:2.25,effect(){flickerUntil=clock+2.5;}},
      {at:27.38,text:'山仔放下啤酒罐。「先等等。你們也聽到了嗎？」',hold:4.5,effect(){party.tuneRadio(false);}},
    ],{valid:()=>viewerArea===0,replace:true,duration:28.0});
  }

  function update(dt,player,area,seated){
    viewer=player;
    viewerArea=area;
    clock+=dt;
    playLight.emissiveIntensity=playingRecording()?1.8:roomAid===3&&clock>=aidUntil?.65:0;
    const elapsed=clock-sceneAge;
    if(!beat && (Math.hypot(player.x-camp.x,player.z-camp.z)<4.1 || player.z<49)){
      cue(1,'柏川：「從台北開下來還好沒下雨。過來坐，那個位置幫你留著。」',7.8);
    }else if(beat===1 && clock>=storyLineEnds){
      if(fireEnding && elapsed>8.5) beginDeparture();
      if(!fireEnding && seated){
        if(tale<campTale.length) storyLine(campTale[tale++],7.4);
        else closeCampTale();
      }
    }else if(beat===2 && elapsed>23 && (called || player.z<41 || elapsed>42 && area===0)){
      party.walk(acen,[[22.4,49.3],[20.4,46.9],[22.5,43.1]],true);
      cue(3,'柏川：「欸，他手機還在這。你們有聽到他剛才叫我嗎？我找一下他，有事就喊我。」',8.4);
    }else if(beat===3 && elapsed>19 && (player.z<39 || elapsed>35 && area===0)){
      kuei.body.visible=acen.body.visible=false;
      corpseOutside.show();
      flickerUntil=clock+2.1;
      cue(4,'夏禾：「柏川？山仔？欸，回一下啦……你拿手電筒照木樁，我跟你一起走。」',8.8);
    }
    if(beat>=4 && area<3 && (!crossedDoor || departing) && !Number.isFinite(epilogueAt)){
      tailTimer+=dt;
      const [tx,tz]=trail.at(-1)??[feather.x,feather.z];
      if(Math.hypot(player.x-tx,player.z-tz)>1.1) trail.push([player.x,player.z]);
      if(tailTimer>.24 && trail.length && Math.hypot(player.x-feather.x,player.z-feather.z)>followGap){
        tailTimer=0;
        if(Math.hypot(feather.x-trail[0][0],feather.z-trail[0][1])<.33) trail.shift();
        party.walk(feather,trail.slice(0,1));
      }
    }
    if(plate && area>=3 && player.z<door.z-.19 && !crossedDoor){
      crossedDoor=true;
      trail=[];
      party.walk(feather,[[door.x,door.z+.67]]);
      notify('夏禾：「我在門口等你。先看看客廳玻璃門旁那尊雕像，再找找柏川有沒有留下東西。」',8.7);
    }
    corpseOutside.update(clock);
    corpseInside.update(clock);
    lightDeed.visible=!confession&&basement.powerOn();
  }

  function attemptForestAid(){
    if(clock<aidUntil) return;
    if(forestAid===0){
      forestAid=1;
      cues.clear();
      notify('夏禾一把撥開漁網。「是山仔。叫他看看……山仔？拜託，聽得到嗎？」',6.5);
      return;
    }
    if(forestAid===4){
      notify('山仔已經能喘氣。他抓了一下你的手，請你先去找柏川。',5.5);
      return;
    }
    aidUntil=clock+.77;
    dipAt=clock;
    corpseOutside.strike(clock);
    forestAid++;
    const position={x:forestBody.x,y:groundHeight(forestBody.x,forestBody.z)+.36,z:forestBody.z};
    audio.event('aidPress',position);
    if(forestAid<4){
      notify(forestAid===2?'「山仔，聽得到我嗎？」夏禾跪在旁邊，手扶著你的肩。'
        :'夏禾突然抬起頭。「我看見他動了。再叫他一次。」',4.6);
      return;
    }
    corpseOutside.revive(clock);
    plate=true;
    cues.play([
      {at:0,text:'山仔的肩膀猛地抽了一下。夏禾愣住，然後一把抱住他。',hold:4.8},
      {at:.62,sound:'recoverBreath',position},
      {at:4.42,text:'山仔喘著說：「柏川……去找他。」他鬆開手，裡面是招待所的銅牌。',hold:7.9},
    ],{replace:true,duration:4.7});
  }

  function attemptRoomAid(){
    if(clock<aidUntil) return;
    if(!roomAid){
      roomAid=1;
      cues.clear();
      notify('柏川倒在碎玻璃旁。你蹲下來叫他的名字。剛才在林子裡，你也是這樣叫山仔的。',6.4);
      return;
    }
    dipAt=clock;
    corpseInside.strike(clock);
    const position={x:upperBody.x,y:upperBody.y+.35,z:upperBody.z};
    if(roomAid===1){
      roomAid=2;
      aidUntil=clock+.8;
      audio.event('aidPress',position);
      notify('「柏川，醒過來。我剛把山仔救回來了。」你又試了一次。',4.6);
      return;
    }
    roomAid=3;
    aidUntil=clock+2.6;
    audio.event('bloodSplash',position);
    cues.play([
      {at:0,text:'他的胸口陷了一下，血濺到你手上。他沒有動。',hold:3.8},
      {at:2.45,text:'「我到底在想什麼？剛才救回一個，就以為自己每次都辦得到嗎？」',hold:7.8},
    ],{replace:true,duration:3.0});
  }

  const points=[
    {...playerChair,reach:1.72,area:0,active:()=>departing&&!Number.isFinite(epilogueAt),priority:()=>true,
      label:()=>'坐下休息，等警察來',
      use(){
        if(Number.isFinite(epilogueAt)) return;
        sitDown();
        party.returnToSeat(feather);
        epilogueAt=clock;
        const roadside=(x,z)=>({x,y:groundHeight(x,z)+.9,z});
        cues.play([
          {at:0,text:'夏禾：「今晚發生太多事了。先坐著喘口氣，等警察來，好嗎？」',hold:5.4},
          {at:5.2,text:party.guest.joined?'若晴：「我把山仔的位置傳給救護人員了。你先休息一下，我們一起等。」'
            :'夏禾：「我把山仔在林子裡的位置告訴他們了。救護車也在路上。」',hold:6.2},
          {at:11.1,text:'天慢慢亮了。你先聽見遠處的警笛，接著看見車燈掃過沙地。',hold:6.1,
            sound:'rescueSiren',position:roadside(43,60)},
          {at:14.0,sound:'rescueSiren',position:roadside(36,59)},
          {at:18.6,sound:'rescueGravel',position:roadside(33.4,59)},
          {at:20.25,text:'柯比：「先過來，站到車燈下。你們有幾個人？」',hold:4.2,
            sound:'rescueRadio',position:roadside(26.55,55.78)},
          {at:rescueCarryAt,sound:'rescueGravel',position:roadside(27.26,52.85),effect(){corpseOutside.hide();}},
          {at:23.05,text:'救護人員從防風林把山仔抬出來。你看見毯子底下，他的胸口還在起伏。',hold:3.65},
          {at:26.71,text:'「等等，柯比？這裡是壯圍吧？」',hold:1.72},
          {at:28.45,text:'我：「欸，那隻貓……牠嘴裡怎麼有彩虹？」',hold:6.9,
            sound:'rainbowCat',position:roadside(27.82,54.14)},
          {at:36.30,text:'警笛聲越來越遠。你抬頭，月亮邊緣有個人影。',hold:3.1},
          {at:moonSceneAt+.23,sound:'moonChime',position:{x:0,y:3.3,z:-1.5}},
          {at:moonJumpAt+.32,text:'我：「等等。她手上那個……是槌子？」',hold:3.36,
            sound:'moonDrop',position:{x:.16,y:2.52,z:3.4}},
          {at:moonHitAt,sound:'moonHit',position:{x:0,y:.84,z:8.14}},
          {at:rescueEnd+1.1,text:'你猛然坐起來，摸了摸額頭。火還亮著，柏川就坐在對面。',hold:4.2},
          {at:rescueEnd+5.2,text:'夏禾：「抽完 K 你就睡著了，還一直叫我們別回頭。」',hold:5.4},
          {at:rescueEnd+11.1,text:'夏禾：「老師不是說十點上課嗎？先收帳篷。」',hold:4.8},
          {at:rescueEnd+14.55,text:'天亮了。你們把帳篷收上車，準備趕回 Vision Base 上課。',hold:4.8,
            effect(){acen.body.visible=false;
              party.walk(kuei,[[26.0,52.32],[25.45,53.7],[25.35,54.8],[26.25,57.23],[27.15,59.48]]);
              party.walk(feather,[[23.87,54.34],[24.75,55.38],[25.4,56.42],[26.08,57.55],[26.75,58.9]]);}},
          {at:rescueEnd+campPackedAt,text:'你回頭看了一眼。帳篷拆了，火邊還留著一張沒人收的椅子。',hold:4.1},
          {at:rescueEnd+23.46,text:'車開了。後座那袋吐司是柏川的。他每次說要來烤肉，就只帶這個。',hold:4.1,
            sound:'carStart',position:{x:-.6,y:.92,z:-1.5}},
          {at:rescueEnd+27.6,text:'你抬眼看向後照鏡。後座的影子，比你記得的多了一個。',hold:2.9,
            sound:'mirrorBreath',position:{x:.13,y:1.55,z:.78}},
          {at:rescueEnd+classroomAt+.65,text:'上午十點。Vision Base，建築設計課。',hold:3.05,
            sound:'classroomPaper',position:{x:1.1,y:.76,z:-2.55}},
          {at:rescueEnd+classroomAt+3.8,text:'夏禾：「你在幫誰留位子？那張桌子一直都空著啊。」',hold:3.35},
          {at:rescueEnd+classroomAt+7.3,text:'山仔：「柏川？我們班有這個人嗎？」',hold:3.25},
          {at:rescueEnd+emptyDeskAt+1.95,text:'我：「我想起來了。柏川就坐在這裡。他都把吐司擱在桌角。」',hold:6.8},
          {at:rescueEnd+classroomTurnAt,sound:'chair',position:rearChair},
          {at:rescueEnd+classroomScareAt,sound:'glassApparition',position:{...rearChair,y:1.56}},
        ],{replace:true,duration:rescueEnd+codaEnd});
      }},
    {...party.radio,reach:1.64,area:0,focus:true,
      label:()=>'轉一轉收音機',
      use(){
        if(beat===1 && clock<storyLineEnds) return;
        party.tuneRadio(true);
        const position={...party.radio,y:groundHeight(party.radio.x,party.radio.z)+.57};
        audio.event('radio',position);
        notify('收音機只收到雜訊和一小段氣象預報。夏禾招手叫你過去坐。',6.3);
      }},
    {...party.film,reach:1.76,area:0,focus:true,label:()=>'看看桌上的拍立得',
      use(){
        notify('照片是剛到壯圍時照的。大家都在鏡頭裡，最旁邊的空椅卻像楞楞地坐著一個影子。',7.8);
      }},
    {...party.toast,reach:1.76,area:0,focus:true,label:()=>'看看柏川帶來的吐司',
      use(){notify('柏川來露營烤肉只帶了吐司，還說等我們把肉烤好，他就能拿來夾。每次都這樣。',7.2);}},
    {...party.cooler,reach:1.48,area:0,focus:true,label:()=>'打開冰桶',
      use(){
        party.openCooler();
        audio.event('drink',{...party.cooler,y:groundHeight(party.cooler.x,party.cooler.z)+.45});
        notify('冰塊化了一半，底下還有一罐山仔特地留下的啤酒。',5.3);
      }},
    {x:24.62,z:52.31,reach:1.25,area:0,focus:true,label:()=>'添一根柴',
      use(){
        audio.event('firewood',{x:camp.x,y:groundHeight(camp.x,camp.z)+.38,z:camp.z});
        notify('木柴裂了一聲，火星往海的反方向飄。有人往旁邊挪了挪，讓你也能取暖。',6.4);
      }},
    {...party.lostPhone,reach:1.50,area:0,focus:true,minFacing:.45,priority:()=>true,
      active:()=>beat>=2,label:()=>'查看山仔的手機',use:inspectPhone},
    {...forestBody,reach:2.25,area:1,active:()=>beat>=4 && !(forestAid===4 && kuei.body.visible),
      label:()=>forestAid===0?'查看舊漁網下的人':forestAid===4?'確認山仔的狀況':forestAid===1?'替山仔做 CPR':'繼續急救',
      use:attemptForestAid},
    {...loungeClue,reach:1.82,area:3,focus:true,minFacing:.27,
      active:()=>plate,label:()=>searchedLounge?'再看柏川的便條':'搜索客廳茶几',
      use(){
        searchedLounge=true;
        audio.event('classroomPaper',{x:loungeClue.x,y:.94,z:loungeClue.z});
        notify('桌上有張柏川寫的便條。「剛剛有人在查房號。住宿簿在廚房的檯面上，我去樓上看看。」',9.4);
      }},
    {...register,clickBox:basement.bookHitBox,reach:1.55,area:4,label:()=>names?'已查看住宿簿'
      :hasSeenStatue()&&searchedLounge?'翻開招待所住宿簿':'查看廚房檯面上的簿子',
      active:()=>!names,
      use(){
        if(!hasSeenStatue()){
          notify('先回一樓客廳，看看玻璃拉門旁的雕像。',6.5);
          return;
        }
        if(!searchedLounge){
          notify('簿子裡只剩一串房號。先回一樓客廳，搜索玻璃拉門旁的茶几。',6.5);
          return;
        }
        if(names) return;
        names=true;
        corpseInside.show();
        tapeDeck.visible=true;
        cues.play([
          {at:0,text:'住宿簿上有秀蘭和玉鳳的房號。頁角寫著「3F 定時上鎖，鑰匙收在 B1」。你聽見背後的櫃門開了。',hold:7.4},
        ],{valid:()=>viewerArea===4,replace:true,duration:.1});
        basement.checkedBook();
      }},
    {...upperBody,reach:1.64,area:5,active:()=>names&&roomAid<3,priority:()=>true,
      label:()=>roomAid===0?'查看柏川':roomAid===1?'試著替柏川做 CPR':'再試一次',use:attemptRoomAid},
    {...recorder,reach:1.85,area:5,clickBox:recorderHitBox,active:()=>roomAid===3&&clock>=aidUntil&&!playingRecording(),
      priority:()=>!foundAcen,
      label:()=>foundAcen?'重聽柏川的錄音':'播放柏川的錄音',
      use(){
        if(playingRecording()) return;
        cues.play(recording,{valid:()=>playerNear(recorder,2.65,5),replace:true,duration:19.0});
      }},
    {...deed,reach:1.41,area:6,label:()=>'讀茶几上的管家手記',
      use(){
        if(!basement.roomOpen()){notify('先用地下室找到的鑰匙打開 3F 房門。',5.2);return;}
        if(!foundAcen){notify('紙上只剩兩個被塗掉的名字。樓下還有一段錄音沒聽完。',5.8);return;}
        confession=true;
        notify('管家記下陳董鎖住兩人的經過。「秀蘭、玉鳳，寫回她們的名字，再把窗邊那盞燈點起來。我答應過，要留一盞燈給她們回家。」',12.7);
      }},
    {...lastLamp,reach:1.25,area:6,active:()=>confession,label:()=>ending?'看看天亮前的窗':'寫回兩人的名字，點亮第五盞燈',
      use(){
        if(ending){notify('窗上只有你自己的倒影。樓下是夏禾的腳步聲。',6);return;}
        ending=true;
        flame.visible=true;
        lantern.material.emissiveIntensity=.86;
        cues.play([
          {at:0,text:'你把秀蘭和玉鳳的名字寫回簿上。窗外安靜下來，只剩風吹過屋簷。',hold:6.8},
          {at:3.12,sound:'farewell',position:{x:lastLamp.x,y:7.04,z:lastLamp.z}},
          {at:7.33,text:'哭聲逐漸遠去。樓下夏禾喊你的名字：「天要亮了。我們回去。」',hold:8.1},
        ],{replace:true,duration:7.5});
      }},
  ];
  return {
    points,greeted,update,
    interactionsLocked:()=>playingRecording() || beat===1&&viewerArea===0&&clock<storyLineEnds,
    markCalled(){called=true;},
    atArrival:()=>beat<2,
    tension:()=>beat>=2?'leaving':'camp',
    searching:()=>beat>=4,
    heardRecording:()=>foundAcen,
    responding:()=>Boolean(forestAid && forestAid<4 && playerNear(forestBody,3.1,1) ||
      roomAid && roomAid<3 && playerNear(upperBody,2.65,5)),
    aidDip:()=>Math.max(0,1-(clock-dipAt)/.47)*.16,
    daybreak(){
      const age=clock-epilogueAt;
      return age<rescueEnd?T.MathUtils.smoothstep(age,1,12.7):T.MathUtils.smoothstep(age-rescueEnd,11,15.3);
    },
    rescueAge:()=>clock-epilogueAt,
    fireFlicker:()=>clock<flickerUntil,
    guestLine(){
      if(ending) return '若晴：「海風還在。剛才聽到的哭聲，總算停了。」';
      if(confession) return '若晴：「把名字寫回去吧。她們在這裡等太久了。」';
      if(names) return '若晴：「錄音裡有兩個聲音。我跟你上去，別把手電筒關掉。」';
      if(plate) return '若晴：「銅牌拿穩。我在你後面，走到屋子時喊我一聲。」';
      if(beat>=4) return '若晴：「我剛聽到有人叫山仔，聲音從兩條路匯合的地方傳過來。」';
      return '若晴：「我本來只來拍夜浪。等晚會散了，我跟你去看看林子裡的燈。」';
    },
    mayEnter:()=>plate,
    objective(area){
      if(Number.isFinite(epilogueAt)) return '在營火旁休息，等警察和救護人員來。';
      if(departing) return area===0?'在營火旁坐下休息，等警察來。':'沿林徑和夏禾回營地，等警察和救護人員。';
      if(ending) return '第五盞燈已亮。下樓和夏禾會合。';
      if(confession) return '走到 3F 客廳的窗邊，點亮第五盞燈。';
      if(area===8) return basement.keyFound()?'拿著鑰匙，沿入口樓梯回 0.5F 廚房。':'用手電筒照地面，繞過雕像，去最深處找 3F 房間的鑰匙。';
      if(names && !basement.cleared()) return area===4?'住宿簿看完了。轉身看看背後的櫃門。':'回 0.5F 廚房，看看住宿簿旁的櫃門。';
      if(names && !basement.keyFound()) return area===4?'查看廚房地板上的 B1 入口，找 3F 房間鑰匙。':'回 0.5F 廚房，從地板入口下 B1 找鑰匙。';
      if(foundAcen) return basement.roomOpen()?'進 3F 房間，翻看茶几上的管家手記。':'往 3F 走，用地下室找到的鑰匙打開房間。';
      if(names){
        if(area===4) return '回 1F 門廳，從靠大門的樓梯上 1.5F。';
        if(area===5){
          if(playingRecording()) return '留在錄音機旁，聽完這段錄音。';
          if(roomAid===3) return clock<aidUntil?'等一下。柏川沒有醒過來。':`點一下柏川身旁的錄音機，或按 ${basement.interactKey()} 播放。`;
          if(roomAid) return '試著替柏川做 CPR。';
          return '查看 1.5F 右廊倒下的人。';
        }
        if(area>=6) return '回 1.5F 右廊，找出錄音聲的來源。';
        return '從 1F 門廳靠大門的樓梯上 1.5F，找右廊的錄音聲。';
      }
      if(plate && crossedDoor){
        if(!hasSeenStatue()) return '先去一樓客廳，看看玻璃拉門旁的雕像。';
        if(!searchedLounge) return area===4
          ? '先回一樓客廳，搜索玻璃拉門旁的茶几。'
          : '搜索一樓客廳玻璃拉門旁的茶几。';
        return area===4 ? '到廚房檯面翻開住宿簿。' : '跟著柏川的便條，往右下半層到廚房找住宿簿。';
      }
      if(plate) return '帶著山仔手裡的銅牌，往林徑盡頭的招待所。';
      if(beat===4) return forestAid?'先留在山仔身邊，試著讓他恢復呼吸。'
        :area===0?'跟夏禾從營燈旁的小徑進防風林。':'跟夏禾沿木樁或舊漁網找人。兩條林徑匯合處，有光落在地上。';
      if(beat===3) return '柏川也進林了。留在火邊等他回話，或走到林口喊他。';
      if(beat===2) return '山仔去撿柴了。查看空椅上的手機，或找夏禾說話。';
      if(beat===1) return fireEnding?'先聽收音機裡的舊廣播。':'坐到營火旁的空椅，聽夏禾和大家聊鬼故事。';
      return '走近營火，聽夏禾說這裡的故事。';
    },
  };
}
