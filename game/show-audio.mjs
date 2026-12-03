const notes={
  tent:[75,.32], forest:[45,.64], glass:[132,.32], cellar:[35,.78],
};

export function createSound(){
  let context, master, ambience, layer;

  function setup(){
    context=new AudioContext();
    master=context.createGain();
    master.gain.value=0;
    master.connect(context.destination);
    const length=context.sampleRate*3;
    const buffer=context.createBuffer(1,length,context.sampleRate);
    const sample=buffer.getChannelData(0);
    let smooth=0;
    for(let i=0;i<length;i++){
      smooth=(smooth+(Math.random()-.5)*.047)/1.046;
      sample[i]=smooth+(Math.random()-.5)*.021;
    }
    const noise=context.createBufferSource();
    noise.buffer=buffer;
    noise.loop=true;
    ambience=context.createBiquadFilter();
    ambience.type='lowpass';
    ambience.frequency.value=400;
    noise.connect(ambience).connect(master);
    noise.start();
    layer=context.createOscillator();
    layer.frequency.value=47;
    const gain=context.createGain();
    gain.gain.value=.018;
    layer.connect(gain).connect(master);
    layer.start();
  }

  return {
    async enable(){
      if(!context) setup();
      if(context.state==='suspended') await context.resume();
      master.gain.setTargetAtTime(.42,context.currentTime,.14);
    },
    mute(){
      if(master) master.gain.setTargetAtTime(0,context.currentTime,.10);
    },
    scene(chapter){
      if(!context) return;
      ambience.frequency.setTargetAtTime([365,720,440,570,270,190][chapter],context.currentTime,.5);
      layer.frequency.setTargetAtTime([55,35,45,51,48,58][chapter],context.currentTime,.4);
    },
    hit(effect,soft){
      if(!context || !notes[effect]) return;
      const [frequency,duration]=notes[effect];
      for(const [i,multiplier] of [1,2.31,3.04].entries()){
        const tone=context.createOscillator(), volume=context.createGain();
        const start=context.currentTime+i*.036;
        tone.type=i===0?'sine':'triangle';
        tone.frequency.setValueAtTime(frequency*multiplier,start);
        tone.frequency.exponentialRampToValueAtTime(frequency*.59*multiplier,start+duration*.8);
        volume.gain.setValueAtTime(.001,start);
        volume.gain.linearRampToValueAtTime((soft?.08:.23)/(i+1),start+.045);
        volume.gain.exponentialRampToValueAtTime(.001,start+duration);
        tone.connect(volume).connect(master);
        tone.start(start);
        tone.stop(start+duration+.03);
      }
    },
  };
}
