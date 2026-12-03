const sobs={
  formants:[460,1270,2530], envelope:[0,.72,.94,.42,.62,.26,0],
  phrases:[[.24,.56,[195,236,185,149],.54],[1.02,.61,[206,267,190,135],.72],[1.81,.88,[183,224,156,114],.54]],
};
const cries={
  formants:[615,1490,2610], envelope:[0,.57,.98,.82,.46,.56,.21,0],
  phrases:[[.04,1.51,[169,234,270,178,135],.73],[1.69,1.06,[173,206,159,119],.37]],
};
const scream={
  formants:[760,1690,2740], envelope:[0,.98,.80,.91,.44,.57,.25,0],
  phrases:[[0,1.12,[208,338,289,239,155],.88],[.085,1.35,[151,207,174,134,105],.46]],
};
const tape={
  formants:[550,1430,2550], envelope:[0,.92,.53,.83,.37,.69,.22,0],
  phrases:[[.13,1.49,[167,244,225,193,141],.59],[1.51,1.20,[149,201,199,131],.61]],
};
const farewell={
  formants:[420,1160,2390], envelope:[0,.57,.83,.68,.40,.23,0],
  phrases:[[0,1.66,[163,179,152,122],.48],[.59,1.94,[129,142,127,101],.38]],
};

const voices={
  forestSobs:[sobs,.46,.128],
  cellarCry:[cries,.74,.19],
  upstairsCry:[sobs,.64,.143],
  apparition:[scream,1,.105],
  recording:[tape,.86,.080],
  farewell:[farewell,.65,.239],
};

export function createGhostVoices(context,breathing){
  const body=context.createPeriodicWave(
    new Float32Array(11),
    new Float32Array([0,1,.67,.49,.38,.30,.25,.21,.18,.15,.13]),
  );
  const curve=(values,scale=1)=>Float32Array.from(values,value=>value*scale);
  return function play(kind,destination){
    if(!voices[kind]) return false;
    const [style,mix,echo]=voices[kind];
    const start=context.currentTime+.006;
    const bus=context.createGain();
    const reflection=context.createDelay(.35);
    const reflectionLevel=context.createGain();
    reflection.delayTime.value=echo;
    reflectionLevel.gain.value=kind==='recording'?.12:.28;
    const main=context.createBiquadFilter();
    main.type='lowpass';
    main.frequency.value=kind==='recording'?2720:3740;
    bus.gain.value=mix;
    bus.connect(main).connect(destination);
    main.connect(reflection).connect(reflectionLevel).connect(destination);

    for(const [offset,duration,pitch,gain] of style.phrases){
      const time=start+offset;
      const voice=context.createOscillator(), tremor=context.createOscillator();
      const flutter=context.createGain(), envelope=context.createGain();
      const air=context.createBufferSource(), breathLevel=context.createGain();
      const voiceInput=context.createGain(), chest=context.createBiquadFilter();
      voice.setPeriodicWave(body);
      voice.frequency.setValueCurveAtTime(curve(pitch),time,duration);
      tremor.frequency.value=kind==='apparition'?23.8:8.1+offset*4.3;
      flutter.gain.setValueCurveAtTime(curve([1.6,8.4,5.5,13.8,4.6],kind==='apparition'?1.8:1),time,duration);
      tremor.connect(flutter).connect(voice.frequency);
      envelope.gain.setValueCurveAtTime(curve(style.envelope,gain*.48),time,duration);
      voice.connect(voiceInput);
      air.buffer=breathing;
      air.connect(breathLevel).connect(voiceInput);
      breathLevel.gain.setValueCurveAtTime(curve([.005,.25,.085,.14,.29,.14,.01],kind==='apparition'?1.2:1.6),time,duration);
      chest.type='lowpass';
      chest.frequency.value=kind==='recording'?420:310;
      voiceInput.connect(chest).connect(envelope);
      for(const [i,center] of style.formants.entries()){
        const band=context.createBiquadFilter(), resonance=context.createGain();
        band.type='bandpass';
        band.Q.value=[3.8,5.2,7.1][i];
        band.frequency.setValueCurveAtTime(curve([.82,1.04,1.13,.91,1.01,.85],center),time,duration);
        resonance.gain.value=[1.08,.66,.37][i];
        voiceInput.connect(band).connect(resonance).connect(envelope);
      }
      envelope.connect(bus);
      voice.start(time);
      tremor.start(time);
      air.start(time,offset*.24);
      voice.stop(time+duration);
      tremor.stop(time+duration);
      air.stop(time+duration);
    }
    return true;
  };
}
