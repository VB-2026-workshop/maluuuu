import * as T from 'three';
import { randomSeed, solid } from './world-materials.mjs';

const turn=Math.PI*2;
const hairBlack=new T.Color(0x151112);
const hairBrown=new T.Color(0x322721);
const clothBlack=new T.Color(0x252525);
const clothBrown=new T.Color(0x443b34);

function surface(parent,material,rows,sides,sample){
  const points=[],colors=[],indices=[];
  for(let row=0;row<rows;row++){
    for(let side=0;side<sides;side++){
      const [x,y,z,tint]=sample(row,side*turn/sides);
      points.push(x,y,z);
      colors.push(tint.r,tint.g,tint.b);
      if(row===rows-1) continue;
      const a=row*sides+side,b=row*sides+(side+1)%sides;
      indices.push(a,a+sides,b,b,a+sides,b+sides);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,material);
  parent.add(mesh);
  return mesh;
}

function drape(parent,material,rings,{base,highlight,folds=9,phase=0,amount=.08}){
  const tint=new T.Color();
  return surface(parent,material,rings.length,32,(row,theta)=>{
    const [y,x,wide,z,depth]=rings[row];
    const wave=Math.sin(theta*folds+row*.31+phase)*.61+Math.sin(theta*(folds-3)-row*.46)*.39;
    const bulge=1+wave*amount;
    const hem=row===rings.length-1 ? wave*.025 : 0;
    tint.copy(base).lerp(highlight,.13+.19*(.5+wave*.5));
    return [x+Math.sin(theta)*wide*bulge,y+hem,z+Math.cos(theta)*depth*bulge,tint];
  });
}

function strands(parent,material,locks,skinDepth,bangCount){
  const points=[],indices=[],colors=[];
  const rings=15,sides=6;
  const across=new T.Vector3(), out=new T.Vector3();
  const tint=new T.Color();
  for(const [lock,[path,width,shine]] of locks.entries()){
    const curve=new T.CatmullRomCurve3(path.map(coords=>new T.Vector3(...coords)));
    const start=points.length/3;
    for(let i=0;i<rings;i++){
      const time=i/(rings-1);
      const center=curve.getPoint(time);
      if(skinDepth && lock<bangCount && center.y<.33){
        center.z=Math.max(center.z,skinDepth(center.x,center.y)+.0035+width*.36);
      }
      const tangent=curve.getTangent(time);
      across.set(-tangent.y,tangent.x,0).normalize();
      out.crossVectors(tangent,across).normalize();
      const taper=width*Math.max(.045,(1-time)**.64)*(.76+.34*Math.sin(time*Math.PI));
      for(let j=0;j<sides;j++){
        const theta=j*turn/sides;
        const a=Math.cos(theta)*taper,b=Math.sin(theta)*taper*.42;
        points.push(center.x+across.x*a+out.x*b,center.y+across.y*a+out.y*b,center.z+out.z*b);
        tint.copy(hairBlack).lerp(hairBrown,shine*(.53+.47*Math.max(0,Math.sin(theta))));
        colors.push(tint.r,tint.g,tint.b);
        if(i===rings-1) continue;
        const u=start+i*sides+j,v=start+i*sides+(j+1)%sides;
        indices.push(u,v,u+sides,v,v+sides,u+sides);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  parent.add(new T.Mesh(geometry,material));
}

export function addRoundEyesHair(head,skinDepth){
  const hair=new T.Group();
  hair.name='黑色長髮';
  head.add(hair);
  const mass=solid(0xffffff,{vertexColors:true,roughness:.73});
  const filament=solid(0xffffff,{vertexColors:true,roughness:.53,side:T.DoubleSide});
  const tint=new T.Color();
  surface(hair,mass,19,56,(row,angle)=>{
    const front=Math.cos(angle);
    const sweep=1.94-.07*Math.sin(angle)-1.24*Math.max(0,front)**3.4;
    const meridian=.006+sweep*row/18;
    const ridge=.48*Math.sin(angle*39+meridian*1.9)+.52*Math.sin(angle*27-meridian*3.8);
    const radius=Math.sin(meridian)*(1+ridge*.022);
    tint.copy(hairBlack).lerp(hairBrown,.29+ridge*.14);
    const x=.246*Math.sin(angle)*radius,y=.349*Math.cos(meridian);
    let z=.199*front*radius-.008;
    if(skinDepth && front>0 && y<.33) z=Math.max(z,skinDepth(x,y)+.004+ridge*.002);
    return [x,y,z,tint];
  });
  drape(hair,mass,[
    [.25,0,.168,-.104,.064],[.13,0,.222,-.115,.090],[-.02,0,.241,-.122,.092],
    [-.21,.007,.245,-.129,.088],[-.40,.004,.246,-.123,.084],[-.58,-.003,.243,-.124,.092],
    [-.72,.004,.229,-.113,.075],[-.83,.011,.193,-.097,.057],[-.87,.014,.120,-.078,.028],
  ],{base:hairBlack,highlight:hairBrown,folds:19,amount:.065});

  const locks=[
    [[[.033,.344,.069],[.007,.311,.117],[-.051,.248,.161],[-.105,.173,.189],[-.122,.102,.188]],.015,.62],
    [[[.052,.343,.077],[.033,.300,.132],[-.011,.252,.171],[-.044,.181,.192],[-.067,.133,.197]],.010,.85],
    [[[.068,.340,.077],[.062,.306,.129],[.041,.251,.172],[.007,.183,.194],[-.010,.116,.207]],.010,.57],
    [[[.083,.331,.089],[.074,.300,.136],[.070,.243,.177],[.038,.174,.194],[.027,.125,.207]],.007,.67],
    [[[.089,.337,.079],[.095,.302,.132],[.099,.258,.158],[.111,.211,.176],[.106,.176,.186]],.013,.78],
    [[[.101,.333,.073],[.130,.302,.109],[.158,.248,.139],[.167,.197,.157],[.174,.136,.165]],.014,.68],
    [[[.117,.324,.063],[.160,.283,.094],[.184,.227,.126],[.190,.169,.141],[.177,.098,.158]],.017,.73],
    [[[-.012,.338,.064],[-.068,.303,.124],[-.116,.265,.145],[-.161,.199,.158],[-.177,.134,.159]],.023,.68],
    [[[-.047,.338,.049],[-.102,.309,.102],[-.164,.256,.121],[-.178,.222,.143],[-.201,.108,.148]],.016,.84],
    [[[-.032,.334,.070],[-.078,.287,.118],[-.110,.239,.155],[-.124,.192,.172],[-.146,.153,.172]],.006,.78],
    [[[.046,.326,.092],[.020,.286,.153],[-.040,.234,.185],[-.074,.196,.196],[-.101,.148,.198]],.004,.92],
    [[[.078,.320,.095],[.055,.277,.166],[.049,.220,.194],[.040,.143,.203],[.012,.096,.212]],.004,.75],
    [[[.102,.323,.093],[.118,.281,.137],[.135,.239,.166],[.124,.183,.182],[.113,.151,.192]],.005,.85],
  ];
  const bangCount=locks.length;
  const rng=randomSeed(98426);
  for(const side of [-1,1]){
    const lean=side<0 ? -.011 : .011;
    drape(hair,mass,[
      [.286,side*.144,.056,-.036,.110],[.235,side*.180,.060,-.016,.141],
      [.143,side*.209,.056,.008,.155],[.015,side*.225,.046,.020,.152],
      [-.119,side*.227,.048,.031,.148],[-.286,side*.223,.050,.029,.153],
      [-.455,side*.235,.055,.010,.144],[-.610+lean,side*.230,.059,.004,.135],
      [-.754+lean,side*.230,.048,.019,.115],[-.825+lean,side*.233,.027,.015,.068],
      [-.862+lean,side*.229,.005,.021,.014],
    ],{base:hairBlack,highlight:hairBrown,folds:14,phase:side,amount:.075});

    for(let i=0;i<25;i++){
      const tilt=(i-12)*.0035, curve=rng()*.013-.006;
      const end=-.71-rng()*.20;
      const nearFace=.139+Math.sin(i*.145)*.045;
      locks.push([[
        [side*(.123+tilt*.78),.304+rng()*.027,.093-i*.0024],
        [side*(.183+tilt*.87),.185,nearFace-.045],
        [side*(.218+tilt),.048,nearFace],
        [side*(.215+tilt+curve),-.206,nearFace+.009],
        [side*(.224+tilt*.94+curve),-.46+rng()*.037,nearFace-.022],
        [side*(.229+tilt*.65+curve),-.655,nearFace-.053],
        [side*(.236+tilt*1.17+curve),end,nearFace-.074],
      ],.0021+rng()*.0031,.27+rng()*.66]);
    }
    for(let i=0;i<5;i++){
      const offset=i*.009;
      locks.push([[
        [side*(.209+offset),.145,-.010-offset],
        [side*(.255+offset),.009,.010],
        [side*(.257+offset),-.243,-.015],
        [side*(.270+offset),-.52,.008],
        [side*(.239+offset),-.80-.024*i,.022],
      ],.0021+(i%2)*.0008,.60+i*.06]);
    }
  }
  strands(hair,filament,locks,skinDepth,bangCount);
  return hair;
}

export function addRoundEyesBody(figure){
  const body=new T.Group();
  body.name='深色長衣';
  figure.add(body);
  const matte=solid(0xffffff,{vertexColors:true,roughness:.97});
  const cloth={base:clothBlack,highlight:clothBrown,amount:.13};
  drape(body,matte,[
    [1.408,.008,.073,-.032,.055],[1.360,.004,.091,-.053,.069],
    [1.300,.006,.175,-.051,.115],[1.230,.012,.257,-.053,.137],
    [1.100,.020,.275,-.064,.155],[.880,.022,.241,-.080,.136],
    [.670,-.009,.219,-.090,.140],[.440,-.021,.239,-.102,.147],
    [.245,-.020,.247,-.087,.167],[.082,-.007,.275,-.099,.186],
    [.024,.004,.257,-.096,.176],
  ],cloth);
  const skin=solid(0xffffff,{vertexColors:true,roughness:.76});
  drape(body,skin,[
    [1.442,.002,.061,-.023,.053],[1.394,.003,.065,-.030,.057],[1.353,.002,.067,-.033,.048],
  ],{base:new T.Color(0x906d57),highlight:new T.Color(0xb68b71),folds:4,amount:.06});
  for(const side of [-1,1]){
    drape(body,matte,[
      [1.228,side*.215,.078,-.078,.070],[1.175,side*.249,.087,-.066,.085],
      [1.000,side*.284,.084,-.039,.079],[.840,side*.301,.072,-.002,.069],
      [.675,side*.322,.062,.019,.057],[.549,side*.318,.054,.051,.052],
      [.439,side*.310,.045,.063,.047],
    ],{...cloth,folds:8,phase:side});
  }
  return body;
}
