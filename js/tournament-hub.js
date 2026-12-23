(()=>{'use strict';
const E=window.SNLTournamentEngine,W=window.SNLTournamentWaivers;if(!E)return;let waiverAdminActive=false,waiverAuthorized=false;
const eventId='holiday-2026',params=new URLSearchParams(location.search),mode=params.get('view')||'public';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const path='tournaments.html';let data={},revision=null,config=null,token=null,root=null,status='Schedule preview • live score entry not connected',busy=false,screen=0,refreshing=false;
const name=(m,id,fallback='TBD')=>Number.isInteger(id)?esc(m.names[id]):esc(fallback);
const teamLogos=Object.freeze({"buffaloes":"assets/buffaloes.webp","pacific maul":"assets/maul.webp","team fun":"assets/tournament/team-fun.png","cold blooded":"assets/tournament/cold-blooded.png","dinger bringers":"assets/tournament/dinger-bringers-transparent.svg","dos diamond":"assets/tournament/dos-diamond.png","tru hittaz":"assets/tournament/tru-hittaz.png","out the mud":"assets/tournament/out-the-mud.png"});
const teamMark=(m,id,fallback='TBD')=>{const n=Number.isInteger(id)?String(m.names[id]||''):'';const key=n.trim().toLowerCase();const src=Object.hasOwn(teamLogos,key)?teamLogos[key]:null;const txt=name(m,id,fallback);return '<span class="tn-team-mark">'+(src?'<img class="tn-team-logo" src="'+esc(src)+'" alt="" width="32" height="32" decoding="async" onerror="this.hidden=true">':'')+'<span class="tn-team-text">'+txt+'</span></span>';};
const placeholders={C1:['Pod 1 • 1st','Pod 2 • 2nd'],C2:['Pod 2 • 1st','Pod 1 • 2nd'],K1:['Pod 1 • 3rd','Pod 2 • 4th'],K2:['Pod 2 • 3rd','Pod 1 • 4th'],CF:['Championship Semifinal 1 Winner','Championship Semifinal 2 Winner'],KF:['Consolation Semifinal 1 Winner','Consolation Semifinal 2 Winner']};
const titleCaseStage=s=>s.replace(/\b\w/g,ch=>ch.toUpperCase());
const label=(g)=>g.stage==='RR'?'Round Robin':titleCaseStage(g.stage);
const side=(m,g,i)=>name(m,i===0?g.a:g.b,placeholders[g.id]?.[i]);
const sideMark=(m,g,i)=>teamMark(m,i===0?g.a:g.b,placeholders[g.id]?.[i]);
const home=(m,g)=>g.home?name(m,g.home):g.stage==='RR'?'Coin toss':g.stage.includes('semifinal')?'Higher pod placement':Number.isInteger(g.a)&&Number.isInteger(g.b)?'Coin toss — equal pod placement':'Higher pod placement; coin toss if equal';
function game(m,g){return '<div class="tn-game"><div class="tn-muted">'+esc(g.time)+' · Diamond '+g.diamond+' · '+esc(label(g))+'</div><div class="tn-game-line"><span>'+sideMark(m,g,0)+'</span><span class="tn-score">'+(g.final?g.sa:'–')+'</span></div><div class="tn-game-line"><span>'+sideMark(m,g,1)+'</span><span class="tn-score">'+(g.final?g.sb:'–')+'</span></div><div class="tn-muted">'+(g.final?'FINAL':'Scheduled')+' · Home: '+home(m,g)+'</div></div>'}
const displayStandings=(m,rows)=>rows.every(r=>r.gp===0)?[...rows].sort((a,b)=>m.names[a.id].localeCompare(m.names[b.id],'en',{sensitivity:'base'})):rows;
function tables(m){return '<div class="tn-grid">'+Object.entries(m.tables).map(([p,rs])=>'<div class="tn-card"><h3>Pod '+(p==='A'?'1':'2')+' · Diamond '+(p==='A'?'1 • Near':'2 • Far')+'</h3><div class="tn-scroll"><table><thead><tr><th>#</th><th>Team</th><th>GP</th><th>W</th><th>L</th><th>T</th><th>PTS</th><th>RD±7</th><th>RF</th><th>RA</th></tr></thead><tbody>'+displayStandings(m,rs).map(r=>'<tr class="'+(m.seeded&&r.rank<=2?'tn-qualifier':'')+'"><td>'+(r.gp||m.rrComplete?r.rank+(r.tied?'=':''):'–')+'</td><td>'+teamMark(m,r.id)+'</td><td>'+r.gp+'</td><td>'+r.w+'</td><td>'+r.l+'</td><td>'+r.t+'</td><td class="tn-score">'+r.pts+'</td><td>'+r.cap+'</td><td>'+r.rf+'</td><td>'+r.ra+'</td></tr>').join('')+'</tbody></table></div></div>').join('')+'</div>'+(m.pending.length?'<p class="tn-status">Official draw required to resolve a standings tie. Playoff assignments remain pending.</p>':'')+'<p class="tn-muted">2 points for a win, 1 for a tie. Top two in each pod advance to the Championship; bottom two advance to the Consolation.</p>'}
function bracketMatch(m,g,round){
 const row=i=>{const id=i===0?g.a:g.b,won=g.final&&g.winner!==null&&g.winner===id,lost=g.final&&!won;
 const fallback=placeholders[g.id]?.[i];
 return '<div class="tn-bracket-team'+(won?' is-winner':lost?' is-eliminated':'')+'"><span class="tn-bracket-team-name">'+teamMark(m,id,fallback)+(won?'<span class="tn-bracket-winmark" aria-label="Winner"> ✓</span>':'')+'</span><strong class="tn-bracket-score">'+(g.final?(i===0?g.sa:g.sb):'–')+'</strong></div>';};
 const time=displayTimes[g.slot];
 return '<div class="tn-bracket-match'+(g.final?' is-final':'')+'"><div class="tn-bracket-meta"><span>'+esc(round)+'</span><span>'+(g.final?'FINAL':time+' · '+(g.diamond===1?'Near':'Far'))+'</span></div>'+row(0)+row(1)+'</div>';
}
function brackets(m){
 return '<div class="tn-brackets">'+[['Championship',['C1','C2','CF'],'Championship Winner'],['Consolation',['K1','K2','KF'],'Consolation Winner']].map(([title,ids,winnerLabel])=>{
 const [s1,s2,f]=ids.map(id=>m.games.find(g=>g.id===id));
 return '<section class="tn-card tn-bracket-card" aria-label="'+title+' playoff bracket"><h3>'+title+' Bracket</h3><div class="tn-bracket-head"><span>Semifinals</span><span>Final</span></div><div class="tn-bracket-tree"><div class="tn-bracket-slot tn-bracket-s1">'+bracketMatch(m,s1,'Semifinal 1')+'</div><div class="tn-bracket-slot tn-bracket-s2">'+bracketMatch(m,s2,'Semifinal 2')+'</div><div class="tn-bracket-rail" aria-hidden="true"><span class="tn-bracket-arm top'+(s1.final?' advanced':'')+'"></span><span class="tn-bracket-arm bottom'+(s2.final?' advanced':'')+'"></span><span class="tn-bracket-stem"></span><span class="tn-bracket-output'+(s1.final&&s2.final?' advanced':'')+'"></span></div><div class="tn-bracket-final">'+bracketMatch(m,f,'Final')+'</div></div><div class="tn-bracket-champion'+(f.final?' is-decided':'')+'"><span>'+winnerLabel+'</span><strong>'+teamMark(m,f.winner,'To be determined')+'</strong></div></section>';
 }).join('')+'</div>';
}
function prizes(m){return '<div class="tn-prizes">'+['First Prize','Second Prize','Third Prize'].map((p,i)=>'<div class="tn-card"><strong>'+p+'</strong>'+teamMark(m,m.prizes[i],['Championship Winner','Championship Runner-Up','Consolation Winner'][i])+'</div>').join('')+'</div>'}
function schedule(m){return '<div class="tn-scroll"><table><thead><tr><th>Game Time (ET)</th><th>Diamond 1 • Near</th><th>Diamond 2 • Far</th></tr></thead><tbody>'+E.times.map((time,i)=>'<tr><td>'+esc(time)+'<br><span class="tn-muted">'+esc(label(m.games.find(g=>g.slot===i)))+'</span></td>'+m.games.filter(g=>g.slot===i).sort((a,b)=>a.diamond-b.diamond).map(g=>'<td>'+sideMark(m,g,0)+' '+(g.final?'<span class="tn-score">'+g.sa+'–'+g.sb+'</span>':'vs')+' '+sideMark(m,g,1)+(g.final?' <small>FINAL</small>':'')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+pdfFooter('schedule','<p class="tn-muted">Playoff teams populate when results are confirmed.</p>')}
const rules="<div class=\"tn-scroll\"><table><thead><tr><th>Rule</th><th>Round Robin</th><th>Playoffs</th></tr></thead><tbody><tr><td>Maximum Innings</td><td>6</td><td>7</td></tr><tr><td>Time Slot</td><td>45 minutes</td><td>50 minutes</td></tr><tr><td>No New Inning After</td><td>40 minutes</td><td>45 minutes</td></tr><tr><td>Ties</td><td>Allowed</td><td>Not allowed</td></tr><tr><td>Runs per Inning</td><td>5; final inning open</td><td>5; final inning open</td></tr><tr><td>Courtesy Runners</td><td>3 per team/game</td><td>3 per team/game</td></tr><tr><td>Substitutions</td><td>1 per team/game; no re-entry</td><td>1 per team/game; no re-entry</td></tr><tr><td>Home Team</td><td>Coin toss</td><td>Semifinals: higher pod placement; finals: coin toss</td></tr><tr><td>Game-Ending Mercy</td><td>None</td><td>None</td></tr></tbody></table></div><section class=\"tn-section\"><h3>Game Format &amp; Timing</h3><ul><li>Round-robin games are 45 minutes or six innings, whichever comes first. No new inning may begin after 40 minutes.</li><li>Playoff games have 50-minute time slots and a maximum of seven regulation innings. No new regulation inning may begin after 45 minutes. Playoff games cannot end in a tie.</li><li>Five-run limit per inning; the last inning is open. The existing SNL unfinished-inning rule applies.</li><li>Teams must be ready at least five minutes before their scheduled start. Games may start early if possible.</li></ul></section><section class=\"tn-section\"><h3>Batting &amp; Pitching</h3><ul><li>Batting lineups may be any length.</li><li>All batters start with a 1–1 count (no Mexican). The wooden board is the strike zone. Legal pitches must have a 6–12 foot arc.</li><li>Intentional walks are allowed. A caught foul tip is an out.</li><li>Home runs may only be scored inside the park. No bunting or chopped swings; the batter is out.</li></ul></section><section class=\"tn-section\"><h3>Facility &amp; Ground Rules</h3><ul><li>Everything is live. A ball that hits the dome in fair territory and is caught in the air is an out. Umpire discretion applies to balls hit into or under bleachers or soccer nets, including ground-rule doubles.</li></ul></section><section class=\"tn-section\"><h3>Baserunning &amp; Courtesy Runners</h3><ul><li>Three courtesy runners per team per game. A courtesy runner cannot be replaced by another courtesy runner, but the same player may be used for multiple courtesies.</li><li>Injured players must be declared before each game; one courtesy runner is deducted for each declared injured player.</li><li>If a runner is injured during a play, a courtesy runner is required. If none remain, the last player out must run.</li><li>The commitment line is in effect and marked by cones. Sliding is allowed, including at home. Touching home plate results in an out.</li></ul></section><section class=\"tn-section\"><h3>Defensive Rules</h3><ul><li>Any defensive alignment is permitted, including a five-man infield. A maximum of ten defenders may be on the field at a time.</li><li>Outfielders may throw runners out at first base.</li></ul></section><section class=\"tn-section\"><h3>Rosters &amp; Substitutions</h3><ul><li>Each team is allowed one substitution per game, with no re-entry. The substitute occupies the replaced player's batting-order position.</li><li>A player may be added to the batting lineup only during the team's first tournament game, before the end of the third inning. All additions must go at the bottom of the lineup.</li><li>Players may only play for their rostered team. No borrowing or sharing players from other or eliminated teams.</li></ul></section><section class=\"tn-section\"><h3>Playoff Extra Innings &amp; Tiebreakers</h3><ul><li>If any playoff game is tied at the end of regulation, extra innings are played until there is a winner. Each half-inning begins with the last batter on second base, no outs and a 1–1 count.</li><li>Standings tiebreakers: points, wins, head-to-head points among tied teams, capped run differential (±7 per game), fewest runs allowed, most runs scored, then an official draw.</li></ul></section><section class=\"tn-section\"><h3>Officiating</h3><ul><li>Umpires’ decisions are final. Regular-season SNL rules apply to matters not modified by these tournament rules.</li></ul></section>";
function header(m){const title='<h2>TOURNAMENT CENTRAL</h2>';if(mode==='admin')return '<p class="tn-muted">SUNDAY NIGHT LIGHTS · THIRD ANNUAL HOLIDAY TOURNAMENT</p>'+title+'<p>December 27, 2026 · Markham Sports Dome · 6:30 PM–2:15 AM</p><div class="tn-status" role="status">'+esc(status)+' · '+m.finals+' / 18 results</div>';const event=mode==='scoreboard'?'<p class="tn-muted">SUNDAY NIGHT LIGHTS · THIRD ANNUAL HOLIDAY TOURNAMENT</p>':'';const warning=status.startsWith('Score service unavailable')?'<p class="tn-muted" role="status">Results temporarily unavailable · showing last loaded information</p>':'';return event+title+warning}
const publicTabs=[['overview','Overview'],['schedule','Schedule'],['standings','Standings'],['playoffs','Playoffs'],['rules','Rules'],['waivers','Waivers']];
const tabFromHash=()=>publicTabs.find(([key])=>location.hash==='#tn-'+key)?.[0]||'schedule';
let publicTab=tabFromHash();
let selectedTeam='';
function publicMatchups(m){
 const timing=displayTiming(m);
 const group=(title,games,kind)=>'<section class="tn-public-matchgroup"><h3>'+title+'</h3><div class="tn-public-matchgrid">'+(games.length?games.map(g=>tvMatchup(m,g,kind)).join(''):'<p class="tn-muted">'+(kind==='current'?'All games completed.':'No following games scheduled.')+'</p>')+'</div></section>';
 return '<div class="tn-public-matchups">'+group('Current Matchups',timing.current,'current')+group('On Deck',timing.next,'next')+'</div>';
}
function teamSchedule(m){
 const id=Number(selectedTeam),games=m.games.filter(g=>g.a===id||g.b===id);
 const pending=!m.seeded?'Playoff matchup determined by pod standings.':m.games.some(g=>g.stage!=='RR'&&!g.final&&(g.a===id||g.b===id))?'Final matchup, if qualified, follows semifinal results.':'';
 return '<div class="tn-team-fixtures">'+games.map(g=>{
  const i=g.a===id?0:1,op=1-i;
  return '<article class="tn-card tn-team-fixture"><div class="tn-team-fixture-meta"><strong>'+esc(g.time)+'</strong><span>Diamond '+(g.diamond===1?'1 • Near':'2 • Far')+'</span></div><div class="tn-team-fixture-opponent"><span>vs.</span>'+sideMark(m,g,op)+(g.final?'<strong class="tn-score">'+(i===0?g.sa+'–'+g.sb:g.sb+'–'+g.sa)+'</strong><small>FINAL</small>':'')+'</div><small class="tn-muted">'+esc(label(g))+'</small></article>';
 }).join('')+'</div>'+pdfFooter('schedule',pending?'<p class="tn-muted">'+pending+'</p>':'');
}
function publicSchedule(m){
 const teams=Object.entries(m.names).sort((a,b)=>a[1].localeCompare(b[1],'en',{sensitivity:'base'}));
 return publicMatchups(m)+'<div class="tn-schedule-heading"><h3>Schedule &amp; Results</h3><label class="tn-team-filter">Team <select data-tn-team><option value="">All Teams</option>'+teams.map(([id,n])=>'<option value="'+esc(id)+'"'+(selectedTeam===id?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label></div>'+(selectedTeam?teamSchedule(m):schedule(m));
}
function publicTeamChange(e){
 if(!e.target.matches('[data-tn-team]'))return;
 selectedTeam=e.target.value;render();
 root.querySelector('[data-tn-team]')?.focus({preventScroll:true});
}

const tournamentPDFs={
 schedule:['Tournament Schedule','holiday-2026-schedule.pdf?v=20261222-logos'],
 rules:['Tournament Rules','holiday-2026-rules.pdf'],
 waiver:['Participant Waiver','holiday-2026-waiver-v1.2.pdf?v=final'],
 backup:['Backup Score Sheet','holiday-2026-backup-scores.pdf?v=20261222-logos']
};
function pdfLink(key){
 const [title,file]=tournamentPDFs[key];
 return '<a href="assets/tournament/'+file+'" target="_blank" rel="noopener">'+title+' (PDF) ↗</a>';
}
function pdfFooter(key,left=''){return '<div class="tn-pdf-footer tn-pdf-'+key+'">'+left+pdfLink(key)+'</div>'}
function adminDocuments(){
 const keys=['backup','schedule','rules'];
 return '<details class="tn-docs"><summary>Admin Documents</summary><div class="tn-tools">'+keys.map(pdfLink).join('')+'</div></details>';
}
function tournamentOverview(m){
 const pods=Object.entries(E.pods).map(([key,ids],i)=>
  '<section class="tn-card"><h3>Pod '+(i+1)+' · Diamond '+(i+1)+(i?' Far':' Near')+'</h3><ul class="tn-roster-list">'+
  [...ids].sort((a,b)=>m.names[a].localeCompare(m.names[b])).map(id=>'<li>'+teamMark(m,id)+'</li>').join('')+'</ul></section>').join('');
 const awards=['Championship Winner','Championship Runner-Up','Consolation Winner'].map((category,i)=>{
  const team=m.prizes[i];
  return '<li><strong>'+['First Prize','Second Prize','Third Prize'][i]+'</strong><div>'+category+(Number.isInteger(team)?'<div class="tn-awarded">'+teamMark(m,team)+'</div>':'')+'</div></li>';
 }).join('');
 return '<div class="tn-overview-top tn-card"><a class="tn-event-poster" href="assets/story-holiday-tournament.webp" target="_blank" rel="noopener" aria-label="Open the full-size tournament poster"><img src="assets/story-holiday-tournament.webp" alt="Third Annual Holiday Tournament poster" width="1200" height="1313"></a><div class="tn-event-copy">'+
 '<h3>Sunday, December 27, 2026 · 6:30 PM</h3><p>Markham Sports Dome · McCowan Road &amp; 14th Avenue</p>'+
 '<section class="tn-section"><h3>Tournament Format</h3><p><strong>8 teams · 18 games · 4 games guaranteed per team</strong></p><p>Each team plays the other three teams in its pod. The top two teams in each pod advance to the Championship Semifinals. The remaining teams play in the Consolation Semifinals.</p></section>'+
 '<section class="tn-section"><h3>Cash Prizes</h3><ol class="tn-awards">'+awards+'</ol></section></div></div>'+

 '<section class="tn-section"><h3>Teams &amp; Pods</h3><div class="tn-grid">'+pods+'</div></section>';
}
function publicPage(){
 return '<div class="tn-public-heading"><div><p class="tn-muted">Third Annual Holiday Tournament</p><h2>TOURNAMENT CENTRAL</h2></div><div class="tn-tools"><a class="tn-primary tn-scoreboard-link" href="'+path+'?view=scoreboard">Full-Screen Scoreboard</a><a href="'+path+'?view=admin">League Admin Sign-In</a></div></div><div id="tn-public-warning" hidden></div><nav class="tn-public-tabs" aria-label="Tournament navigation">'+publicTabs.map(([key,title])=>'<a href="#tn-'+key+'" data-tn-tab="'+key+'">'+title+'</a>').join('')+'</nav><div class="tn-public-panels">'+publicTabs.map(([key,title])=>'<section id="tn-'+key+'" class="tn-public-panel" aria-label="'+title+'" hidden><div data-tn-content="'+key+'"></div></section>').join('')+'</div>';
}
function showPublicTab(key,scroll=false){
 publicTab=publicTabs.some(([id])=>id===key)?key:'schedule';
 root.querySelectorAll('.tn-public-tabs [data-tn-tab]').forEach(a=>{const active=a.dataset.tnTab===publicTab;if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 root.querySelectorAll('.tn-public-panel').forEach(panel=>{panel.hidden=panel.id!=='tn-'+publicTab;});

 if(scroll&&root.getBoundingClientRect().top<0)root.scrollIntoView({block:'start'});
}
function renderPublic(m){
 if(!root.querySelector('.tn-public-tabs')){
  root.classList.add('tn-public');
  root.innerHTML=publicPage();

  showPublicTab(publicTab);
 }
 const warning=root.querySelector('#tn-public-warning'),unavailable=status.startsWith('Score service unavailable');
 warning.hidden=!unavailable;
 warning.textContent=unavailable?'Results temporarily unavailable · showing last loaded information':'';
 if(unavailable){warning.className='tn-status';warning.setAttribute('role','status');}
 const views={
  overview:tournamentOverview(m),
  schedule:publicSchedule(m),
  standings:'<h3>Pod Standings</h3>'+tables(m),
  playoffs:'<h3>Playoff Brackets</h3>'+brackets(m),
  rules:'<h3>Tournament Rules</h3>'+rules+pdfFooter('rules','<a href="rules.html">SNL League Rules</a>'),
  waivers:W?W.publicMarkup()+pdfFooter('waiver'):'<h3>Tournament Waiver</h3><p>Official waiver in progress.</p>'
 };
 for(const [key,markup] of Object.entries(views)){
  const node=root.querySelector('[data-tn-content="'+key+'"]');
  if(node.dataset.rendered!==markup){const oldScroll=Array.from(node.querySelectorAll('.tn-scroll'),el=>el.scrollLeft);node.innerHTML=markup;node.dataset.rendered=markup;node.querySelectorAll('.tn-scroll').forEach((el,i)=>{el.scrollLeft=oldScroll[i]||0;});}
 }
 if(W)W.bindPublic(root);
}
function publicTabClick(e){
 const link=e.target.closest('[data-tn-tab]');if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
 e.preventDefault();
 const key=link.dataset.tnTab,hash='#tn-'+key;
 if(location.hash!==hash)history.pushState(null,'',hash);
 showPublicTab(key,true);
}
// Each diamond advances only when a confirmed final score is saved.
const displayTimes=E.times;
function displayTiming(m){
 const queues=[1,2].map(d=>m.games.filter(g=>g.diamond===d&&!g.final).sort((a,b)=>a.slot-b.slot));
 return {current:queues.map(q=>q[0]).filter(Boolean),next:queues.map(q=>q[1]).filter(Boolean)};
}
function displaySchedule(m,timing){
 return '<div class="tn-card tn-tv-schedule"><h3>Full Tournament Schedule</h3><table><thead><tr><th scope="col">Game Time (ET)</th><th scope="col">Diamond 1 • Near</th><th scope="col">Diamond 2 • Far</th></tr></thead><tbody>'+displayTimes.map((time,i)=>{
 const slotGames=m.games.filter(g=>g.slot===i).sort((a,b)=>a.diamond-b.diamond),done=slotGames.every(g=>g.final);
 const tag=i<6?'Round Robin':i===6?'Championship Semifinals':i===7?'Consolation Semifinals':'Finals';
 return '<tr class="'+(done?'tn-tv-done':'')+'"><th scope="row"><strong>'+time+'</strong><small>'+tag+'</small></th>'+slotGames.map(g=>{
  const current=timing.current.some(x=>x.id===g.id),next=timing.next.some(x=>x.id===g.id);
  const scoreRow=i=>'<div class="tn-tv-team">'+sideMark(m,g,i)+'<strong class="tn-tv-team-score'+(g.final&&g.sa!==g.sb&&(i===0?g.sa>g.sb:g.sb>g.sa)?' is-winner':'')+'">'+(g.final?(i===0?g.sa:g.sb):'–')+'</strong></div>';
  return '<td class="'+(current?'tn-tv-current':next?'tn-tv-next':'')+'"><div class="tn-tv-match">'+scoreRow(0)+scoreRow(1)+'</div>'+(g.final?'<small class="tn-tv-game-status">Final</small>':current?'<small class="tn-tv-game-status">Current Matchup</small>':next?'<small class="tn-tv-game-status">On Deck</small>':'')+'</td>';
 }).join('')+'</tr>';
 }).join('')+'</tbody></table><p class="tn-muted tn-tv-note">Playoff teams populate when results are confirmed.</p></div>';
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
 const current='<h3>Current Matchups</h3><div class="tn-games tn-games-current">'+(timing.current.length?timing.current.map(g=>tvMatchup(m,g,'current')).join(''):'<p>All games completed.</p>')+'</div>';
 const upcoming='<h3>Next Scheduled Games · On Deck</h3><div class="tn-games tn-games-secondary">'+(timing.next.length?timing.next.map(g=>tvMatchup(m,g,'next')).join(''):'<p>No following games scheduled.</p>')+'</div>';
 const recent=last.length?'<h3>Latest Results</h3><div class="tn-games tn-games-secondary">'+last.map(g=>tvMatchup(m,g,'final')).join('')+'</div>':'';
 const info='<div class="tn-tv-info">'+current+upcoming+recent+'</div>';
 // Always rotate standings and bracket previews, even with zero submitted scores.
 const panels=[
  {title:m.finals===18?'Prize winners':'Game updates',html:m.finals===18?'<h3>Prize Winners</h3>'+prizes(m):info},
  {title:'Pod Standings',html:'<h3>Pod Standings</h3>'+tables(m)},
  {title:'Playoff Brackets',html:'<h3>Playoff Brackets</h3>'+brackets(m)}
 ];
 const panelIndex=screen%panels.length;
 const panel=panels[panelIndex].html;
 return '<div class="tn-tv-header tn-tv-dual-qr"><a class="tn-tv-qr tn-tv-qr-waiver" href="'+path+'#tn-waivers"><img src="assets/tournament/holiday-waiver-qr.svg" alt="QR code for tournament waiver" width="144" height="144"><span><strong>SCAN FOR WAIVER</strong><small>'+esc(W?W.statusLabel():'Review Waiver · Signing Closed')+'</small></span></a><div class="tn-tv-heading"><img class="tn-tv-snl-logo" src="assets/snl-ball-white-only-v2.svg" alt="SNL softball logo" width="108" height="108"><div class="tn-tv-heading-copy">'+header(m)+'</div></div><a class="tn-tv-qr tn-tv-qr-results" href="'+path+'"><img src="assets/tournament/tournament-qr.svg" alt="QR code for tournament results" width="144" height="144"><span><strong>SCAN FOR RESULTS</strong><small>Scores · Standings · Brackets</small></span></a></div><div class="tn-nav"><div class="tn-tv-tabs" role="group" aria-label="Scoreboard panels"><button data-panel="0" aria-pressed="'+(panelIndex===0)+'">Games</button><button data-panel="1" aria-pressed="'+(panelIndex===1)+'">Standings</button><button data-panel="2" aria-pressed="'+(panelIndex===2)+'">Brackets</button></div><div class="tn-tv-controls" role="group" aria-label="Screen controls"><button data-fullscreen>'+(document.fullscreenElement?'Exit Full Screen':'Full Screen')+'</button><a href="'+path+'">Exit Display</a></div></div><div class="tn-tv-layout"><aside class="tn-tv-side" aria-label="Tournament updates">'+panel+'</aside>'+displaySchedule(m,timing)+'</div>';
}
function adminPage(m){if(!config)return header(m)+'<div class="tn-card tn-section"><h3>Scorekeeper sign-in</h3><p>Secure score entry is not available until the tournament database is connected. No scores can be saved yet.</p><a href="'+path+'">Back to tournament</a></div>';
if(!token)return header(m)+'<div class="tn-card tn-section"><h3>Authorized league administrators and scorekeepers</h3><form class="tn-form" id="tn-login"><label>Username<input name="username" type="text" required autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="32"></label><label>Password<input name="password" type="password" required autocomplete="current-password"></label><button class="tn-primary">Sign in</button></form></div>';
const nav=header(m)+'<div class="tn-nav"><button type="button" data-admin-scores aria-pressed="'+(!waiverAdminActive)+'">Score Entry</button>'+(W&&waiverAuthorized?'<button type="button" data-admin-waivers aria-pressed="'+waiverAdminActive+'">Waiver Management</button>':'')+'<button data-logout>Sign out</button><a href="'+path+'">Public tournament</a></div>'+adminDocuments();
if(waiverAdminActive&&W&&waiverAuthorized)return nav+W.adminMarkup();
// Keep the Near diamond first in each slot without changing bracket or score IDs.
const stage=(title,games)=>'<section class="tn-section"><h3>'+title+'</h3><div class="tn-grid">'+[...games].sort((a,b)=>a.slot-b.slot||a.diamond-b.diamond).map(g=>'<div class="tn-card">'+game(m,g)+(Number.isInteger(g.a)&&Number.isInteger(g.b)?'<form class="tn-form" data-game="'+g.id+'"><label>'+side(m,g,0)+'<input type="number" name="sa" min="0" max="999" required value="'+(g.final?g.sa:'')+'"></label><label>'+side(m,g,1)+'<input type="number" name="sb" min="0" max="999" required value="'+(g.final?g.sb:'')+'"></label>'+(g.homeFixed?'':'<label>Home team (coin toss)<select name="home" required><option value="">Select home team</option>'+[g.a,g.b].map(id=>'<option value="'+id+'" '+(g.home===id?'selected':'')+'>'+name(m,id)+'</option>').join('')+'</select></label>')+'<button class="tn-primary">Save final score</button>'+(g.final?'<button type="button" data-clear="'+g.id+'">Clear result</button>':'')+'</form>':'<p>Awaiting qualifying results.</p>')+'</div>').join('')+'</div></section>';
const notice=m.pending.length?'<div class="tn-card tn-section" style="background:var(--tn-yellow);color:#071d33;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><strong role="status">'+(m.pending.length===1?'A standings tie needs an official draw.':m.pending.length+' standings ties need official draws.')+'</strong><button type="button" data-resolve-tie aria-controls="tn-draws" style="background:#071d33;color:white">Resolve Tie</button></div>':'';
const draws=m.pending.length?'<section id="tn-draws" tabindex="-1" class="tn-section" style="scroll-margin-top:100px"><h3>Tiebreaker Resolution</h3>'+
 m.pending.map(d=>'<div class="tn-card tn-section"><h4>Pod '+(d.key.startsWith('A:')?'1':'2')+' · '+d.ids.map(id=>name(m,id)).join(' / ')+'</h4><form class="tn-form" data-draw="'+esc(d.key)+'"><p>Enter the official draw order, highest first. Select each team once.</p>'+d.ids.map((_,i)=>'<label>Position '+(i+1)+'<select required name="rank'+i+'"><option value="">Select team</option>'+d.ids.map(id=>'<option value="'+id+'">'+name(m,id)+'</option>').join('')+'</select></label>').join('')+'<button class="tn-primary">Save Draw</button></form></div>').join('')+'</section>':'';
return nav+notice+stage('Round Robin',m.games.slice(0,12))+draws+
 stage('Championship Semifinals',m.games.slice(12,14))+
 stage('Consolation Semifinals',m.games.slice(14,16))+stage('Finals',m.games.slice(16));
}
function invalidatePodDraws(n,g){
 if(g.stage!=='RR')return;
 const prefix=g.id[0]+':';
 n.draws=Object.fromEntries(Object.entries(n.draws||{}).filter(([key])=>!key.startsWith(prefix)));
}
function tickerMarkup(m){
 const t=displayTiming(m),items=[];
 const add=(tag,body)=>items.push('<span class="tn-ticker-item"><b class="tn-ticker-label">'+esc(tag)+'</b><span class="tn-ticker-body">'+body+'</span></span>');
 const diamond=g=>g.diamond===1?'Diamond 1 • Near':'Diamond 2 • Far';
 const match=(g,kind)=>{
  const final=g.final, decided=final&&g.sa!==g.sb;
  const row=i=>'<span class="tn-ticker-team'+(decided&&(i===0?g.sa>g.sb:g.sb>g.sa)?' is-winner':'')+'">'+sideMark(m,g,i)+'<strong class="tn-ticker-score">'+(final?(i===0?g.sa:g.sb):'–')+'</strong></span>';
  const detail=final?label(g):displayTimes[g.slot];
  const status=final?'FINAL':kind;
  items.push('<span class="tn-ticker-item tn-ticker-game'+(final?' is-final':kind==='CURRENT'?' is-current':'')+'"><span class="tn-ticker-game-status"><b>'+esc(status)+'</b><small>'+esc(diamond(g))+'</small><small>'+esc(detail)+'</small></span><span class="tn-ticker-teams">'+row(0)+row(1)+'</span></span>');
 };
 if(m.finals===18){['Championship Winner','Championship Runner-Up','Consolation Winner'].forEach((tag,i)=>add(tag,teamMark(m,m.prizes[i])));}
 else{
  t.current.forEach(g=>match(g,'CURRENT'));
  t.next.forEach(g=>match(g,'ON DECK'));
 }
 m.games.filter(g=>g.final).sort((a,b)=>b.slot-a.slot||a.diamond-b.diamond).slice(0,2).forEach(g=>match(g,'FINAL'));
 if(m.finals<18&&m.games.some(g=>g.final&&g.stage==='RR')){
  Object.entries(m.tables).forEach(([p,rows])=>{
   const played=displayStandings(m,rows).filter(r=>r.gp>0),pod='Pod '+(p==='A'?'1':'2');
   if(m.seeded){played.filter(r=>r.rank<=2).forEach(r=>add(pod+' · Championship Qualifier',teamMark(m,r.id)));}
   else if(played.length){const leaders=played.filter(r=>r.rank===played[0].rank);leaders.forEach(lead=>add(pod+(leaders.length>1?' · Joint Leader':' · Leader'),teamMark(m,lead.id)+' <strong>'+lead.pts+'</strong> pts'));}
  });
 }
 if(m.seeded&&m.finals<18)m.games.filter(g=>g.stage!=='RR'&&!g.final&&Number.isInteger(g.a)&&Number.isInteger(g.b)&&!t.current.some(x=>x.id===g.id)&&!t.next.some(x=>x.id===g.id)).forEach(g=>match(g,label(g)));
 if(m.pending.length)add('Standings','Awaiting official tiebreaker draw');
 const group=items.join('');
 return '<div class="tn-ticker-track"><div class="tn-ticker-group">'+group+'</div><div class="tn-ticker-group" aria-hidden="true">'+group+'</div></div>';
}
function updateTicker(m){
 const ticker=root.querySelector('.tn-ticker-viewport'),markup=tickerMarkup(m);
 if(ticker.innerHTML===markup||ticker.dataset.content===markup)return;
 ticker.dataset.content=markup;ticker.innerHTML=markup;
 fitTicker();
}
function fitTicker(){
 const track=root?.querySelector('.tn-ticker-track'),group=track?.firstElementChild;
 if(!group)return;
 const distance=group.getBoundingClientRect().width,dpr=window.devicePixelRatio||1;
 if(distance<=0)return;
 // Step at physical-pixel intervals while maintaining continuous linear travel.
 track.style.setProperty('--tn-ticker-steps',String(Math.max(1,Math.round(distance*dpr))));
 track.style.setProperty('--tn-ticker-end',(-Math.round(distance*dpr)/dpr)+'px');
 track.style.setProperty('--tn-ticker-duration',Math.max(12,distance/36)+'s');
}
// Measure after every score refresh or panel change. Each column can use
// the full width of its grid track even when its text needs scaling.
const displayObserver=mode==='scoreboard'?new ResizeObserver(fitScoreboard):null;
function fitScoreboard(){
 const layout=root.querySelector('.tn-tv-layout');
 if(!layout)return;
 fitTicker();
 const columns=Array.from(layout.children);
 const scheduleTable=layout.querySelector('.tn-tv-schedule > table');
 scheduleTable.style.removeProperty('height');
 columns.forEach(el=>{el.style.removeProperty('height');el.style.removeProperty('zoom');el.querySelectorAll('.tn-tv-note, :scope > p.tn-muted, h3').forEach(note=>note.style.removeProperty('font-size'));});
 const ticker=root.querySelector('.tn-ticker');
 const top=layout.getBoundingClientRect().top+root.scrollTop+window.scrollY;
 const space=ticker.getBoundingClientRect().top-top-6;
 const wide=matchMedia('(min-width:1050px), (orientation:landscape) and (min-width:700px)').matches;
 if(!wide||space<=0)return;
 for(const el of columns){
  let scale=1;
  for(let i=0;i<4;i++){
   const height=el.getBoundingClientRect().height;
   if(height<=space)break;
   scale*=space/height*.99;
   el.style.zoom=scale;
  }
 }
 // Match the rendered footnote size across independently fitted columns.
 const notes=columns.flatMap(el=>Array.from(el.querySelectorAll('.tn-tv-note, :scope > p.tn-muted')).map(note=>({note,scale:Number(el.style.zoom)||1})));
 if(notes.length){const size=Math.min(...notes.map(({note,scale})=>parseFloat(getComputedStyle(note).fontSize)*scale));for(const {note,scale} of notes)note.style.fontSize=(size/scale)+'px';}
 const headings=columns.flatMap(el=>Array.from(el.querySelectorAll('h3')).map(note=>({note,scale:Number(el.style.zoom)||1})));
 if(headings.length){const size=Math.min(...headings.map(({note,scale})=>parseFloat(getComputedStyle(note).fontSize)*scale));for(const {note,scale} of headings)note.style.fontSize=(size/scale)+'px';}
 // CSS zoom changes rendered pixels. Convert the common bottom edge back to local units.
 const target=Math.floor(space);
 const scheduleColumn=scheduleTable.parentElement;
 const extra=target-scheduleColumn.getBoundingClientRect().height;
 if(extra>0)scheduleTable.style.height=(scheduleTable.getBoundingClientRect().height+extra)/(Number(scheduleColumn.style.zoom)||1)+'px';
 for(const el of columns)el.style.height=target/(Number(el.style.zoom)||1)+'px';
}
// Keep score entry and stored fixture positions in the engine's original order.
function displayModel(model,view){
 if(view==='admin')return model;
 const games=model.games.map(g=>{
  if(!Number.isInteger(g.a)||!Number.isInteger(g.b))return g;
  if(model.names[g.a].localeCompare(model.names[g.b],'en',{sensitivity:'base'})<=0)return g;
  return {...g,a:g.b,b:g.a,sa:g.sb,sb:g.sa};
 });
 return {...model,games};
}
function render(){if(!root)return;const m=displayModel(E.model(data),mode);if(mode==='scoreboard'){
 if(!root.querySelector('.tn-tv-content'))root.innerHTML='<div class="tn-tv-content"></div><div class="tn-ticker" role="region" aria-label="Tournament news ticker"><span class="tn-ticker-brand"><strong>SNL</strong><small>UPDATES</small></span><div class="tn-ticker-viewport"></div></div>';
 root.querySelector('.tn-tv-content').innerHTML=displayPage(m);updateTicker(m);
 displayObserver.disconnect();
 root.querySelectorAll('.tn-tv-header,.tn-nav,.tn-ticker,.tn-tv-layout').forEach(el=>displayObserver.observe(el));
 fitScoreboard();
 }else if(mode==='admin')root.innerHTML=adminPage(m);else renderPublic(m);
}
const baseHeaders=()=>({'apikey':config.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})});
async function api(endpoint,options={}){const res=await fetch(config.url.replace(/\/$/,'')+endpoint,{...options,headers:{...baseHeaders(),...options.headers},cache:'no-store'});if(!res.ok)throw Error('Request failed ('+res.status+')');return res.json()}
async function load(){if(!config||refreshing)return;refreshing=true;try{const rows=await api('/rest/v1/snl_tournament_state?event_id=eq.'+eventId+'&select=state,revision,updated_at');if(rows.length!==1)throw Error('Tournament not initialized');data=rows[0].state||{};revision=rows[0].revision;status='Connected · latest confirmed results';}catch(e){status='Score service unavailable • showing last loaded information';}finally{if(mode!=='admin'&&W)await W.refreshGate(config);refreshing=false;if(mode!=='admin')render()}}
async function save(next){if(!token||revision===null)throw Error('Sign-in and connected database required');const rows=await api('/rest/v1/snl_tournament_state?event_id=eq.'+eventId+'&revision=eq.'+revision,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({state:next,revision:revision+1})});if(rows.length!==1)throw Error('Not authorized or scores changed elsewhere. Reload and try again.');data=rows[0].state;revision=rows[0].revision;status='Score data saved';}
const clone=()=>JSON.parse(JSON.stringify(data));
function ensureNoDownstream(m,g){const ids=g.stage==='RR'?m.games.slice(12):g.stage.includes('semifinal')?m.games.filter(x=>x.id===(g.id.startsWith('C')?'CF':'KF')):[];if(ids.some(x=>x.final))throw Error('Clear dependent playoff results before changing this score.')}
async function submit(e){e.preventDefault();if(e.target.id==='tn-live-waiver-form'&&mode!=='admin'&&mode!=='scoreboard'&&W){await W.publicSubmit(e.target,config);return}if(busy)return;const f=e.target,fd=new FormData(f),m=E.model(data);busy=true;try{
if(f.id==='tn-login'){const username=String(fd.get('username')||'').trim().toLowerCase();if(username!=='snladmin')throw Error('Invalid username or password');const a=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:'sundaynightlights416@gmail.com',password:fd.get('password')})});if(a.user?.app_metadata?.snl_tournament_role!=='scorekeeper'||!a.access_token)throw Error('Account is not authorized for tournament score entry');token=a.access_token;waiverAuthorized=a.user?.app_metadata?.snl_waiver_role==='admin';revision=null;await load();if(revision===null){token=null;waiverAuthorized=false;throw Error('Tournament state not available')}status='Signed in • write access enforced by database';}
else if(f.dataset.draw){if(m.games.slice(12).some(g=>g.final))throw Error('Clear playoff results before changing draw');const d=m.pending.find(x=>x.key===f.dataset.draw);if(!d)throw Error('Draw no longer required');const order=d.ids.map((_,i)=>Number(fd.get('rank'+i)));if(new Set(order).size!==order.length||!order.every(x=>d.ids.includes(x)))throw Error('Select each team exactly once');const n=clone();n.draws={...n.draws,[d.key]:order};await save(n);}
else if(f.dataset.game){const g=m.games.find(x=>x.id===f.dataset.game);if(!g||!Number.isInteger(g.a)||!Number.isInteger(g.b))throw Error('Teams not set');const sa=Number(fd.get('sa')),sb=Number(fd.get('sb')),h=g.homeFixed?g.home:Number(fd.get('home'));if(!E.valid(sa)||!E.valid(sb)||(!fd.get('sa')&&fd.get('sa')!=='0')||(!fd.get('sb')&&fd.get('sb')!=='0'))throw Error('Enter both whole-number scores');if(g.stage!=='RR'&&sa===sb)throw Error('Playoff results cannot be tied');if(![g.a,g.b].includes(h))throw Error('Select home team');ensureNoDownstream(m,g);const n=clone();n.scores={...n.scores,[g.id]:{a:g.a,b:g.b,sa,sb,home:h}};invalidatePodDraws(n,g);await save(n);}
}catch(err){status=err.message;}finally{busy=false;render()}}
async function click(e){const b=e.target.closest('button');if(!b)return;
if(b.hasAttribute('data-resolve-tie')){
 const section=root.querySelector('#tn-draws');
 section?.focus({preventScroll:true});
 section?.scrollIntoView({block:'start'});
 return;
}
if(mode==='admin'&&token&&W&&waiverAuthorized){if(b.hasAttribute('data-admin-waivers')){if(busy)return;waiverAdminActive=true;render();await W.refresh(api,render);return}if(b.hasAttribute('data-admin-scores')){waiverAdminActive=false;render();return}if(waiverAdminActive){if(b.hasAttribute('data-waiver-copy')){await W.copy(root);return}if(b.dataset.waiverSize||b.dataset.waiverRemove||b.dataset.waiverRestore||b.hasAttribute('data-waiver-refresh')||b.dataset.waiverCheck||b.dataset.waiverView||b.hasAttribute('data-waiver-close')||b.hasAttribute('data-waiver-export-all')||b.hasAttribute('data-waiver-export-one')){await W.action(b,api,render);return}}}if(b.hasAttribute('data-fullscreen')){if(document.fullscreenElement){try{await document.exitFullscreen?.()}catch(_){}}else if(root.requestFullscreen){try{await root.requestFullscreen()}catch(_){root.scrollIntoView?.({block:'start'})}}else{root.scrollIntoView?.({block:'start'})}}if(b.hasAttribute('data-panel')){screen=Number(b.dataset.panel);startRotation();render()}if(b.hasAttribute('data-logout')){token=null;waiverAuthorized=false;waiverAdminActive=false;W?.reset();render()}if(b.dataset.clear&&!busy){if(!confirm('Clear this official result?'))return;busy=true;try{const m=E.model(data),g=m.games.find(x=>x.id===b.dataset.clear);ensureNoDownstream(m,g);const n=clone();delete n.scores[g.id];invalidatePodDraws(n,g);await save(n);}catch(err){status=err.message}finally{busy=false;render()}}}
let rotationTimer=null;
function startRotation(){if(mode!=='scoreboard')return;if(rotationTimer!==null)clearInterval(rotationTimer);rotationTimer=setInterval(()=>{screen=(screen+1)%3;render()},18000)}
async function init(){
 const event=document.querySelector('.holiday-event');if(!event||root)return;
 root=document.createElement('section');root.id='snl-tournament';event.replaceWith(root);
 if(mode==='scoreboard'){
  document.body.classList.add('tn-display');
  window.addEventListener('resize',fitScoreboard);
  document.addEventListener('fullscreenchange',()=>{
   const button=root.querySelector('[data-fullscreen]');
   if(button)button.textContent=document.fullscreenElement?'Exit Full Screen':'Full Screen';
   fitScoreboard();
  });
  document.fonts?.ready.then(fitScoreboard);
 }
 else if(mode!=='admin'){root.addEventListener('click',publicTabClick);root.addEventListener('change',publicTeamChange);const syncTab=()=>showPublicTab(tabFromHash(),true);window.addEventListener('popstate',syncTab);window.addEventListener('hashchange',syncTab);}
 root.addEventListener('submit',submit);root.addEventListener('click',click);if(mode==='admin'&&W){root.addEventListener('change',e=>W.change(e,root));root.addEventListener('input',e=>{if(e.target.id==='tn-waiver-search')W.change(e,root)})}
 render();
 // Start the venue display independently of the network and authentication.
 startRotation();
 if(mode!=='admin')setInterval(load,10000);
 if(mode!=='admin'&&mode!=='scoreboard'&&location.hash.startsWith('#tn-'))root.scrollIntoView({block:'start'});
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),5000);
 try{
  const res=await fetch('data/tournament-config.json',{cache:'no-store',signal:controller.signal});
  if(res.ok){const c=await res.json();if(c.enabled!==false&&typeof c.url==='string'&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(c.url)&&typeof c.key==='string'&&c.key.startsWith('sb_publishable_')){config=c;await load();render();}}
 }catch(e){}finally{clearTimeout(timeout)}
}
const observer=new MutationObserver(()=>{if(document.querySelector('.holiday-event')){observer.disconnect();init()}});observer.observe(document.documentElement,{childList:true,subtree:true});init();
})();
