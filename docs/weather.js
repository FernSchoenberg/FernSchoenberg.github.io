// Browser port of the public PiWOS weather display.
const palettes = {
 VFR:['#20382B','#EAF5ED','#A7DDAE','#173624','#2CE056'],
 MVFR:['#243A52','#EEF4FF','#A7CBF4','#1A344F','#3C9BFF'],
 IFR:['#4B2E32','#FFF1F1','#F5B3B6','#482B2D','#FF4D56'],
 LIFR:['#42324C','#F8EFFC','#D9B8EE','#402C48','#F15CFF'],
 UNKNOWN:['#30383D','#F0F4F6','#E4E7E9','#293339','#AAB3BA']
};
function category(vis,ceiling){
 if((vis!=null&&vis<1)||(ceiling!=null&&ceiling<500))return 'LIFR';
 if(vis==null || ceiling==null)return 'UNKNOWN';
 if(vis<3 || ceiling<1000)return 'IFR';
 if(vis<=5 || ceiling<=3000)return 'MVFR';
 return 'VFR';
}
function decode(p){
 const raw=(p.rawMessage||'').split(' RMK')[0];
 const wind=raw.match(/\b(\d{3}|VRB)(\d{2,3})(?:G(\d+))?KT\b/);
 const knots=q=>q?.value==null?null:Math.round(q.value*(q.unitCode.endsWith('km_h-1')?1/1.852:q.unitCode.endsWith('m_s-1')?1.94384:1));
 const speed=wind?+wind[2]:knots(p.windSpeed),gust=wind?+wind[3]:knots(p.windGust);
 const deg=wind?.[1]??(p.windDirection?.value==null?'VRB':String(p.windDirection.value||360).padStart(3,'0'));
 const windText=speed==null?'—':speed===0?'Calm':deg+(deg==='VRB'?'':'°')+' @ '+speed+' knots'+(gust>=14&&gust>speed?' G'+gust:'');
 const sm=raw.match(/(?:^|\s)(M|P)?(?:(\d+) )?(\d+)(?:\/(\d+))?SM\b/);
 const vis=sm?Number(sm[2]||0)+Number(sm[3])/Number(sm[4]||1):p.visibility?.value==null?null:Math.round(p.visibility.value/1609.344*100)/100;
 const layers=[...raw.matchAll(/\b(FEW|SCT|BKN|OVC|VV)(\d{3}|\/\/\/)/g)].map(m=>({amount:m[1],feet:m[2]==='///'?null:+m[2]*100}));
 if(!layers.length)for(const l of p.cloudLayers||[])layers.push({amount:l.amount,feet:l.base?.value==null?null:Math.round(l.base.value/.3048/100)*100});
 const clear=/\b(CLR|SKC|NSC|NCD|CAVOK)\b/.test(raw)||layers.some(l=>['CLR','SKC','NSC','NCD'].includes(l.amount));
 const base=layers.find(l=>['BKN','OVC','VV'].includes(l.amount));
 const ceiling=base?base.feet:clear||layers.some(l=>['FEW','SCT'].includes(l.amount))?Infinity:null;
 const cover=Math.max(clear?0:-1,...layers.map(l=>({FEW:19,SCT:44,BKN:75,OVC:100,VV:100}[l.amount]??-1)));
 const alt=raw.match(/\bA(\d{4})\b/);
 const pressure=alt?+alt[1]/100:p.barometricPressure?.value==null?null:p.barometricPressure.value/3386.389;
 return {vis,ceiling,cover,pressure,windText,prefix:sm?.[1]==='M'?'<':sm?.[1]==='P'?'>':'',description:p.textDescription||(clear?'Clear':'—'),temp:p.temperature?.value,dew:p.dewpoint?.value};
}
// Approximate local daylight events from solar declination and equation of time.
function solar(lat,lon,zone,now){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(now).map(p=>[p.type,+p.value]));
 const midnight=Date.UTC(parts.year,parts.month-1,parts.day);
 const rad=Math.PI/180;
 function events(day){
  const t=2*Math.PI/365*((day-Date.UTC(parts.year,0,1))/86400000);
  const c=Math.cos,s=Math.sin;
  const eq=229.18*(.000075+.001868*c(t)-.032077*s(t)-.014615*c(2*t)-.040849*s(2*t));
  const dec=.006918-.399912*c(t)+.070257*s(t)-.006758*c(2*t)+.000907*s(2*t)-.002697*c(3*t)+.00148*s(3*t);
  const angle=z=>4*Math.acos((c(z*rad)-s(lat*rad)*s(dec))/(c(lat*rad)*c(dec)))/rad;
  return [-angle(96),-angle(90.833),angle(90.833),angle(96)].map(x=>new Date(day+(720-4*lon-eq+x)*60000));
 }
 const today=events(midnight);
 const upcoming=times=>times.map((date,i)=>({date,label:['Dawn','Sunrise','Sunset','Dusk'][i]})).filter(e=>e.date>now);
 const left=upcoming(today);
 return {day:now>=today[1]&&now<today[2],tomorrow:!left.length,events:left.length?left:upcoming(events(midnight+86400000))};
}
