/* eslint-disable @typescript-eslint/no-require-imports */
/* Runs isolated production logic without starting Next.js. No real mail is sent. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
let count = 0;
const pass = (name) => { count++; console.log(`PASS ${name}`); };
require.extensions['.ts'] = (mod, file) => {
  const result = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    reportDiagnostics: true, fileName: file,
  });
  const errors = (result.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, ts.formatDiagnosticsWithColorAndContext(errors, {getCanonicalFileName:x=>x,getCurrentDirectory:()=>root,getNewLine:()=> '\n'}));
  mod._compile(result.outputText, file);
};
const timeline = require('../lib/cinematicTimeline.ts');
const { CinematicController } = require('../lib/cinematicController.ts');
const { evaluateTypedCue } = require('../lib/typingSync.ts');
const { computeInterfaceRevealWeights, resolveHandoffState } = require('../lib/interfaceAssemblyProgress.ts');
const { HANDOFF_TIMING: H, TIMELINE_TOTAL_DURATION: END } = timeline;
function walk(dir) { return fs.readdirSync(dir, {withFileTypes:true}).flatMap(e => e.isDirectory()? walk(path.join(dir,e.name)) : [path.join(dir,e.name)]); }
function syntaxCheck() {
  const files = ['app','components','config','lib'].flatMap(d=>walk(path.join(root,d))).filter(f=>/\.tsx?$/.test(f));
  for (const f of files) {
    const result = ts.transpileModule(fs.readFileSync(f,'utf8'), {compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX},reportDiagnostics:true,fileName:f});
    const errs = (result.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error);
    assert.equal(errs.length,0,`${f}: ${errs.map(e=>ts.flattenDiagnosticMessageText(e.messageText,' ')).join('; ')}`);
  }
  pass(`${files.length} TypeScript/TSX files transpile without syntax diagnostics (not full typecheck)`);
}
class FakeAudio extends EventTarget {
  constructor(block = false) { super(); this.block=block; this.currentTime=0; this.duration=END; this.readyState=4; this.paused=true; this.ended=false; this.muted=true; this.volume=0; this.error=null; this.playCalls=0; }
  async play() { this.playCalls++; if(this.block){ const err=new Error('Autoplay denied');err.name='NotAllowedError';throw err; } this.paused=false;this.dispatchEvent(new Event('playing')); }
  pause(){if(!this.paused){this.paused=true;this.dispatchEvent(new Event('pause'));}}
}
const tickPromises = () => new Promise(resolve => setImmediate(resolve));
function advance(ctrl, seconds) { for(let i=0;i<Math.ceil(seconds/0.01);i++) ctrl.stepFrame(0.01); }
async function checkController(){
  const c=new CinematicController(null,false,true); const a=new FakeAudio();c.attachAudio(a,'/audio/intro-voiceover.wav');
  assert.equal(a.muted,false);assert.equal(a.volume,1);assert.equal(a.playCalls,0);advance(c,1);assert.equal(c.getTimelineSec(),0);
  c.setRendererReady(true);assert.equal(a.playCalls,0);c.setBundleReady(true);await tickPromises();assert.equal(a.playCalls,1);assert.equal(c.getSnapshot().audioStatus,'playing');pass('Default audio is enabled and waits for both visual readiness signals');
  a.currentTime=2.25;c.stepFrame(.016);assert.equal(c.getTimelineSec(),2.25);c.pause();advance(c,1);assert.equal(c.getTimelineSec(),2.25);assert(a.paused);c.play();await tickPromises();assert(!a.paused);pass('Pause and resume preserve the audio-synchronized timeline');
  c.skipIntro();assert(a.paused);assert(c.isPortfolioUnlocked());pass('Skip immediately unlocks the portfolio and stops narration');
  const blocked=new CinematicController(null,false,true);const b=new FakeAudio(true);blocked.attachAudio(b,'/audio/intro-voiceover.wav');blocked.setRendererReady(true);blocked.setBundleReady(true);await tickPromises();assert.equal(blocked.getSnapshot().audioStatus,'blocked');assert.equal(blocked.getSnapshot().muted,false);advance(blocked,2);const before=blocked.getTimelineSec();assert(before>=1.9);b.block=false;blocked.enableAudioFromGesture();await tickPromises();assert.equal(blocked.getSnapshot().audioStatus,'playing');assert(Math.abs(b.currentTime-before)<0.01);pass('Autoplay denial continues the intro; trusted interaction resumes narration at current position');
  blocked.setMuted(true);const attempts=b.playCalls;blocked.enableAudioFromGesture();assert.equal(b.playCalls,attempts);assert(b.paused);pass('Gesture recovery respects explicit mute');
  const handoff=new CinematicController(H.redistributionStart-.15,false,false);handoff.setRendererReady(true);handoff.setBundleReady(true);handoff.play();advance(handoff,.5);assert(handoff.getTimelineSec()<H.redistributionStart);assert(!handoff.isPortfolioUnlocked());handoff.setAssemblyReady(true);advance(handoff,5);assert(handoff.isPortfolioUnlocked());pass('Assembly readiness gates the final transition and releases it when ready');
  const fail=new CinematicController(H.redistributionStart-.15,false,false);fail.setRendererReady(true);fail.setBundleReady(true);fail.play();advance(fail,7);assert(fail.isPortfolioUnlocked());pass('Missing assembly readiness has a bounded fallback, not a permanent black screen');
  const soundHandoff=new CinematicController(H.pageFormationStart-.05,false,true);const s=new FakeAudio();soundHandoff.attachAudio(s,'/audio');soundHandoff.setRendererReady(true);soundHandoff.setBundleReady(true);soundHandoff.play();await tickPromises();s.currentTime=H.pageFormationStart+.01;soundHandoff.setAssemblyReady(true);soundHandoff.stepFrame(.02);advance(soundHandoff,5);assert(soundHandoff.isPortfolioUnlocked());assert(s.paused);pass('Silent handoff runs independently of an advancing media clock and stops audio');
}
function checkCaptions(){
  const cues=[...timeline.TYPED_DIALOGUE_CUES,timeline.IDENTITY_TYPED_CUE,timeline.MIND_TITLE_TYPED_CUE,timeline.MIND_SUBTITLE_TYPED_CUE];
  for(const cue of cues){
    const before=evaluateTypedCue(cue,cue.startSec-.001,false);assert.equal(before.fullChars,0,cue.id);
    let last=0,partials=new Set();
    for(let i=0;i<=100;i++){const state=evaluateTypedCue(cue,cue.startSec+(cue.typingEndSec-cue.startSec)*i/100,false);assert(state.fullChars>=last,cue.id);last=state.fullChars;if(last>0&&last<cue.chars.length)partials.add(last);}
    assert(partials.size>=2,cue.id);assert.equal(evaluateTypedCue(cue,cue.typingEndSec+.00001,false).fullChars,cue.chars.length,cue.id);
    assert(evaluateTypedCue(cue,cue.startSec+.01,false).fullChars<cue.chars.length,cue.id);
  }
  pass(`${cues.length} animated cue timelines have intermediate character states and deterministic replay`);
  const first=computeInterfaceRevealWeights(H.pageFormationStart,true,false),last=computeInterfaceRevealWeights(END,true,false);assert(Object.values(first).every(x=>x===0));assert(Object.values(last).every(x=>x===1));assert.equal(resolveHandoffState('AUTO_PLAYING',H.redistributionStart+.01,false),'PARTICLE_CLOSURE');pass('All HTML groups are hidden at construction start and fully visible at end');
}
async function checkContact(){
  const load=Module._load;Module._load=function(name,...args){if(name==='next/server')return {NextResponse:{json:(data,opts)=>({data,status:opts?.status||200,headers:opts?.headers})}};return load.call(this,name,...args);};
  const route=require('../app/api/contact/route.ts');Module._load=load;
  const {sendContactMessage}=require('../lib/contactDelivery.ts');
  const old=process.env.WEB3FORMS_ACCESS_KEY;
  const req=(query='')=>({nextUrl:new URL('https://portfolio.example/api/contact'+query)});
  const valid={name:'Test Visitor',email:'visitor@example.com',subject:'Contact test',message:'This is a mock test submission.',elapsedMs:1000,website:''};
  const json=(data,status=200)=>({ok:status>=200&&status<300,status,json:async()=>data});
  let called=0;
  const cfg={accessKey:'TEST_ONLY_PUBLIC_FORM_KEY'};
  try {
    delete process.env.WEB3FORMS_ACCESS_KEY;
    let r=route.GET(req());assert.equal(r.status,503);assert(!r.data.accessKey);assert.equal(route.GET(req('?status=1')).data.configured,false);pass('Missing key is reported accurately by runtime configuration');
    process.env.WEB3FORMS_ACCESS_KEY=cfg.accessKey;
    r=route.GET(req());assert.equal(r.data.accessKey,cfg.accessKey);assert.equal(r.headers['Cache-Control'],'no-store');r=route.GET(req('?status=1'));assert.equal(r.data.configured,true);assert(!r.data.accessKey);assert.equal(route.POST().status,405);pass('Runtime config exposes only the public form identifier; status endpoint exposes no key; legacy POST is disabled');
    const never=async()=>{called++;throw Error('unexpected fetch');};
    assert.equal((await sendContactMessage({...valid,email:'bad'},never)).ok,false);assert.equal((await sendContactMessage({...valid,website:'spam'},never)).ok,false);assert.equal(called,0);pass('Invalid visitor fields and honeypot blocked before submission');
    const success=async(url,options)=>{if(url==='/api/contact')return json(cfg);assert.equal(url,'https://api.web3forms.com/submit');const body=JSON.parse(options.body);assert.equal(body.access_key,cfg.accessKey);assert.equal(body.email,valid.email);assert.equal(body.replyto,valid.email);assert(!('to' in body));return json({success:true});};
    assert.equal((await sendContactMessage(valid,success)).ok,true);pass('Browser-direct Web3Forms payload and provider-confirmed success');
    const reject=async(url)=>url==='/api/contact'?json(cfg):json({success:false,message:'Mock provider rejection'},400);
    assert.equal((await sendContactMessage(valid,reject)).error,'Mock provider rejection');assert.equal((await sendContactMessage(valid,success)).ok,true);pass('Provider rejection is displayed and retry remains possible');
    assert.equal((await sendContactMessage(valid,async()=>{throw Error('network');})).ok,false);pass('Network failure does not claim delivery');
    assert.equal((await sendContactMessage(valid,async()=>json({error:'Missing key'},503))).error,'Missing key');pass('Missing configuration prevents provider request');
  } finally {if(old===undefined)delete process.env.WEB3FORMS_ACCESS_KEY;else process.env.WEB3FORMS_ACCESS_KEY=old;}
}
function checkWav(){const wav=fs.readFileSync(path.join(root,'public/audio/intro-voiceover.wav'));let i=12,rate=0,align=0,data=0;while(i+8<=wav.length){const tag=wav.toString('ascii',i,i+4),size=wav.readUInt32LE(i+4);if(tag==='fmt '){rate=wav.readUInt32LE(i+12);align=wav.readUInt16LE(i+20);}if(tag==='data'){data=size;break;}i+=8+size+(size%2);}assert(rate&&align&&data);assert(Math.abs(data/align/rate-END)<0.0001);pass('Actual deployed WAV duration equals the configured cinematic timeline');}
(async()=>{syntaxCheck();checkCaptions();checkWav();await checkController();await checkContact();console.log(`\n${count} checks passed. Media and provider tests are mocked; full production browser tests are separate.`);})().catch(e=>{console.error(e);process.exitCode=1;});
