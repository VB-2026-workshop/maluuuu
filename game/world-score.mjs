const moods={
  camp:[.41,47,168,.16], leaving:[.64,45,218,.36], woods:[.87,43,310,.64],
  house:[.95,38,395,.74], cellar:[1,36.6,465,.92], dream:[.72,35,390,.70],
  rescue:[.56,42,238,.42], moon:[.49,58,285,.52], class:[.13,48,135,.12],
};

export function createScore(context,output){
  const volume=context.createGain(),duck=context.createGain(),filter=context.createBiquadFilter();
  filter.frequency.value=143;
  filter.Q.value=.64;
  volume.gain.value=0;
  filter.connect(volume).connect(duck).connect(output);
  const bowed=context.createPeriodicWave(
    new Float32Array(13),
    new Float32Array([0,.84,.55,.39,.22,.19,.13,.16,.09,.06,.07,.045,.035]),
  );
  const sections=[
    [1,'sine',.30,0,.12],[1,bowed,.16,-6,.062],
    [1.51,bowed,.16,9,.109],[2.085,bowed,.085,0,.071],[3.03,bowed,.056,-7,.054],
  ];
  const voices=sections.map(([ratio,wave,gain,cents,rate],i)=>{
    const voice=context.createOscillator(),amp=context.createGain(),movement=context.createOscillator(),swell=context.createGain();
    if(typeof wave==='string') voice.type=wave; else voice.setPeriodicWave(wave);
    voice.frequency.value=47*ratio;
    voice.detune.value=cents;
    amp.gain.value=gain;
    movement.frequency.value=rate;
    swell.gain.value=gain*(i===0?.22:.48);
    movement.connect(swell).connect(amp.gain);
    voice.connect(amp).connect(filter);
    movement.start();
    voice.start();
    return {voice,ratio};
  });
  let current, next=0, note=0, stress=.16;
  return {
    update(mood){
      const now=context.currentTime;
      if(mood!==current){
        current=mood;
        const [level,pitch,breadth,intensity]=moods[mood]??moods.camp;
        stress=intensity;
        volume.gain.setTargetAtTime(level,now,1.15);
        filter.frequency.setTargetAtTime(breadth,now,1.85);
        for(const {voice,ratio} of voices) voice.frequency.setTargetAtTime(pitch*ratio,now,1.65);
      }
      if(now<next) return;
      const ratios=[2.66,2.83,2.55,3.02,2.63,0];
      const root=moods[mood]?.[1]??47;
      const ratio=ratios[note%ratios.length];
      next=now+[7.6,9.4,6.85,11.1,8.2,3.6][note++%6]+(1-stress)*3;
      if(!ratio || mood==='class') return;
      const strike=context.createOscillator(), tail=context.createGain();
      strike.setPeriodicWave(bowed);
      strike.frequency.setValueAtTime(root*ratio,now);
      strike.frequency.exponentialRampToValueAtTime(root*ratio*.938,now+5.25);
      tail.gain.setValueAtTime(0,now);
      tail.gain.linearRampToValueAtTime(.018+stress*.058,now+1.12);
      tail.gain.linearRampToValueAtTime(0,now+6.3);
      strike.connect(tail).connect(filter);
      strike.start(now);
      strike.stop(now+6.31);
    },
    duck(seconds,amount=.38){
      const now=context.currentTime;
      const gain=duck.gain;
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(amount,now,.08);
      gain.setTargetAtTime(1,now+seconds,.70);
    },
  };
}
