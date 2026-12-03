import { draw, drawSection } from './scene.mjs';
import { cast, foods, ground, locations, sectionWidth, shore, shoreWidth, tides } from './story.mjs';

const ui=Object.fromEntries([
  'stage','world','intro','start','area','hud','goal','companion','eel-label','growth','food','controls',
  'feed','interact','verb','dialogue','speaker','role','speech','replies','next','notice',
  'section-btn','section-panel','section-close','drawing',
].map(id=>[id,document.getElementById(id)]));
const canvas=ui.world;
const ctx=canvas.getContext('2d');
const section=ui.drawing.getContext('2d');
const keys=new Set();
const touches=new Map();
const dots=[...ui.growth.children];
const state={
  room:shore, x:106, facing:1, caught:false, fed:0, transforming:0, opened:false, choice:null,
  spokeToCook:false, supplies:[], collected:new Set(),
};
const camera={ x:645,y:0,scale:1,width:1,height:1 };
let started=false;
let target=null;
let dialogue=null;
let noticeFor=0;
let last=0;
let clock=0;
let ratio=1;

const limit=(value,min,max)=>Math.min(max,Math.max(min,value));
const blocked=()=>!!dialogue || !ui['section-panel'].hidden || state.transforming>0;

function notify(message,seconds=2.35){
  ui.notice.textContent=message;
  noticeFor=seconds;
}

function showPoint(point){
  if(point.kind==='eel') return !state.caught;
  if(point.kind==='food') return !state.collected.has(point.id) && (point.id!=='kitchen-food' || state.spokeToCook);
  return true;
}

function nearPoint(){
  let closest=null;
  let distance=49;
  for(const point of state.room.points){
    const between=Math.abs(point.x-state.x);
    if(showPoint(point) && between<distance){
      distance=between;
      closest=point;
    }
  }
  return closest;
}

function caption(point){
  if(!point) return '互動';
  if(point.kind==='npc') return '和'+cast[point.id].name+'交談';
  if(point.id==='tide-room' && state.fed===3) return state.opened?'再看潮房':'用鰻苗鑰匙開門';
  return point.label;
}

function currentGoal(){
  if(!state.caught) return '到潮池找找那道銀線';
  if(state.opened) return '潮房已打開';
  if(state.fed===3) return '到四樓露台，用鰻苗鑰匙打開潮房';
  if(state.supplies.length) return '餵鰻苗吃你找到的食物';
  if(!state.collected.has('tide-food') || !state.collected.has('shore-food')) return '沿海岸找食物，也可以到度假屋問問';
  return '到半地下廚房找岑姨';
}

function updateUI(point){
  const area=state.room.id==='shore'?'壯圍海岸':'度假屋 / '+state.room.title;
  if(ui.area.textContent!==area){
    ui.area.textContent=area;
    canvas.setAttribute('aria-label',area+' 2D 遊戲場景');
  }
  ui['section-btn'].hidden=!started || state.room.id==='shore';
  ui['section-btn'].disabled=!!dialogue;
  if(!started) return;
  const goal=currentGoal();
  if(ui.goal.textContent!==goal) ui.goal.textContent=goal;
  ui.companion.hidden=!state.caught;
  ui['eel-label'].textContent=state.opened
    ? (state.choice==='sea'?'鰻苗回海了':'鰻苗在潮房')
    : (state.fed===3?'鰻苗鑰匙':'鰻苗');
  ui.growth.setAttribute('aria-label','鰻苗成長 '+state.fed+' / 3');
  dots.forEach((dot,i)=>dot.classList.toggle('filled',i<state.fed));
  ui.food.textContent='食物 '+state.supplies.length;
  ui.feed.hidden=!state.caught || state.fed>=3;
  ui.feed.disabled=blocked() || !state.supplies.length;
  ui.interact.disabled=blocked() || !point;
  ui.verb.textContent=caption(point);
  ui.notice.hidden=!!dialogue || noticeFor<=0;
}

function refreshDialogue(){
  if(!dialogue){
    ui.dialogue.hidden=true;
    return;
  }
  const { name,role,lines,index,choices }=dialogue;
  ui.speaker.textContent=name;
  ui.role.textContent=role ?? '';
  ui.speech.textContent=lines[index];
  ui.replies.replaceChildren();
  const final=index===lines.length-1;
  ui.next.hidden=final && !!choices;
  if(final && choices){
    for(const [title,action] of choices){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=title;
      button.onclick=action;
      ui.replies.append(button);
    }
  }else{
    ui.next.innerHTML=(final?'結束對話':'下一句')+' <kbd>E</kbd>';
  }
  ui.dialogue.hidden=false;
  (ui.next.hidden?ui.replies.firstElementChild:ui.next).focus({preventScroll:true});
}

function say(speaker,choices){
  target=null;
  dialogue={...speaker,index:0,choices};
  refreshDialogue();
}

function dismiss(){
  dialogue=null;
  refreshDialogue();
}

function next(){
  if(!dialogue) return;
  if(dialogue.index<dialogue.lines.length-1) dialogue.index++;
  else if(!dialogue.choices) dismiss();
  refreshDialogue();
}

function takeStairs(point){
  const leavingCoast=state.room.id==='shore' || point.to==='shore';
  state.room=locations[point.to];
  const other=state.room.points.find(item=>Math.abs(item.x-point.enterAt)<2);
  const spawn=other?.direction===1?-25:25;
  state.x=limit(point.enterAt+(point.kind==='stairs'?spawn:0),state.room.left,state.room.right);
  target=null;
  if(leavingCoast) positionCamera(1);
}

function openTideRoom(){
  if(state.opened){
    say({name:'潮房',lines:[tides.endings[state.choice]]});
    return;
  }
  if(state.fed!==3){
    say({name:'潮房',lines:[tides.locked]});
    return;
  }
  const finish=choice=>{
    state.opened=true;
    state.choice=choice;
    say({name:'潮房',lines:[tides.endings[choice]]});
  };
  say({name:'潮房',lines:tides.open},[
    ['打開窗，讓牠回海裡',()=>finish('sea')],
    ['把玻璃罐留在窗邊',()=>finish('stay')],
  ]);
}

function interact(){
  if(!started) return;
  if(dialogue){next();return;}
  if(blocked()) return;
  const point=nearPoint();
  if(!point) return;
  state.facing=point.x>=state.x?1:-1;
  target=null;
  if(point.kind==='npc'){
    if(point.id==='cook') state.spokeToCook=true;
    say(cast[point.id]);
  }else if(point.kind==='eel'){
    state.caught=true;
    say({name:'潮池',lines:['你連同一點潮池的水，把幼小的鰻魚舀進玻璃罐。牠繞了一圈，朝有光的地方游。']});
  }else if(point.kind==='food'){
    state.collected.add(point.id);
    state.supplies.push(point.id);
    notify('拿到'+foods[point.id]+'。');
  }else if(point.id==='tide-room') openTideRoom();
  else takeStairs(point);
}

function feed(){
  if(!started || blocked() || !state.caught || state.fed>=3) return;
  const food=state.supplies.shift();
  if(!food){notify('先沿路找一點食物。');return;}
  state.fed++;
  if(state.fed<3){
    notify(state.fed===1?'鰻苗吃了一口，長了一截。':'鰻苗長大了，身上的銀線開始發亮。');
    return;
  }
  target=null;
  state.transforming=1.3;
  notify('銀線慢慢彎成鑰匙的形狀。',1.3);
}

function showSection(show=ui['section-panel'].hidden){
  if(!started || dialogue || state.room.id==='shore') return;
  ui['section-panel'].hidden=!show;
  ui['section-btn'].setAttribute('aria-expanded',String(show));
  target=null;
  if(!show) return;
  const scale=Math.min(ui.drawing.width/1100,ui.drawing.height/910);
  section.setTransform(scale,0,0,scale,0,20);
  drawSection(section,state.room.id,state.opened,false);
  ui['section-close'].focus({preventScroll:true});
}

function positionCamera(blend){
  const indoor=state.room.id!=='shore';
  const worldWidth=indoor?sectionWidth:shoreWidth;
  const viewWidth=camera.width/camera.scale;
  const viewHeight=camera.height/camera.scale;
  const eye=started?state.x:1240;
  const left=limit(eye-viewWidth*.50,0,Math.max(0,worldWidth-viewWidth));
  const top=(state.room.y ?? ground)-viewHeight*(indoor?.70:.73);
  camera.x+=(left-camera.x)*blend;
  camera.y+=(top-camera.y)*blend;
}

function resize(){
  ratio=Math.min(window.devicePixelRatio||1,2);
  camera.width=Math.max(1,ui.stage.clientWidth);
  camera.height=Math.max(1,ui.stage.clientHeight);
  canvas.width=Math.round(camera.width*ratio);
  canvas.height=Math.round(camera.height*ratio);
  camera.scale=limit(Math.min(camera.width/900,camera.height/505),.55,1.65);
  positionCamera(1);
}

function move(dt){
  if(blocked() || !started) return false;
  const values=[...touches.values()];
  const left=keys.has('ArrowLeft') || keys.has('KeyA') || values.includes(-1);
  const right=keys.has('ArrowRight') || keys.has('KeyD') || values.includes(1);
  const manual=Number(right)-Number(left);
  if(manual) target=null;
  let movement=manual*dt*245;
  if(!manual && target!==null){
    const difference=target-state.x;
    movement=Math.sign(difference)*Math.min(Math.abs(difference),dt*245);
    if(Math.abs(difference)<.7) target=null;
  }
  const old=state.x;
  state.x=limit(state.x+movement,state.room.left,state.room.right);
  if(movement) state.facing=Math.sign(movement);
  return Math.abs(old-state.x)>.08;
}

function frame(now){
  const dt=last?Math.min(.08,(now-last)/1000):0;
  last=now;
  clock+=dt;
  noticeFor-=dt;
  if(state.transforming>0){
    state.transforming=Math.max(0,state.transforming-dt);
    if(!state.transforming){
      say({name:'玻璃罐',lines:[
        '鰻苗收起尾巴，變成一把小小的鑰匙。透過玻璃，四樓露台上的那扇門閃了一下。',
      ]});
    }
  }
  const walking=move(dt);
  const point=started?nearPoint():null;
  positionCamera(1-Math.exp(-dt*7));
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.fillStyle='#eae9e2';
  ctx.fillRect(0,0,camera.width,camera.height);
  ctx.save();
  ctx.scale(camera.scale,camera.scale);
  ctx.translate(-camera.x,-camera.y);
  draw(ctx,state,clock,walking,point,showPoint);
  ctx.restore();
  updateUI(point);
  requestAnimationFrame(frame);
}

ui.start.onclick=()=>{
  started=true;
  ui.intro.hidden=true;
  ui.hud.hidden=ui.controls.hidden=false;
  resize();
};
ui.interact.onclick=interact;
ui.feed.onclick=feed;
ui.next.onclick=next;
ui['section-btn'].onclick=()=>showSection();
ui['section-close'].onclick=()=>showSection(false);

window.addEventListener('keydown',event=>{
  if(!started) return;
  if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(event.code)){
    keys.add(event.code);
    if(!dialogue) event.preventDefault();
  }
  if(event.repeat) return;
  if(event.code==='KeyE') interact();
  if(event.code==='KeyF') feed();
  if(event.code==='KeyM') showSection();
  if(event.code==='Escape'){
    if(dialogue) dismiss();
    else if(!ui['section-panel'].hidden) showSection(false);
  }
});
window.addEventListener('keyup',event=>keys.delete(event.code));
window.addEventListener('blur',()=>{keys.clear();touches.clear();});
document.querySelectorAll('[data-dir]').forEach(button=>{
  button.addEventListener('pointerdown',event=>{
    button.setPointerCapture(event.pointerId);
    touches.set(event.pointerId,Number(button.dataset.dir));
  });
  button.addEventListener('lostpointercapture',event=>touches.delete(event.pointerId));
  button.addEventListener('click',event=>{
    if(event.detail===0 && !blocked()) target=limit(state.x+Number(button.dataset.dir)*60,state.room.left,state.room.right);
  });
});
canvas.addEventListener('pointerdown',event=>{
  if(!started || blocked()) return;
  const bounds=canvas.getBoundingClientRect();
  target=limit(camera.x+(event.clientX-bounds.left)/camera.scale,state.room.left,state.room.right);
});
new ResizeObserver(resize).observe(ui.stage);
resize();
requestAnimationFrame(frame);
