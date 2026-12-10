// Synthesized engine harmonics and tire noise; no recorded samples or external requests.
export function raceSound(){
 let ctx,master,gDrive,gRoad,tireFilter,noise,lastImpact=-1,voice=[],on=false,qualities=['f1','lmp','gt3'];
 function start(){
  if(ctx){ctx.resume().catch(()=>{});return true;}
  try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;ctx=new AC();
   master=ctx.createGain();master.gain.value=0;const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-18;compressor.ratio.value=4;master.connect(compressor);compressor.connect(ctx.destination);
   gDrive=ctx.createGain();gDrive.connect(master);gDrive.gain.value=.025;
   const band=ctx.createBiquadFilter();band.type='lowpass';band.frequency.value=900;band.Q.value=.65;band.connect(gDrive);
   for(const [type,level] of [['triangle',.5],['sawtooth',.22],['sine',.16]]){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=85;g.gain.value=level;o.connect(g);g.connect(band);o.start();voice.push(o);}voice.band=band;
   const rate=ctx.sampleRate,b=ctx.createBuffer(1,rate*2,rate),data=b.getChannelData(0);let last=0;
   for(let i=0;i<data.length;i++){last=(last+.15*(Math.random()-.5))*.80;data[i]=last*2.9;}
   noise=b;const buf=ctx.createBufferSource();buf.buffer=b;buf.loop=true;tireFilter=ctx.createBiquadFilter();tireFilter.type='bandpass';tireFilter.frequency.value=300;tireFilter.Q.value=.6;gRoad=ctx.createGain();gRoad.gain.value=0;buf.connect(tireFilter);tireFilter.connect(gRoad);gRoad.connect(master);buf.start();
   ctx.resume().catch(()=>{});return true;
  }catch{return false;}
 }
 function setEnabled(v){on=v&&start();if(ctx)master.gain.setTargetAtTime(on?.34:0,ctx.currentTime,.055);return on}
 function set(r,active=true){
  if(!ctx||!r)return;const t=ctx.currentTime,p=r.player,n=qualities.indexOf(r.carId),f=p.rpm/60,thr=p.throttle||0,shift=p.shiftTime>0;
  const base=f*[.8,.67,.58][n<0?0:n];const freq=[base,base*[2.73,2.03,1.99][n<0?0:n],base*.51];
  voice.forEach((osc,i)=>osc.frequency.setTargetAtTime(Math.max(27,freq[i]),t,.038));
  voice.band.frequency.setTargetAtTime(380+thr*1350+p.speed*19,t,.13);
  gDrive.gain.setTargetAtTime(active?(.13+(shift?.05:thr)*.31):.012,t,.11);
  tireFilter.frequency.setTargetAtTime(130+p.speed*5+(p.slip||0)*580,t,.11);
  gRoad.gain.setTargetAtTime(active?Math.min(.8,p.speed*.003+(p.slip||0)*.55+(p.offroad?.25:0)):0,t,.12)
 }
 // Synthesized steel/bumper impact layered below the engine, respecting mute.
 function impact(speed){
  if(!on||!ctx||!noise)return;
  const t=ctx.currentTime;if(t-lastImpact<.15)return;lastImpact=t;
  const source=ctx.createBufferSource();source.buffer=noise;
  const filter=ctx.createBiquadFilter(),gain=ctx.createGain();filter.type='lowpass';filter.Q.value=.58;
  filter.frequency.setValueAtTime(800+Math.min(speed,23)*63,t);filter.frequency.exponentialRampToValueAtTime(200,t+.17);
  gain.gain.setValueAtTime(Math.min(.54,.035+speed*.019),t);gain.gain.exponentialRampToValueAtTime(.001,t+.19);
  source.connect(filter);filter.connect(gain);gain.connect(master);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
  source.start(t,.24,.22);
 }
 return {setEnabled,set,impact,get enabled(){return on}};
}
