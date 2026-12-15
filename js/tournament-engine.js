/* SNL tournament engine; independent of league data. */
window.SNLTournamentEngine=(function tournamentEngine(){
 const pods={A:[1,3,6,8],B:[2,4,5,7]}, pairs=[[0,1],[2,3],[0,2],[1,3],[0,3],[1,2]];
 const teamLabel=id=>"Team "+({1:"A",3:"B",6:"C",8:"D",2:"E",4:"F",5:"G",7:"H"}[id]||"?");
 const confirmedNames={"1":"Buffaloes","2":"Pacific Maul","3":"Dos Diamond","4":"Team Fun","5":"Cold Blooded","6":"Dinger Bringers","7":"Tru Hittaz","8":"Out The Mud"};
 const times=["6:30–7:15 PM","7:20–8:05 PM","8:10–8:55 PM","9:00–9:45 PM","9:50–10:35 PM","10:40–11:25 PM","11:30 PM–12:25 AM","12:30–1:25 AM","1:30–2:25 AM"];
 const valid=(x)=>Number.isSafeInteger(x)&&x>=0&&x<=999;
 function model(data={}){
  const names=Object.fromEntries(Object.values(pods).flat().map(n=>[n,typeof data.names?.[n]==="string"&&data.names[n].trim()?data.names[n].trim():confirmedNames[n]||teamLabel(n)]));
  const score=data.scores||{}, draws=data.draws||{};
  const games=[];
  const add=(id,slot,diamond,stage,a,b,home=null)=>{
   const s=score[id], ready=Number.isInteger(a)&&Number.isInteger(b), final=ready&&s&&s.a===a&&s.b===b&&valid(s.sa)&&valid(s.sb)&&(stage==="RR"||s.sa!==s.sb);
   const g={id,slot,diamond,stage,a,b,homeFixed:Number.isInteger(home),home:home??(ready&&[a,b].includes(s?.home)?s.home:null),final:!!final,sa:final?s.sa:null,sb:final?s.sb:null,time:times[slot]};
   g.winner=final&&g.sa!==g.sb?(g.sa>g.sb?a:b):null; games.push(g);return g;
  };
  pairs.forEach(([i,j],slot)=>Object.entries(pods).forEach(([p,ids],d)=>add(`${p}${slot+1}`,slot,d+1,"RR",ids[i],ids[j])));
  const tables={}, pending=[];
  for(const [p,ids] of Object.entries(pods)){
   const played=games.filter(g=>g.stage==="RR"&&ids.includes(g.a)&&g.final), rows=ids.map(id=>({id,gp:0,w:0,l:0,t:0,pts:0,rf:0,ra:0,rd:0,cap:0,h2h:0}));
   for(const g of played){for(const [id,rf,ra] of [[g.a,g.sa,g.sb],[g.b,g.sb,g.sa]]){const r=rows.find(x=>x.id===id);r.gp++;r.w+=+(rf>ra);r.l+=+(rf<ra);r.t+=+(rf===ra);r.pts+=rf>ra?2:rf===ra?1:0;r.rf+=rf;r.ra+=ra;r.rd+=rf-ra;r.cap+=Math.max(-7,Math.min(7,rf-ra));}}
   const keys=[r=>r.pts,r=>r.w];
   function split(rs,key){const sorted=[...rs].sort((a,b)=>key(b)-key(a));return sorted.reduce((groups,r)=>{const last=groups[groups.length-1];if(last&&key(last[0])===key(r))last.push(r);else groups.push([r]);return groups;},[]);}
   let groups=[rows];for(const key of keys)groups=groups.flatMap(g=>split(g,key));
   for(const group of groups){const set=new Set(group.map(r=>r.id));for(const r of group){r.h2h=played.filter(g=>set.has(g.a)&&set.has(g.b)&&(g.a===r.id||g.b===r.id)).reduce((v,g)=>{const [a,b]=g.a===r.id?[g.sa,g.sb]:[g.sb,g.sa];return v+(a>b?2:a===b?1:0);},0);}}
   for(const key of [r=>r.h2h,r=>r.cap,r=>-r.ra,r=>r.rf])groups=groups.flatMap(g=>split(g,key));
   const complete=played.length===6;
   let rank=1; tables[p]=groups.flatMap(group=>{
    const key=p+":"+group.map(r=>r.id).sort((a,b)=>a-b).join(","), order=draws[key], resolved=group.length===1||(Array.isArray(order)&&order.length===group.length&&new Set(order).size===group.length&&order.every(x=>group.some(r=>r.id===x)));
    if(complete&&!resolved)pending.push({key,ids:group.map(r=>r.id)});
    const sorted=resolved&&group.length>1?[...group].sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id)):[...group].sort((a,b)=>a.id-b.id);
    const first=rank;rank+=group.length;return sorted.map((r,i)=>({...r,rank:resolved?first+i:first,tied:!resolved}));
   });
  }
  const rrComplete=games.every(g=>g.final), seeded=rrComplete&&!pending.length;
  const rank=(p,n)=>seeded?tables[p][n-1].id:null;
  const c1=add("C1",6,1,"Championship semifinal",rank("A",1),rank("B",2),rank("A",1));
  const c2=add("C2",6,2,"Championship semifinal",rank("B",1),rank("A",2),rank("B",1));
  const k1=add("K1",7,1,"Consolation semifinal",rank("A",3),rank("B",4),rank("A",3));
  const k2=add("K2",7,2,"Consolation semifinal",rank("B",3),rank("A",4),rank("B",3));
  // Compare final round-robin placements within each pod, not initial team IDs.
  const placement=id=>Object.values(tables).flat().find(row=>row.id===id)?.rank;
  const finalHome=(a,b)=>{
   if(!Number.isInteger(a)||!Number.isInteger(b))return null;
   const pa=placement(a),pb=placement(b);
   return pa===pb?null:pa<pb?a:b;
  };
  const cf=add("CF",8,1,"Championship final",c1.winner,c2.winner,finalHome(c1.winner,c2.winner));
  const kf=add("KF",8,2,"Consolation final",k1.winner,k2.winner,finalHome(k1.winner,k2.winner));
  const prizes=[cf.winner,cf.winner===null?null:cf.winner===cf.a?cf.b:cf.a,kf.winner];
  return {names,games,tables,pending,rrComplete,seeded,prizes,stage:cf.final&&kf.final?"Tournament complete":seeded?"Playoffs":rrComplete?"Standings awaiting draw":"Round robin",finals:games.filter(g=>g.final).length};
 }
 return {pods,pairs,times,model,valid,teamLabel};
})();
