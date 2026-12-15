(()=>{'use strict';
const E=window.SNLTournamentEngine;if(!E)return;
const eventId='holiday-2026',params=new URLSearchParams(location.search),mode=params.get('view')||'public';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const path='tournaments.html';let data={},revision=null,config=null,token=null,root=null,status='Schedule preview • live score entry not connected',busy=false,screen=0,refreshing=false;
const name=(m,id,fallback='TBD')=>Number.isInteger(id)?esc(m.names[id]):esc(fallback);
const teamLogos=Object.freeze({"buffaloes":"assets/buffaloes.webp","pacific maul":"assets/maul.webp","team fun":"assets/tournament/team-fun.png","cold blooded":"assets/tournament/cold-blooded.png","dinger bringers":"assets/tournament/dinger-bringers-transparent.svg","dos diamond":"assets/tournament/dos-diamond.png","tru hittaz":"assets/tournament/tru-hittaz.png","out the mud":"assets/tournament/out-the-mud.png"});
const teamMark=(m,id,fallback='TBD')=>{const n=Number.isInteger(id)?String(m.names[id]||''):'';const key=n.trim().toLowerCase();const src=Object.hasOwn(teamLogos,key)?teamLogos[key]:null;const txt=name(m,id,fallback);return '<span class="tn-team-mark">'+(src?'<img class="tn-team-logo" src="'+esc(src)+'" alt="" width="32" height="32" decoding="async" onerror="this.hidden=true">':'')+'<span class="tn-team-text">'+txt+'</span></span>';};
const placeholders={C1:['Pod 1 • 1st','Pod 2 • 2nd'],C2:['Pod 2 • 1st','Pod 1 • 2nd'],K1:['Pod 1 • 3rd','Pod 2 • 4th'],K2:['Pod 2 • 3rd','Pod 1 • 4th'],CF:['Championship semifinal 1 winner','Championship semifinal 2 winner'],KF:['Consolation semifinal 1 winner','Consolation semifinal 2 winner']};
const label=(g)=>g.stage==='RR'?'Round robin':g.stage;
const side=(m,g,i)=>name(m,i===0?g.a:g.b,placeholders[g.id]?.[i]);
const sideMark=(m,g,i)=>teamMark(m,i===0?g.a:g.b,placeholders[g.id]?.[i]);
const home=(m,g)=>g.home?name(m,g.home):g.stage==='RR'?'Coin toss':g.stage.includes('semifinal')?'Higher pod placement':Number.isInteger(g.a)&&Number.isInteger(g.b)?'Coin toss — equal pod placement':'Higher pod placement; coin toss if equal';
function game(m,g){return '<div class="tn-game"><div class="tn-muted">'+esc(g.time)+' · Diamond '+g.diamond+' · '+esc(label(g))+'</div><div class="tn-game-line"><span>'+sideMark(m,g,0)+'</span><span class="tn-score">'+(g.final?g.sa:'–')+'</span></div><div class="tn-game-line"><span>'+sideMark(m,g,1)+'</span><span class="tn-score">'+(g.final?g.sb:'–')+'</span></div><div class="tn-muted">'+(g.final?'FINAL':'Scheduled')+' · Home: '+home(m,g)+'</div></div>'}
function tables(m){return '<div class="tn-grid">'+Object.entries(m.tables).map(([p,rs])=>'<div class="tn-card"><h3>Pod '+(p==='A'?'1':'2')+' · Diamond '+(p==='A'?'1 • Near':'2 • Far')+'</h3><div class="tn-scroll"><table><thead><tr><th>#</th><th>Team</th><th>GP</th><th>W</th><th>L</th><th>T</th><th>PTS</th><th>RD±7</th><th>RF</th><th>RA</th></tr></thead><tbody>'+rs.map(r=>'<tr class="'+(m.seeded&&r.rank<=2?'tn-qualifier':'')+'"><td>'+(r.gp||m.rrComplete?r.rank+(r.tied?'=':''):'–')+'</td><td>'+teamMark(m,r.id)+'</td><td>'+r.gp+'</td><td>'+r.w+'</td><td>'+r.l+'</td><td>'+r.t+'</td><td class="tn-score">'+r.pts+'</td><td>'+r.cap+'</td><td>'+r.rf+'</td><td>'+r.ra+'</td></tr>').join('')+'</tbody></table></div></div>').join('')+'</div>'+(m.pending.length?'<p class="tn-status">Official draw required to resolve a standings tie. Playoff assignments remain pending.</p>':'')+'<p class="tn-muted">2 points for a win, 1 for a tie. Top two in each pod advance to Championship; bottom two advance to Consolation. Standings provisional until all round-robin games and any draws are confirmed.</p>'}
function bracketMatch(m,g,round){
 const row=i=>{const id=i===0?g.a:g.b,won=g.final&&g.winner!==null&&g.winner===id,lost=g.final&&!won;
 const fallback=placeholders[g.id]?.[i];
 return '<div class="tn-bracket-team'+(won?' is-winner':lost?' is-eliminated':'')+'"><span class="tn-bracket-team-name">'+teamMark(m,id,fallback)+(won?'<span class="tn-bracket-winmark" aria-label="Winner"> ✓</span>':'')+'</span><strong class="tn-bracket-score">'+(g.final?(i===0?g.sa:g.sb):'–')+'</strong></div>';};
 const time=displayStarts[g.slot];
 return '<div class="tn-bracket-match'+(g.final?' is-final':'')+'"><div class="tn-bracket-meta"><span>'+esc(round)+'</span><span>'+(g.final?'FINAL':time+' · '+(g.diamond===1?'Near':'Far'))+'</span></div>'+row(0)+row(1)+'</div>';
}
function brackets(m){
 return '<div class="tn-brackets">'+[['Championship',['C1','C2','CF'],'Championship winner'],['Consolation',['K1','K2','KF'],'Consolation winner']].map(([title,ids,winnerLabel])=>{
 const [s1,s2,f]=ids.map(id=>m.games.find(g=>g.id===id));
 return '<section class="tn-card tn-bracket-card" aria-label="'+title+' playoff bracket"><h3>'+title+' bracket</h3><div class="tn-bracket-head"><span>Semifinals</span><span>Final</span></div><div class="tn-bracket-tree"><div class="tn-bracket-slot tn-bracket-s1">'+bracketMatch(m,s1,'Semifinal 1')+'</div><div class="tn-bracket-slot tn-bracket-s2">'+bracketMatch(m,s2,'Semifinal 2')+'</div><div class="tn-bracket-rail" aria-hidden="true"><span class="tn-bracket-arm top'+(s1.final?' advanced':'')+'"></span><span class="tn-bracket-arm bottom'+(s2.final?' advanced':'')+'"></span><span class="tn-bracket-stem"></span><span class="tn-bracket-output'+(s1.final&&s2.final?' advanced':'')+'"></span></div><div class="tn-bracket-final">'+bracketMatch(m,f,'Final')+'</div></div><div class="tn-bracket-champion'+(f.final?' is-decided':'')+'"><span>'+winnerLabel+'</span><strong>'+teamMark(m,f.winner,'To be determined')+'</strong></div></section>';
 }).join('')+'</div>';
}
function prizes(m){return '<div class="tn-prizes">'+['First prize','Second prize','Third prize'].map((p,i)=>'<div class="tn-card"><strong>'+p+'</strong>'+teamMark(m,m.prizes[i],['Championship winner','Championship runner-up','Consolation winner'][i])+'</div>').join('')+'</div>'}
function schedule(m){return '<div class="tn-scroll"><table><thead><tr><th>Time (ET)</th><th>Diamond 1 • Near</th><th>Diamond 2 • Far</th></tr></thead><tbody>'+E.times.map((time,i)=>'<tr><td>'+esc(time)+'<br><span class="tn-muted">'+esc(label(m.games.find(g=>g.slot===i)))+'</span></td>'+m.games.filter(g=>g.slot===i).sort((a,b)=>a.diamond-b.diamond).map(g=>'<td>'+sideMark(m,g,0)+' '+(g.final?'<span class="tn-score">'+g.sa+'–'+g.sb+'</span>':'vs')+' '+sideMark(m,g,1)+(g.final?' <small>FINAL</small>':'')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="tn-muted">All times Eastern. Games after midnight are Monday, December 28. Five minutes between games, except for a ten-minute round-robin-to-playoff break (11:25–11:35 PM). Scheduled finish 2:15 AM; facility buffer until 2:30 AM.</p>'}
const rules='<div class="tn-scroll"><table><thead><tr><th>Rule</th><th>Round robin</th><th>Playoffs</th></tr></thead><tbody>'+[['Maximum innings','6','7'],['Playing time','45 minutes','50 minutes'],['No new inning after','40 minutes','45 minutes'],['Home team','Coin toss','Higher round-robin pod placement; coin toss only if finalists have equal placement'],['Ties','Allowed','Not allowed'],['Runs per inning','5; unlimited final inning','5; unlimited final inning'],['Substitutions','1 per team/game; no re-entry','1 per team/game; no re-entry'],['Courtesy runners','5 per team/game','5 per team/game'],['Game-ending mercy','None','None']].map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p>Regular-season SNL rules apply unless modified here. Unlimited inside-the-park home runs; five-man infield permitted including throws to first with bases empty. Only one substitution per team per game is permitted in both round robin and playoffs. No re-entry: a player removed from the lineup cannot return to that game. The substitute must occupy the same batting-order position as the replaced player. No additions to the batting order after the game begins. The five courtesy runners per team per game are separate from the substitution allowance. One team per player.</p><p>Playoff extra innings: runner on second, one out, 1–1 count; repeat until a winner. Existing unfinished-inning rule applies. Final open-inning announcement and overtime contingency to be confirmed by organizers.</p><p>Standings: points, wins, head-to-head points among tied teams, capped run differential (±7 per game), fewest runs allowed, most runs scored, official draw.</p><a href="rules.html">SNL league rules</a>';
function header(m){const title='<h2>TOURNAMENT CENTRAL</h2>';if(mode==='admin')return '<p class="tn-muted">SUNDAY NIGHT LIGHTS · THIRD ANNUAL HOLIDAY TOURNAMENT</p>'+title+'<p>December 27, 2026 · Markham Sports Dome · 6:30 PM–2:15 AM</p><div class="tn-status" role="status">'+esc(status)+' · '+m.finals+' / 18 results</div>';const event=mode==='scoreboard'?'<p class="tn-muted">SUNDAY NIGHT LIGHTS · THIRD ANNUAL HOLIDAY TOURNAMENT</p>':'';const warning=status.startsWith('Score service unavailable')?'<p class="tn-muted" role="status">Live results temporarily unavailable · showing last loaded information</p>':'';return event+title+warning}
function publicPage(m){return header(m)+'<div class="tn-kpis">'+[['8','Teams'],['18','Games'],['4','Guaranteed'],['2','Diamonds']].map(([n,t])=>'<div><strong>'+n+'</strong>'+t+'</div>').join('')+'</div><nav class="tn-nav" aria-label="Tournament navigation"><a href="#tn-schedule">Schedule</a><a href="#tn-standings">Standings</a><a href="#tn-playoffs">Playoffs</a><a href="#tn-rules">Rules</a><a class="tn-primary" href="'+path+'?view=scoreboard">Full-screen scoreboard</a></nav><section class="tn-section"><h3>'+esc(m.stage)+'</h3>'+prizes(m)+'</section><section class="tn-section" id="tn-schedule"><h3>Schedule &amp; results</h3>'+schedule(m)+'</section><section class="tn-section" id="tn-standings"><h3>Pod standings</h3>'+tables(m)+'</section><section class="tn-section" id="tn-playoffs"><h3>Playoff brackets</h3>'+brackets(m)+'</section><section class="tn-section" id="tn-rules"><h3>Tournament rules</h3>'+rules+'</section><p class="tn-section tn-muted"><a href="'+path+'?view=admin">Scorekeeper sign-in</a></p>'}
// Each diamond advances only when a confirmed final score is saved.
const displayStarts=['6:30 PM','7:20 PM','8:10 PM','9:00 PM','9:50 PM','10:40 PM','11:35 PM','12:30 AM','1:25 AM'];
function displayTiming(m){
 const queues=[1,2].map(d=>m.games.filter(g=>g.diamond===d&&!g.final).sort((a,b)=>a.slot-b.slot));
 return {current:queues.map(q=>q[0]).filter(Boolean),next:queues.map(q=>q[1]).filter(Boolean)};
}
function displaySchedule(m,timing){
 return '<div class="tn-card tn-tv-schedule"><h3>Full tournament schedule</h3><table><thead><tr><th scope="col">Start (ET)</th><th scope="col">Diamond 1 • Near</th><th scope="col">Diamond 2 • Far</th></tr></thead><tbody>'+displayStarts.map((time,i)=>{
 const slotGames=m.games.filter(g=>g.slot===i).sort((a,b)=>a.diamond-b.diamond),done=slotGames.every(g=>g.final);
 const tag=i<6?'Round robin':i===6?'Championship semis':i===7?'Consolation semis':'Finals';
 return '<tr class="'+(done?'tn-tv-done':'')+'"><th scope="row"><strong>'+time+'</strong><small>'+tag+'</small></th>'+slotGames.map(g=>'<td class="'+(timing.current.some(x=>x.id===g.id)?'tn-tv-current':timing.next.some(x=>x.id===g.id)?'tn-tv-next':'')+'"><div class="tn-tv-match"><span>'+sideMark(m,g,0)+'</span><strong class="tn-score">'+(g.final?g.sa+'–'+g.sb:'vs')+'</strong><span>'+sideMark(m,g,1)+'</span></div>'+(g.final?'<small>Final</small>':timing.current.some(x=>x.id===g.id)?'<small>Current matchup</small>':timing.next.some(x=>x.id===g.id)?'<small>On deck</small>':'')+'</td>').join('')+'</tr>';
 }).join('')+'</tbody></table><p class="tn-muted tn-tv-note">All times Eastern. After midnight: Monday, December 28. Round-robin-to-playoff break: 11:25–11:35 PM; five minutes between playoff rounds. Playoff teams populate when results are confirmed.</p></div>';
}
// Venue-only matchup cards, inspired by the approved diagonal SNL league cards.
function tvMatchup(m,g,kind){
 // Keep fixture order stable; a coin toss does not change either team's visual identity.
 const left=0,right=1;
 const sideCard=(sourceIndex,i)=>{
  const id=sourceIndex===0?g.a:g.b;
  const n=Number.isInteger(id)?String(m.names[id]||''):'';
  const key=n.trim().toLowerCase(),logo=Object.hasOwn(teamLogos,key)?teamLogos[key]:null;
  const club=key==='pacific maul'?' maul':logo?' '+key.replace(/[^a-z0-9]+/g,'-'):'';
  const text=side(m,g,sourceIndex);
  return '<div class="tn-matchup-half side-'+i+club+'">'+(logo?'<img class="tn-matchup-art" src="'+esc(logo)+'" alt="" decoding="async" onerror="this.hidden=true">':'')+'<div class="tn-matchup-name">'+text+'</div>'+(g.final?'<strong class="tn-matchup-score">'+(sourceIndex===0?g.sa:g.sb)+'</strong>':'')+'</div>';
 };
 const diamond=g.diamond===1?'Diamond 1 • Near':'Diamond 2 • Far';
 const badge=g.final?'FINAL':kind==='current'?'CURRENT MATCHUP':'ON DECK';
 return '<article class="tn-matchup '+(g.final?'is-final':kind==='current'?'is-current':'is-next')+'" aria-label="'+side(m,g,0)+' versus '+side(m,g,1)+' · '+esc(diamond)+'"><div class="tn-matchup-meta"><span>'+esc(diamond)+'</span><b>'+badge+'</b></div><div class="tn-matchup-field">'+sideCard(left,0)+sideCard(right,1)+'<span class="tn-matchup-slash" aria-hidden="true"></span><span class="tn-matchup-center">'+(g.final?'–':'VS')+'</span></div><div class="tn-matchup-footer"><strong>'+esc(g.time)+'</strong><span>'+esc(label(g))+'</span></div></article>';
}
function displayPage(m){
 const timing=displayTiming(m),last=m.games.filter(g=>g.final).slice(-2);
 const current='<h3>Current matchups</h3><div class="tn-games tn-games-current">'+(timing.current.length?timing.current.map(g=>tvMatchup(m,g,'current')).join(''):'<p>All games completed.</p>')+'</div>';
 const upcoming='<h3>Next scheduled games · On deck</h3><div class="tn-games tn-games-secondary">'+(timing.next.length?timing.next.map(g=>tvMatchup(m,g,'next')).join(''):'<p>No following games scheduled.</p>')+'</div>';
 const recent=last.length?'<h3>Latest results</h3><div class="tn-games tn-games-secondary">'+last.map(g=>tvMatchup(m,g,'final')).join('')+'</div>':'';
 const info='<div class="tn-tv-info"><p class="tn-muted">Each diamond advances when its final score is entered.</p>'+current+upcoming+recent+'</div>';
 // Always rotate standings and bracket previews, even with zero submitted scores.
 const panels=[
  {title:m.finals===18?'Prize winners':'Game updates',html:m.finals===18?'<h3>Prize winners</h3>'+prizes(m):info},
  {title:'Pod standings',html:'<h3>Pod standings</h3>'+tables(m)},
  {title:'Playoff brackets',html:'<h3>Playoff brackets</h3>'+brackets(m)}
 ];
 const panelIndex=screen%panels.length;
 const panel=panels[panelIndex].html;
 return '<div class="tn-tv-header"><div>'+header(m)+'</div><a class="tn-tv-qr" href="'+path+'"><img src="assets/tournament/tournament-qr.svg" alt="QR code for public Tournament Central" width="144" height="144"><span><strong>SCAN FOR LIVE RESULTS</strong><small>Schedule · standings · brackets on your phone</small></span></a></div><div class="tn-nav"><button data-fullscreen>Full screen</button><button data-next>Next panel</button><button data-panel="0" aria-pressed="'+(panelIndex===0)+'">Games</button><button data-panel="1" aria-pressed="'+(panelIndex===1)+'">Standings</button><button data-panel="2" aria-pressed="'+(panelIndex===2)+'">Brackets</button><span class="tn-rotation-indicator" role="status">Auto-rotate · 18s · '+(panelIndex+1)+'/3 · '+panels[panelIndex].title+'</span><a href="'+path+'">Exit display</a></div><div class="tn-tv-layout"><aside class="tn-tv-side" aria-label="Tournament updates"><p class="tn-muted">Panel '+(panelIndex+1)+' of '+panels.length+' · '+panels[panelIndex].title+'</p>'+panel+'</aside>'+displaySchedule(m,timing)+'</div><p class="tn-tv-footer">Follow the tournament: <strong>SundayNightLights.github.io/tournaments.html</strong></p>';
}
function adminPage(m){if(!config)return header(m)+'<div class="tn-card tn-section"><h3>Scorekeeper sign-in</h3><p>Secure score entry is not available until the tournament database is connected. No scores can be saved yet.</p><a href="'+path+'">Back to tournament</a></div>';
if(!token)return header(m)+'<div class="tn-card tn-section"><h3>Authorized scorekeepers only</h3><form class="tn-form" id="tn-login"><label>Username<input name="username" type="text" required autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="32"></label><label>Password<input name="password" type="password" required autocomplete="current-password"></label><button class="tn-primary">Sign in</button></form></div>';
return header(m)+'<div class="tn-nav"><button data-logout>Sign out</button><a href="'+path+'">Public tournament</a></div>'+m.pending.map(d=>'<div class="tn-card tn-section"><h3>Official draw required</h3><form class="tn-form" data-draw="'+esc(d.key)+'"><p>Enter the official draw order, highest first. Do not select the same team twice.</p>'+d.ids.map((_,i)=>'<label>Position '+(i+1)+'<select name="rank'+i+'">'+d.ids.map(id=>'<option value="'+id+'">'+name(m,id)+'</option>').join('')+'</select></label>').join('')+'<button>Save draw</button></form></div>').join('')+'<div class="tn-grid tn-section">'+m.games.map(g=>'<div class="tn-card">'+game(m,g)+(Number.isInteger(g.a)&&Number.isInteger(g.b)?'<form class="tn-form" data-game="'+g.id+'"><label>'+side(m,g,0)+'<input type="number" name="sa" min="0" max="999" required value="'+(g.final?g.sa:'')+'"></label><label>'+side(m,g,1)+'<input type="number" name="sb" min="0" max="999" required value="'+(g.final?g.sb:'')+'"></label>'+(g.homeFixed?'':'<label>Home team (coin toss)<select name="home" required><option value="">Select home team</option>'+[g.a,g.b].map(id=>'<option value="'+id+'" '+(g.home===id?'selected':'')+'>'+name(m,id)+'</option>').join('')+'</select></label>')+'<button class="tn-primary">Save final score</button>'+(g.final?'<button type="button" data-clear="'+g.id+'">Clear result</button>':'')+'</form>':'<p>Awaiting qualifying results.</p>')+'</div>').join('')+'</div>'}
function tickerMarkup(m){
 const t=displayTiming(m),items=[];
 const add=(tag,body)=>items.push('<span class="tn-ticker-item"><b>'+esc(tag)+'</b>'+body+'</span>');
 const match=g=>sideMark(m,g,0)+' <strong class="tn-score">'+(g.final?g.sa+'–'+g.sb:'vs')+'</strong> '+sideMark(m,g,1);
 const diamond=g=>g.diamond===1?'Near':'Far';
 if(m.finals===18){['Championship winner','Championship runner-up','Consolation winner'].forEach((tag,i)=>add(tag,teamMark(m,m.prizes[i])));}
 else{
  t.current.forEach(g=>add('Current matchup · '+diamond(g)+' · '+displayStarts[g.slot],match(g)));
  t.next.forEach(g=>add('On deck · '+diamond(g)+' · '+displayStarts[g.slot],match(g)));
 }
 m.games.filter(g=>g.final).sort((a,b)=>b.slot-a.slot||a.diamond-b.diamond).slice(0,4).forEach(g=>add('Final · '+label(g),match(g)));
 if(m.games.some(g=>g.final&&g.stage==='RR')){
  Object.entries(m.tables).forEach(([p,rows])=>{rows.forEach(r=>add('Pod '+(p==='A'?'1':'2')+(m.seeded?' · #'+r.rank:' · provisional'),teamMark(m,r.id)+' <strong>'+r.w+'–'+r.l+'–'+r.t+'</strong> · '+r.pts+' pts'));});
 }
 if(m.seeded&&m.finals<18)m.games.filter(g=>g.stage!=='RR'&&!g.final&&Number.isInteger(g.a)&&Number.isInteger(g.b)).forEach(g=>add(label(g)+' · '+displayStarts[g.slot],match(g)));
 if(!m.finals)add('Tournament','December 27 · 18 games · 2 diamonds · 4 guaranteed');
 if(m.pending.length)add('Standings','Awaiting official tiebreaker draw');
 const group=items.join('');
 return '<div class="tn-ticker-track"><div class="tn-ticker-group">'+group+'</div><div class="tn-ticker-group" aria-hidden="true">'+group+'</div></div>';
}
function updateTicker(m){
 const ticker=root.querySelector('.tn-ticker-viewport'),markup=tickerMarkup(m);
 if(ticker.innerHTML===markup||ticker.dataset.content===markup)return;
 ticker.dataset.content=markup;ticker.innerHTML=markup;
 const track=ticker.firstElementChild,group=track.firstElementChild;
 const distance=group.scrollWidth;track.style.setProperty('--tn-ticker-duration',Math.max(20,distance/75)+'s');
}
function render(){if(!root)return;const m=E.model(data);if(mode==='scoreboard'){
 if(!root.querySelector('.tn-tv-content'))root.innerHTML='<div class="tn-tv-content"></div><div class="tn-ticker" role="region" aria-label="Tournament news ticker"><span class="tn-ticker-brand">SNL LIVE</span><div class="tn-ticker-viewport"></div></div>';
 root.querySelector('.tn-tv-content').innerHTML=displayPage(m);updateTicker(m);
 }else root.innerHTML=mode==='admin'?adminPage(m):publicPage(m);
}
const baseHeaders=()=>({'apikey':config.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})});
async function api(endpoint,options={}){const res=await fetch(config.url.replace(/\/$/,'')+endpoint,{...options,headers:{...baseHeaders(),...options.headers},cache:'no-store'});if(!res.ok)throw Error('Request failed ('+res.status+')');return res.json()}
async function load(){if(!config||refreshing)return;refreshing=true;try{const rows=await api('/rest/v1/snl_tournament_state?event_id=eq.'+eventId+'&select=state,revision,updated_at');if(rows.length!==1)throw Error('Tournament not initialized');data=rows[0].state||{};revision=rows[0].revision;status='Connected · latest confirmed results';}catch(e){status='Score service unavailable • showing last loaded information';}finally{refreshing=false;if(mode!=='admin')render()}}
async function save(next){if(!token||revision===null)throw Error('Sign-in and connected database required');const rows=await api('/rest/v1/snl_tournament_state?event_id=eq.'+eventId+'&revision=eq.'+revision,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({state:next,revision:revision+1})});if(rows.length!==1)throw Error('Not authorized or scores changed elsewhere. Reload and try again.');data=rows[0].state;revision=rows[0].revision;status='Score data saved';}
const clone=()=>JSON.parse(JSON.stringify(data));
function ensureNoDownstream(m,g){const ids=g.stage==='RR'?m.games.slice(12):g.stage.includes('semifinal')?m.games.filter(x=>x.id===(g.id.startsWith('C')?'CF':'KF')):[];if(ids.some(x=>x.final))throw Error('Clear dependent playoff results before changing this score.')}
async function submit(e){e.preventDefault();if(busy)return;const f=e.target,fd=new FormData(f),m=E.model(data);busy=true;try{
if(f.id==='tn-login'){const username=String(fd.get('username')||'').trim().toLowerCase();if(username!=='snladmin')throw Error('Invalid username or password');const a=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:'sundaynightlights416@gmail.com',password:fd.get('password')})});if(a.user?.app_metadata?.snl_tournament_role!=='scorekeeper'||!a.access_token)throw Error('Account is not authorized for tournament score entry');token=a.access_token;revision=null;await load();if(revision===null){token=null;throw Error('Tournament state not available')}status='Signed in • write access enforced by database';}
else if(f.dataset.draw){if(m.games.slice(12).some(g=>g.final))throw Error('Clear playoff results before changing draw');const d=m.pending.find(x=>x.key===f.dataset.draw);if(!d)throw Error('Draw no longer required');const order=d.ids.map((_,i)=>Number(fd.get('rank'+i)));if(new Set(order).size!==order.length||!order.every(x=>d.ids.includes(x)))throw Error('Select each team exactly once');const n=clone();n.draws={...n.draws,[d.key]:order};await save(n);}
else if(f.dataset.game){const g=m.games.find(x=>x.id===f.dataset.game);if(!g||!Number.isInteger(g.a)||!Number.isInteger(g.b))throw Error('Teams not set');const sa=Number(fd.get('sa')),sb=Number(fd.get('sb')),h=g.homeFixed?g.home:Number(fd.get('home'));if(!E.valid(sa)||!E.valid(sb)||(!fd.get('sa')&&fd.get('sa')!=='0')||(!fd.get('sb')&&fd.get('sb')!=='0'))throw Error('Enter both whole-number scores');if(g.stage!=='RR'&&sa===sb)throw Error('Playoff results cannot be tied');if(![g.a,g.b].includes(h))throw Error('Select home team');ensureNoDownstream(m,g);const n=clone();n.scores={...n.scores,[g.id]:{a:g.a,b:g.b,sa,sb,home:h}};if(g.stage==='RR')n.draws={};await save(n);}
}catch(err){status=err.message;}finally{busy=false;render()}}
async function click(e){const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-fullscreen')){if(document.fullscreenElement){try{await document.exitFullscreen?.()}catch(_){}}else if(root.requestFullscreen){try{await root.requestFullscreen()}catch(_){root.scrollIntoView?.({block:'start'})}}else{root.scrollIntoView?.({block:'start'})}}if(b.hasAttribute('data-next')){advancePanel()}if(b.hasAttribute('data-panel')){screen=Number(b.dataset.panel);startRotation();render()}if(b.hasAttribute('data-logout')){token=null;render()}if(b.dataset.clear&&!busy){if(!confirm('Clear this official result?'))return;busy=true;try{const m=E.model(data),g=m.games.find(x=>x.id===b.dataset.clear);ensureNoDownstream(m,g);const n=clone();delete n.scores[g.id];if(g.stage==='RR')n.draws={};await save(n);}catch(err){status=err.message}finally{busy=false;render()}}}
let rotationTimer=null;
function advancePanel(){screen=(screen+1)%3;startRotation();render()}
function startRotation(){if(mode!=='scoreboard')return;if(rotationTimer!==null)clearInterval(rotationTimer);rotationTimer=setInterval(()=>{screen=(screen+1)%3;render()},18000)}
async function init(){
 const event=document.querySelector('.holiday-event');if(!event||root)return;
 root=document.createElement('section');root.id='snl-tournament';event.after(root);
 if(mode==='scoreboard')document.body.classList.add('tn-display');
 root.addEventListener('submit',submit);root.addEventListener('click',click);
 render();
 // Start the venue display independently of the network and authentication.
 startRotation();
 if(mode!=='admin')setInterval(load,10000);
 if(location.hash.startsWith('#tn-'))document.getElementById(location.hash.slice(1))?.scrollIntoView();
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),5000);
 try{
  const res=await fetch('data/tournament-config.json',{cache:'no-store',signal:controller.signal});
  if(res.ok){const c=await res.json();if(c.enabled!==false&&typeof c.url==='string'&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(c.url)&&typeof c.key==='string'&&c.key.startsWith('sb_publishable_')){config=c;await load();render();}}
 }catch(e){}finally{clearTimeout(timeout)}
}
const observer=new MutationObserver(()=>{if(document.querySelector('.holiday-event')){observer.disconnect();init()}});observer.observe(document.documentElement,{childList:true,subtree:true});init();
})();