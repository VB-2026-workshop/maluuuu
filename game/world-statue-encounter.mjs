import { MathUtils } from 'three';

export function statueEncounter(dialog,statue,audio,onScare){
  const choice=dialog.querySelector('.statue-choices');
  const phone=dialog.querySelector('.statue-phone');
  const line=dialog.querySelector('#statue-line');
  const title=dialog.querySelector('#statue-title');
  const dismiss=dialog.querySelector('#statue-dismiss');
  let phase='idle',age=0,detail=false,done=false,inspectHold=0;

  function setPhase(next){
    phase=next;
    age=0;
    dialog.dataset.phase=next;
  }

  function lowerPhone(){
    setPhase('raise');
    dialog.close();
  }

  for(const button of choice.querySelectorAll('button')) button.onclick=()=>{
    if(phase!=='choice') return;
    detail=button.value==='detail';
    setPhase('inspect');
    choice.hidden=true;
    title.textContent='雕像';
    line.textContent='我：「這草模做得像活人。上評圖桌，老師大概會說：『把靈魂拿掉，概念比較乾淨。』」';
    const duration=audio.speak?.(line.textContent)??0;
    inspectHold=Math.max(5.4,duration+.35);
  };
  dismiss.onclick=lowerPhone;
  dialog.addEventListener('cancel',event=>{
    event.preventDefault();
    if(phase==='phone') lowerPhone();
    if(phase==='choice'){
      setPhase('idle');
      dialog.close();
    }
  });

  return {
    busy:()=>phase!=='idle',
    available:()=>!done&&phase==='idle',
    completed:()=>done,
    start(){
      if(!this.available()) return;
      setPhase('choice');
      choice.hidden=false;
      phone.hidden=true;
      line.hidden=false;
      title.textContent='靠近看細部';
      line.textContent='我：「誰會仔細看這個啦？」';
      audio.speak?.(line.textContent);
      dialog.showModal();
    },
    update(dt,player,camera,currentYaw,currentPitch){
      age+=dt;
      if(phase==='inspect' && age>=inspectHold){
        audio.event('lineNotice',{x:player.x,y:player.y+1.30,z:player.z});
        setPhase('phone');
        title.textContent='你的手機';
        line.hidden=true;
        phone.hidden=false;
        dismiss.focus();
      }
      const zoom=phase==='inspect'?(detail?1.39:1.07):1;
      if(camera.zoom!==zoom){
        const next=MathUtils.damp(camera.zoom,zoom,10,dt);
        camera.zoom=Math.abs(next-zoom)<.001?zoom:next;
        camera.updateProjectionMatrix();
      }
      if(phase==='idle') return null;

      const targetYaw=Math.atan2(statue.x-player.x,player.z-statue.z);
      const yawDelta=targetYaw-currentYaw;
      const yaw=currentYaw+Math.atan2(Math.sin(yawDelta),Math.cos(yawDelta))*(1-Math.exp(-9*dt));
      const levelPitch=Math.atan2(1.66-player.y-1.70,Math.hypot(statue.x-player.x,statue.z-player.z));
      const eyeLine=phase==='phone'?-.55:phase==='raise'?MathUtils.lerp(-.55,levelPitch,MathUtils.smoothstep(age,0,.67)):levelPitch;
      const pitch=MathUtils.damp(currentPitch,eyeLine,12,dt);
      if(phase==='raise' && age>=.80){
        done=true;
        setPhase('idle');
        onScare();
      }
      return {yaw,pitch};
    },
  };
}
