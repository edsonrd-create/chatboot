// Pure policy: no network, no implicit consent, no sending side effects.
export const REMARKETING_POLICY=Object.freeze({startMinute:900,endMinute:1040,dailyLimit:30,minInactiveDays:11,cooldownDays:7,timeZone:'America/Sao_Paulo'});
const DAY=86400000;
export function normalizeRemarketingPhone(raw){
 const n=String(raw??'').replace(/\D/g,'');
 const p=n.length===10||n.length===11?'55'+n:n;
 return /^55[1-9][0-9](?:9[0-9]{8}|[2-5][0-9]{7})$/.test(p)?p:null;
}
export function withinRemarketingHours(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:REMARKETING_POLICY.timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);
 const minute=Number(parts.find(p=>p.type==='hour').value)*60+Number(parts.find(p=>p.type==='minute').value);
 return minute>=900&&minute<1040;
}
export function remarketingSegment(days){
 if(!Number.isFinite(days)||days<11)return null;
 return days<=20?'11-20':days<=45?'21-45':days<=90?'46-90':'91+';
}
export function evaluateRemarketing(contact,now=new Date()){
 const phone=normalizeRemarketingPhone(contact.phone);
 const last=Date.parse(contact.lastConfirmedOrderAt);
 const consent=Date.parse(contact.marketingOptInAt);
 const time=now.getTime();
 const days=Math.floor((time-last)/DAY);
 const segment=remarketingSegment(days);
 const sent=contact.lastMarketingAttemptAt==null?null:Date.parse(contact.lastMarketingAttemptAt);
 if(!phone||contact.blocked!==false||contact.optedOut!==false||contact.hasWhatsAppOrder!==true||
 !Number.isFinite(consent)||consent>time||!contact.consentEvidence||!segment||
 (sent!==null&&(!Number.isFinite(sent)||time-sent<7*DAY)))return null;
 return {phone,segment,days};
}
// Duplicate records are excluded entirely until their consent and order history
// are reconciled by the authoritative PDV. Never pick an older eligible record.
export function selectRemarketingCandidates(contacts,now=new Date()){
 const counts=new Map();
 for(const c of contacts){const p=normalizeRemarketingPhone(c.phone);if(p)counts.set(p,(counts.get(p)||0)+1);}
 return contacts.flatMap(c=>{const v=evaluateRemarketing(c,now);return v&&counts.get(v.phone)===1?[v]:[];});
}
