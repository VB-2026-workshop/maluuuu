import * as T from 'three';
import { box } from './world-coast.mjs';
import { buildVisitor } from './world-house.mjs';
import { camp, door, groundHeight } from './world-layout.mjs';
import { glowMaterial, randomSeed, solid, textureMaterial } from './world-materials.mjs';

const forestBody={x:5.45,z:29.80};
const upperBody={x:2.02,y:1.5,z:2.29};
const register={x:2.50,y:-1.50,z:2.60};
const deed={x:-2.50,y:6,z:.21};
const lastLamp={x:-2.54,y:6,z:-1.37};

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
    box(set,solid(0x5b5148),-.38,.06,.62,.18,.081,.105).rotation.y=-.2;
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

export function buildStory(scene,party,audio,notify,cues){
  const [acen,feather,kuei]=party.people;
  const corpseOutside=bodyScene(scene,forestBody,kuei.jacket,937);
  const corpseInside=bodyScene(scene,upperBody,acen.jacket,351);
  const paper=textureMaterial('sand',0xb7a584);
  const timber=textureMaterial('wood',0x6d523b);
  box(scene,timber,deed.x,6.41,deed.z,.48,.76,.34);
  box(scene,paper,deed.x,6.821,deed.z,.34,.024,.23).rotation.y=.29;
  const lantern=box(scene,solid(0xa69b7c,{emissive:0xffab50,emissiveIntensity:.085}),
    lastLamp.x,6.97,lastLamp.z,.177,.273,.179);
  box(scene,timber,lastLamp.x,6.42,lastLamp.z,.40,.79,.36);
  const flame=marker(scene,lastLamp.x,7.02,lastLamp.z,0xeeb481,8,8);
  flame.visible=false;
  const lightDeed=marker(scene,deed.x,6.89,deed.z,0x937c51,1.25,3.2);
  const shades=[buildVisitor(scene),buildVisitor(scene,{cloth:0x585b50})];
  for(const [i,shade] of shades.entries()){
    shade.figure.position.set(-1.79+i*.69,6.03,-2.25-i*.2);
    shade.figure.rotation.y=-.39+i*.13;
    shade.figure.visible=false;
  }

  let beat=0, clock=0, sceneAge=0, tailTimer=0, trail=[];
  let plate=false, names=false, foundAcen=false, confession=false, ending=false, returned=false;
  let departing=false, epilogueAt=Infinity, aidUntil=-Infinity, dipAt=-Infinity;
  let forestAid=0, roomAid=0;
  let crossedDoor=false;
  let tale=0, fireEnding=false, called=false, flickerUntil=0;
  let viewer, viewerArea;
  const playerNear=(point,radius,area)=>viewerArea===area &&
    Math.hypot(viewer.x-point.x,viewer.z-point.z)<radius;
  const followGap=1.95;
  const epilogueSeat={x:24.3,z:54.7};
  const campTale=[
    '小羽：「我阿嬤給陳家的招待所送過米。平常只亮四盞燈，可是颱風那晚，樓上多了一盞。」',
    '小羽：「她從門縫看見兩個女人。她們都說自己在等陳董。後來有一個一直敲窗，一個坐在樓梯上哭。」',
    '小羽：「她敲三下，裡面跟著敲三下。散場時別亂叫名字。要是林子也回你，就別再叫第二遍。」',
  ];

  function cue(next,line,hold=6.7){
    beat=next;
    sceneAge=clock;
    notify(line,hold);
  }
  function greeted(person){
    if(person===kuei && forestAid===4 && person.body.visible){
      notify('阿魁裹著毯子。「我記得阿岑喊我，剩下的都像隔著水。我還沒跟他說謝謝。」',7.2);
      return true;
    }
    if(person!==feather || !beat) return false;
    if(ending){
      if(!departing){
        departing=true;
        trail=[];
        cues.play([
          {at:0,text:'小羽看向你身後。「阿岑呢？你不是上去找他了嗎？」',hold:5.1},
          {at:4.65,text:'「我試過了。」她愣了一下，把要問的話吞回去，才說：「先回去找阿魁。我們一起等救援。」',hold:9.1},
        ],{replace:true,duration:5.1});
      }else{
        notify(returned?'小羽：「等車到了，我跟你一起把事情說清楚。」'
          :'小羽：「先回帳篷。慢慢走，有人在你後面。」',6.1);
      }
      return true;
    }
    if(beat===1){
      if(tale<campTale.length){
        notify(campTale[tale++],8.8);
      }else{
        notify('小羽：「等你想散場，再去轉一下收音機。有誰把聲音開太大嗎？」',6.8);
      }
    }else if(beat<4){
      if(beat===2) called=true;
      notify(beat===2?'小羽：「阿魁說去林口撿柴。他怎麼連手電筒都沒拿？」'
        :'小羽：「阿岑剛去找他。我打了兩通，兩支手機都沒人接。」',7);
    }else{
      notify(plate?'小羽：「我在門邊守著。要是樓上有人用我的聲音叫你，先看清楚。」'
          :'小羽：「阿岑跟阿魁都不見了。我跟你一起找，沿著木樁或舊漁網走。」',7);
    }
    return true;
  }

  function beginDeparture(){
    party.walk(kuei,[[21.1,50.4],[20.2,47.0],[18.1,46.7]],true);
    party.leavePhone();
    cue(2,'阿魁：「柴太濕了。我去林口找乾的。還有一罐冰的，幫我留著。」',8.1);
  }

  function update(dt,player,area){
    viewer=player;
    viewerArea=area;
    clock+=dt;
    const elapsed=clock-sceneAge;
    if(!beat && (Math.hypot(player.x-camp.x,player.z-camp.z)<4.1 || player.z<49)){
      cue(1,'阿岑：「從台北開下來還好沒下雨。過來坐，那個位置幫你留著。」',7.8);
    }else if(beat===1 && (fireEnding && elapsed>4.2 || player.z<45.2)){
      beginDeparture();
    }else if(beat===2 && elapsed>14 && (called || player.z<41 || elapsed>27)){
      party.walk(acen,[[22.4,49.3],[20.4,46.9],[22.5,43.1]],true);
      cue(3,'阿岑：「電話在這，你們剛剛有聽到他在林裡喊我嗎？我過去看。幫我留燈。」',8.4);
    }else if(beat===3 && elapsed>12 && (player.z<38 || !acen.body.visible || elapsed>22)){
      kuei.body.visible=acen.body.visible=false;
      corpseOutside.show();
      flickerUntil=clock+2.1;
      cue(4,'小羽：「阿岑？阿魁？」她壓低聲音。「先別走，等他們回一聲。」',4.8);
      const x=player.x-3,z=player.z-4;
      cues.play([
        {at:3.45,sound:'forestSobs',position:{x,y:groundHeight(x,z)+1.24,z}},
        {at:5.20,text:'小羽：「那不是阿岑。是個女人，在林子裡哭。」',hold:6.1},
      ],{valid:()=>viewerArea<2,replace:true,duration:7.45});
    }
    if(beat>=4 && area<3 && (!crossedDoor || departing)){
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
      notify('小羽：「阿岑如果在這裡，應該聽得到我們。我留在門邊，你先看右邊的半地下廚房。」',8.1);
    }
    if(ending) for(const [i,shade] of shades.entries()){
      const age=clock-sceneAge;
      shade.figure.visible=age<6.3;
      shade.figure.position.y=6.03+.028*Math.sin(age*2.9+i)+Math.max(0,age-4.7)*.13;
      shade.pose(clock);
    }
    if(forestAid===4 && area===0 && Math.hypot(player.x-camp.x,player.z-camp.z)<7 && !kuei.body.visible){
      party.returnToSeat(kuei);
      corpseOutside.hide();
    }
    if(!returned && clock-epilogueAt>=13.0) returned=true;
    corpseOutside.update(clock);
    corpseInside.update(clock);
    lightDeed.visible=!confession;
  }

  function attemptForestAid(){
    if(clock<aidUntil) return;
    if(forestAid===0){
      forestAid=1;
      cues.clear();
      notify('小羽一把撥開漁網。「是阿魁。叫他看看……阿魁？拜託，聽得到嗎？」',6.5);
      return;
    }
    if(forestAid===4){
      notify('阿魁已經能喘氣。他抓了一下你的手，請你先去找阿岑。',5.5);
      return;
    }
    aidUntil=clock+.77;
    dipAt=clock;
    corpseOutside.strike(clock);
    forestAid++;
    const position={x:forestBody.x,y:groundHeight(forestBody.x,forestBody.z)+.36,z:forestBody.z};
    audio.event('aidPress',position);
    if(forestAid<4){
      notify(forestAid===2?'「阿魁，聽得到我嗎？」小羽跪在旁邊，手扶著你的肩。'
        :'小羽突然抬起頭。「我看見他動了。再叫他一次。」',4.6);
      return;
    }
    corpseOutside.revive(clock);
    plate=true;
    cues.play([
      {at:0,text:'阿魁的肩膀猛地抽了一下。小羽愣住，然後一把抱住他。',hold:4.8},
      {at:.62,sound:'recoverBreath',position},
      {at:4.42,text:'阿魁喘著說：「阿岑……去找他。」他鬆開手，裡面是招待所的銅牌。',hold:7.9},
    ],{replace:true,duration:4.7});
  }

  function attemptRoomAid(){
    if(clock<aidUntil) return;
    if(!roomAid){
      roomAid=1;
      cues.clear();
      notify('阿岑倒在碎玻璃旁。你蹲下來叫他的名字。剛才在林子裡，你也是這樣叫阿魁的。',6.4);
      return;
    }
    dipAt=clock;
    corpseInside.strike(clock);
    const position={x:upperBody.x,y:upperBody.y+.35,z:upperBody.z};
    if(roomAid===1){
      roomAid=2;
      aidUntil=clock+.8;
      audio.event('aidPress',position);
      notify('「阿岑，醒過來。我剛把阿魁救回來了。」你又試了一次。',4.6);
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
    {...epilogueSeat,reach:1.57,area:0,active:()=>departing,
      label:()=>Number.isFinite(epilogueAt)?'看看天亮的海':'在營火旁等天亮',
      use(){
        if(Number.isFinite(epilogueAt)){notify('潮聲一直都在。現在你只想聽到車子的聲音。',6);return;}
        epilogueAt=clock;
        cues.play([
          {at:0,text:'你們回到營地。阿魁裹著毯子，盯著阿岑的空椅，問了一次：「我們還要等他嗎？」',hold:5.4},
          {at:5.2,text:party.guest.joined?'家寧收起相機。「等救援到了，我們一起說清楚。」小羽把阿岑那罐啤酒留在桌上。'
            :'小羽把阿岑那罐啤酒放回桌上。「等救援來，我們一起說。你不用一個人說。」',hold:6.2},
          {at:11.3,text:'天慢慢亮了。這次，林子裡沒有人回答。',hold:7.8},
        ],{replace:true,duration:13.0});
      }},
    {...party.radio,reach:1.64,area:0,focus:true,
      label:()=>tale>=campTale.length&&!fireEnding&&beat<=1?'關掉收音機，準備散場':'轉一轉收音機',
      use(){
        const closing=beat===1 && tale>=campTale.length && !fireEnding;
        party.tuneRadio(!closing);
        const position={...party.radio,y:groundHeight(party.radio.x,party.radio.z)+.57};
        if(closing){
          fireEnding=true;
          sceneAge=clock;
          flickerUntil=clock+2.7;
          cues.play([
            {at:0,text:'阿魁放下啤酒罐。「先等等。收音機裡面剛才是不是有人在敲門？」',hold:3.8},
            {at:2.95,sound:'knocks',position},
          ],{valid:()=>playerNear(party.radio,3.4,0),replace:true,duration:4.04});
        }else{
          audio.event('radio',position);
          notify('收音機只收到雜訊和一小段氣象預報。小羽招手叫你過去坐。',6.3);
        }
      }},
    {...party.film,reach:1.28,area:0,focus:true,label:()=>'看看桌上的拍立得',
      use(){
        notify('照片是剛到壯圍時照的。大家都在鏡頭裡，最旁邊的空椅卻像楞楞地坐著一個影子。',7.8);
      }},
    {...party.cooler,reach:1.48,area:0,focus:true,label:()=>'打開冰桶',
      use(){
        party.openCooler();
        audio.event('drink',{...party.cooler,y:groundHeight(party.cooler.x,party.cooler.z)+.45});
        notify('冰塊化了一半，底下還有一罐阿魁特地留下的啤酒。',5.3);
      }},
    {x:24.62,z:52.31,reach:1.25,area:0,focus:true,label:()=>'添一根柴',
      use(){
        audio.event('firewood',{x:camp.x,y:groundHeight(camp.x,camp.z)+.38,z:camp.z});
        notify('木柴裂了一聲，火星往海的反方向飄。有人往旁邊挪了挪，讓你也能取暖。',6.4);
      }},
    {...party.lostPhone,reach:1.50,area:0,focus:true,active:()=>beat>=2,label:()=>'查看阿魁落下的手機',
      use(){
        called=true;
        const position={...party.lostPhone,y:groundHeight(party.lostPhone.x,party.lostPhone.z)+.46};
        cues.play([
          {at:0,text:'小羽：「打給阿魁看看。我會注意林子那邊。」',hold:3.1},
          {at:2.8,sound:'phone',position},
          {at:3.95,text:'鈴聲從空椅傳來。阿魁根本沒帶走手機，鎖定畫面上的合照還少了一張臉。',hold:7.8},
        ],{valid:()=>playerNear(party.lostPhone,3.8,0),replace:true,duration:4.1});
      }},
    {...forestBody,reach:2.25,area:1,active:()=>beat>=4 && !(forestAid===4 && kuei.body.visible),
      label:()=>forestAid===0?'查看舊漁網下的人':forestAid===4?'確認阿魁的狀況':forestAid===1?'替阿魁做 CPR':'繼續急救',
      use:attemptForestAid},
    {...register,reach:1.55,area:4,label:()=>'翻開招待所住宿簿',
      use(){
        names=true;
        corpseInside.show();
        cues.play([
          {at:0,text:'「颱風夜，秀蘭與玉鳳同時入住。」陳董怕太太知道，叫管家把他兩位情人的名字刮掉。',hold:6.7},
          {at:6.5,text:'紙張翻過去，頭頂也有東西喀噠一聲。像有人按下了錄音機。',hold:5.2},
          {at:7.28,sound:'tapeClick',position:{x:upperBody.x,y:upperBody.y+.34,z:upperBody.z}},
        ],{valid:()=>viewerArea===4,replace:true,duration:7.7});
      }},
    {...upperBody,reach:1.64,area:5,active:()=>names,label:()=>roomAid===0?'查看阿岑'
      :roomAid===1?'試著替阿岑做 CPR':roomAid===2?'再試一次':foundAcen?'重聽阿岑的錄音':'播放阿岑的錄音',
      use(){
        if(roomAid<3){attemptRoomAid();return;}
        if(clock<aidUntil) return;
        const position={x:upperBody.x,y:upperBody.y+.24,z:upperBody.z};
        cues.play([
          {at:0,text:'阿岑倒在碎玻璃旁。你按下錄音機，磁帶卡了一下。',hold:3.5},
          {at:1.18,sound:'tapeClick',position},
          {at:3.38,text:'第一個女人（錄音）：「你要我叫她大嫂？你對我們兩個都說過一樣的話。」',hold:5.3,sound:'recording',position},
          {at:7.42,sound:'knocks',position},
          {at:8.6,text:'另一個女人（錄音）：「不要敲了……他把門鎖起來了。」',hold:7.4,
            effect(){foundAcen=true;}},
        ],{valid:()=>playerNear(upperBody,2.65,5),replace:true,duration:9.1});
      }},
    {...deed,reach:1.41,area:6,label:()=>'讀茶几上的管家手記',
      use(){
        if(!foundAcen){notify('紙上只剩兩個被塗掉的名字。樓下還有一段錄音沒聽完。',5.8);return;}
        confession=true;
        notify('管家寫道，陳董為了壓下醜聞，把秀蘭、玉鳳反鎖在屋裡。風災過後，他封了門。管家一直偷留一盞燈，盼她們終於有路回家。',10.4);
      }},
    {...lastLamp,reach:1.25,area:6,active:()=>confession,label:()=>ending?'看看天亮前的窗':'寫回兩人的名字，點亮第五盞燈',
      use(){
        if(ending){notify('窗上只有你自己的倒影。樓下是小羽的腳步聲。',6);return;}
        ending=true;
        sceneAge=clock;
        flame.visible=true;
        lantern.material.emissiveIntensity=1.55;
        cues.play([
          {at:0,text:'你把秀蘭和玉鳳的名字寫回簿上。窗上站著兩個影子，誰也沒有再敲窗。',hold:6.8},
          {at:3.12,sound:'farewell',position:{x:lastLamp.x,y:7.04,z:lastLamp.z}},
          {at:7.33,text:'哭聲逐漸遠去。樓下小羽喊你的名字：「天要亮了。我們回去。」',hold:8.1},
        ],{replace:true,duration:7.5});
      }},
  ];
  return {
    points,greeted,update,
    searching:()=>beat>=4,
    heardRecording:()=>foundAcen,
    responding:()=>Boolean(forestAid && forestAid<4 && playerNear(forestBody,3.1,1) ||
      roomAid && roomAid<3 && playerNear(upperBody,2.65,5)),
    aidDip:()=>Math.max(0,1-(clock-dipAt)/.47)*.16,
    daybreak:()=>T.MathUtils.smoothstep(clock-epilogueAt,1.0,12.7),
    fireFlicker:()=>clock<flickerUntil,
    guestLine(){
      if(ending) return '家寧：「海風還在。剛才聽到的哭聲，總算停了。」';
      if(confession) return '家寧：「把名字寫回去吧。她們在這裡等太久了。」';
      if(names) return '家寧：「錄音裡有兩個聲音。我跟你上去，別把手電筒關掉。」';
      if(plate) return '家寧：「銅牌拿穩。我在你後面，走到屋子時喊我一聲。」';
      if(beat>=4) return '家寧：「我剛聽到有人叫阿魁，聲音從兩條路匯合的地方傳過來。」';
      return '家寧：「我本來只來拍夜浪。等晚會散了，我跟你去看看林子裡的燈。」';
    },
    mayEnter:()=>plate,
    objective(area){
      if(returned) return '天亮了。你們在營地等救援。';
      if(Number.isFinite(epilogueAt)) return '和大家一起守著營火，等天亮。';
      if(departing) return '和小羽沿林徑回到營地，在火旁與阿魁會合。';
      if(ending) return '第五盞燈已亮。下樓和小羽會合。';
      if(confession) return '走到三樓客廳的窗邊，點亮第五盞燈。';
      if(foundAcen) return '由右廊上三樓，翻看客廳的管家手記。';
      if(names){
        if(area===4) return '回一樓門廳，從靠海側的樓梯上二樓。';
        if(area===5) return roomAid===3?'播放阿岑身旁的錄音機。':'查看二樓右廊倒下的人。';
        if(area>=6) return '回二樓右廊，找出錄音聲的來源。';
        return '從門廳靠海側的樓梯上二樓，找右廊的錄音聲。';
      }
      if(plate && crossedDoor) return '走一樓另一端的樓梯下右側半地下廚房，查看檯面上的簿子。';
      if(plate) return '帶著阿魁手裡的銅牌，往林徑盡頭的招待所。';
      if(beat===4) return forestAid?'先留在阿魁身邊，試著讓他恢復呼吸。'
        :'跟小羽去找人。兩條林徑匯合處，有一點掉在地上的暖光。';
      if(beat===3) return '阿岑進林找人。留一盞燈，聽聽他有沒有回應。';
      if(beat===2) return '阿魁去林口撿柴。他的手機還亮在空椅上。';
      if(beat===1) return tale>=campTale.length
        ? '可以繼續吃喝聊天。準備好時，去關掉收音機。'
        : '在營地坐一會兒。可以添柴、吃喝，或找小羽聊聊。';
      return '走近營火，聽小羽說這裡的故事。';
    },
  };
}
