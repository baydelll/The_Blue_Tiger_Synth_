'use strict';
const $=id=>document.getElementById(id);
if(!window.Tone){$('status').textContent='Tone.js failed to load. Check internet connection.';throw Error('Tone.js unavailable');}
const master=new Tone.Gain(.65).toDestination();
const chorus=new Tone.Chorus(1.1,3.5,.3).start(); chorus.wet.value=.12;
const delay=new Tone.FeedbackDelay('8n.',.25);delay.wet.value=.16;
const reverb=new Tone.Reverb({decay:2.5,wet:.23});
chorus.chain(delay,reverb,master);
const configs=[
 {name:'FMSynth',type:'triangle',vol:.55,a:.006,d:.24,s:.12,r:.19},
 {name:'Synth 1',type:'sine',vol:.36,a:.07,d:.18,s:.72,r:.22},
 {name:'Synth 2',type:'triangle',vol:.32,a:.012,d:.65,s:.35,r:.45}
];
const voices=configs.map((c,i)=>{
 const synth=i===0?new Tone.FMSynth({harmonicity:2.01,modulationIndex:3.8,modulation:{type:'sine'},modulationEnvelope:{attack:.002,decay:.15,sustain:.08,release:.12}}):new Tone.Synth();
 synth.oscillator.type=c.type; Object.assign(synth.envelope,{attack:c.a,decay:c.d,sustain:c.s,release:c.r});
 const gain=new Tone.Gain(c.vol);synth.chain(gain,chorus);return {synth,gain};
});
function slider(parent,name,min,max,step,value,fn){const l=document.createElement('label'),s=document.createElement('span'),r=document.createElement('input'),o=document.createElement('output');s.textContent=name;Object.assign(r,{type:'range',min,max,step,value});o.textContent=value;r.oninput=()=>{o.textContent=r.value;fn(+r.value)};l.append(s,r,o);parent.append(l);return r;}
function wave(parent,value,fn,global=false){const l=document.createElement('label'),s=document.createElement('span'),r=document.createElement('select');s.textContent='Wave';for(const w of [...(global?['Mixed']:[]),'sine','triangle','sawtooth','square'])r.add(new Option(w,w));r.value=value;r.onchange=()=>fn(r.value);l.append(s,r);parent.append(l);return r;}
const selectors=[];let globalWave;
configs.forEach((c,i)=>{const p=document.createElement('section');p.innerHTML=`<h2>${c.name}</h2>`;$('voices').append(p);const {synth,gain}=voices[i];selectors.push(wave(p,c.type,v=>{synth.oscillator.type=v;globalWave.value=selectors.every(x=>x.value===v)?v:'Mixed'}));slider(p,'Volume',0,1,.01,c.vol,v=>gain.gain.rampTo(v,.05));for(const [key,short,max] of [['attack','a',2],['decay','d',2],['sustain','s',1],['release','r',3]])slider(p,key[0].toUpperCase()+key.slice(1),key==='sustain'?0:.001,max,.001,c[short],v=>synth.envelope[key]=v);});
globalWave=wave($('master'),'Mixed',v=>{if(v==='Mixed')return;voices.forEach(({synth},i)=>{synth.oscillator.type=v;selectors[i].value=v})},true);
slider($('master'),'Volume',0,1,.01,.65,v=>master.gain.rampTo(v,.05));
slider($('effects'),'Reverb',0,1,.01,.23,v=>reverb.wet.rampTo(v,.1));slider($('effects'),'Delay',0,1,.01,.16,v=>delay.wet.rampTo(v,.1));slider($('effects'),'Chorus',0,1,.01,.12,v=>chorus.wet.rampTo(v,.1));
// Original Bhairav-inspired phrases: D Eb F# G A Bb C#; 16-beat cycle, 4 cycles.
// Each event: sixteenth-note offset, pitch, length in sixteenths, velocity, optional glide target.
const phrases=[
 [[0,'D4',3,.8],[4,'Eb4',3,.65,'D4'],[8,'F#4',2,.8],[10,'G4',1,.6],[11,'F#4',1,.6],[12,'A4',3,.8],[18,'G4',2,.65],[20,'F#4',3,.8],[24,'Eb4',5,.7,'D4'],[30,'D4',2,.8]],
 [[0,'A4',3,.8],[4,'Bb4',3,.7,'A4'],[8,'C#5',2,.8],[10,'D5',5,.9],[17,'C#5',1,.6],[18,'Bb4',2,.7],[20,'A4',4,.8],[26,'G4',2,.65],[28,'F#4',3,.8]],
 [[0,'F#4',2,.8],[3,'G4',1,.6],[4,'A4',2,.8],[7,'Bb4',1,.65],[8,'A4',3,.8],[12,'G4',2,.7],[15,'F#4',1,.6],[16,'Eb4',6,.8,'D4'],[24,'F#4',2,.7],[27,'Eb4',1,.6],[28,'D4',4,.85]],
 [[0,'D5',2,.8],[3,'C#5',1,.6],[4,'Bb4',2,.7],[7,'A4',1,.6],[8,'G4',3,.8],[12,'F#4',3,.75],[16,'Eb4',5,.8,'D4'],[24,'D4',6,.9]]
];
let parts=[],playing=false,busy=false;
const transport=Tone.Transport;const tick=n=>`${n*(transport.PPQ/4)}i`;
function build(){parts.forEach(p=>p.dispose());parts=[];transport.bpm.value=78;const events=[[],[],[]];
 for(let k=0;k<8;k++){const base=k*32;const phrase=phrases[k%4];for(const [t,n,d,v,g] of phrase){events[0].push([tick(base+t),{n,d:d*.85,v,g}]);}
 const flute=k%2===0?[[2,'D5',5,'Eb5'],[13,'F#5',5,'G5'],[23,'Eb5',6,'D5']]:[[2,'A4',5,'Bb4'],[13,'D5',6,'C#5'],[23,'A4',6,'G4']];for(const [t,n,d,g] of flute)events[1].push([tick(base+t),{n,d,v:.55,g}]);
 for(const [t,n,d] of [[0,'A2',4],[5,'D3',4],[10,'D3',4],[16,'D2',8],[26,'D3',4]])events[2].push([tick(base+t),{n,d,v:t===0||t===16?.8:.48}]);}
 events.forEach((ev,i)=>{const s=voices[i].synth;const p=new Tone.Part((time,e)=>{const dur=Tone.Time('16n').toSeconds()*e.d;s.triggerAttackRelease(e.n,dur,time,e.v);if(e.g){s.frequency.setValueAtTime(Tone.Frequency(e.n).toFrequency(),time);s.frequency.exponentialRampToValueAtTime(Tone.Frequency(e.g).toFrequency(),time+dur*.75);}},ev);p.loop=true;p.loopEnd=tick(256);p.start(0);parts.push(p);});}
function stop(){transport.stop();transport.position=0;voices.forEach(({synth})=>synth.triggerRelease());playing=false;$('play').textContent='Play';$('status').textContent='Stopped';}
$('play').onclick=async()=>{if(busy)return;if(playing){transport.pause();voices.forEach(({synth})=>synth.triggerRelease());playing=false;$('play').textContent='Resume';$('status').textContent='Paused';return;}busy=true;try{await Tone.start();await reverb.ready;if(!parts.length)build();transport.start('+0.08');playing=true;$('play').textContent='Pause';$('status').textContent='Playing';}catch(e){$('status').textContent=e.message;}finally{busy=false;}};
$('stop').onclick=stop;
