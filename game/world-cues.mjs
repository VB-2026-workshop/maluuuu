export function createSceneCues(audio,notify){
  let active;

  function clear(){
    for(const fade of active?.fades??[]) fade();
    active=null;
  }

  function tick(dt){
    if(!active) return;
    if(!active.valid()){
      clear();
      return;
    }
    active.time+=dt;
    while(active.index<active.steps.length && active.steps[active.index].at<=active.time){
      const {text,hold,sound,position,effect}=active.steps[active.index++];
      if(text) notify(text,hold);
      if(sound){
        const fade=audio.event(sound,position);
        if(fade) active.fades.push(fade);
      }
      if(effect) effect();
    }
    if(active.time>=active.duration) active=null;
  }

  return {
    play(steps,{duration=steps.at(-1).at,valid=()=>true,replace=false}={}){
      if(!valid() || active && !replace) return false;
      clear();
      active={steps,valid,duration,time:0,index:0,fades:[]};
      tick(0);
      return true;
    },
    isPlaying(steps){return active?.steps===steps;},
    tick,
    clear,
  };
}
