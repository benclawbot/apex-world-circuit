// Original procedural engines: each bank fires over a full four-stroke (720°) cycle.
// These are representative fictional engines, not recordings of specific teams.
const systems={
 f1:{cyl:6,limit:15000,slots:[[0,2,4],[1,3,5]],balance:.94,decay:40,pipe:1950,intake:1400,gear:10.7,turbine:.035,body:.14},
 lmp:{cyl:6,limit:9000,slots:[[0,2,4],[1,3,5]],balance:.76,decay:22,pipe:930,intake:720,gear:6.4,turbine:.10,body:.24},
 gt3:{cyl:8,limit:8500,slots:[[0,3,5,6],[1,2,4,7]],balance:.66,decay:16,pipe:560,intake:410,gear:4.6,turbine:0,body:.35}
};
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,Number(n)||0)),T=Math.PI*2;
function bankWave(ctx,e,bank){const n=65,re=new Float32Array(n),im=new Float32Array(n);
 for(let k=1;k<n;k++){let a=0,b=0;for(const slot of e.slots[bank]){
  const angle=T*k*slot/e.cyl,weight=1+.10*Math.cos((slot+1)*2.37);
  // Finite exhaust port opening and a weaker collector reflection; no DC or naïve aliased impulses.
  a+=weight*(Math.cos(angle)-.30*Math.cos(angle+.044*k));b+=weight*(Math.sin(angle)-.30*Math.sin(angle+.044*k));}
  const env=Math.exp(-k/e.decay)/Math.sqrt(1+(k*.13)**2);re[k]=a*env;im[k]=b*env;}
 return ctx.createPeriodicWave(re,im);
}
export function raceSound(options={}){
 let ctx,master,run,drive,banks=[],bankLevel=[],exhaust,body,intake,whine,whineGain,airFilter,air,tireFilter,road,noise,waves={},on=false,model='',lastImpact=-10,lastShift=-10,lastLift=-10,lastGear=0,lastThrottle=0,playing=false,loaded=false;
 const gain=(out,value=0)=>{const n=ctx.createGain();n.gain.value=value;n.connect(out);return n};
 const filter=(type,f,q,out)=>{const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(out);return n};
 const osc=(type,out)=>{const o=ctx.createOscillator();o.type=type;o.connect(out);o.start();return o};
 const approach=(p,v,t,tau)=>p.setTargetAtTime(v,t,tau);
 function start(){
  if(!ctx){try{const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!options.context&&!AC)return false;ctx=options.context||new AC({latencyHint:'interactive'});
   const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=9;limiter.ratio.value=5;limiter.attack.value=.006;limiter.release.value=.11;limiter.connect(ctx.destination);
   master=gain(limiter);run=gain(master);drive=gain(run);
   exhaust=filter('lowpass',1400,.70,drive);body=filter('peaking',320,.74,exhaust);body.gain.value=3.3;
   // Both banks share an engine-cycle clock. Real numbered firing positions produce
   // cross-plane GT3 burble rather than a pitch-transposed single oscillator.
   for(let b=0;b<2;b++){bankLevel[b]=gain(body,1);banks[b]=osc('sine',bankLevel[b]);}
   for(const [id,e] of Object.entries(systems))waves[id]=[bankWave(ctx,e,0),bankWave(ctx,e,1)];
   const breath=gain(drive,.25);intake=filter('bandpass',440,.85,breath);banks[0].connect(intake);
   whineGain=gain(run);whine=osc('sine',whineGain);
   const rate=ctx.sampleRate;noise=ctx.createBuffer(1,Math.floor(rate*1.41),rate);const samples=noise.getChannelData(0);let seed=753199;
   for(let i=0;i<samples.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;samples[i]=seed/2147483648-1;}
   const src=ctx.createBufferSource();src.buffer=noise;src.loop=true;air=gain(run);airFilter=filter('bandpass',1800,.78,air);src.connect(airFilter);road=gain(run);tireFilter=filter('bandpass',340,.78,road);src.connect(tireFilter);src.start();loaded=true;
  }catch{return false;}}
  if(!loaded)return false;if(ctx.resume&&ctx.state!=='running')try{ctx.resume()?.catch(()=>{});}catch{}return true;
 }
 function setEnabled(value){on=!!value&&start();if(master)approach(master.gain,on?.80:0,ctx.currentTime,.012);if(!on)playing=false;return on;}
 function burst(type,at,level,frequency,duration,res=.76){const src=ctx.createBufferSource();src.buffer=noise;
  const g=gain(run),f=filter(type,frequency,res,g);src.connect(f);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.max(.0002,level),at+.004);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
  f.frequency.setValueAtTime(frequency,at);f.frequency.exponentialRampToValueAtTime(Math.max(70,frequency*.31),at+duration);
  src.onended=()=>{src.disconnect();f.disconnect();g.disconnect()};src.start(at,.12,duration+.01);
 }
 function set(r,active=true,at=ctx?.currentTime||0){
  if(!on||!ctx||!r)return;const p=r.player,e=systems[r.carId]||systems.f1,id=systems[r.carId]?r.carId:'f1',t=at,thr=clamp(p.throttle),rpm=clamp(p.rpm,e.limit*.13,e.limit*1.045),norm=rpm/e.limit,gear=p.gear||1;
  if(!active){if(playing)approach(run.gain,0,t,.015);playing=false;lastThrottle=thr;lastGear=gear;return;}
  if(!playing||model!==id){if(model!==id){banks.forEach((o,b)=>o.setPeriodicWave(waves[id][b]));model=id;}approach(run.gain,1,t,.026);lastGear=gear;lastThrottle=thr;playing=true;}
  if(gear!==lastGear&&t-lastShift>.09){const up=gear>lastGear;
   burst('bandpass',t,up?.10:.07,up?560:820,up?.062:.082);lastShift=t;
  }
  if(lastThrottle-thr>.33&&norm>.38&&t-lastLift>.22){if(e.turbine)burst('bandpass',t,e.turbine*(.65+norm),id==='f1'?3400:2200,.20);
   else{burst('lowpass',t,.12,660,.078);burst('lowpass',t+.091,.063,470,.052);}lastLift=t;}
  const cut=p.shiftTime>0||t-lastShift<.062,load=cut?.08:thr,cycle=rpm/120;
  for(let b=0;b<2;b++){approach(banks[b].frequency,cycle,t,.023);approach(bankLevel[b].gain,(b?e.balance:1)*(b?.82+.18*load:1),t,.035);}
  approach(drive.gain,(.093+.084*norm+.155*load)*(cut?.44:1),t,cut?.008:.045);
  approach(exhaust.frequency,260+e.pipe*(.22+norm*.84)*(.41+load*1.95),t,.053);
  approach(body.frequency,106+e.body*390+norm*90,t,.13);
  approach(intake.frequency,e.intake*(.35+norm*.52+load*.46),t,.09);
  approach(whine.frequency,Math.min(4100,cycle*2*e.gear),t,.055);approach(whineGain.gain,(id==='f1'?.053:id==='lmp'?.022:.013)*norm*(.25+.75*load),t,.085);
  approach(airFilter.frequency,900+norm*1900+load*500,t,.16);approach(air.gain,.006*load+e.turbine*load*norm,t,.19);
  approach(tireFilter.frequency,145+clamp(p.speed,0,110)*4+clamp(p.slip)*860,t,.075);
  approach(road.gain,clamp(p.speed,0,110)*.00063+clamp(p.slip)*.14+(p.offroad?.12:0),t,.09);
  lastGear=gear;lastThrottle=thr;
 }
 function impact(speed,kind='barrier',at=ctx?.currentTime||0){
  if(!on||!playing||!noise||at-lastImpact<.13)return;lastImpact=at;const s=clamp(speed,0,45),steel=kind==='barrier';
  burst('lowpass',at,.10+Math.min(.55,s*.021),steel?880+s*52:450+s*31,.17);
  if(steel&&s>3)burst('bandpass',at+.014,Math.min(.17,s*.008),1250+s*22,.21,2.2);
 }
 return {setEnabled,set,impact,get enabled(){return on}};
}
