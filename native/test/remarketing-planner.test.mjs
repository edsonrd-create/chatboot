import test from 'node:test';
import assert from 'node:assert/strict';
import {planRemarketing} from '../src/remarketing-planner.mjs';
const now=new Date('2026-11-29T18:00:00Z');
const contacts=Array.from({length:35},(_,i)=>({phone:'4199999'+String(i).padStart(4,'0'),blocked:false,optedOut:false,hasWhatsAppOrder:true,marketingOptInAt:'2026-10-01T00:00:00Z',consentEvidence:'explicit',lastConfirmedOrderAt:'2026-11-10T00:00:00Z',lastMarketingAttemptAt:null}));
const offer={approved:true,available:true,template:'guto_retorno',segment:'all',startsAt:'2026-11-01T00:00:00Z',endsAt:'2026-12-01T00:00:00Z'};
const base={contacts,attempts:[],offers:[offer],enabled:true,acceptingPreorders:true,now};
test('planner respects cap and previous attempts across channels',()=>{
 assert.equal(planRemarketing(base).items.length,30);
 const p=planRemarketing({...base,attempts:[{phone:contacts[0].phone,at:now.toISOString()}]});
 assert.equal(p.items.length,29);
 assert.ok(!p.items.some(x=>x.phone==='55'+contacts[0].phone));
});
test('planner fails closed on missing source, unavailable store, and cutoff',()=>{
 for(const patch of [{enabled:false},{acceptingPreorders:false},{attempts:null},{now:new Date('2026-11-29T20:20:00Z')},{dailyLimit:31},{attempts:[{phone:'bad',at:now.toISOString()}]}])assert.equal(planRemarketing({...base,...patch}).items.length,0);
});
test('planner rejects unapproved and expired offers',()=>{
 for(const patch of [{approved:false},{available:false},{endsAt:now.toISOString()}])assert.equal(planRemarketing({...base,offers:[{...offer,...patch}]}).items.length,0);
});
