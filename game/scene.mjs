import { kitchenClearHeight, kitchenOffset, storeyHeight } from '../Three.js 模型/src/section.mjs';
import { cast, floorY, grade, ground, metre, rooms, sectionWidth, shoreWidth } from './story.mjs';

const ink = '#333934';
const paper = '#eae9e2';
const line = '#777c73';
const pale = '#ced0c7';
const font = '"Segoe UI", "Microsoft JhengHei", sans-serif';

function path(ctx, points, fill, stroke, width = 1) {
  ctx.beginPath();
  points.forEach(([x,y], i) => i === 0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y));
  if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

function rect(ctx, x,y,w,h,fill,stroke) {
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(x,y,w,h); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.4; ctx.strokeRect(x,y,w,h); }
}

function label(ctx, text, x, y, size = 15, color = ink, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = '600 ' + size + 'px ' + font;
  ctx.textAlign = align;
  ctx.fillText(text,x,y);
}

function circle(ctx,x,y,r,fill,stroke) {
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  if (fill) { ctx.fillStyle=fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=1.5; ctx.stroke(); }
}

function trees(ctx) {
  for (let i=0; i<34; i++) {
    const x=586+i*31;
    const height=38+((i*37)%106);
    const y=402-((i*23)%17);
    const tip=x-11-(i%5)*2;
    path(ctx,[[x,y],[tip,y-height]],null,i%2 ? '#777d72':'#898f82',i%3+2);
    for (let j=0; j<3; j++) {
      const h=y-height+j*height*.22;
      path(ctx,[[tip-22+j*2,h+28],[tip-13,h+9],[tip+1,h-6],[tip+14+j*4,h+13],[tip+18,h+31]],
        (i+j)%2 ? '#b1b5a8':'#a4aa9b');
    }
  }
}

function houseExterior(ctx) {
  const [x,y]=[1304,ground];
  const m=27;
  for (const [i,offset] of [0,kitchenOffset].entries()) {
    const left=x+i*99;
    const foot=y-offset*m;
    rect(ctx,left,foot-4*storeyHeight*m,99,4*storeyHeight*m,i===0?'#eeeae0':'#d9d9ce',line);
    rect(ctx,left-4,foot-4*storeyHeight*m-4,107,5,ink);
    for (let floor=0; floor<4; floor++) {
      const deck=foot-floor*storeyHeight*m;
      path(ctx,[[left,deck],[left+99,deck]],null,line);
      rect(ctx,left+23,deck-61,47,39,(floor===0 && i===0)?'#83877b':'#c1c4b9',line);
      path(ctx,[[left+46,deck-61],[left+46,deck-22]],null,line);
    }
  }
  rect(ctx,x+37,y-56,38,56,'#555a50',ink);
  rect(ctx,x+50,y-45,15,37,'#c8cbbd',ink);
}

function shore(ctx,time) {
  rect(ctx,0,-300,shoreWidth,1200,paper);
  circle(ctx,366,156,57,'#e1e0d8');
  path(ctx,[[0,305],[176,298],[346,305],[501,297],[647,309],[860,302],[1650,302]],null,'#b1b7ab');
  path(ctx,[[0,310],[320,304],[580,319],[732,360],[733,435],[0,458]],'#bfc7bd');
  for(let i=0;i<32;i++){
    const y=320+i*3.1;
    const x=(i*61)%604;
    const shift=Math.sin(time*1.2+i*.7)*12;
    path(ctx,[[x+shift,y],[x+shift+28+(i*9)%75,y]],null,i%3===0?'#f5f2e7':'#959d91');
  }
  path(ctx,[[0,414],[164,421],[380,407],[543,413],[642,390],[803,377],[1062,375],[1205,385],[1650,375],[1650,740],[0,740]],'#d7d7ca');
  trees(ctx);
  houseExterior(ctx);
  path(ctx,[[0,ground],[1650,ground],[1650,760],[0,760]],'#c8c6b8',line,1.2);
  rect(ctx,0,ground+4,shoreWidth,15,'#d8d5c7');
  for(let i=0; i<118; i++){
    const x=(i*127)%shoreWidth;
    const y=ground+20+((i*29)%121);
    path(ctx,[[x,y],[x+3+(i%6),y-1]],null,'#b0b0a3');
  }
  ctx.beginPath();
  ctx.ellipse(406,ground-4,184,17,-.009,0,Math.PI*2);
  ctx.fillStyle='#9da99d'; ctx.fill();
  for(let i=0;i<7;i++){
    const x=262+i*39+Math.sin(time+i)*4;
    path(ctx,[[x,ground-6-i%3*4],[x+19,ground-6-i%3*4]],null,'#dbdfd1');
  }
  path(ctx,[[0,ground+66],[380,ground+66]],null,'#b1b1a5');
  label(ctx,'潮池',349,ground+90,15,'#555d54');
}

function steps(ctx,x1,y1,x2,y2) {
  const run=(x2-x1)/8, rise=(y2-y1)/8;
  const points=[[x1,y1]];
  for(let i=1;i<=8;i++) points.push([x1+i*run,y1+(i-1)*rise],[x1+i*run,y1+i*rise]);
  path(ctx,points,null,line,1.6);
}

function furniture(ctx,room,x,y,w) {
  const dark='#898e80';
  const light='#d9dacd';
  const c=x+w/2;
  const table=(at,width,height)=>{
    rect(ctx,at,y-height,width,6,dark,line);
    rect(ctx,at+5,y-height+6,4,height-6,dark);
    rect(ctx,at+width-9,y-height+6,4,height-6,dark);
  };
  if(room.id==='kitchen'){
    rect(ctx,c-119,y-52,205,52,light,line);
    path(ctx,[[c-119,y-47],[c+86,y-47]],null,ink,3);
    for(const dx of [-84,-15,47]) rect(ctx,c+dx,y-44,30,38,null,line);
    rect(ctx,c+32,y-55,31,6,ink);
    rect(ctx,c-96,y-58,30,5,'#a0a69a');
    rect(ctx,c-88,y-110,73,26,'#b5bdb0',line);
    return;
  }
  if(room.id==='lobby'){
    table(c-80,139,54);
    rect(ctx,c-69,y-77,27,18,light,line);
    rect(ctx,c+57,y-125,57,34,'#d0d3c7',line);
  }else if(room.id==='reading'){
    rect(ctx,c-107,y-103,90,103,light,line);
    for(const h of [30,63,92]) {
      rect(ctx,c-104,y-h,86,2,dark);
      for(let i=0;i<9;i++) rect(ctx,c-101+i*8,y-h+4,4,13+i%4*3,dark);
    }
    table(c+19,109,39);
  }else if(room.id==='guest'){
    rect(ctx,c-110,y-44,145,40,light,line);
    rect(ctx,c-110,y-62,9,62,dark,line);
    rect(ctx,c-99,y-50,39,15,'#ededdf',line);
    rect(ctx,c+65,y-37,37,35,dark,line);
  }else if(room.id==='bath'){
    rect(ctx,c-92,y-45,153,41,light,line);
    rect(ctx,c-108,y-50,184,9,'#edede1',line);
    rect(ctx,c+109,y-114,6,56,dark);
  }else if(room.id==='lounge'){
    rect(ctx,c-87,y-39,151,36,light,line);
    rect(ctx,c-88,y-56,155,32,light,line);
    rect(ctx,c-97,y-34,16,34,dark);
    rect(ctx,c+61,y-34,16,34,dark);
    table(c+91,46,25);
  }else if(room.id==='sunroom'){
    for(const n of [-75,26]) {
      rect(ctx,c+n,y-78,72,76,'#d6d8ca',line);
      path(ctx,[[c+n+10,y-78],[c+n+10,y],[c+n+61,y],[c+n+61,y-78]],null,line);
    }
  }else{
    table(c+24,87,43);
    for(let i=0;i<5;i++) rect(ctx,c+25+i*24,y-19,3,19,dark);
  }
}

export function drawSection(ctx,roomId,opened,decorations=true) {
  rect(ctx,0,-260,sectionWidth,1350,paper);
  const leftEdge=100, rightEdge=1000;
  rect(ctx,0,grade,sectionWidth,280,'#d1d0c5');
  for(let i=0;i<44;i++) {
    const x=i*26;
    path(ctx,[[x,grade+1],[x-44,grade+47]],null,'#bcbdb1');
  }
  for(const [index,room] of rooms.entries()){
    const left=room.wing==='left'?leftEdge:565;
    const width=room.wing==='left'?447:435;
    const y=room.y;
    const height=(room.id==='kitchen'?kitchenClearHeight:storeyHeight)*metre;
    const active=room.id===roomId;
    rect(ctx,left,y-height,width,height,active?'#f2f0e8':'#dfded4',line);
    if(decorations){
      rect(ctx,left+30,y-height+34,width-60,44,active?'#d9ded2':'#d3d6cb','#a4ab9d');
      for(let i=1;i<5;i++) rect(ctx,left+30+(width-60)*i/5,y-height+34,2,44,'#a9b1a1');
      furniture(ctx,room,left,y,width);
    }
    rect(ctx,left,y,width,8,ink);
    if(room.floor===3) rect(ctx,left-7,y-height-5,width+14,7,ink);
    label(ctx, room.title, left+21, y-height+25, decorations?15:20,active?ink:'#5f655b');
    if(index<rooms.length-1){
      const other=rooms[index+1];
      const start=room.wing==='right'?611:523;
      const end=other.wing==='right'?611:523;
      steps(ctx,start,room.y,end,other.y);
    }
  }
  if(opened) rect(ctx,191,rooms.at(-1).y-73,28,72,'#4f584d',ink);
  ctx.save();
  ctx.setLineDash([7,5]);
  path(ctx,[[29,grade],[leftEdge,grade]],null,line,1.5);
  path(ctx,[[rightEdge,grade],[1080,grade]],null,line,1.5);
  ctx.restore();
  label(ctx,'±0.00',30,grade-9,13);
  const bottom=floorY(kitchenOffset), top=bottom-kitchenClearHeight*metre;
  path(ctx,[[1017,top],[1030,top],[1030,bottom],[1017,bottom]],null,line);
  label(ctx,'270 cm',1036,(top+bottom)/2,13);
  label(ctx,'−1.50 m',1012,bottom+22,13);
}

function figure(ctx,x,y,phase,active=false,direction=1) {
  const swing=Math.sin(phase*13)*(active?6:0);
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(direction,1);
  path(ctx,[[-3,-18],[-9-swing,-2],[0,-2]],null,ink,3.7);
  path(ctx,[[4,-18],[12+swing,-2],[16+swing,-2]],null,ink,3.7);
  path(ctx,[[-9,-56],[6,-56],[15,-21],[-13,-21]],active?'#454c42':'#a5ab9e',ink,1.5);
  rect(ctx,-13,-47,7,20,active?'#d2d4c6':'#71796b',ink);
  circle(ctx,1,-61,10,'#e5e4d8',ink);
  path(ctx,[[-9,-64],[-5,-73],[7,-73],[12,-64],[4,-64]],active?ink:'#7a8274');
  circle(ctx,6,-60,1.45,ink);
  ctx.restore();
}

function eel(ctx,x,y,t,growth) {
  ctx.beginPath();
  for(let i=0;i<=24;i++){
    const at=i/24;
    const dx=at*(26+growth*13);
    const dy=Math.sin(at*10-t*6)*((3+growth*1.4)*at+1);
    if(i===0) ctx.moveTo(x,y+dy);
    else ctx.lineTo(x+dx,y+dy);
  }
  ctx.strokeStyle=ink; ctx.lineWidth=3+growth*.7; ctx.lineCap='round'; ctx.stroke();
  circle(ctx,x-3,y,3+growth*.9,'#e7e7d7',ink);
}

function key(ctx,x,y) {
  circle(ctx,x-9,y,7,null,ink);
  path(ctx,[[x-2,y],[x+23,y],[x+23,y+7],[x+18,y+7],[x+18,y+3],[x+13,y+3],[x+13,y+7]],null,ink,3);
}

export function draw(ctx, state, time, walking, selected, showPoint) {
  const { room, x, facing, caught, fed, opened, transforming }=state;
  const y=room.y ?? ground;
  if(room.id==='shore') shore(ctx,time);
  else drawSection(ctx,room.id,opened);
  for(const point of room.points.filter(showPoint)){
    if(point.kind==='npc'){
      figure(ctx,point.x,y,0);
      label(ctx,cast[point.id].name,point.x,y-91,14,ink,'center');
    }else if(point.kind==='eel') eel(ctx,point.x-12,y-11,time,0);
    else if(point.kind==='food'){
      rect(ctx,point.x-9,y-10,18,8,'#eeeadd',ink);
      path(ctx,[[point.x-8,y-10],[point.x,y-18],[point.x+8,y-10]],'#777e70',ink);
    }else if(point.kind==='stairs'){
      const direction=point.direction;
      path(ctx,[[point.x-12,y-21],[point.x+13,y-21]],null,line,1.5);
      label(ctx,direction===1?'上樓':'下樓',point.x,y-29,14,ink,'center');
    }else if(point.id==='tide-room'){
      rect(ctx,point.x-15,y-82,30,81,opened?'#7d8777':'#d0d2c5',ink);
      circle(ctx,point.x+8,y-46,1.8,ink);
      label(ctx,'潮房',point.x,y-94,14,ink,'center');
    }
    if(selected===point){
      circle(ctx,point.x,y-113,9,paper,ink);
      label(ctx,'·',point.x,y-108,18,ink,'center');
    }
  }
  figure(ctx,x,y,walking ? time : 0,true,facing);
  if(opened && state.choice==='stay' && room.id==='terrace'){
    rect(ctx,241,y-29,37,20,'#efefe5',line);
    ctx.save();
    ctx.translate(250,y-19);
    ctx.scale(.54,.66);
    eel(ctx,0,0,time,1);
    ctx.restore();
  }
  if(caught && !opened){
    const cx=x-29*facing, cy=y-81+Math.sin(time*3.4)*4;
    rect(ctx,cx-24,cy-12,48,23,'#efefe5',line);
    if(fed===3 && transforming<=.45) {
      key(ctx,cx-4,cy);
    } else {
      ctx.save();
      ctx.translate(cx-15,cy);
      ctx.scale(.65,.75);
      eel(ctx,0,0,time,Math.min(2,fed));
      ctx.restore();
    }
  }
}
