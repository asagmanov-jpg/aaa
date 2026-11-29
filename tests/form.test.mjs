import {test} from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/submit-lead.mjs';
import nodemailer from 'nodemailer';
const valid=()=>({name:'Тест заявки',phone:'+70000000000',city:'Москва',topic:'',message:'Техническая проверка отправки',consent:true,website:'',startedAt:Date.now()-15000});
async function send(body=valid(),opts={}){
 const req={method:opts.method||'POST',headers:{host:'example.test',origin:opts.origin||'https://example.test','content-type':'application/json'},body};
 const res={statusCode:200,setHeader(){},status(value){this.statusCode=value;return this},json(value){this.data=value;return this}};
 await handler(req,res);return res;
}
for(const key of ['YANDEX_APP_PASSWORD','YANDEX_SMTP_USER','OPORA_MAIL_TO'])process.env[key]='';
test('foreign origins are rejected',async()=>assert.equal((await send(valid(),{origin:'https://bad.test'})).statusCode,403));
test('GET is rejected',async()=>assert.equal((await send(valid(),{method:'GET'})).statusCode,405));
test('invalid phone is rejected',async()=>assert.equal((await send({...valid(),phone:'bad'})).statusCode,422));
test('missing password returns service unavailable',async()=>assert.equal((await send()).statusCode,503));
test('successful SMTP send uses TLS, owner inbox and authenticated sender',async t=>{
 process.env.YANDEX_APP_PASSWORD=' test- only\n';t.after(()=>{process.env.YANDEX_APP_PASSWORD=''});
 let options,payload,closed=false;
 t.mock.method(nodemailer,'createTransport',opts=>{options=opts;return {async sendMail(mail){payload=mail;return {accepted:[mail.to[0].address]}},close(){closed=true}}});
 const result=await send();assert.equal(result.statusCode,200);assert.equal(result.data.ok,true);
 assert.equal(options.host,'smtp.yandex.ru');assert.equal(options.port,465);assert.equal(options.secure,true);
 assert.equal(options.auth.pass,'test-only');
 assert.equal(payload.to[0].address,'artur.stroyekspert@yandex.ru');assert.equal(payload.from.address,options.auth.user);
 assert.match(payload.text,/Тип вопроса: Не указан/);assert.equal(closed,true);
});
for(const scenario of ['rejected recipient','authentication failure'])test(scenario+' does not report success',async t=>{
 process.env.YANDEX_APP_PASSWORD='test-only';t.after(()=>{process.env.YANDEX_APP_PASSWORD=''});
 let closed=false;
 t.mock.method(nodemailer,'createTransport',()=>({async sendMail(){if(scenario==='authentication failure')throw Object.assign(new Error('private details'),{code:'EAUTH'});return {accepted:[]}},close(){closed=true}}));
 const result=await send();assert.equal(result.statusCode,502);assert.equal(result.data.ok,false);assert.doesNotMatch(result.data.message,/private details/);assert.equal(closed,true);
});
