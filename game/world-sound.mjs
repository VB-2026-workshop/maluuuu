import { createGhostVoices } from './world-voices.mjs';
import { createScore } from './world-score.mjs';
import { createDialogue } from './world-dialogue.mjs';

export function worldAudio(camp,recordings={}){
  let ac, level, surf, wind, fire, crackles, crackleSource, hum, dreamBed, eventNoise, ghost;
  let coastBed,score,dialogue;
  const clips={};
  let nextCrackle=0;
  let acousticsArea=-1;
  let enabled=false;
  const put=(node,p)=>{node.positionX.value=p.x;node.positionY.value=p.y;node.positionZ.value=p.z;};
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));

  function panner(position,output=level){
    const node=ac.createPanner();
    node.panningModel='HRTF';
    node.distanceModel='inverse';
    node.refDistance=2.1;
    node.maxDistance=85;
    node.rolloffFactor=.77;
    put(node,position);
    node.connect(output);
    return node;
  }

  function noise(length,kind){
    const buffer=ac.createBuffer(1,Math.round(ac.sampleRate*length),ac.sampleRate);
    const data=buffer.getChannelData(0);
    let sample=0;
    for(let i=0;i<data.length;i++){
      const grit=Math.random()*2-1;
      sample=(sample+(kind==='surf'?.055:.042)*grit)/1.036;
      const cycle=i/data.length*Math.PI*2;
      const fade=Math.min(1,i/(ac.sampleRate*.02),(data.length-1-i)/(ac.sampleRate*.02));
      data[i]=(sample*(kind==='surf'?.86+.26*Math.sin(cycle):1)+grit*(kind==='step'?.74:.14))*Math.max(0,fade);
    }
    return buffer;
  }

  function tone(frequency,ending,length,volume,destination,type='sine',delay=0){
    const source=ac.createOscillator();
    const amp=ac.createGain();
    const start=ac.currentTime+delay;
    source.type=type;
    source.frequency.setValueAtTime(frequency,start);
    source.frequency.exponentialRampToValueAtTime(ending,start+length);
    amp.gain.setValueAtTime(.001,start);
    amp.gain.exponentialRampToValueAtTime(volume,start+Math.min(.09,length*.11));
    amp.gain.exponentialRampToValueAtTime(.001,start+length);
    source.connect(amp).connect(destination);
    source.start(start);
    source.stop(start+length+.02);
  }

  function burst(destination,buffer,frequency,volume,length,delay=0,q=.84){
    const source=ac.createBufferSource(), filter=ac.createBiquadFilter(),gain=ac.createGain();
    const start=ac.currentTime+delay;
    source.buffer=buffer;
    filter.type='bandpass';
    filter.Q.value=q;
    filter.frequency.value=frequency;
    gain.gain.setValueAtTime(.001,start);
    gain.gain.exponentialRampToValueAtTime(volume,start+.018);
    gain.gain.exponentialRampToValueAtTime(.001,start+length);
    source.connect(filter).connect(gain).connect(destination);
    source.start(start);
    source.stop(start+length+.015);
  }

  function bed(kind,frequency,volume,destination){
    const source=ac.createBufferSource(), filter=ac.createBiquadFilter(),gain=ac.createGain();
    source.buffer=noise(4,kind);
    source.loop=true;
    filter.frequency.value=frequency;
    gain.gain.value=volume;
    source.connect(filter).connect(gain).connect(destination);
    source.start();
    return {filter,gain};
  }

  async function loadRecording(name,url){
    try{
      const response=await fetch(url);
      if(!response.ok) return;
      const buffer=await ac.decodeAudioData(await response.arrayBuffer());
      const samples=buffer.getChannelData(0);
      const stride=Math.max(1,Math.floor(buffer.sampleRate*.025));
      let start=0,peak=0;
      for(let i=0;i<samples.length;i+=stride){
        let sum=0;
        for(let j=i;j<Math.min(i+stride,samples.length);j+=4) sum+=samples[j]**2;
        if(!start && Math.sqrt(sum*4/stride)>.018) start=Math.max(.001,i/buffer.sampleRate-.045);
      }
      for(let i=0;i<samples.length;i+=3) peak=Math.max(peak,Math.abs(samples[i]));
      clips[name]={buffer,start,peak};
    }catch{
      // Keep the generated cues available on browsers without this audio decoder.
    }
  }

  function recordedVoice(kind,destination){
    const scream=kind==='apparition';
    const config={
      apparition:['scream',0,1.9,8900,.96,1],
      glassApparition:['shriek',.38,2.6,6000,.88,.88],
      forestSobs:['cry',0,3.8,1680,.46,.94],
      cellarCry:['cry',3.7,3.6,2250,.62,.87],
      upstairsCry:['wail',.1,3.1,2290,.63,.80],
      forestBreath:['breath',5,3.35,2100,.53,.72],
      ghostGasp:['gasp',.04,1.90,3200,.52,.87],
      farewell:['cry',17.6,4.0,1460,.43,.90],
    };
    if(!config[kind]) return false;
    const [clipName,offset,length,cutoff,volume,rate]=config[kind];
    const clip=clips[clipName];
    if(!clip) return false;
    const source=ac.createBufferSource(), filter=ac.createBiquadFilter(), gain=ac.createGain();
    const time=ac.currentTime+.009;
    const begin=Math.min(clip.start+offset,Math.max(0,clip.buffer.duration-length));
    const duration=Math.min(length,clip.buffer.duration-begin);
    if(duration<.16) return false;
    source.buffer=clip.buffer;
    source.playbackRate.value=rate;
    filter.type='lowpass';
    filter.frequency.value=cutoff;
    gain.gain.setValueAtTime(.001,time);
    gain.gain.linearRampToValueAtTime(Math.min(volume*1.75,volume/Math.max(.24,clip.peak)),time+.022);
    gain.gain.setTargetAtTime(.001,time+duration/rate-.14,.045);
    source.connect(filter).connect(gain).connect(destination);
    if(scream || kind==='glassApparition' || kind==='cellarCry'){
      const reflection=ac.createDelay(.3), tail=ac.createGain();
      reflection.delayTime.value=scream?.12:.21;
      tail.gain.value=scream?.22:.26;
      gain.connect(reflection).connect(tail).connect(destination);
    }
    source.start(time,begin,duration);
    return true;
  }

  function duckCoast(){
    const now=ac.currentTime;
    const gain=coastBed.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(.37,now,.048);
    gain.setTargetAtTime(1,now+.9,.62);
  }

  async function resume(){
    if(!ac){
      ac=new AudioContext();
      level=ac.createGain();
      const limiter=ac.createDynamicsCompressor();
      level.gain.value=0;
      limiter.threshold.value=-14;
      limiter.ratio.value=6;
      level.connect(limiter).connect(ac.destination);
      coastBed=ac.createGain();
      coastBed.connect(level);
      score=createScore(ac,level);
      dialogue=createDialogue(ac,level,(seconds,depth)=>score.duck(seconds,depth));
      surf=bed('surf',610,.65,panner({x:15,y:.5,z:74},coastBed));
      wind=bed('wind',370,.17,coastBed);
      crackleSource=panner({x:camp.x,y:.55,z:camp.z});
      fire=bed('fire',2300,.12,crackleSource);
      crackles=noise(.18,'step');
      eventNoise=noise(4,'step');
      ghost=createGhostVoices(ac,eventNoise);
      for(const [name,url] of Object.entries(recordings)) void loadRecording(name,url);
      const filament=ac.createOscillator();
      filament.type='triangle';
      filament.frequency.value=119;
      hum=ac.createGain();
      hum.gain.value=.001;
      filament.connect(hum).connect(panner({x:2.31,y:1.03,z:2.74}));
      filament.start();
    }
    if(ac.state==='suspended') await ac.resume();
    enabled=true;
    level.gain.setTargetAtTime(.61,ac.currentTime,.08);
  }

  return {
    blocked:()=>!enabled && ac?.state==='suspended',
    unblock(){if(!enabled && ac?.state==='suspended') void ac.resume();},
    finish(){
      if(!enabled) return;
      enabled=false;
      dialogue.stop();
      level.gain.setTargetAtTime(0,ac.currentTime,.021);
    },
    async toggle(){
      if(!enabled) await resume();
      else {
        enabled=false;
        dialogue.stop();
        level.gain.setTargetAtTime(0,ac.currentTime,.09);
      }
      return enabled;
    },
    speak(text){return enabled?dialogue.play(text):0;},
    listen(position,direction,area,mood){
      if(!enabled) return;
      score.update(mood??(area===8?'class':area===-2?'dream':area===4?'cellar':area>=3?'house':area>=1?'woods':'camp'));
      put(ac.listener,position);
      ac.listener.forwardX.value=direction.x;
      ac.listener.forwardY.value=direction.y;
      ac.listener.forwardZ.value=direction.z;
      if(area!==acousticsArea){
        acousticsArea=area;
        const quiet=area===8||area===9;
        const inside=area>=3;
        const dream=area===-2;
        surf.filter.frequency.setTargetAtTime(dream?90:inside?115:640,ac.currentTime,.8);
        wind.filter.frequency.setTargetAtTime(dream?190:inside?130:400,ac.currentTime,.7);
        surf.gain.gain.setTargetAtTime(quiet?0:.65,ac.currentTime,.30);
        wind.gain.gain.setTargetAtTime(quiet?.022:.17,ac.currentTime,.30);
        fire.gain.gain.setTargetAtTime(quiet?0:area===0?.16:.051,ac.currentTime,.7);
        hum.gain.setTargetAtTime(area===4?.034:.001,ac.currentTime,.65);
        if(dreamBed || dream){
          dreamBed??=bed('dream',510,0,level);
          dreamBed.gain.gain.setTargetAtTime(dream?.44:0,ac.currentTime,.40);
        }
      }
      if(area===0 && ac.currentTime>=nextCrackle){
        burst(crackleSource,crackles,1540+Math.random()*1300,.063+Math.random()*.097,.09,0,1.5);
        nextCrackle=ac.currentTime+.18+Math.random()*.66;
      }
    },
    step(position,inside,pace){
      if(!enabled) return;
      const dest=panner({...position,y:position.y+.25});
      burst(dest,noise(.17,'step'),inside?690:1250,clamp(pace*.12,.11,.28),.12);
      tone(inside?103:69,42,.11,.14,dest);
      setTimeout(()=>dest.disconnect(),300);
    },
    event(kind,position){
      if(!enabled) return;
      const volume=ac.createGain();
      volume.connect(level);
      const dest=panner(position,volume);
      const sample=eventNoise;
      const typedGhost=kind==='glassApparition'?'apparition':kind;
      const voiced=recordedVoice(kind,dest)||(kind!=='recording'&&ghost(typedGhost,dest));
      let cleanup=voiced?4700:2400;
      if(kind==='radioBroadcast'){
        const clip=clips.broadcast;
        if(clip){
          const player=ac.createBufferSource();
          player.buffer=clip.buffer;
          player.connect(dest);
          player.start();
          cleanup=(clip.buffer.duration+.15)*1000;
        }else{
          for(const at of [.1,9.0,16.0,24.08]) burst(dest,sample,1770,.21,.58,at,1.7);
          for(const at of [24.93,25.37,26.05]){
            burst(dest,sample,422,.28,.19,at,1.5);
            tone(135,57,.18,.21,dest,'sine',at);
          }
          cleanup=27400;
        }
        score.duck(27.3,.34);
      }else if(typedGhost==='apparition'){
        duckCoast();
        score.duck(1.05,.23);
        burst(dest,sample,1310,.17,.19,0,2.4);
        tone(73,37,.28,.34,level);
        tone(62,34,.24,.27,level,'sine',.48);
      }else if(kind==='recording'){
        burst(dest,sample,1680,.17,.15,0,2.5);
        burst(dest,sample,2160,.10,2.85,.11,1.6);
      }else if(kind==='voice'){
        tone(139,113,.22,.076,dest,'triangle');
        tone(162,92,.26,.072,dest,'triangle',.19);
        burst(dest,sample,610,.15,.46,.04,3.8);
      }else if(kind==='food'){
        burst(dest,sample,1380,.22,.16);
        burst(dest,sample,890,.16,.17,.16);
      }else if(kind==='drink'){
        tone(804,633,.14,.10,dest,'triangle');
        burst(dest,sample,435,.25,.40,.09,1.8);
      }else if(kind==='lineNotice'){
        tone(782,782,.12,.105,volume,'sine');
        tone(1174,1174,.22,.11,volume,'sine',.105);
        burst(volume,sample,206,.066,.22,.02,2.5);
      }else if(kind==='classroomPaper'){
        burst(dest,sample,1730,.20,.38,0,1.1);
        burst(dest,sample,810,.11,.21,.31,1.5);
        tone(121,120,1.2,.035,volume,'sine',.06);
      }else if(kind==='radio' || kind==='phone'){
        const phone=kind==='phone';
        burst(dest,sample,phone?1240:1870,.23,phone?.18:1.05,.04,phone?2.2:1.38);
        for(const offset of [.02,.23,.73]) tone(phone?129:640,phone?95:422,.18,.14,dest,'triangle',offset);
      }else if(kind==='firewood'){
        burst(dest,sample,1110,.31,.24,0,1.5);
        burst(dest,sample,1900,.19,.27,.28,1.25);
      }else if(kind==='chair'){
        burst(dest,sample,880,.19,.30,0,1.4);
        tone(155,88,.26,.09,dest,'triangle',.08);
      }else if(kind==='tentZip'){
        burst(dest,sample,1980,.23,.27,0,2.5);
        burst(dest,sample,3480,.11,.22,.14,2.1);
      }else if(kind==='knocks'){
        for(const offset of [0,.36,.88]){
          burst(dest,sample,407,.28,.17,offset,1.25);
          tone(109,53,.15,.16,dest,'sine',offset);
        }
      }else if(kind==='tapeClick'){
        burst(dest,sample,1290,.24,.075,0,2.1);
        burst(dest,sample,395,.18,.13,.055,1.7);
      }else if(kind==='powerCut'){
        burst(dest,sample,1850,.28,.13,0,2.2);
        tone(119,39,.48,.22,dest,'triangle');
        score.duck(1.15,.31);
      }else if(kind==='basementFootsteps'){
        for(const offset of [0,.33,.69]){
          burst(dest,sample,590,.26,.15,offset,1.7);
          tone(91,43,.20,.18,dest,'sine',offset);
        }
      }else if(kind==='aidPress'){
        tone(73,42,.16,.24,dest);
        burst(dest,sample,268,.21,.14,0,1.5);
        burst(dest,sample,820,.14,.18,.05,1.55);
      }else if(kind==='recoverBreath'){
        burst(dest,sample,1150,.29,.41,0,1.55);
        burst(dest,sample,633,.31,.24,.46,2.2);
        burst(dest,sample,1840,.20,.35,.70,1.6);
      }else if(kind==='bloodSplash'){
        burst(dest,sample,532,.43,.19,0,1.4);
        burst(dest,sample,1370,.30,.27,.045,1.50);
        burst(dest,sample,2430,.18,.36,.14,1.8);
      }else if(kind==='shoreGlass'){
        tone(618,547,.17,.085,dest,'sine');
        burst(dest,sample,1840,.13,.18,.035,1.47);
      }else if(kind==='shellPickup'){
        burst(dest,sample,1160,.13,.14,0,2.2);
        tone(414,305,.14,.052,dest,'sine');
      }else if(kind==='rainbowCat'){
        tone(433,587,.35,.18,dest,'triangle');
        tone(587,256,.49,.17,dest,'triangle',.27);
      }else if(kind==='moonChime'){
        tone(587,584,1.08,.088,dest,'sine');
        tone(887,876,.96,.063,dest,'triangle',.16);
        tone(1318,1312,.74,.035,dest,'sine',.34);
      }else if(kind==='moonDrop'){
        tone(412,131,1.7,.17,level,'triangle');
        burst(dest,sample,526,.33,1.44,.12,1.30);
      }else if(kind==='moonHit'){
        score.duck(.71,.14);
        tone(96,31,.55,.44,level);
        tone(524,168,.32,.23,dest,'triangle',.013);
        burst(dest,sample,427,.57,.40,.012,1.31);
        burst(dest,sample,2210,.24,.19,.024,1.21);
      }else if(kind==='carStart'){
        tone(47,102,2.0,.18,dest);
        burst(dest,sample,380,.19,1.72,0,1.09);
      }else if(kind==='mirrorBreath'){
        burst(dest,sample,645,.24,.84,0,1.55);
        tone(126,51,.72,.08,dest,'sine');
      }else if(kind==='wet' || kind==='soil'){
        burst(dest,sample,950,.18,.36,0,1.45);
        burst(dest,sample,kind==='soil'?370:1450,.26,kind==='soil'?.27:.72,.23,2.4);
        burst(dest,sample,2500,.11,.39,.47,1.8);
        tone(71,37,.31,.24,level,'sine',.17);
      }else if(kind==='dream'){
        tone(74,29,1.36,.36,level);
        tone(225,298,1.31,.12,level,'triangle',.08);
        tone(338,194,1.67,.13,level,'triangle',.16);
        burst(level,sample,643,.48,1.27,.09,3.67);
      }else if(kind==='breath'){
        burst(dest,sample,967,.47,.89,0,1.45);
        tone(204,73,1.06,.29,level,'triangle',.52);
      }else if(kind==='branch'){
        burst(dest,sample,1330,.47,.13);
        burst(dest,sample,284,.57,.33,.09);
        tone(81,36,.79,.44,dest);
      }else if(kind==='door'){
        tone(238,87,.73,.12,dest,'triangle');
        tone(124,32,.49,.19,dest,'sine',.24);
        burst(dest,sample,410,.26,.39,.28);
      }else if(kind==='rescueSiren'){
        for(const start of [0,.86]){
          tone(520,875,.42,.16,dest,'triangle',start);
          tone(875,520,.42,.145,dest,'triangle',start+.43);
        }
        tone(72,53,1.8,.10,dest);
      }else if(kind==='rescueGravel'){
        burst(dest,sample,780,.27,.65,0,1.4);
        tone(108,55,1.04,.12,dest,'triangle');
      }else if(kind==='rescueRadio'){
        burst(dest,sample,1740,.22,.20,0,2.1);
        tone(873,742,.12,.08,dest,'triangle',.18);
        burst(dest,sample,1170,.12,.44,.38,1.6);
      }else if(kind==='cellar'){
        tone(68,27,1.31,.58,dest);
        tone(233,101,.92,.12,dest,'triangle',.05);
        tone(241,123,.76,.14,dest,'triangle',.11);
        burst(dest,sample,301,.43,.83,.08,2.8);
        burst(dest,sample,1261,.30,.48,.26,1.8);
      }else if(!voiced){
        tone(52,35,.61,.20,dest);
        burst(dest,sample,600,.32,.32);
      }
      setTimeout(()=>{dest.disconnect();volume.disconnect();},cleanup);
      return ()=>{
        volume.gain.cancelScheduledValues(ac.currentTime);
        volume.gain.setTargetAtTime(0,ac.currentTime,.14);
      };
    },
  };
}
