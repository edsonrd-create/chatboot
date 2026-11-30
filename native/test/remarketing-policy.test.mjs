import test from 'node:test';
import assert from 'node:assert/strict';
import {withinRemarketingHours,normalizeRemarketingPhone,evaluateRemarketing,selectRemarketingCandidates,remarketingSegment} from '../src/remarketing-policy.mjs';
const now=new Date('2026-11-29T18:00:00Z');
const valid={phone:'(41) 99999-1234',blocked:false,optedOut:false,hasWhatsAppOrder:true,marketingOptInAt:'2026-10-01T00:00:00Z',consentEvidence:'explicit consent',lastConfirmedOrderAt:'2026-11-18T18:00:00Z',lastMarketingAttemptAt:null};
test('Brasilia window is 15:00 inclusive through 17:20 exclusive',()=>{
 for(const [t,expected] of [['17:59',false],['18:00',true],['20:19',true],['20:20',false]])assert.equal(withinRemarketingHours(new Date('2026-11-29T'+t+':00Z')),expected);
});
test('canonical Brazilian phone and segments',()=>{
 assert.equal(normalizeRemarketingPhone(valid.phone),'5541999991234');
 assert.equal(normalizeRemarketingPhone('1234567890'),'551234567890');
 assert.equal(normalizeRemarketingPhone('0034567890'),null);
 assert.equal(normalizeRemarketingPhone('419123456'),null);
 for(const [d,s] of [[10,null],[11,'11-20'],[20,'11-20'],[21,'21-45'],[45,'21-45'],[46,'46-90'],[90,'46-90'],[91,'91+']])assert.equal(remarketingSegment(d),s);
});
test('fail closed for consent, blocked, optout, recent purchase and recent attempt',()=>{
 assert.equal(evaluateRemarketing(valid,now).segment,'11-20');
 for(const patch of [{marketingOptInAt:null},{consentEvidence:''},{blocked:true},{optedOut:true},{optedOut:undefined},{hasWhatsAppOrder:false},{lastConfirmedOrderAt:'2026-11-25T18:00:00Z'},{lastMarketingAttemptAt:'2026-11-23T18:00:00Z'}])assert.equal(evaluateRemarketing({...valid,...patch},now),null);
 assert.ok(evaluateRemarketing({...valid,lastMarketingAttemptAt:'2026-11-22T18:00:00Z'},now));
});
test('duplicates across formatting are excluded, even when one opted out',()=>{
 assert.deepEqual(selectRemarketingCandidates([valid,{...valid,phone:'5541999991234',optedOut:true}],now),[]);
});
