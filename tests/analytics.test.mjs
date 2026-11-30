import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../analytics.js',import.meta.url),'utf8');
const main=readFileSync(new URL('../main.js',import.meta.url),'utf8');
function analytics(){
 const calls=[],timers=new Map(); let id=0;
 const w={};const context={window:w,document:{scripts:[],referrer:'',createElement:()=>({}),getElementsByTagName:()=>[{parentNode:{insertBefore(){}}}]},location:{href:'https://opora-expert.vercel.app/'},setTimeout:fn=>{timers.set(++id,fn);return id},clearTimeout:i=>timers.delete(i)};
 vm.runInNewContext(code,context);w.ym=(...args)=>calls.push(args);
 return {w,calls,timers};
}
test('goal has exact counter/name and no personal payload; callback finishes once',async()=>{
 const {w,calls,timers}=analytics();const p=w.oporaTrackLeadSuccess();
 assert.equal(calls.length,1);assert.deepEqual(calls[0].slice(0,3),[114788968,'reachGoal','lead_submit_success']);assert.equal(Object.keys(calls[0][3]).length,0);
 calls[0][4]();calls[0][4]();await p;assert.equal(timers.size,0);
});
test('blocked counter falls back without waiting indefinitely',async()=>{const {w,timers}=analytics();const p=w.oporaTrackLeadSuccess();for(const f of [...timers.values()])f();await p;assert.equal(timers.size,0)});
test('missing or throwing analytics never blocks success',async()=>{for(const value of [undefined,()=>{throw Error('blocked')}]){const {w,timers}=analytics();w.ym=value;await w.oporaTrackLeadSuccess();assert.equal(timers.size,0)}});
function formHarness(response={ok:true,body:{ok:true}},invalid=false){
 const nodes=new Map(),calls=[];let onSubmit;
 const values={'#lead-name':'Тест Метрики','#lead-phone':'+70000000000','#lead-city':'Уфа','#lead-message':'Тест без отправки письма','#site-url':'','#lead-type':''};
 const node=s=>{if(!nodes.has(s))nodes.set(s,{value:values[s]??'',checked:true,disabled:false,innerHTML:'Отправить',classList:{toggle(){}},setAttribute(){},removeAttribute(){},addEventListener(event,fn){if(s==='#lead-form'&&event==='submit')onSubmit=fn},querySelector:()=>({focus(){}}),reset(){calls.push('reset')},getBoundingClientRect:()=>({bottom:100,top:1000})});return nodes.get(s)};
 if(invalid)node('#lead-phone').value='bad';
 const w={innerWidth:1000,innerHeight:800,addEventListener(){},OPORA_CONFIG:{formEndpoint:'/api/submit-lead'},oporaTrackLeadSuccess:async()=>{calls.push('goal')},location:{assign:u=>calls.push(u)}};
 const doc={querySelector:node,querySelectorAll:()=>[]};
 vm.runInNewContext(main,{window:w,document:doc,location:{protocol:'https:'},AbortController,setTimeout,clearTimeout,fetch:async()=>{calls.push('post');return {ok:response.ok,json:async()=>response.body}}});
 return {run:()=>onSubmit({preventDefault(){}}),calls,node,w};
}
test('server success precedes one goal and thank-you navigation',async()=>{const h=formHarness();await h.run();assert.deepEqual(h.calls,['post','reset','goal','/thank-you'])});
test('invalid fields and all server failure variants produce no goal',async()=>{
 for(const [r,invalid] of [[{ok:true,body:{ok:true}},true],[{ok:false,body:{ok:true}},false],[{ok:true,body:{ok:false}},false],[{ok:true,body:{}},false]]){const h=formHarness(r,invalid);await h.run();assert.ok(!h.calls.includes('goal'));assert.ok(!h.calls.includes('/thank-you'))}
});
test('double submit while pending produces one request and one goal',async()=>{const h=formHarness();await Promise.all([h.run(),h.run()]);assert.equal(h.calls.filter(x=>x==='post').length,1);assert.equal(h.calls.filter(x=>x==='goal').length,1)});
test('unavailable helper does not prevent navigation',async()=>{const h=formHarness();h.w.oporaTrackLeadSuccess=undefined;await h.run();assert.ok(h.calls.includes('/thank-you'))});
test('all pages install counter, thank-you does not fire goal on visits',()=>{
 for(const p of ['index.html','privacy.html','thank-you.html']){const html=readFileSync(new URL('../'+p,import.meta.url),'utf8');assert.equal((html.match(/src="\/analytics.js"/g)||[]).length,1);assert.ok(!html.includes('reachGoal'));}
});

