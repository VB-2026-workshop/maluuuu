import * as T from 'three';
import { box } from './world-coast.mjs';
import { buildRoundEyesGhost, roundEyesGhost } from './world-roundeyes-ghost.mjs';
import { buildVisitor } from './world-visitor.mjs';
import { solid, textureMaterial } from './world-materials.mjs';

const stone=new T.IcosahedronGeometry(1,1);
const orb=new T.SphereGeometry(1,16,12);
const smoke=solid(0x141719,{roughness:.95});

function worn(kind,color,roughness,bump){
  const material=textureMaterial(kind,color);
  material.roughness=roughness;
  material.bumpMap=material.map;
  material.bumpScale=bump;
  return material;
}

function lump(parent,material,xyz,scale,geometry=stone){
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(...xyz);
  mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
}

function thread(parent,material,points,width){
  const curve=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
  const mesh=new T.Mesh(new T.TubeGeometry(curve,11,width,5,false),material);
  parent.add(mesh);
  return mesh;
}

function strip(parent,material,x,y,z,w,h,turn=0){
  const shape=new T.Shape();
  shape.moveTo(-w/2,0);shape.lineTo(w/2,.022);shape.lineTo(w*.38,-h*.51);
  shape.lineTo(w*.14,-h);shape.lineTo(-w*.03,-h*.78);shape.lineTo(-w*.37,-h*.92);shape.closePath();
  const scrap=new T.Mesh(new T.ShapeGeometry(shape),material);
  scrap.position.set(x,y,z);
  scrap.rotation.set(-.12,turn,turn*.34);
  parent.add(scrap);
  return scrap;
}

function hollowFace(face,material,{wide=1,long=1,jaw=.79,dome=1,sockets=1}={}){
  for(const original of face.children) original.visible=false;
  const surface=new T.SphereGeometry(1,40,30);
  const p=surface.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const taper=y<0?T.MathUtils.lerp(1,jaw,-y):1+(dome-1)*y;
    const cheek=Math.exp(-(((Math.abs(x)-.53)/.29)**2+((y+.12)/.20)**2))*.049;
    const temple=Math.exp(-(((Math.abs(x)-.44)/.33)**2+((y-.18)/.195)**2))*.052*sockets;
    const brow=Math.exp(-(((Math.abs(x)-.46)/.33)**2+((y-.37)/.11)**2))*.025;
    const lip=Math.exp(-((x/.49)**2+((y+.45)/.23)**2))*.056;
    const bridge=Math.exp(-((x/.17)**2+((y+.015)/.38)**2))*.068;
    const nose=Math.exp(-((x/.22)**2+((y+.16)/.18)**2))*.054;
    const mottling=Math.sin(x*27+z*4.7)*Math.sin(y*16-z*8)*.0033;
    p.setXYZ(i,x*.216*wide*taper,y*.325*long,z*.178+(bridge+nose+cheek+brow-temple+lip)*Math.max(0,z)**3+mottling);
  }
  surface.computeVertexNormals();
  const mask=new T.Mesh(surface,material);
  face.add(mask);
  return mask;
}

function shutterEyes(face,shade,pupil,large=1){
  for(const side of [-1,1]){
    const x=side*.088,y=.052+side*.012;
    lump(face,smoke,[x,y,.146],[.056*large,.038*large,.041],orb);
    lump(face,shade,[x,y,.172],[.035*large,.023*large,.027],orb);
    lump(face,pupil,[x+.007,y+.003,.194],[.013*large,.015*large,.010],orb);
  }
}

function wetHair(face,color,width=.19,length=.57){
  const hair=solid(color,{roughness:.62,side:T.DoubleSide});
  for(const side of [-1,1]) for(let i=0;i<10;i++){
    const x=side*(width+.043*Math.sin(i*.82));
    const drop=length*(.79+.057*i);
    const z=.064-.024*i;
    thread(face,hair,[[x*.57,.285,-.021],[x,.097,z],[x*1.03,-.25,z+.06],[x*(.87+.24*Math.sin(i)),-drop,z+.07]],.007+i%3*.0033);
  }
  return hair;
}

function baredMouth(face,color,width=.094,height=.040){
  const pit=lump(face,smoke,[.014,-.171,.190],[width,height,.031],orb);
  pit.rotation.z=-.15;
  for(let i=0;i<7;i++){
    if(i===4) continue;
    const x=(i-3)*width*.22;
    const tooth=box(face,color,x+.014,-.159+height*.29-Math.abs(x)*.16,.219-Math.abs(x)*.22,.013+i%3*.003,height*.36,.012);
    tooth.rotation.z=(i-3)*.077;
  }
}

const stitched={id:'stitched',name:'縫眼女客',cloth:0x413a32,maskColor:0xbdb09d,shape:[.94,1.04,.91],
  sculpt({face,burlap}){
    const stitches=solid(0x55332e,{roughness:1});
    for(const side of [-1,1]){
      for(let i=0;i<6;i++){
        const x=side*.108+(i-2.5)*.021;
        const y=.080+(i-2.5)*side*.004;
        thread(face,stitches,[[x-.013,y-.026,.197],[x,y+.002,.243],[x+.014,y+.028,.204]],.006);
      }
      for(let i=0;i<3;i++) strip(face,burlap,side*(.20+i*.029),.14-i*.11,-.08+i*.03,.10,.80+i*.21,side*.47);
    }
  }};

const nets={id:'net',name:'漁網溺靈',cloth:0x45564e,maskColor:0x8c9b8b,shape:[1.02,.95,.91],headRoll:.20,
  sculpt({face,arms,mantle,burlap},figure){
    const flesh=worn('ceramic',0x839792,.54,.035);
    hollowFace(face,flesh,{wide:.95,long:.91,jaw:.70});
    shutterEyes(face,solid(0x9baaa2,{emissive:0x4d6358,emissiveIntensity:.50}),solid(0x3a5046),.82);
    baredMouth(face,solid(0xc0b497),.096,.061);
    wetHair(face,0x252f2e,.18,.68);
    for(const side of [-1,1]) for(let i=0;i<4;i++){
      const y=.13-i*.070;
      thread(face,solid(0x48584f),[[side*.177,y+.018,.120],[side*.143,y,.154],[side*.116,y-.036,.172]],.0045);
    }
    mantle.scale.set(.78,.87,.89);
    mantle.position.y=.79;
    for(let i=0;i<15;i++){
      const angle=i*2.399;
      const rag=strip(figure,burlap,Math.sin(angle)*.37,.95+i%3*.10,Math.cos(angle)*.31,.19,.66+i%4*.105,angle);
      rag.rotation.x=-.24-.12*Math.sin(i);
    }
    for(const [i,{arm,hand}] of arms.entries()){
      const side=i===0?-1:1;
      arm.scale.set(.74,1.13+i*.17,.81);
      hand.scale.set(1.16,1.19,1);
      for(let j=0;j<4;j++){
        const x=(j-1.5)*.027;
        thread(hand,flesh,[[x,-.07,.014],[x+side*.059,-.14,.041],[x+side*.085,-.24,.077]],.0105);
      }
    }
    const cord=solid(0x787968),sinker=solid(0x4e5149,{metalness:.37});
    for(let i=0;i<9;i++){
      const x=(i-4)*.093;
      thread(figure,cord,[[x*.79,1.42,-.03],[x*.6+.08,1.16,.22],[x-.10,.84,.29],[x+.06,.36,.29]],.0065);
      thread(figure,cord,[[x*.72,1.35,.10],[x+.14,1.12,.24],[x+.13,.84,.25],[x-.13,.57,.24]],.0053);
      if(i%2===0) lump(figure,sinker,[x+.06,.375,.29],[.027,.054,.026]);
    }
    thread(face,cord,[[-.20,-.09,.07],[-.16,-.24,.14],[.07,-.265,.150],[.207,-.16,.04]],.015);
  },
  posture({face,arms}){
    face.rotation.x+=.28;
    arms[0].arm.rotation.z-=.53;
    arms[1].arm.rotation.z+=.92;
  }};

const inverted={id:'inverted',name:'倒面新娘',cloth:0x625a56,maskColor:0xa99b8d,shape:[.89,1.08,.78],headRoll:Math.PI,
  sculpt({face,burlap,arms,mantle},figure){
    const linen=worn('linen',0xa9997b,.84,.021);
    const rope=solid(0x847452);
    hollowFace(face,linen,{wide:.84,long:1.17,jaw:.62});
    shutterEyes(face,solid(0x59605a),smoke,.76);
    const scream=lump(face,smoke,[0,-.168,.185],[.047,.090,.040],orb);
    scream.rotation.z=.17;
    wetHair(face,0x514943,.193,.59);
    mantle.scale.set(1.14,1,.88);
    const paper=solid(0x9f9589,{side:T.DoubleSide,roughness:.97});
    for(let i=0;i<10;i++){
      const angle=i*.628;
      strip(figure,i%2?paper:burlap,Math.sin(angle)*.35,.88,Math.cos(angle)*.28,.27,.81+i%3*.045,angle);
    }
    thread(figure,rope,[[-.22,.93,.12],[-.07,.91,.26],[.14,.94,.225],[.246,.97,.108]],.017);
    for(let i=0;i<3;i++) thread(figure,rope,[[.147,.94,.22],[.138+i*.025,.49+i*.047,.30],[.24+i*.018,.51,.27],[.20,.95,.16]],.010);
    for(const {arm} of arms){
      for(let i=0;i<4;i++){
        const tie=new T.Mesh(new T.TorusGeometry(.064,.010,6,16),rope);
        tie.position.y=-.43-i*.024;
        tie.rotation.set(Math.PI/2,0,i*.12);
        arm.add(tie);
      }
    }
    for(let i=0;i<7;i++){
      const angle=(i-3)*.38;
      strip(figure,i%2?paper:burlap,Math.sin(angle)*.29,1.92+i%2*.11,-.14-Math.cos(angle)*.13,.23,1.05+i*.052,angle);
    }
    for(let i=0;i<7;i++){
      const angle=(i-3)*.33;
      lump(figure,paper,[Math.sin(angle)*.23,1.98+Math.cos(angle)*.056,-.12],[.047,.073,.038]).rotation.z=-angle;
    }
  }};

const wax={id:'wax',name:'熄燈伶人',cloth:0x4e3a48,maskColor:0xc7c2b6,shape:[.95,.91,.87],headSize:[1.07,1.08,1.01],
  sculpt({face,burlap,mantle},figure){
    const chalk=worn('ceramic',0xdcdad0,.91,.031), gold=solid(0xcda245,{emissive:0x493310,emissiveIntensity:.66});
    const vermilion=solid(0x823b25,{roughness:.82});
    hollowFace(face,chalk,{wide:1.03,jaw:.98});
    shutterEyes(face,solid(0x9d987d),gold,1.07);
    baredMouth(face,solid(0xc1b294),.083,.039);
    for(const side of [-1,1]){
      const glyph=strip(face,vermilion,side*.153,.064,.156,.044,.146,side*.52);
      glyph.rotation.z=side*.27;
      lump(face,vermilion,[side*.078,-.157,.181],[.036,.018,.014],orb);
      thread(face,smoke,[[side*.025,.295,.077],[side*.071,.239,.126],[side*.053,.176,.159],[side*.083,.117,.168]],.0038);
    }
    mantle.scale.set(.87,.91,1.10);
    const collar=solid(0x846d61,{side:T.DoubleSide});
    for(let i=0;i<13;i++){
      const angle=i*.483;
      const flap=strip(figure,collar,Math.sin(angle)*.31,1.31,Math.cos(angle)*.24,.117,.30,angle);
      flap.rotation.x=-.64;
    }
    const cap=strip(face,burlap,0,.41,.012,.39,.19,-.11);
    cap.rotation.x=-.34;
  }};

const keeper={id:'keeper',name:'鑰匙木偶',cloth:0x3f4e48,maskColor:0xb0b3a3,shape:[.88,.94,.92],headRoll:-.12,
  sculpt({face,burlap,arms,mantle},figure){
    mantle.visible=false;
    const wood=worn('wood',0x9c754d,.63,.019),linen=solid(0x77715b);
    const brass=solid(0x9b7b46,{metalness:.66});
    hollowFace(face,wood,{wide:1.06,long:.91,jaw:.95});
    shutterEyes(face,solid(0x9aa399),solid(0x292d27),1.01);
    const jaw=lump(face,wood,[.01,-.205,.124],[.139,.085,.093],orb);
    jaw.rotation.z=.09;
    thread(face,smoke,[[-.128,-.113,.098],[-.073,-.130,.174],[.04,-.149,.220],[.134,-.124,.111]],.014);
    for(const side of [-1,1]){
      thread(face,smoke,[[side*.035,.093,.177],[side*.074,.117,.177],[side*.119,.117,.157],[side*.149,.094,.129]],.006);
      thread(face,smoke,[[side*.132,-.033,.124],[side*.134,-.112,.136],[side*.144,-.184,.101]],.004);
      lump(face,brass,[.135*side,-.174,.124],[.017,.018,.018],orb);
      lump(face,wood,[.208*side,-.021,-.018],[.033,.058,.049],orb);
      lump(figure,burlap,[side*.10,.57,0],[.089,.28,.088],orb).rotation.z=side*.065;
      lump(figure,brass,[side*.10,.34,0],[.063,.063,.060],orb);
      lump(figure,wood,[side*.10,.211,.018],[.072,.155,.067],orb);
      box(figure,wood,side*.10,.064,.031,.155,.088,.204).rotation.y=-side*.12;
    }
    lump(figure,burlap,[0,1.029,0],[.244,.35,.155],orb);
    box(figure,wood,.004,1.397,0,.10,.11,.094);
    box(figure,linen,0,1.100,.151,.138,.187,.031).rotation.z=.08;
    for(const {arm,hand} of arms){
      for(const old of arm.children) if(old!==hand) old.visible=false;
      lump(arm,burlap,[0,-.12,0],[.072,.15,.075],orb);
      lump(arm,brass,[0,-.275,0],[.057,.057,.057],orb);
      lump(arm,wood,[0,-.42,0],[.047,.126,.049],orb);
    }
    for(let i=0;i<3;i++) lump(figure,brass,[.012,.98-i*.098,.16],[.023,.023,.015],orb);
    const ring=new T.Mesh(new T.TorusGeometry(.075,.009,7,18),brass);
    ring.position.set(.242,.85,.245);
    figure.add(ring);
    for(let i=0;i<3;i++){
      const key=box(figure,brass,.213+i*.033,.745-i*.013,.25,.017,.132,.014);
      key.rotation.z=(i-1)*.18;
    }
  }};

const bent={id:'bent',name:'盯梢影',cloth:0x4e5742,maskColor:0xafa582,shape:[.69,1.03,.79],headRoll:.38,headSize:[1.27,1.31,1.12],
  sculpt({face,arms,mantle,ceramic},figure){
    const glaze=worn('ceramic',0xbdaf86,.39,.012);
    hollowFace(face,glaze,{wide:.91,long:1.05,jaw:.64,dome:1.34});
    wetHair(face,0x2f3328,.184,.71);
    shutterEyes(face,solid(0xc2ceba),solid(0x202823),1.49);
    const corners=[[-.17,-.10,.125],[-.113,-.151,.192],[-.037,-.179,.212],[.055,-.177,.206],[.122,-.140,.182],[.165,-.078,.138]];
    thread(face,smoke,corners,.019);
    thread(face,solid(0xa27455),corners.map(([x,y,z])=>[x,y-.019,z-.004]),.008);
    lump(figure,glaze,[0,1.339,0],[.081,.23,.064],orb);
    mantle.scale.set(.69,.94,.81);
    mantle.rotation.z=-.16;
    for(const [i,{arm,hand}] of arms.entries()){
      const side=i===0?-1:1;
      arm.scale.set(.91,1.53+i*.17,.91);
      for(let j=0;j<3;j++){
        const x=(j-1)*.044;
        thread(hand,ceramic,[[x,-.112,.017],[x+side*.032,-.244,.021],[x+side*.042,-.345-i*.05,.075]],.013);
      }
    }
  }};

const salt={id:'salt',name:'鹽殼夫人',cloth:0x703c32,maskColor:0xd6cfc0,shape:[1.12,.95,.94],headRoll:.053,
  sculpt({face,burlap,mantle},figure){
    const skin=worn('ceramic',0xb6ab8c,.79,.025);
    const weathered=solid(0x625a49),crystal=solid(0xc6bea8,{roughness:.56});
    hollowFace(face,skin,{wide:1.08,long:.94,jaw:.93});
    shutterEyes(face,solid(0x423e31),solid(0x171916),.76);
    wetHair(face,0x5f5d52,.197,.39);
    baredMouth(face,solid(0xbaa98c),.111,.043);
    for(const side of [-1,1]){
      lump(face,skin,[side*.111,-.102,.159],[.054,.048,.026],orb);
      for(let i=0;i<5;i++){
        const y=.186-i*.017;
        thread(face,weathered,[[side*.030,y+.009,.166],[side*.087,y+.019,.165],[side*.147,y,.135]],.0025);
      }
      for(let i=0;i<4;i++){
        const x=side*(.113+i*.012);
        thread(face,weathered,[[x,.020,.171],[x+side*.012,-.036,.159],[x-side*.012,-.093,.175]],.003);
      }
      const collar=strip(figure,weathered,side*.14,1.36,.102,.19,.38,side*.48);
      collar.rotation.z=side*.52;
    }
    mantle.scale.set(.83,.93,.84);
    const rind=new T.OctahedronGeometry(1,0);
    for(let i=0;i<13;i++){
      const angle=i*2.39, side=i%2?1:-1;
      const y=-.20+i*.020;
      const x=side*(.19+.025*Math.sin(angle));
      const size=.009+i%4*.007;
      const shard=lump(face,crystal,[x,y,.098+i%5*.017],[size,size*1.67,size],rind);
      shard.rotation.set(angle*.2,angle,side*.5);
    }
    for(let i=0;i<8;i++){
      const x=(i-3.5)*.083;
      strip(figure,burlap,x,1.33,.095,.15,.92+i%4*.14,x*1.8);
    }
  }};

const driftwood={id:'driftwood',name:'漂木骨面',cloth:0x484b35,maskColor:0x847257,shape:[1.16,.94,.94],
  sculpt({face,arms},figure){
    const wood=solid(0x665941,{roughness:.97}),grain=solid(0x38372a);
    for(let i=0;i<8;i++){
      const x=(i-3.5)*.056;
      const y=.26-i%3*.047;
      const rib=box(face,wood,x,y,.175,.049,.24+i%3*.071,.038);
      rib.rotation.z=(i-3.5)*.069;
      thread(face,grain,[[x,y+.096,.199],[x+.011,y+.004,.202],[x-.006,y-.084,.198]],.0045);
    }
    for(const [i,{arm}] of arms.entries()){
      const side=i===0?-1:1;
      thread(arm,wood,[[side*.060,-.58,.006],[side*.183,-.36,.046],[side*.152,-.13,.02]],.039);
    }
    thread(figure,grain,[[.29,1.17,0],[.08,1.05,.245],[-.21,.96,.18],[-.33,1.05,0]],.019);
  }};

const pane={id:'pane',name:'哭窗人',cloth:0x50575e,maskColor:0xa0aeb2,shape:[1.05,1.01,.83],headSize:[2.48,1.98,1.51],
  sculpt({face,arms,mantle},figure){
    mantle.visible=false;
    for(const {arm} of arms) arm.visible=false;
    const ash=worn('ceramic',0xb5c3cf,.54,.012);
    ash.emissive.setHex(0x222c3d);
    ash.emissiveIntensity=.40;
    hollowFace(face,ash,{wide:.94,long:1.11,jaw:.88,dome:.96,sockets:1.25});
    const lid=solid(0x414753),streak=solid(0x434a5c),frost=solid(0x899ba3,{roughness:.44});
    for(const side of [-1,1]){
      thread(face,lid,[[side*.026,.038,.176],[side*.071,.025,.145],[side*.111,.031,.150],[side*.133,.052,.142]],.007);
      thread(face,ash,[[side*.036,.070,.168],[side*.076,.058,.142],[side*.113,.064,.151]],.010);
      lump(face,lid,[side*.027,-.077,.209],[.011,.007,.008],orb).rotation.z=side*.31;
      thread(face,streak,[[side*.102,.020,.157],[side*.106,-.038,.183],[side*.105,-.101,.178],[side*.098,-.169,.160]],.0038);
      thread(face,frost,[[side*.105,-.047,.184],[side*.109,-.094,.181],[side*.100,-.151,.168]],.0018);
    }
    thread(face,streak,[[-.060,-.182,.166],[-.017,-.165,.199],[.008,-.167,.209],[.039,-.167,.192],[.054,-.187,.169]],.0043);
    thread(face,streak,[[.045,.345,.071],[.057,.259,.124],[.034,.204,.150],[.045,.161,.163]],.0031);
    const shadow=solid(0x303d4a,{transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide});
    const glints=solid(0x9cb7bc,{transparent:true,opacity:.59,depthWrite:false,side:T.DoubleSide,roughness:.21});
    for(let i=0;i<16;i++){
      const angle=i*2.399;
      const x=Math.sin(angle)*(.37+i%3*.08),z=Math.cos(angle)*.31;
      const trail=strip(figure,i%4===0?glints:shadow,x,1.08+i%3*.21,z-.13,.10+i%4*.035,.46+i%5*.13,angle);
      trail.rotation.z=Math.sin(angle)*.30;
    }
  }};

const drowned={id:'drowned',name:'潮蝕深客',cloth:0x343f41,maskColor:0x7e9397,shape:[1.13,1.12,1.06],headSize:[1.21,.94,1.09],
  sculpt({face,burlap},figure){
    const shell=solid(0x8e9d92,{roughness:.54}),ink=solid(0x192229);
    for(let i=0;i<17;i++){
      const side=i%2?1:-1, y=-.22+i*.029;
      const x=side*(.189+.025*Math.sin(i*4.3)), r=.025+i%3*.009;
      const barnacle=new T.Mesh(new T.TorusGeometry(r,.010,6,10),shell);
      barnacle.position.set(x,y,.163+i%3*.019);
      barnacle.rotation.set(.18,side*.42,i*.4);
      face.add(barnacle);
      lump(face,ink,[x,y,barnacle.position.z-.008],[r*.65,r*.65,.010],orb);
    }
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4,x=Math.sin(angle)*.28,z=Math.cos(angle)*.29;
      thread(figure,burlap,[[x,.95,z],[x*1.4,.53,z*1.3],[x*1.72,.31,z*1.4],[x*2.13,.20,z*1.7]],.027+i%3*.008);
    }
  }};

export const ghostModels=[stitched,nets,inverted,wax,keeper,bent,salt,driftwood,pane,drowned,roundEyesGhost];

export function buildGhost(scene,id){
  const model=ghostModels.find(item=>item.id===id);
  if(!model) throw new Error(`Unknown ghost model ${id}`);
  if(model===roundEyesGhost) return {...buildRoundEyesGhost(scene),encounterAnchor:model.encounterAnchor};
  const visitor=buildVisitor(scene,model);
  const {figure,parts}=visitor;
  figure.name=model.name;
  figure.scale.set(...model.shape);
  parts.burlap.side=T.DoubleSide;
  if(model.headSize) parts.face.scale.set(...model.headSize);
  model.sculpt(parts,figure);
  return {
    ...visitor,
    pose(time,attack=0){
      visitor.pose(time,attack);
      parts.face.rotation.z+=model.headRoll??0;
      model.posture?.(parts);
    },
  };
}
