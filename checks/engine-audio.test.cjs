/* Actual OfflineAudioContext PCM, not mocked Web Audio nodes. No speaker required. */
const fs=require('node:fs'),assert=require('node:assert/strict');
async function measure(source){
 const {raceSound}=await import(source);
 const fs=32000;
 async function render(carId,redline){const ctx=new OfflineAudioContext(1,fs*2.2,fs),v=raceSound({context:ctx});v.setEnabled(true);
  const r={carId,player:{rpm:4200,speed:0,gear:2,throttle:1,slip:0}};
  for(let i=0;i<132;i++){const t=i/60,p=r.player;
   p.rpm=t<.51?4200:t<.75?4200+(redline*.86-4200)*(t-.51)/.24:redline*.86;
   p.throttle=t<1.2?1:0;p.gear=t<.94?2:3;p.shiftTime=t>=.94&&t<1.02?.08:0;
   v.set(r,t<1.83,t);if(i===92)v.impact(24,'barrier',t);}
  const a=(await ctx.startRendering()).getChannelData(0);
  function rms(start,end){let sum=0;for(let i=start*fs|0;i<(end*fs|0);i++)sum+=a[i]*a[i];return Math.sqrt(sum/((end-start)*fs));}
  function band(start,end,freq){let re=0,im=0;const n=(end-start)*fs|0;for(let i=0;i<n;i++){const w=.5-.5*Math.cos(i*2*Math.PI/(n-1)),v=a[(start*fs|0)+i]*w,ph=2*Math.PI*freq*i/fs;re+=v*Math.cos(ph);im+=v*Math.sin(ph);}return Math.hypot(re,im)/n;}
  let peak=0;for(const sample of a){if(!Number.isFinite(sample))throw Error('nonfinite PCM');peak=Math.max(peak,Math.abs(sample));}
  return {carId,peak,full:rms(.78,.92),cut:rms(.98,1.02),coast:rms(1.44,1.50),impact:rms(1.54,1.60),paused:rms(2.02,2.16),orders:[1,2,3,4,5,6,7,8,10,12].map(k=>band(.23,.48,k*35)),red:band(.79,.92,redline*.86*(carId==='gt3'?8:6)/120)};
 }
 return await Promise.all([render('f1',15000),render('lmp',9000),render('gt3',8500)]);
}
(async()=>{let browser;try{
 const source='data:text/javascript;base64,'+fs.readFileSync(require('path').join(__dirname,'../dist/apex-audio.mjs')).toString('base64');
 let results;if(process.env.NATIVE_AUDIO_QA){global.OfflineAudioContext=require(process.env.NATIVE_AUDIO_QA).OfflineAudioContext;results=await measure(source);}
 else{const {chromium}=require('playwright');browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});const page=await browser.newPage();results=await page.evaluate(measure,source);}
for(const r of results){assert(r.full>.015&&r.peak<.91,JSON.stringify(r));assert(r.cut<r.full*.75);assert(r.coast<r.full*.83);assert(r.paused<.0006);assert(r.red>.002);assert(r.impact>r.coast*.95);}
const [f,l,g]=results;assert(f.orders[5]>f.orders[7]*1.5&&l.orders[5]>l.orders[7]*1.5);assert(g.orders[7]>g.orders[5]*1.3);
console.log(results.map(({carId,peak,full,cut,coast,paused})=>({carId,peak,full,cut,coast,paused})));console.log('Real PCM: V6 and V8 firing orders, redline pitch, shift torque cut, overrun, impact headroom and pause verified.');
}finally{await browser?.close();}})().catch(e=>{console.error(e);process.exitCode=1});
