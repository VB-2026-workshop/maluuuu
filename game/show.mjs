import { chapters, opening, story } from './show-story.mjs';
import { painter } from './show-art.mjs';
import { createSound } from './show-audio.mjs';
import { siteMap } from './show-map.mjs';

const byId=id=>document.getElementById(id);
const ui=Object.fromEntries([
  'show','screen','scare','intro','start','playing','chapter','time','speaker','role','words','choices',
  'chapters','prev','auto','next','restart','sound','soft','apparition','map-button','map-panel','map-view','map-close',
].map(id=>[id,byId(id)]));
const media=JSON.parse(byId('show-media').textContent);
const draw=painter(ui.screen,new URL('./show-atlas.png',document.baseURI).href);
const plot=siteMap(ui['map-view'],media.contours);
if(media.apparition) ui.apparition.src=media.apparition;
const sound=createSound();
const softQuery=matchMedia('(prefers-reduced-motion: reduce)');
let soft=softQuery.matches;
let audible=false;
let started=false;
let autoplay=true;
let current=opening;
let history=[];
let due=null;
let remaining=0;
let effectTimer=null;
let cleanTimer=null;

const marks=chapters.map(title=>{
  const mark=document.createElement('i');
  mark.title=title;
  mark.setAttribute('aria-hidden','true');
  ui.chapters.append(mark);
  return mark;
});

function setSoft(value) {
  soft=value;
  ui.show.classList.toggle('soft',value);
  ui.soft.setAttribute('aria-pressed',String(value));
}

function updateTransport(){
  const beat=story[current];
  ui.prev.disabled=!history.length;
  ui.next.hidden=!!beat.choices || !!beat.end;
  ui.restart.hidden=!beat.end;
  ui.auto.disabled=!!beat.choices || !!beat.end;
  ui.auto.setAttribute('aria-pressed',String(autoplay));
  ui.auto.textContent=autoplay?'暫停自動播':'恢復自動播';
}

function clearEffect(){
  clearTimeout(effectTimer);
  clearTimeout(cleanTimer);
  ui.scare.hidden=true;
  delete ui.scare.dataset.effect;
}

function scare(effect){
  ui.scare.dataset.effect=effect;
  ui.apparition.hidden=!media.apparition || !['glass','cellar'].includes(effect);
  ui.scare.hidden=false;
  if(audible) sound.hit(effect,soft);
  cleanTimer=setTimeout(()=>{ui.scare.hidden=true;},850);
}

function render(id){
  const beat=story[id];
  current=id;
  draw(beat.chapter,beat.end);
  ui.show.classList.toggle('dawn',!!beat.end);
  sound.scene(beat.chapter);
  ui.chapter.textContent=chapters[beat.chapter];
  ui.time.textContent=beat.time;
  ui['map-button'].hidden=beat.chapter===0;
  ui.speaker.textContent=beat.speaker;
  ui.role.textContent=beat.role;
  ui.words.textContent=beat.text;
  marks.forEach((mark,i)=>{mark.className=i<beat.chapter?'past':i===beat.chapter?'current':'';});
  ui.chapters.setAttribute('aria-label','第 '+(beat.chapter+1)+' 章，共 '+chapters.length+' 章');
  ui.choices.replaceChildren();
  ui.choices.hidden=!beat.choices;
  for (const [label,to] of beat.choices ?? []){
    const choice=document.createElement('button');
    choice.type='button';
    choice.textContent=label;
    choice.onclick=()=>advance(to);
    ui.choices.append(choice);
  }
  remaining=Math.max(6900,Math.min(14200,2800+beat.text.length*165));
  due=beat.choices||beat.end||!autoplay?null:performance.now()+remaining;
  clearEffect();
  if(beat.effect) effectTimer=setTimeout(()=>scare(beat.effect),860);
  updateTransport();
}

function advance(to=story[current].next){
  if(!started || !to) return;
  history.push(current);
  render(to);
}

function previous(){
  if(history.length) render(history.pop());
}

function toggleAuto(){
  if(ui.auto.disabled) return;
  autoplay=!autoplay;
  const now=performance.now();
  if(autoplay) due=now+remaining;
  else freeze();
  updateTransport();
}

function freeze(){
  if(due===null) return;
  remaining=Math.max(0,due-performance.now());
  due=null;
}

function resume(){
  if(started && autoplay && story[current].next && !document.hidden && !ui['map-panel'].open){
    due=performance.now()+remaining;
  }
}

function openMap(){
  if(ui['map-button'].hidden || ui['map-panel'].open) return;
  freeze();
  clearEffect();
  plot(story[current].chapter);
  ui['map-panel'].showModal();
}

function start(){
  started=true;
  autoplay=true;
  history=[];
  ui.intro.hidden=true;
  ui.playing.hidden=false;
  ui.show.classList.add('is-playing');
  render(opening);
  ui.playing.focus({preventScroll:true});
}

function tick(now){
  if(due!==null && now>=due) advance();
  requestAnimationFrame(tick);
}

ui.start.onclick=ui.restart.onclick=start;
ui.prev.onclick=previous;
ui.next.onclick=()=>advance();
ui.auto.onclick=toggleAuto;
ui.soft.onclick=()=>setSoft(!soft);
ui['map-button'].onclick=openMap;
ui['map-close'].onclick=()=>ui['map-panel'].close();
ui['map-panel'].addEventListener('close',resume);
ui.sound.onclick=async()=>{
  if(audible){
    sound.mute();
    audible=false;
  } else {
    try {
      await sound.enable();
      sound.scene(started?story[current].chapter:3);
      audible=true;
    } catch {
      ui.sound.disabled=true;
      ui.sound.textContent='聲音無法啟用';
      return;
    }
  }
  ui.sound.setAttribute('aria-pressed',String(audible));
  ui.sound.textContent=audible?'聲音開啟':'聲音關閉';
};
window.addEventListener('keydown',event=>{
  if(!started || event.repeat || event.altKey || event.ctrlKey || event.metaKey || ui['map-panel'].open) return;
  if(event.code==='ArrowRight') { event.preventDefault(); advance(); }
  else if(event.code==='ArrowLeft') { event.preventDefault(); previous(); }
  else if(event.code==='Space' && !event.target.closest('button, a')) { event.preventDefault(); toggleAuto(); }
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) freeze();
  else resume();
});
setSoft(soft);
draw(3);
requestAnimationFrame(tick);
