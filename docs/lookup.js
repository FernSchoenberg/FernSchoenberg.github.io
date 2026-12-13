// OurAirports US snapshot. Columns: FAA, ICAO, distinct IATA, lat, lon, fixed-wing airport.
const facilities=new Map(), candidates=[];
function parseDirectory(csv){
 const aliases=[];
 for(const row of csv.trim().split(/\r?\n/)){
  const [faa,icao,iata,lat,lon,airport]=row.split(',');
  if(!lat||!lon)continue;
  const record={code:icao||faa,lat:+lat,lon:+lon};
  if(icao)facilities.set(icao,record);
  if(faa)facilities.set(faa,record);
  if(iata)aliases.push([iata,record]);
  if(icao&&airport==='1')candidates.push(record);
 }
 for(const [alias,record] of aliases)if(!facilities.has(alias))facilities.set(alias,record);
}
let directory, internationalDirectory;
async function isInternationalAirport(id){
 if(facilities.has(id))return false;
 internationalDirectory??=fetch('international-airports.txt',{signal:AbortSignal.timeout(5500)})
  .then(r=>{if(!r.ok)throw Error('Airport directory unavailable');return r.text()})
  .then(s=>new Set(s.trim().split(/\s+/)))
  .catch(()=>{internationalDirectory=null;return null;});
 const codes=await internationalDirectory;
 return !!codes?.has(id);
}
function resolveAirport(input){
 const id=input.trim().toUpperCase();
 return facilities.get(id)||{code:id};
}
function distance(a,b){
 const rad=Math.PI/180;
 const h=Math.sin((a.lat-b.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lon-b.lon)*rad/2)**2;
 return 6880.13*Math.asin(Math.sqrt(Math.min(1,h)));
}
function nearby(origin){
 return candidates.filter(p=>p.code!==origin.code)
  .map(p=>({...p,nm:distance(origin,p)})).filter(p=>p.nm<=75).sort((a,b)=>a.nm-b.nm).slice(0,8);
}
const maxAge=90*60000;
function fresh(date){
 const age=Date.now()-date;
 return age>=-120000&&age<maxAge;
}
function flight(w){
 return category(w.prefix==='<'?w.vis-.0001:w.vis,w.ceiling);
}
function selectReport(reports){
 const valid=reports.filter(p=>p?.timestamp&&fresh(new Date(p.timestamp)))
  .sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp));
 for(const p of valid){
  const w=decode(p);
  if(flight(w)!=='UNKNOWN')return {w,date:new Date(p.timestamp),raw:p.rawMessage};
 }
 return null;
}
async function get(path){
 const response=await fetch('https://api.weather.gov/stations/'+path,{signal:AbortSignal.timeout(6500)});
 if(!response.ok)throw Error(response.status);
 return response.json();
}
async function readStation(code,known){
 const station=known||await get(code);
 const [lon,lat]=station.geometry.coordinates,zone=station.properties.timeZone;
 if(!zone||station.properties.stationIdentifier!==code)throw Error('Station mismatch');
 const name=station.properties.name.replace(/ International Airport/i,' Intl').replace(/ Airport$/i,'');
 return {station,lat,lon,zone,name,code};
}
async function observations(code){
 // A five-minute sensor update can lack sky or visibility. Use one whole report.
 const path=code+'/observations';
 const latest=await get(path+'/latest').catch(()=>null);
 const first=selectReport([latest?.properties]);
 if(first&&Date.now()-first.date<60*60000)return first;
 const recent=await get(path+'?limit=12').catch(()=>null);
 return selectReport([latest?.properties,...(recent?.features??[]).map(f=>f.properties)]);
}
async function suggest(origin,token){
 const list=nearby(origin);
 for(let i=0;i<list.length&&token===sequence;i+=3){
  const group=await Promise.all(list.slice(i,i+3).map(async p=>{
   try{
    const info=await readStation(p.code);
    const report=await observations(p.code);
    if(report)return {...info,...report,nm:p.nm};
   }catch{}
  }));
  const match=group.find(Boolean);
  if(match)return match;
 }
}
