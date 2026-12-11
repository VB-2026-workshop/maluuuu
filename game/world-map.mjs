import { basementLanding,hatch } from './world-basement.mjs';
import { beachCamp,beachTrack,bounds,camp,door,floorName,floors,groundFloor,shoreLine,shortcut,trail } from './world-layout.mjs';

const exterior={left:bounds.left,right:bounds.right,near:bounds.near,far:bounds.beach+.55};
const interior={left:-4.5,right:5.6,near:-6.9,far:7};

export function createWorldMap(canvas,marker,trees,walls){
  const ctx=canvas.getContext('2d');
  const {width,height}=canvas;
  let previousFloor,projectX,projectZ,previousX,previousZ,previousYaw;

  function path(points){
    ctx.beginPath();
    for(const [i,[x,z]] of points.entries()){
      if(i===0) ctx.moveTo(projectX(x),projectZ(z));
      else ctx.lineTo(projectX(x),projectZ(z));
    }
  }

  function fill(points,color){
    path(points);
    ctx.closePath();
    ctx.fillStyle=color;
    ctx.fill();
  }

  function line(points,color,width,dash=[]){
    path(points);
    ctx.setLineDash(dash);
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function rectangle({left,right,near,far},color){
    ctx.fillStyle=color;
    ctx.fillRect(projectX(left),projectZ(near),projectX(right)-projectX(left),projectZ(far)-projectZ(near));
  }

  function label(text,x,y,align='left'){
    ctx.textAlign=align;
    ctx.lineWidth=3;
    ctx.strokeStyle='#23251d';
    ctx.fillStyle='#f5e7c8';
    ctx.strokeText(text,x,y);
    ctx.fillText(text,x,y);
  }

  function landmark({x,z},text,dx=8,dy=-5){
    const px=projectX(x),py=projectZ(z);
    ctx.beginPath();
    ctx.arc(px,py,3,0,Math.PI*2);
    ctx.fillStyle='#efd39c';
    ctx.fill();
    label(text,px+dx,py+dy,dx<0?'right':'left');
  }

  function drawCoast(){
    const shore=Array.from({length:49},(_,i)=>{
      const x=exterior.left+(exterior.right-exterior.left)*i/48;
      return [x,shoreLine(x)];
    });
    const edge=[[exterior.right,exterior.far+8],[exterior.left,exterior.far+8]];
    fill([...shore.map(([x,z])=>[x,z-5.2]),...edge],'#625a47');
    fill([...shore,...edge],'#364e50');
    line(shore,'#b9bfaa',1.2);
    ctx.fillStyle='#8c947b55';
    for(const [x,,z] of trees) ctx.fillRect(projectX(x),projectZ(z),1.6,1.6);
    line(beachTrack,'#b6ae84',1.5,[2,3]);
    line(shortcut,'#dbc088',2,[4,3]);
    line(trail,'#f0cd91',2.1);
    for(const floor of floors[0]) fill(floor.outline,'#c3ae83');
    landmark(door,'度假屋');
    landmark({x:shortcut[0][0],z:shortcut[0][1]},'林徑岔路',-8,-4);
    landmark(camp,'營地',-8,8);
    landmark(beachCamp,'隔壁帳篷',-7,14);
    label('內陸',20,33);
    label('海岸線',20,height-21);
  }

  function drawFloor(floor){
    fill(floor.outline,'#806f55');
    ctx.save();
    ctx.clip();
    for(const hole of floor.holes) rectangle(hole,'#27291f');
    const sectionHeight=floor.elevation+.9;
    for(const {min,max} of walls){
      if(min.y<sectionHeight && max.y>sectionHeight){
        rectangle({left:min.x,right:max.x,near:min.z,far:max.z},'#36362c');
      }
    }
    ctx.restore();
    line([...floor.outline,floor.outline[0]],'#c7ad80',1.1);
    for(const {span,left,right} of floor.flights){
      rectangle(span,'#ae9368');
      for(let step=1;step<9;step++){
        const x=span.left+(span.right-span.left)*step/9;
        line([[x,span.near],[x,span.far]],'#61563f',.85);
      }
      const destination=floor===left?right:left;
      const direction=destination.elevation>floor.elevation?'↑':'↓';
      label(`${direction} ${floorName(destination)}`,projectX((span.left+span.right)/2),projectZ((span.near+span.far)/2)+4,'center');
    }
    if(floor===groundFloor) landmark(door,'大門',-11,3);
    if(floor===floors[0][1]) landmark(hatch,'B1 入口',8,4);
    if(floor.level===-1) landmark(basementLanding,'出口',10,5);
  }

  function draw(floor){
    const {left,right,near,far}=floor?interior:exterior;
    const scale=Math.min((width-26)/(right-left),(height-27)/(far-near));
    projectX=x=>width/2+(x-(left+right)/2)*scale;
    projectZ=z=>height/2+(z-(near+far)/2)*scale;
    ctx.fillStyle='#292d23';
    ctx.fillRect(0,0,width,height);
    ctx.lineJoin='round';
    for(let x=16;x<width;x+=22){
      ctx.fillStyle='#dfc89717';
      ctx.fillRect(x,0,1,height);
    }
    for(let y=16;y<height;y+=22) ctx.fillRect(0,y,width,1);
    ctx.font='650 13px "Microsoft JhengHei",system-ui,sans-serif';
    if(floor) drawFloor(floor);
    else drawCoast();
  }

  return (player,yaw,floor)=>{
    const changedFloor=floor!==previousFloor;
    if(changedFloor){
      draw(floor);
      previousFloor=floor;
    }
    if(changedFloor || previousX!==player.x || previousZ!==player.z){
      marker.style.left=`${100*projectX(player.x)/width}%`;
      marker.style.top=`${100*projectZ(player.z)/height}%`;
      previousX=player.x;
      previousZ=player.z;
    }
    if(previousYaw!==yaw){
      marker.style.rotate=`${yaw}rad`;
      previousYaw=yaw;
    }
  };
}
