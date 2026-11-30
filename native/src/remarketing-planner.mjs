import {REMARKETING_POLICY,withinRemarketingHours,selectRemarketingCandidates,normalizeRemarketingPhone} from './remarketing-policy.mjs';
// Read-only planner. The authoritative PDV must supply a complete snapshot,
// including all duplicate identities and attempts across both WhatsApp numbers.
// Never use conversation guesses as proof of purchase or consent.
export function planRemarketing({contacts,attempts,offers,enabled=false,acceptingPreorders=false,now=new Date(),dailyLimit=30}={}){
 const empty=reason=>({mode:'preview',reason,items:[]});
 if(enabled!==true)return empty('DISABLED');
 if(!withinRemarketingHours(now))return empty('OUTSIDE_WINDOW');
 if(acceptingPreorders!==true)return empty('STORE_UNAVAILABLE');
 if(!Array.isArray(contacts)||!Array.isArray(attempts)||!Array.isArray(offers))return empty('DATA_UNAVAILABLE');
 if(!Number.isSafeInteger(dailyLimit)||dailyLimit<1||dailyLimit>REMARKETING_POLICY.dailyLimit)return empty('INVALID_LIMIT');
 const day=d=>new Intl.DateTimeFormat('en-CA',{timeZone:REMARKETING_POLICY.timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
 const last=new Map();let used=0;
 for(const a of attempts){
  const phone=normalizeRemarketingPhone(a.phone),ts=Date.parse(a.at);
  if(!phone||!Number.isFinite(ts)||ts>now.getTime())return empty('INVALID_HISTORY');
  if(day(new Date(ts))===day(now))used++;
  last.set(phone,Math.max(last.get(phone)??0,ts));
 }
 const budget=Math.max(0,dailyLimit-used);
 const validOffers=offers.filter(o=>o.approved===true&&o.available===true&&typeof o.template==='string'&&/^[a-z0-9_]{1,512}$/.test(o.template)&&Date.parse(o.startsAt)<=now.getTime()&&Date.parse(o.endsAt)>now.getTime());
 const merged=contacts.map(c=>{
  const ts=last.get(normalizeRemarketingPhone(c.phone));
  const previous=c.lastMarketingAttemptAt;
  const prev=previous==null?0:Date.parse(previous);
  return {...c,lastMarketingAttemptAt:Number.isFinite(prev)?(Math.max(ts??0,prev)>0?new Date(Math.max(ts??0,prev)).toISOString():null):previous};
 });
 const items=selectRemarketingCandidates(merged,now).sort((a,b)=>a.days-b.days||a.phone.localeCompare(b.phone)).flatMap(c=>{
  const offer=validOffers.find(o=>o.segment===c.segment)||validOffers.find(o=>o.segment==='all');
  return offer?[{...c,template:offer.template}]:[];
 }).slice(0,budget);
 return {mode:'preview',reason:items.length?'READY_FOR_REVIEW':'NO_ELIGIBLE_ITEMS',remainingBudget:budget,items};
}
