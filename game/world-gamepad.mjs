const buttons={a:0,b:1,x:2,y:3,lt:6,rt:7,view:8,menu:9,stick:10,up:12,down:13,left:14,right:15};
const deadzone=.18;

function stick(x=0,y=0){
  const reach=Math.hypot(x,y);
  if(reach<=deadzone) return {x:0,y:0};
  const scale=Math.min(1,(reach-deadzone)/(1-deadzone))/reach;
  return {x:x*scale,y:y*scale};
}

function connectedPads(){
  try{
    return [...navigator.getGamepads?.()??[]].filter(pad=>pad?.connected && pad.mapping==='standard');
  }catch{
    return []; // Embedded pages can be denied access to controllers.
  }
}

// Reads Xbox-style controllers that the browser reports with the standard mapping.
export function createGamepad(){
  const held=new Map();
  let heading=0;
  let awaitNeutral=false;
  let current;

  return {
    // Ignore a stick that is still pushed when a scene or dialog takes over.
    release(){
      awaitNeutral=true;
      if(current) current.move={x:0,y:0};
    },
    poll(){
      const state=current={connected:false,engaged:false,move:{x:0,y:0},look:{x:0,y:0},run:false,pressed:new Set(),step:0};
      const pads=connectedPads();
      state.connected=pads.length>0;
      for(const index of held.keys()) if(!pads.some(pad=>pad.index===index)) held.delete(index);

      for(const pad of pads){
        const down=new Set(Object.keys(buttons).filter(name=>{
          const button=pad.buttons[buttons[name]];
          return button?.pressed || button?.value>.5;
        }));
        // The press that wakes the controller only announces it.
        const before=held.get(pad.index)??down;
        held.set(pad.index,down);
        const move=stick(pad.axes[0],pad.axes[1]);
        const look=stick(pad.axes[2],pad.axes[3]);
        if(state.engaged || !(down.size||move.x||move.y||look.x||look.y)) continue;
        state.engaged=true;
        move.x+=Number(down.has('right'))-Number(down.has('left'));
        move.y+=Number(down.has('down'))-Number(down.has('up'));
        Object.assign(state,{move,look,run:down.has('rt')||down.has('lt')||down.has('stick')});
        for(const name of down) if(!before.has(name)) state.pressed.add(name);
      }

      const {x,y}=state.move;
      const next=Math.hypot(x,y)<.55?0:Math.sign(Math.abs(x)>Math.abs(y)?x:y);
      if(next!==heading) state.step=next;
      heading=next;
      if(!x&&!y) awaitNeutral=false;
      if(awaitNeutral) state.move={x:0,y:0};
      return state;
    },
  };
}
