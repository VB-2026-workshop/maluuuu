const characters='夏禾|柏川|山仔|若晴|柯比|第一個女人|另一個女人|老師|我';
const tagged=new RegExp('(?:^|[。！？」])\\s*('+characters+')','g');
const assignment=new RegExp('^('+characters+')(?:（[^）]+）)?[：:]');
const voices={
  夏禾:{pitch:397,wave:'sine',colour:'triangle',interval:.199,ring:1.99,length:.104,cutoff:1240},
  柏川:{pitch:328,wave:'triangle',colour:'sine',interval:.171,ring:1.51,length:.106,cutoff:1610},
  山仔:{pitch:153,wave:'triangle',colour:'square',interval:.225,ring:1.20,length:.154,cutoff:660},
  若晴:{pitch:288,wave:'sine',colour:'sine',interval:.202,ring:2.51,length:.15,cutoff:2040},
  柯比:{pitch:120,wave:'sawtooth',colour:'triangle',interval:.242,ring:1.50,length:.177,cutoff:603},
  第一個女人:{pitch:217,wave:'triangle',colour:'sine',interval:.235,ring:2.89,length:.178,cutoff:928,echo:.13},
  另一個女人:{pitch:310,wave:'sine',colour:'triangle',interval:.258,ring:1.076,length:.187,cutoff:1330,echo:.22},
  老師:{pitch:482,wave:'triangle',colour:'sine',interval:.196,ring:1.50,length:.14,cutoff:1200},
  我:{pitch:247,wave:'triangle',colour:'sine',interval:.199,ring:2.02,length:.13,cutoff:1120},
};

export function captionSpeech(caption){
  const lines=[];
  let speaker='我',end=0;
  for(const match of caption.matchAll(/「([^「」]+)」/g)){
    const [quoted,body]=match;
    const gap=caption.slice(end,match.index);
    const label=gap.match(assignment)?.[1];
    const actor=[...gap.matchAll(tagged)].at(-1)?.[1];
    if(label||actor) speaker=label||actor;
    else if(gap.includes('她')) speaker='夏禾';
    const text=body.trim();
    if(text) lines.push({speaker,text});
    end=match.index+quoted.length;
  }
  return lines;
}

export function createDialogue(context,output,duck){
  let channel;
  function stop(){
    if(!channel) return;
    channel.gain.setTargetAtTime(.0001,context.currentTime,.029);
    channel=null;
  }
  function phrase(text,at,voice,destination){
    const tone=context.createBiquadFilter();
    tone.type='lowpass';
    tone.frequency.value=voice.cutoff;
    tone.Q.value=.68;
    tone.connect(destination);
    if(voice.echo){
      const delay=context.createDelay(.25), tail=context.createGain();
      delay.delayTime.value=voice.echo;
      tail.gain.value=.27;
      tone.connect(delay).connect(tail).connect(destination);
    }

    let offset=0;
    for(const group of text.match(/[^，。！？、…；：]+[，。！？、…；：]*/g)??[]){
      const syllables=Math.max(1,Math.min(9,Math.ceil(group.length/2.45)));
      for(let k=0;k<syllables;k++){
        const rise=[1,1.09,.96,1.13,1.02,.94][k%6];
        const falling=k===syllables-1&&/[。！]$/.test(group);
        const pitch=voice.pitch*rise*(falling ? .92 : 1);
        const here=at+offset;
        for(const [i,wave] of [voice.wave,voice.colour].entries()){
          const osc=context.createOscillator(), gain=context.createGain();
          const hz=pitch*(i?voice.ring:1);
          const end=here+voice.length*(i?.80:1);
          osc.type=wave;
          osc.frequency.setValueAtTime(hz,here);
          osc.frequency.exponentialRampToValueAtTime(hz*(k%3===0?1.047:.92),end);
          gain.gain.setValueAtTime(.0001,here);
          gain.gain.exponentialRampToValueAtTime((i?.022:.063)*(k%3===1?.78:1),here+.025);
          gain.gain.exponentialRampToValueAtTime(.0001,end);
          osc.connect(gain).connect(tone);
          osc.start(here);
          osc.stop(end+.012);
        }
        offset+=voice.interval*(k%4===1?.76:1);
      }
      offset+=/[。！？…]$/.test(group)?.28:.12;
    }
    return offset;
  }
  return {stop,play(caption){
    const lines=captionSpeech(caption);
    if(!lines.length) return 0;
    stop();
    const bus=context.createGain();
    const start=context.currentTime+.035;
    let length=0;
    bus.connect(output);
    channel=bus;
    for(const {speaker,text} of lines) length+=phrase(text,start+length,voices[speaker]??voices.我,bus);
    duck(length,.68);
    setTimeout(()=>{
      if(channel===bus) channel=null;
      bus.disconnect();
    },(length+.4)*1000);
    return length;
  }};
}
