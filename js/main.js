(()=>{
 'use strict';
 const D=window.SNL_DATA, teamMap=Object.fromEntries(D.teams.map(t=>[t.id,t]));
 const page=document.body.dataset.page||'home';
 const FEED_URL='/SNL-Calendar-Hub/site-data.json';
 const BACKUP_FEED_URL='data/site-data.json';
 let feed=null;
 let feedFailed=false;
 let feedWasCached=false;
 const escapeHtml=value=>String(value??'').replace(/[&<>\"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[ch]));
 const regular=()=>feed?.regularSeason||[];
 const weekGames=week=>regular().filter(g=>g.week===week).sort((a,b)=>(a.slot-b.slot)||(a.diamond-b.diamond));
 const fmtDate=date=>date?new Intl.DateTimeFormat('en-US',{timeZone:'America/Toronto',weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(new Date(date+'T12:00:00Z')):'Date pending';
 const dateLabel=date=>fmtDate(date).toUpperCase();
 const gameStart=g=>g.startLabel||g.time?.split(/[–—-]/)[0]?.trim()||'Slot '+g.slot;
 const diamondCode=g=>`Diamond ${g.diamond} • ${g.diamond===1?'Near':'Far'}`;
 const gameCard=g=>({a:g.away,h:g.home,time:gameStart(g),d:`DIAMOND ${g.diamond} • ${g.diamond===1?'NEAR':'FAR'}`,field:diamondCode(g)});
 const latestResultsWeek=()=>[...new Set(regular().filter(g=>g.status==='Final').map(g=>g.week))].sort((a,b)=>b-a)[0]||null;
 function selectTickerGames(games,now,isTeam){
  const eligible=games.filter(g=>typeof g.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(g.date)&&g.status!=='Not Necessary'&&isTeam(g.away)&&isTeam(g.home));
  // The current game night remains selected until the next scheduled game night begins.
  const activeDate=eligible.reduce((date,g)=>now>=g.date+'T22:00'&&g.date>date?g.date:date,'');
  return eligible.filter(g=>g.date===activeDate).sort((a,b)=>String(a.timeStart||'').localeCompare(String(b.timeStart||''))||(a.slot||0)-(b.slot||0)||(a.diamond||0)-(b.diamond||0));
}
 const tickerTodayGames=()=>selectedFall()?selectTickerGames(allScheduledGames(),torontoNowMinute(),id=>Boolean(teamMap[id])):[];
 const tickerPastResults=()=>{
   if(tickerTodayGames().length)return [];
   const week=latestResultsWeek();
   return week===null?[]:weekGames(week).filter(g=>g.status==='Final');
 };
 const tickerGameWindow=g=>{
   if(g.status==='Final'||g.status==='Not Necessary'||!g.date||!g.timeStart||!g.timeEnd)return false;
   const now=torontoNowMinute();
   const endDate=g.timeEnd<g.timeStart
     ?new Date(Date.parse(g.date+'T12:00:00Z')+86400000).toISOString().slice(0,10):g.date;
   return now>=g.date+'T'+g.timeStart&&now<endDate+'T'+g.timeEnd;
 };
 const tickerConfirmedGame=g=>feed?.liveScoring?.confirmed===true&&
   Array.isArray(feed.liveScoring.activeGameIds)&&
   feed.liveScoring.activeGameIds.includes(g.id)&&g.status!=='Final';
 const tickerGameCard=(g,today=false)=>{
   const final=g.status==='Final'&&Number.isInteger(g.awayScore)&&Number.isInteger(g.homeScore);
   const label=final?'FINAL':tickerConfirmedGame(g)?'LIVE':g.date+'T'+(g.timeStart||'22:00')>torontoNowMinute()?'SCHEDULED':'PENDING';
   const time=gameStart(g);
   const field=diamondCode(g);
   const klass=today?' snl-ticker-today':' snl-ticker-result';
   return `<div class="scorecard${klass}${final?'':' pending'}" aria-label="${escapeHtml(teamMap[g.away].name+' at '+teamMap[g.home].name+', '+label+', '+time+', '+field)}"><div class="scoremeta"><span>${label}</span><span>${escapeHtml(today?time:'WEEK '+g.week)}</span></div><div class="snl-ticker-field">${escapeHtml(field)}</div><div class="scoreteam">${im(g.away)}<span>${escapeHtml(teamMap[g.away].short)}</span>${final?'<b>'+g.awayScore+'</b>':''}</div><div class="scoreteam">${im(g.home)}<span>${escapeHtml(teamMap[g.home].short)}</span>${final?'<b>'+g.homeScore+'</b>':''}</div></div>`;
 };
 const tickerMarkup=()=>{
   const cards=[...tickerTodayGames().map(g=>tickerGameCard(g,true)),...tickerPastResults().map(g=>tickerGameCard(g))];
   return liveCentreCard()+(cards.length?cards.join(''):'<div class="scorecard pending"><div class="scoremeta">SCHEDULE &amp; RESULTS</div><div class="scoreteam">No verified results available</div></div>');
 };
 const tickerHeading=()=>{
   const today=tickerTodayGames();
   if(today.length){const allFinal=today.every(g=>g.status==='Final'&&Number.isInteger(g.awayScore)&&Number.isInteger(g.homeScore));return `WEEK ${today[0].week||'—'} · ${dateLabel(today[0].date)} · ${allFinal?'RESULTS':'MATCHUPS + RESULTS'}`;}
   const previous=latestResultsWeek();
   return previous?`WEEK ${previous} · ${dateLabel(weekGames(previous)[0].date)} · RESULTS`:'SCHEDULE & RESULTS';
 };

 // The Live Game Centre shows schedule-driven LIVE NOW from 10:00 PM on game nights.
 // It does not confirm GameChanger live scoring; game-level LIVE remains feed-verified.
 const allScheduledGames=()=>[...regular(),...(Array.isArray(feed?.playoffs)?feed.playoffs:[])];
 const hasConfirmedLiveScoring=()=>{
   const live=feed?.liveScoring;
   if(live?.confirmed!==true||!Array.isArray(live.activeGameIds)||!live.activeGameIds.length)return false;
   const activeIds=new Set(live.activeGameIds.filter(id=>typeof id==='string'));
   return allScheduledGames().some(g=>activeIds.has(g.id)&&g.status!=='Final'&&g.status!=='Not Necessary');
 };
 const torontoNowMinute=()=>{
   const parts=new Intl.DateTimeFormat('en-US',{
     timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit',
     hour:'2-digit',minute:'2-digit',hourCycle:'h23'
   }).formatToParts(new Date());
   const p=Object.fromEntries(parts.map(part=>[part.type,part.value]));
   return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
 };
 const selectedFall=()=>{
   let id=new URLSearchParams(location.search).get('season');
   if(!id){try{id=localStorage.getItem('snl-selected-season-v1');}catch(_){}}
   return !id||id==='F26';
 };
 const scheduledLiveNow=()=>{
   if(!selectedFall())return false;
   const now=torontoNowMinute();
   // The red Live Game Centre tile is a fixed game-night indicator, not a
   // GameChanger live-scoring claim. Sunday 10:00 PM through Monday 12:24 AM.
   // Keep the indicator up even if entered final scores arrive early.
   return allScheduledGames().some(g=>{
     if(g.status==='Not Necessary'||typeof g.date!=='string'||
       !/^\d{4}-\d{2}-\d{2}$/.test(g.date)||
       !teamMap[g.away]||!teamMap[g.home])return false;
     const nextDay=new Date(Date.parse(g.date+'T12:00:00Z')+86400000).toISOString().slice(0,10);
     return now>=g.date+'T22:00'&&now<nextDay+'T00:25';
   });
 };
 const tickerGameTimeAlert=()=>scheduledLiveNow();
 const nextScheduledGame=()=>{
   const now=torontoNowMinute();
   return allScheduledGames().filter(g=>
     g.status!=='Final'&&g.status!=='Not Necessary'&&
     typeof g.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(g.date)&&
     typeof g.timeStart==='string'&&/^\d{2}:\d{2}$/.test(g.timeStart)&&
     `${g.date}T${g.timeStart}`>=now
   ).sort((a,b)=>`${a.date}T${a.timeStart}`.localeCompare(`${b.date}T${b.timeStart}`))[0]||null;
 };
 const liveCentreCard=()=>{
   if(!selectedFall())return '';
   if(scheduledLiveNow())return `<a href="live.html#snlOfficialFeed" class="gamecenter live-status-card is-live is-scheduled-live" aria-label="Open SNL Live Game Centre. LIVE NOW reflects the scheduled game window, not verified live scoring."><span class="live-card-kicker"><span class="live-card-status-dot" aria-hidden="true"></span>LIVE NOW</span><strong>LIVE GAME CENTRE</strong><span class="live-card-detail">SNL GAME NIGHT</span><small>View live coverage</small></a>`;
   const next=nextScheduledGame();
   if(!next)return '';
   const date=new Intl.DateTimeFormat('en-US',{timeZone:'America/Toronto',weekday:'short',month:'short',day:'numeric'}).format(new Date(next.date+'T12:00:00Z')).toUpperCase().replace(',', ' ·');
   const time=next.startLabel||gameStart(next);
   return `<a href="live.html" class="gamecenter live-status-card is-upcoming" aria-label="Next SNL games start ${escapeHtml(date)} at ${escapeHtml(time)} Eastern Time"><span class="live-card-kicker">UPCOMING</span><strong>LIVE GAME CENTRE</strong><span class="live-card-detail">${escapeHtml(date)} · ${escapeHtml(time)}</span><small>Games start at · ET</small></a>`;
 };
 function syncScoreboardGameWindow(){
   const syncStatus=document.getElementById('snlScoreFeedStatus');
   if(syncStatus){
     syncStatus.hidden=!selectedFall();
     const text=scoreFeedStatusText();
     if(syncStatus.textContent!==text)syncStatus.textContent=text;
   }
   if(!selectedFall())return;
   const title=document.querySelector('#siteHeader .scorehead h2');
   const track=document.getElementById('scoreTrack');
   if(!title||!track)return;
   let dot=title.querySelector('.scoreboard-live-dot');
   if(tickerGameTimeAlert()){
     if(!dot){
       dot=document.createElement('span');
       dot.className='scoreboard-live-dot';
       dot.setAttribute('aria-hidden','true');
       title.insertBefore(dot,title.firstChild);
     }
     dot.title='Scheduled game-night window, 10:00 PM to 12:25 AM; scoring not verified';
   }else if(dot){dot.remove();}
   const heading=document.querySelector('#siteHeader .scorehead .right-text');
   if(heading)heading.textContent=tickerHeading();
   const markup=tickerMarkup();
   if(track.dataset.snlTickerMarkup===markup)return;
   const day=tickerTodayGames()[0]?.date||torontoToday();
   const scroll=track.dataset.snlTickerDay===day?track.scrollLeft:0;
   track.innerHTML=markup;
   track.dataset.snlTickerMarkup=markup;
   track.dataset.snlTickerDay=day;
   track.scrollLeft=scroll;
 }
 async function refreshTickerFeed(){
   try{
     const result=await fetchCalendarFeed();
     const incoming=Date.parse(result.data.generatedAt||'')||0;
     const displayed=Date.parse(feed?.generatedAt||'')||0;
     if(!feed||incoming>=displayed){
       feed=result.data;
       feedWasCached=result.cached;
       syncScoreboardGameWindow();
       refreshMatchupPanels();
     }else if(result.cached){
       // Retain a newer verified feed already in memory if the live request failed.
       feedWasCached=true;
       syncScoreboardGameWindow();
     }
   }catch(error){feedWasCached=true;syncScoreboardGameWindow();console.warn('SNL ticker refresh unavailable',error);}
 }
 function refreshMatchupPanels(){
   if(!feed||!selectedFall())return;
   const homeRoot=document.getElementById('snlHomeGamesPanel');
   if(homeRoot){
     const html=gamesPanel(false);
     if(homeRoot.innerHTML!==html)homeRoot.innerHTML=html;
   }
   const homeStandings=document.getElementById('snlHomeStandingsPanel');
   if(homeStandings){
     const html=standingsTable(true);
     if(homeStandings.innerHTML!==html)homeStandings.innerHTML=html;
   }
   const fullStandings=document.querySelector('.snl-standings-page');
   if(fullStandings){
     const html=expandedStandingsTable();
     if(fullStandings.innerHTML!==html)fullStandings.innerHTML=html;
   }
   const scheduleRoot=document.getElementById('scheduleArea');
   if(scheduleRoot){
     const active=document.querySelector('.filters [data-week].active');
     const selected=active?.dataset.week;
     const html=selected==='all'?allWeeksPanel(true):gamesPanel(true,selected?Number(selected):requestedWeek());
     if(scheduleRoot.innerHTML!==html)scheduleRoot.innerHTML=html;
   }
 }
 function torontoToday(){const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}`;}
 // Matchup artwork remains unchanged until 12:30 AM Toronto time Monday.
 const matchupResultsUnlocked=date=>{
   if(typeof date!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date))return false;
   const nextDay=new Date(Date.parse(date+'T12:00:00Z')+86400000).toISOString().slice(0,10);
   return torontoNowMinute()>=nextDay+'T00:30';
 };
 function upcomingWeek(){
   if(!feed)return 2;
   const today=torontoToday();
   const current=regular().filter(g=>g.date<=today&&!matchupResultsUnlocked(g.date))
     .sort((a,b)=>b.date.localeCompare(a.date)||a.slot-b.slot);
   if(current.length)return current[0].week;
   const next=regular().filter(g=>g.status!=='Final'&&g.date>=today)
     .sort((a,b)=>a.date.localeCompare(b.date)||a.slot-b.slot)[0];
   return next?.week||regular().filter(g=>g.status!=='Final')
     .sort((a,b)=>a.week-b.week)[0]?.week||10;
 }
 const requestedWeek=()=>{const w=Number(new URLSearchParams(location.search).get('week'));return Number.isInteger(w)&&w>=1&&w<=10?w:upcomingWeek()};
 function scoreFeedStatusText(){
   const stamp=Date.parse(feed?.generatedAt||'');
   if(!Number.isFinite(stamp))return 'Score feed: update time unavailable';
   const formatted=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(stamp));
   const delayed=Date.now()-stamp>45*60*1000;
   return 'Scores last synced: '+formatted+' ET'+(feedWasCached?' · Backup / retained data':delayed?' · Update delayed':'');
 }
 const feedNotice=()=>!feed?'<div class="notice">Schedule and standings are temporarily unavailable. Please check back shortly.</div>':feedWasCached?'<div class="notice">Showing the last verified SNL Master snapshot while live data is unavailable.</div>':'';
 const validatedFeed=data=>data&&data.schemaVersion===1&&Array.isArray(data.regularSeason)&&data.regularSeason.length===60&&Array.isArray(data.standings)&&data.standings.length===6&&Array.isArray(data.playoffs)&&data.playoffs.length===15&&data.regularSeason.every(g=>teamMap[g.away]&&teamMap[g.home]&&Number.isInteger(g.week)&&g.week>=1&&g.week<=10);
 // Verified local snapshot prevents blank schedules when the Calendar Hub request fails.
 async function fetchCalendarFeed(){
   let lastError;
   for(const url of [FEED_URL,BACKUP_FEED_URL]){
     const controller=new AbortController();
     const timer=setTimeout(()=>controller.abort(),7000);
     try{
       const response=await fetch(url,{cache:'no-store',signal:controller.signal});
       if(!response.ok)throw new Error('Calendar feed HTTP '+response.status);
       const data=await response.json();
       if(!validatedFeed(data))throw new Error('Calendar data validation failed');
       return {data,cached:url===BACKUP_FEED_URL};
     }catch(error){lastError=error;console.warn('SNL calendar source unavailable',url,error);}
     finally{clearTimeout(timer);}
   }
   throw lastError||new Error('SNL calendar sources unavailable');
 }
 const im=(id,cl='',alt='')=>`<img src="${id==='morsl'?'assets/morsl.webp?v=morsl-excel-20261105':(window.__ASSET_DATA?.[id+'.webp']||'assets/'+id+'.webp')}" class="${cl}" alt="${alt||teamMap[id]?.name||''}" loading="lazy">`;
 const primaryNav=[['home','Home','index.html'],['schedule','Schedule','schedule.html'],['standings','Standings','standings.html'],['teams','Teams','teams.html'],['live','Live','live.html'],['stats','Stats','stats.html'],['highlights','News','highlights.html'],['tournaments','Tournaments','tournaments.html']];
 const extraNav=[['playoffs','Playoffs','playoffs.html'],['rules','Rules','rules.html'],['about','About','about.html']];
 const playoffInNav=()=>{
   // Promote Playoffs when the second-to-last playing week begins.
   // Using playing weeks (rather than subtracting calendar days) handles holiday breaks.
   const games=regular().filter(g=>Number.isInteger(g.week)&&
     typeof g.date==='string'&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(g.date));
   const weeks=[...new Set(games.map(g=>g.week))].sort((a,b)=>a-b);
   if(weeks.length<2)return false;
   const previewWeek=weeks[weeks.length-2];
   const dates=games.filter(g=>g.week===previewWeek).map(g=>g.date).sort();
   return dates.length>0&&dates[0]<=torontoToday();
 };
 const navActive=k=>page===k||(page==='article'&&k==='highlights')||(page==='team'&&k==='teams');
 const navLinks=items=>items.map(([k,label,href])=>`<a href="${href}" class="${navActive(k)?'active':''}">${label}</a>`).join('');
 const navMarkup=()=>{
   const postseason=playoffInNav();
   const main=postseason?[...primaryNav.slice(0,3),extraNav[0],...primaryNav.slice(3)]:primaryNav;
   const more=postseason?extraNav.slice(1):extraNav;
   return navLinks(main)+
     `<details class="nav-more${more.some(([k])=>navActive(k))?' active':''}"><summary>More <span aria-hidden="true">⌄</span></summary><div class="nav-more-menu">${navLinks(more)}</div></details>`;
 };
 const cal='https://sundaynightlights.github.io/SNL-Calendar-Hub/subscribe.html';
 const insta='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" fill="none" stroke-width="2"/><circle cx="12" cy="12" r="4" stroke="currentColor" fill="none" stroke-width="2"/><circle cx="17.3" cy="6.8" r="1.4" fill="currentColor"/></svg>';
 const calendarIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" fill="none" stroke-width="2"/><path d="M7 3v5M17 3v5M3 10h18" stroke="currentColor" fill="none" stroke-width="2"/></svg>';
 const title=(a,b,right='')=>`<div class="section-top"><div><h2>${a} <em>${b}</em></h2><div class="section-rule"></div></div>${right?`<span>${right}</span>`:''}</div>`;
 const sectionHead=(a,b,action='',href='')=>`<div class="section-top"><div><h2>${a} <em>${b}</em></h2><div class="section-rule"></div></div>${action?`<a href="${href}">${action}</a>`:''}</div>`;
 function header(){return `<header id="top">
  <div class="utility"><div class="wrap utility-in"><nav class="utility-links" aria-label="League participation"><a class="utility-link${navActive('registration')?' active':''}" href="registration.html"${page==='registration'?' aria-current="page"':''}>Register</a><a class="utility-link utility-link-join${navActive('join')?' active':''}" href="join.html"${page==='join'?' aria-current="page"':''}>Join SNL</a></nav><span class="venue">MARKHAM SPORTS DOME · ONTARIO</span><div class="socials"><a class="social-pill instagram-follow" href="https://www.instagram.com/snl_416/" target="_blank" rel="noopener noreferrer" aria-label="Follow @snl_416 on Instagram" title="Follow @snl_416 on Instagram">${insta}<span class="instagram-follow-text">Follow<span class="instagram-follow-handle"> @snl_416</span></span></a><span class="utility-divider"></span><a class="calendar-pill" href="${cal}" target="_blank" rel="noopener noreferrer">${calendarIcon}<span>Subscribe to Calendar</span></a></div></div></div>
 <div class="masthead"><div class="wrap masthead-in"><a href="index.html" class="brand" aria-label="Sunday Night Lights home"><span class="brand-mark">S<i>N</i>L</span><span class="brand-divider"></span><span class="brand-txt"><b>SUNDAY NIGHT<br>LIGHTS</b><small>OFFICIAL LEAGUE HUB</small></span></a><button class="menu-toggle" aria-label="Toggle navigation" aria-expanded="false" aria-controls="siteNav">☰</button><nav class="nav" id="siteNav" aria-label="Main navigation">${navMarkup()}</nav></div></div>
 <div class="scoreboard"><div class="wrap"><div class="scorehead"><h2>${tickerGameTimeAlert()?`<span class="scoreboard-live-dot" aria-hidden="true"></span>`:''}<span class="brand-mark scoreboard-label-snl">S<i>N</i>L</span> <span class="scoreboard-label-score">SCOREBOARD</span></h2><span class="right-text">${tickerHeading()}</span></div><div class="score-viewport"><button type="button" class="scorebtn ticker-arrow ticker-arrow-prev" data-score-step="-1" aria-label="Scroll scoreboard left" aria-controls="scoreTrack"><span aria-hidden="true">‹</span></button><div class="scoretrack" id="scoreTrack">${tickerMarkup()}</div><button type="button" class="scorebtn ticker-arrow ticker-arrow-next" data-score-step="1" aria-label="Scroll scoreboard right" aria-controls="scoreTrack"><span aria-hidden="true">›</span></button></div><p id="snlScoreFeedStatus" class="section-note" style="font-size:11px;margin:4px 0 0;padding-bottom:5px"${selectedFall()?'':' hidden'}>${escapeHtml(scoreFeedStatusText())}</p></div></div>
 </header>`;}
 function footer(){return `<footer class="footer snl-footer" aria-label="SNL footer">
   <div class="snl-footer-main">
     <div class="snl-footer-info">
       <strong class="snl-footer-wordmark">SUNDAY <em>NIGHT</em> LIGHTS</strong>
       <span class="snl-footer-venue">Markham Sports Dome · Markham, Ontario</span>
       <nav class="snl-footer-links" aria-label="Footer navigation">
         <a href="about.html">About</a>
         <a href="rules.html">Rules</a>
         <a href="join.html">Join SNL</a>
         <a href="${cal}" target="_blank" rel="noopener noreferrer">Calendar</a>
       </nav>
     </div>
     <a class="snl-footer-instagram" href="https://www.instagram.com/snl_416/" target="_blank" rel="noopener noreferrer" aria-label="Follow Sunday Night Lights on Instagram @snl_416">
       ${insta}
       <span class="snl-footer-instagram-copy"><strong>FOLLOW SNL ON INSTAGRAM</strong><span>@snl_416</span></span>
       <span class="snl-footer-instagram-arrow" aria-hidden="true">↗</span>
     </a>
   </div>
   <div class="snl-footer-bottom"><div id="snlVisitCounter" hidden style="margin:3px 0 9px;text-align:center"><strong id="snlVisitTotal" style="display:block;color:#ffde19;font-size:22px;font-weight:900;line-height:1.2;font-variant-numeric:tabular-nums"></strong><span style="display:block;color:#a9bfd2;font-size:10px;letter-spacing:.12em;font-weight:800;margin-top:3px">TOTAL WEBSITE VISITS</span></div>© ${new Date().getFullYear()} Sunday Night Lights</div>
 </footer>`;}

 async function readVisitCount(storage,request){
  const key='snl-site-visit-counted-v1';
  const namespace='sundaynightlights.github.io';
  const counter='site-visits-20261207';
  let action='get';
  try{
    if(storage && !storage.getItem(key)){
      // Reserve the session before requesting the hit to avoid duplicate refreshes.
      storage.setItem(key,'1');
      action='hit';
    }
  }catch(_){/* Storage unavailable: read only; never inflate the count. */}
  const response=await request('https://abacus.jasoncameron.dev/'+action+'/'+namespace+'/'+counter,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw new Error('Visit counter unavailable');
  const data=await response.json();
  if(!Number.isSafeInteger(data.value)||data.value<0)throw new Error('Invalid visit count');
  return data.value;
}
 async function initVisitCounter(){
   const box=document.getElementById('snlVisitCounter'),total=document.getElementById('snlVisitTotal');
   if(!box||!total)return;
   let storage=null;
   try{storage=window.sessionStorage;}catch(_){}
   try{
     const value=await readVisitCount(storage,fetch.bind(window));
     total.textContent=new Intl.NumberFormat('en-CA').format(value);
     box.hidden=false;
   }catch(_){/* Counter outages must not affect the rest of the website. */}
 }
 const ribbon=()=>`<div class="logo-ribbon" aria-label="SNL team logos">${['buffaloes','outcasts','morsl','iht','maul','raccoons'].map(id=>`<a class="logo-team ${id}" href="team.html?team=${id}" title="${teamMap[id].name}">${im(id,'',teamMap[id].name)}</a>`).join('')}</div>`;
 const hero=()=>`<section class="hero" aria-label="Sunday Night Lights dome banner and team logos"><div class="hero-banner"><img src="assets/snl-dome-banner.webp" alt="Sunday Night Lights logo over the Markham Sports Dome" fetchpriority="high"></div>${ribbon()}</section>`;
 const positions={buffaloes:'buffaloes',maul:'maul',raccoons:'raccoons',iht:'iht',morsl:'morsl',outcasts:'outcasts'};
 function teamHalf(id,side){const t=teamMap[id];return `<div class="half ${side} half--${id}"><div class="teamart" aria-hidden="true"></div><span class="position-label">${side.toUpperCase()}</span><span class="half-label">${t.name}</span></div>`;}
 function matchup(g){return `<div class="match" aria-label="${teamMap[g.a].short} away at ${teamMap[g.h].short}, ${g.time}, ${g.field}">${teamHalf(g.a,'away')}${teamHalf(g.h,'home')}<div class="slash"></div><div class="matchtime"><b>${g.time}</b><small>${g.d}</small></div></div>`;}

 // "All" reuses the compact SNL previous-results scoreboard card design.
 function overviewScorecard(g){
   const finished=g.status==='Final';
   const status=finished?'FINAL':(g.date < torontoToday()?'PENDING':'SCHEDULED');
   const time=escapeHtml(gameStart(g));
   const diamond=escapeHtml(diamondCode(g));
   const away=teamMap[g.away], home=teamMap[g.home];
   return '<article class="scorecard snl-overview-scorecard' + (finished?'':' snl-scheduled') +
     '" aria-label="' + escapeHtml(away.name+' at '+home.name+', '+(finished?'final':'scheduled')+', '+gameStart(g)+', '+diamondCode(g)) + '">' +
     '<div class="scoremeta"><span>' + status + '</span><span>' + time + ' · ' + diamond + '</span></div>' +
     '<div class="scoreteam">' + im(g.away) + '<span>' + escapeHtml(away.short) + '</span>' +
       (finished?'<b>'+escapeHtml(g.awayScore??'—')+'</b>':'') + '</div>' +
     '<div class="scoreteam">' + im(g.home) + '<span>' + escapeHtml(home.short) + '</span>' +
       (finished?'<b>'+escapeHtml(g.homeScore??'—')+'</b>':'') + '</div></article>';
 }

 function allWeeksPanel(full=false,selectedWeek=null){
   if(!regular().length) return '<div class="panel"><div class="panel-foot">Live schedule unavailable.</div></div>';
   const label=selectedWeek===null?'All regular-season weeks':'Week '+selectedWeek+' results';
   let html='<div class="snl-all-weeks ' + (full?'snl-all-weeks-full':'snl-all-weeks-home') +
     '" aria-label="' + label + '"' + (full?'':' tabindex="0"') + '>';
   const weeks=selectedWeek===null?Array.from({length:10},(_,i)=>i+1):[selectedWeek];
   for(const week of weeks){
     const games=weekGames(week);
     if(!games.length) continue;
     html+='<section class="snl-week-group"><div class="panel-h"><span>' +
       dateLabel(games[0].date) + '</span><small>WEEK ' + week + '</small></div>' +
       '<div class="snl-week-scorecards">' + games.map(overviewScorecard).join('') + '</div></section>';
   }
   return html+'</div>';
 }

 function gamesPanel(all=false,week=upcomingWeek()){
  const games=weekGames(week);
  if(!games.length)return `<div class="panel"><div class="panel-h"><span>LEAGUE SCHEDULE</span></div><div class="panel-foot">Live schedule unavailable.</div></div>`;
  // Keep all approved diagonal matchup cards intact until 12:30 AM,
  // even if one or every result was entered early.
  const canSwitch=matchupResultsUnlocked(games[0].date);
  const isFinal=g=>canSwitch&&g.status==='Final' &&
    Number.isInteger(g.awayScore) && Number.isInteger(g.homeScore);
  if(canSwitch&&games.every(isFinal))return allWeeksPanel(all,week);
  const someFinal=canSwitch&&games.some(isFinal);
  const cards=games.map(g=>isFinal(g)?overviewScorecard(g):matchup(gameCard(g))).join('');
  return `<div class="panel"><div class="panel-h"><span>${dateLabel(games[0].date)}</span><small>WEEK ${week}</small></div><div class="matches ${all?'large-matches':''} ${someFinal?'snl-mixed-games':''}">${cards}</div>${all?`<div class="panel-foot">All times local to Markham · ${D.venue} · Diamond 1 • Near and Diamond 2 • Far</div>`:''}</div>`;
 }
 function standingsTable(compact=true){
  const rows=feed?.standings||[];
  return `<div class="panel"><div class="panel-h"><span>REGULAR SEASON</span><small>2 WIN · 1 TIE</small></div><table class="standings"><thead><tr><th>TEAM</th><th>GP</th><th>W</th>${compact?'':'<th>T</th>'}<th>L</th>${compact?'':'<th>RF</th><th>RA</th><th>C-RD</th>'}<th>PTS</th></tr></thead><tbody>${rows.map(r=>{const t=teamMap[r.team];return `<tr><td><a href="team.html?team=${t.id}" class="team-id">${im(t.id)}<span>${t.name}</span></a></td><td>${r.gp}</td><td>${r.wins}</td>${compact?'':`<td>${r.ties}</td>`}<td>${r.losses}</td>${compact?'':`<td>${r.runsFor}</td><td>${r.runsAgainst}</td><td>${r.cappedRunDiff??'—'}</td>`}<td>${r.points}</td></tr>`}).join('')||`<tr><td colspan="${compact?5:9}">Live standings unavailable</td></tr>`}</tbody></table><div class="panel-foot">${feed?'Provisional standings based on entered scores. Official final seeding may require additional tie-breakers or a draw.':'Live standings are temporarily unavailable.'}</div></div>`;
 }


 function expandedStandingsTable(){
   // Rankings come from the existing published standings; derived fields from completed games.
   const rows=feed?.standings||[];
   const finals=regular().filter(g=>g.status==='Final'&&Number.isInteger(g.awayScore)&&Number.isInteger(g.homeScore)&&teamMap[g.away]&&teamMap[g.home]);
   const outcome=(g,id)=>{
     const scored=g.away===id?g.awayScore:g.homeScore,allowed=g.away===id?g.homeScore:g.awayScore;
     return scored>allowed?'W':scored<allowed?'L':'T';
   };
   const record=games=>{
     let w=0,l=0,t=0;
     for(const result of games){if(result==='W')w++;else if(result==='L')l++;else t++;}
     return w+'-'+l+'-'+t;
   };
   const signed=n=>n>0?'+'+n:String(n);
   const rowHtml=r=>{
     const team=teamMap[r.team];if(!team)return '';
     const played=finals.filter(g=>g.away===r.team||g.home===r.team).sort((a,b)=>
       a.date.localeCompare(b.date)||(a.slot-b.slot)||(a.diamond-b.diamond)||
       String(a.id??'').localeCompare(String(b.id??'')));
     const outcomes=played.map(g=>outcome(g,r.team));
     const home=played.filter(g=>g.home===r.team).map(g=>outcome(g,r.team));
     const away=played.filter(g=>g.away===r.team).map(g=>outcome(g,r.team));
     const last5=outcomes.slice(-5);
     let streak='—';
     if(outcomes.length){
       const last=outcomes[outcomes.length-1];let count=0;
       for(let i=outcomes.length-1;i>=0&&outcomes[i]===last;i--)count++;
       streak=last+count;
     }
     const capped=played.reduce((sum,g)=>{
       const diff=g.away===r.team?g.awayScore-g.homeScore:g.homeScore-g.awayScore;
       return sum+Math.max(-7,Math.min(7,diff));
     },0);
     const pct=r.gp>0?(r.points/(2*r.gp)*100).toFixed(1)+'%':'—';
     const values=[
       r.gp,r.wins,r.losses,r.ties,r.points,pct,r.runsFor,r.runsAgainst,
       signed(r.runDiff??r.runsFor-r.runsAgainst),signed(capped),record(home),record(away),record(last5),streak
     ];
     return '<tr><td class="snl-standings-rank">'+escapeHtml(r.rank??'—')+'</td>'+
       '<td class="snl-standings-team"><a href="team.html?team='+team.id+'" class="team-id">'+im(team.id)+'<span>'+escapeHtml(team.name)+'</span></a></td>'+
       values.map((value,i)=>'<td class="'+(i===4?'snl-standings-points':'')+'">'+escapeHtml(value??'—')+'</td>').join('')+'</tr>';
   };
   const headings=[
     ['RANK','Provisional rank'],['TEAM','Team'],['GP','Games Played'],['W','Wins'],
     ['L','Losses'],['T','Ties'],['PTS','Standings Points'],['PTS%','Points Percentage'],
     ['RF','Runs For'],['RA','Runs Against'],['RD','Uncapped Run Differential'],
     ['RD ±7','Run Differential capped at seven per game'],['HOME','Home W-L-T record'],
     ['AWAY','Away W-L-T record'],['L5','Last five W-L-T record'],['STREAK','Current results streak']
   ];
   return '<div class="panel snl-expanded-standings"><div class="panel-h"><span>REGULAR SEASON</span><small>2 PTS WIN · 1 PT TIE</small></div>'+
     '<div class="snl-standings-scroll-hint">Scroll horizontally for all statistics <span aria-hidden="true">↔</span></div>'+
     '<div class="snl-expanded-scroll" role="region" tabindex="0" aria-label="Full standings, horizontally scrollable">'+
     '<table class="standings snl-expanded-table"><thead><tr>'+headings.map(([label,title])=>'<th scope="col" title="'+title+'">'+label+'</th>').join('')+'</tr></thead>'+
     '<tbody>'+(rows.map(rowHtml).join('')||'<tr><td colspan="16">Live standings unavailable.</td></tr>')+'</tbody></table></div>'+
     '<div class="panel-foot">'+(feed?'Provisional standings from entered scores. RD ±7 is capped per game; HOME, AWAY and L5 show W-L-T. Final seeding may require a draw.':'Live standings are temporarily unavailable.')+'</div></div>';
 }

  function leaders(){return `<div class="leader-cards">${[['Batting Average','AVG'],['Home Runs','HR'],['Runs Batted In','RBI'],['Hits','H']].map(([t,s])=>`<div class="leader-card"><b>${t.toUpperCase()}</b><small>${s}</small><strong>—</strong><span>Awaiting verified player statistics</span></div>`).join('')}</div>`;}
 function storyArt(s){if(s.id==='opener')return `${im('raccoons','one','')}${im('buffaloes','two','')}`;if(s.id==='expansion')return `${im('morsl','one','')}${im('iht','two','')}${im('maul','three','')}`;if(s.id==='trade')return `${im('maul','one','')}${im('iht','two','')}`;return ''}
 function orderHomePosters(track,expired){
   const tournament=track.querySelector('.holiday-tournament');
   const fnl=track.querySelector('.fnl-launch');
   if(fnl)track.prepend(fnl);
   const recap=track.querySelector('.holiday-recap');
   if(recap)track.prepend(recap);
   if(tournament){
     if(expired)track.append(tournament);
     else track.prepend(tournament);
   }
 }
 function featureHomePosters(){
   const banner=document.getElementById('holiday-week');
   const track=document.querySelector('#featured .stories');
   if(!banner||!track)return;
   orderHomePosters(track,banner.hidden);
   if(banner.hidden)return;
   // Follow the banner's Toronto cutoff even when the homepage stays open overnight.
   const observer=new MutationObserver(()=>{
     if(!banner.hidden)return;
     observer.disconnect();
     orderHomePosters(track,true);
   });
   observer.observe(banner,{attributes:true,attributeFilter:['hidden']});
 }
 function stories(){return `<div class="stories-viewport"><button type="button" class="story-arrow story-arrow-prev" data-story-step="-1" aria-label="Previous featured stories"><span aria-hidden="true">‹</span></button><div class="stories" aria-label="Featured story carousel">${D.stories.map(s=>`<a class="story ${s.id}" href="article.html?id=${s.id}" aria-label="Read ${s.title}"><div class="story-illustration">${s.id==='week8-recap'?`<img class="story-poster recap-photo" src="${s.cover}" alt="" fetchpriority="high">${s.video?`<video class="story-video recap-video" muted playsinline preload="none" aria-hidden="true" tabindex="-1"><source src="${s.video}" type="video/mp4"></video>`:''}`:s.id==='week8'?`<img class="story-poster week8-cover" src="assets/SNL_Week8_Approved.webp" alt="" fetchpriority="high"><video class="story-video week8-preview" muted playsinline preload="none" aria-hidden="true" tabindex="-1"><source src="assets/SNL_Week7_Highlights.mp4" type="video/mp4"></video>`:s.id==='week7'?`<img class="story-poster week7-cover" src="assets/SNL_Week7_Preview_Full_Bleed.webp" alt="" fetchpriority="high"><video class="story-video week7-preview" muted playsinline preload="none" aria-hidden="true" tabindex="-1"><source src="assets/SNL_Week6_Highlights.mp4" type="video/mp4"></video>`:s.id==='week6'?`<img class="story-poster week6-cover" src="assets/SNL_Week6_Preview_Second_Half.webp" alt="" fetchpriority="high" onerror="this.onerror=null;this.src='assets/snl-dome-banner.webp';this.classList.add('week6-cover-fallback')"><video class="story-video week6-preview" muted playsinline preload="none" aria-hidden="true" tabindex="-1" data-start-time="3"><source src="assets/SNL_Week6_Halfway_Home_Final.mp4" type="video/mp4"></video>`:s.id==='week5'?`<img class="story-poster week5-cover" src="assets/SNL_Week5_Carousel_Approved.webp?v=20261123" alt="" fetchpriority="high"><video class="story-video week5-preview" muted playsinline preload="metadata" aria-hidden="true" tabindex="-1"><source src="assets/SNL_Week5_Under_the_Dome_HQ.mp4?v=20261123-hq" type="video/mp4"></video>`:s.id==='week4'?`<img class="story-poster week4-cover" src="assets/SNL_Week4_Preview_Full_Bleed.webp" alt="" fetchpriority="high"><video class="story-video week4-preview" muted playsinline preload="metadata" aria-hidden="true" tabindex="-1" data-start-time="2.1"><source src="assets/SNL_Week_3_Highlights_FIXED_Web.mp4" type="video/mp4"></video>`:s.id==='week3'?`<video class="story-poster story-video" muted loop playsinline preload="metadata" poster="assets/story-week3.webp" aria-hidden="true" tabindex="-1"><source src="assets/week3-highlight.mp4" type="video/mp4"></video>`:s.id==='fridaylights'?`<img class="story-poster" src="assets/story-fridaylights.webp?v=snl-fnl-composition-20261119" alt="Baseline Sports Friday Night Lights poster: Friday nights, 9:00 PM–11:00 PM, November 20, 2026 through April 2027; holidays excluded" loading="lazy">`:`<img class="story-poster" src="${s.id==='holiday-recap'?'assets/holiday26/buffaloes.webp':s.id==='week4'?'assets/snl-dome-banner.webp':s.id==='holiday-tournament'?'assets/holiday-card-balanced.webp':s.id==='fnl-launch'?'assets/fnl-launch-matched.webp':`assets/story-${s.id}.webp${s.id==='week2'?'?v=snl-week2-rob-magzz-lowered-20261108':''}`}" alt="" loading="lazy">`}</div><span class="story-tag">${s.tag}</span><div class="story-bottom">${s.id==='holiday-tournament'||s.id==='fnl-launch'?'<span class="story-event-date">'+(s.id==='holiday-tournament'?'DEC 27, 2026':'FEB 12, 2027')+'</span>':''}<h3>${s.id==='week8-recap'?'Buffaloes Clinch First, IHT Closes In':s.id==='week8'?'A Statement Before the Break':s.id==='holiday-tournament'?'Holiday Softball Returns':s.title}</h3><small>${s.id==='holiday-tournament'?'SNL NEWS · TOURNAMENT':s.id==='fnl-launch'?'SNL NEWS · LEAGUE EXPANSION':s.id==='fridaylights'?'SNL NEWS · COMMUNITY':'SNL NEWS · FEATURE'}</small></div></a>`).join('')}</div><button type="button" class="story-arrow story-arrow-next" data-story-step="1" aria-label="Next featured stories"><span aria-hidden="true">›</span></button></div>`;}
 function initFeaturedVideoPlayback(){
   document.querySelectorAll('.stories-viewport').forEach(viewport=>{
     const track=viewport.querySelector('.stories');
     if(!track)return;
     const cards=[...track.querySelectorAll('.story')];
     const videos=[...track.querySelectorAll('video.story-video')];
     if(!videos.length)return;

     // Do not autoplay all visible previews: only the card at the carousel's leading edge plays.
     const reduced=typeof window.matchMedia==='function'&&
       window.matchMedia('(prefers-reduced-motion: reduce)').matches;
     videos.forEach(video=>{video.muted=true;video.pause();});
     // Each cover-first card has independent state, while only the leading card can play.
     const previews=new Map();
     for(const preview of track.querySelectorAll('video.week4-preview,video.week5-preview,video.week6-preview,video.week7-preview,video.week8-preview,video.recap-video')){
       const card=preview.closest('.story');
       const playingClass=card.classList.contains('week8-recap')?'recap-playing':card.classList.contains('week4')?'week4-playing':card.classList.contains('week8')?'week8-playing':card.classList.contains('week7')?'week7-playing':card.classList.contains('week6')?'week6-playing':'week5-playing';
       const state={active:false,timer:null};
       const rewind=()=>{
         preview.pause();
         try{preview.currentTime=Number(preview.dataset.startTime||0);}catch(_){}
         card.classList.remove(playingClass);
       };
       const stop=()=>{
         if(state.timer!==null){window.clearTimeout(state.timer);state.timer=null;}
         state.active=false;
         rewind();
       };
       const showCover=()=>{
         rewind();
         if(!state.active)return;
         if(state.timer!==null)window.clearTimeout(state.timer);
         state.timer=window.setTimeout(()=>{
           state.timer=null;
           if(!state.active||document.hidden)return;
           preview.play().catch(()=>card.classList.remove(playingClass));
         },3000);
       };
       preview.addEventListener('playing',()=>{
         if(state.active&&!document.hidden)card.classList.add(playingClass);
         else rewind();
       });
       preview.addEventListener('ended',showCover);
       const hideFailed=()=>card.classList.remove(playingClass);
       preview.addEventListener('error',hideFailed);
       preview.querySelector('source')?.addEventListener('error',hideFailed);
       previews.set(preview,{state,stop,showCover});
     }
     let activeIndex=-1;
     let scheduled=false;
     const update=()=>{
       scheduled=false;
       const trackBox=track.getBoundingClientRect();
       const visible=trackBox.width>0&&trackBox.height>0&&
         trackBox.bottom>window.innerHeight*.1&&trackBox.top<window.innerHeight*.9;
       let index=0;
       let nearest=Infinity;
       cards.forEach((card,i)=>{
         const distance=Math.abs(card.getBoundingClientRect().left-trackBox.left);
         if(distance<nearest){nearest=distance;index=i;}
       });
       const switched=index!==activeIndex;
       activeIndex=index;
       const current=cards[index]?.querySelector('video.story-video')||null;
       const eligible=!reduced&&!document.hidden&&visible&&!!current;
       for(const [preview,controller] of previews){
         if(eligible&&current===preview){
           if(!controller.state.active){controller.state.active=true;controller.showCover();}
         }else if(controller.state.active)controller.stop();
       }
       videos.forEach(video=>{if(video!==current&&!video.paused)video.pause();});
       if(previews.has(current))return;
       if(switched&&current){
         current.pause();
         try{current.currentTime=0;}catch(_){}
       }
       if(reduced||document.hidden||!visible||!current){
         if(current&&!current.paused)current.pause();
         return;
       }
       if(current.paused)current.play().catch(()=>{});
     };
     const schedule=()=>{
       if(scheduled)return;
       scheduled=true;
       window.requestAnimationFrame(update);
     };
     track.addEventListener('scroll',schedule,{passive:true});
     window.addEventListener('scroll',schedule,{passive:true});
     window.addEventListener('resize',schedule,{passive:true});
     document.addEventListener('visibilitychange',schedule);
     if(typeof IntersectionObserver==='function'){
       const observer=new IntersectionObserver(schedule,{threshold:[0,.15,.5]});
       observer.observe(viewport);
     }
     if(typeof ResizeObserver==='function'){
       const observer=new ResizeObserver(schedule);
       observer.observe(track);
     }
     schedule();
   });
 }
 function home(){return `${hero()}<section class="section" id="featured">${sectionHead('FEATURED','STORIES','VIEW ALL STORIES ›','highlights.html')}${stories()}<div class="newsline"><b>LEAGUE NEWS</b><span class="news-updates"><span><strong>DEC 27</strong> Third Annual Holiday Tournament · 6:30 PM. <a class="news-inline-link" href="tournaments.html">Details ›</a></span><span><strong>NOV 23</strong> Friday Night Lights launches Feb. 12, 2027. <a class="news-inline-link" href="article.html?id=fnl-launch">Read more ›</a></span><span><strong>NOV 2</strong> Time slots changed for Weeks 2, 8 &amp; 9. <a class="news-inline-link" href="schedule.html">Check schedule ›</a></span></span><a href="highlights.html#league-news">VIEW ALL NEWS ›</a></div></section><section class="split"><div><div class="section-top"><div><h2>UPCOMING <em>GAMES</em></h2><div class="section-rule"></div></div><a href="schedule.html">VIEW FULL SCHEDULE ›</a></div><div id="snlHomeGamesPanel">${gamesPanel(false)}</div></div><div><div class="section-top"><div><h2>LEAGUE <em>STANDINGS</em></h2><div class="section-rule"></div></div><a href="standings.html">FULL TABLE ›</a></div><div id="snlHomeStandingsPanel">${standingsTable(true)}</div></div></section><section class="section">${sectionHead('LEAGUE','LEADERS','VIEW ALL STATS ›','stats.html')}<p class="hint" style="margin:0 0 13px">Batting leaderboard preview · GameChanger figures may be inaccurate</p>${leaders()}</section><section class="join-home-prompt"><div><strong>INTERESTED IN JOINING SNL?</strong><p>Bring a team or join as a free agent. Explore your options for future sessions.</p></div><a class="join-home-action" href="join.html">JOIN SNL ›</a></section><section class="flat-card" style="display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap"><div><b style="color:var(--yellow);font-size:13px">PLAYER REGISTRATION &amp; WAIVERS</b><p class="section-note" style="margin:6px 0 0">Roster registration and league waivers are being prepared.</p></div><a class="neutral-link" href="registration.html">HOW IT WILL WORK ›</a></section>`;}
 const pageHero=(a,b,sub='',action='')=>`<div class="page-hero"><div><h1>${a} <em>${b}</em></h1><p>${sub}</p></div>${action}</div>`;
 function schedule(){const active=requestedWeek();return `${pageHero('SNL','SCHEDULE','2026-27 Fall · Markham Sports Dome')}<div class="filters"><button class="filterbtn" data-week="all">All</button>${Array.from({length:10},(_,i)=>i+1).map(w=>`<button class="filterbtn ${w===active?'active':''}" data-week="${w}">Week ${w}</button>`).join('')}</div><div id="scheduleArea">${gamesPanel(true,active)}</div>${feedNotice()}<div class="notice">Ten playing Sundays · Holiday break December 27, 2026. Times and diamonds may change. Check back for the latest schedule.</div>`;}

 function standingsPage(){return `${pageHero('LEAGUE','STANDINGS','Full regular-season standings and team records.')}<section class="snl-standings-page" aria-label="Expanded league standings">${expandedStandingsTable()}</section>${feedNotice()}<p class="section-note">For ranking and playoff seeding procedures, see <a class="feature-link" href="rules.html?season=F26#standings-tiebreakers">STANDINGS &amp; TIEBREAKER RULES ›</a>.</p>`;}

  function playoffsPage(){return `${pageHero('SNL','PLAYOFFS','Seeds and series will be determined after the regular season.')}<div class="playoff-grid"><div class="round-card"><h3>QUARTERFINALS</h3><div class="series">#3 vs #6<small>Best of 3 · Higher seed home</small></div><div class="series">#4 vs #5<small>Best of 3 · Higher seed home</small></div></div><div class="round-card"><h3>SEMIFINALS</h3><div class="series">#1 vs lowest remaining seed<small>Best of 3</small></div><div class="series">#2 vs other remaining seed<small>Best of 3</small></div></div><div class="round-card"><h3>FINALS</h3><div class="series">Semifinal Winner vs Winner<small>Best of 3 · Championship</small></div></div></div><div class="notice">The top two regular-season seeds receive quarterfinal byes. Series and home assignments will follow the approved SNL playoff rules. No teams are seeded yet.</div>${playoffSlots()}`;}
 function playoffSlots(){if(!feed)return feedNotice();const rounds=['Quarterfinals','Semifinals','Finals'];return `<div class="flat-card"><h2>PLAYOFF GAME SLOTS</h2><p class="section-note">Matchups remain placeholders until official seeding. Game 3 is played only if necessary.</p><div style="overflow-x:auto"><table class="game-table"><thead><tr><th>ROUND</th><th>DATE</th><th>TIME</th><th>DIAMOND</th><th>AWAY</th><th>HOME</th><th>STATUS</th></tr></thead><tbody>${feed.playoffs.map(g=>`<tr><td>${escapeHtml(g.round)}</td><td>${escapeHtml(g.date)}</td><td>${escapeHtml(gameStart(g))}</td><td>${diamondCode(g)}</td><td>${escapeHtml(teamMap[g.away]?.name||g.away)}</td><td>${escapeHtml(teamMap[g.home]?.name||g.home)}</td><td>${g.status==='Not Necessary'?'Not necessary':g.status==='Final'?`${g.awayScore} – ${g.homeScore}`:g.ifNecessary?'If necessary':'Scheduled'}</td></tr>`).join('')}</tbody></table></div></div>`;}
 function teamsPage(){return `${pageHero('SNL','TEAMS','Six clubs. One league. Explore each team’s official logo and future roster.')}<div class="team-grid">${D.teams.map(t=>`<a class="team-card" href="team.html?team=${t.id}">${im(t.id,'',t.name)}<h3>${t.name}</h3><span>VIEW TEAM ›</span></a>`).join('')}</div>`;}

 function teamResultCell(g,teamId){
   if(g.status!=='Final'||!Number.isInteger(g.awayScore)||!Number.isInteger(g.homeScore))return '—';
   const teamScore=g.away===teamId?g.awayScore:g.homeScore;
   const opponentScore=g.away===teamId?g.homeScore:g.awayScore;
   const outcome=teamScore>opponentScore?'W':teamScore<opponentScore?'L':'T';
   const outcomeLabel=outcome==='W'?'Win':outcome==='L'?'Loss':'Tie';
   return '<span class="snl-team-result"><span class="snl-team-result-score">'+
     escapeHtml(g.awayScore+'–'+g.homeScore)+'</span><span class="snl-team-result-badge snl-team-result-'+
     outcome.toLowerCase()+'" aria-label="'+outcomeLabel+'" title="'+outcomeLabel+'">'+outcome+'</span></span>';
 }
 function teamPage(){
  const id=new URLSearchParams(location.search).get('team')||'buffaloes',t=teamMap[id]||teamMap.buffaloes;
  const standing=feed?.standings.find(r=>r.team===t.id);
  const matches=regular().filter(g=>g.away===t.id||g.home===t.id);
  return `${pageHero('TEAM',t.name.toUpperCase(),'Roster, results and season schedule') }<div class="flat-card team-detail">${im(t.id,'',t.name)}<div><h2>${t.name}</h2><p class="section-note">${standing?`${standing.wins}W–${standing.losses}L–${standing.ties}T · ${standing.points} points · Provisional rank ${standing.rank}`:'Live team record is temporarily unavailable.'}</p><a class="neutral-link" href="teams.html">← ALL TEAMS</a></div></div><div class="flat-card"><h2>2026-27 Fall Roster</h2><p class="section-note">Roster pending. No player names or personal information have been published.</p></div><div class="flat-card"><h2>Team Schedule & Results</h2>${matches.length?`<div class="snl-matchups-filter">
<label for="snlOpponentSelect">Opponent</label>
<select id="snlOpponentSelect" aria-label="Filter team matchups by opponent">
<option value="all">All Opponents</option>
${D.teams.filter(op=>op.id!==t.id).sort((a,b)=>a.name.localeCompare(b.name)).map(op=>`<option value="${escapeHtml(op.id)}">${escapeHtml(op.name)}</option>`).join('')}
</select>
<span id="snlMatchupsCount" role="status" aria-live="polite"></span>
</div>` : ''}${matches.length?`<div style="overflow-x:auto"><table class="game-table"><thead><tr><th>WEEK</th><th>DATE</th><th>TIME</th><th>DIAMOND</th><th>MATCHUP</th><th>RESULT</th></tr></thead><tbody id="snlTeamMatchupRows">${matches.map(g=>`<tr data-opponent="${g.away===t.id?g.home:g.away}" data-week="${g.week}" data-home="${g.home===t.id?1:0}"><td><a href="schedule.html?week=${g.week}">W${g.week}</a></td><td>${escapeHtml(g.date)}</td><td>${escapeHtml(gameStart(g))}</td><td>${diamondCode(g)}</td><td>${escapeHtml(teamMap[g.away].short)} @ ${escapeHtml(teamMap[g.home].short)}</td><td>${teamResultCell(g,t.id)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="section-note">Live team schedule temporarily unavailable.</p>'}<a class="feature-link" href="schedule.html">VIEW FULL SNL SCHEDULE ›</a></div>`;
 }

  function statsPage(){return `${pageHero('LEAGUE','STATS','Team performance and individual player leaderboards')}<div class="stat-summary"><div class="stat-box"><b>6</b><small>TEAMS</small></div><div class="stat-box"><b>10</b><small>PLAYING WEEKS</small></div><div class="stat-box"><b>60</b><small>REGULAR-SEASON GAMES</small></div><div class="stat-box"><b>2</b><small>DIAMONDS</small></div></div><section class="section">${sectionHead('TEAM','STATISTICS')}<div style="overflow:auto">${standingsTable(false)}</div></section><section class="section leaders-full">${sectionHead('LEAGUE','LEADERS')}${leaders()}</section><div class="notice">Player statistics will be shown after GameChanger data is connected and verified. No statistics, leaders, or player identities have been invented.</div>`;}

 function livePage(){
   return `${pageHero('SNL','GAME CENTRE','Official GameChanger live scores, innings and game updates')}
   <section class="snl-native-gamecenter" aria-labelledby="snlNativeTitle">
     <div class="snl-native-lede">
       <div><span class="snl-native-eyebrow"><i class="light-dot"></i> SUNDAY NIGHT LIGHTS · LIVE COVERAGE</span>
         <h2 id="snlNativeTitle">FOLLOW THE <em>ACTION</em></h2>
         <p>View live SNL games directly here through GameChanger. The official feed displays game scores and status as games are scored. Upcoming matchups are already on our <a href="index.html">homepage</a> and <a href="schedule.html">Schedule</a>.</p></div>
       <button type="button" class="snl-live-action" id="snlLiveOpen" aria-controls="snlOfficialFeed" aria-expanded="false">VIEW LIVE SCORES <span aria-hidden="true">↓</span></button>
     </div>
   </section>
   <details class="snl-official-feed" id="snlOfficialFeed">
     <summary><span><strong>OFFICIAL LIVE SCORES</strong><small>Open GameChanger to follow the games in progress</small></span><span class="snl-official-chevron" aria-hidden="true">⌄</span></summary>
     <div class="snl-official-body">
       <p class="snl-live-intro">Follow live scores and game updates. Final standings may update after results are confirmed.</p>
       <div class="snl-live-widget-panel">
         <p class="snl-live-status" id="snlGcLoadStatus" role="status">Loading GameChanger scoreboard…</p>
         <div id="gc-scoreboard-widget-snl" aria-label="Official GameChanger live scoreboard"></div>
       </div>
     </div>
   </details>
   <p class="snl-live-note">Live scores may appear before results are reflected in league standings.</p>`;
 }
 function highlightsPage(){return `${pageHero('SNL','HIGHLIGHTS','Featured stories, league news and season developments')}${sectionHead('FEATURED','STORIES')}<section class="section story-archive">${stories()}</section><section class="flat-card league-news-panel" id="league-news"><h2>LEAGUE NEWS · QUICK UPDATES</h2><div class="news-item"><time datetime="2026-12-27">DEC 27, 2026 · EVENT</time><span>Third Annual Holiday Tournament at Markham Sports Dome. 6:30 PM start · $675 per team.</span><a href="tournaments.html">TOURNAMENT DETAILS ›</a></div><div class="news-item"><time datetime="2026-11-23">NOV 23, 2026</time><span>Friday Night Lights launches February 12, 2027, at Markham Sports Dome.</span><a href="article.html?id=fnl-launch">READ ANNOUNCEMENT ›</a></div><div class="news-item"><time datetime="2026-11-02">NOV 2, 2026</time><span>Time slots changed for Weeks 2, 8 &amp; 9.</span><a href="schedule.html">VIEW SCHEDULE ›</a></div></section>`;}
 function articlePage(){const id=new URLSearchParams(location.search).get('id')||'opener';if(id==='week8-recap'&&!D.stories.some(s=>s.id===id)){document.title='Story unavailable | Sunday Night Lights';return `<article class="article snl-article"><h1>Story unavailable</h1><p>This story is not currently published.</p><a class="neutral-link article-back" href="highlights.html">← BACK TO ALL STORIES</a></article>`;}const s=D.stories.find(s=>s.id===id)||D.stories[0],a=window.SNL_ARTICLES?.[s.id];document.title=s.title+' | Sunday Night Lights';return `<article class="article snl-article"><a href="highlights.html" class="feature-link">← ALL FEATURED STORIES</a><div class="article-head"><span class="article-tag">${a?.category||s.tag}</span><time datetime="${s.id==='holiday-recap'?'2027-01-01':s.id==='holiday-tournament'?'2026-12-09':s.id==='fnl-launch'?'2026-11-23':s.id==='week8-recap'?'2026-12-20':s.id==='week8'?'2026-12-14':s.id==='week7'?'2026-12-07':s.id==='week6'?'2026-11-30':s.id==='fridaylights'?'2026-11-18':s.id==='week5'?'2026-11-23':s.id==='week4'?'2026-11-16':s.id==='week3'?'2026-11-09':s.id==='week2'?'2026-11-08':s.id==='opener'?'2026-11-01':s.id==='trade'?'2026-09-30':s.id==='batbros'?'2026-09-27':'2026-09-25'}">${a?.date||'2026'}</time></div><h1>${s.title}</h1><div class="article-content">${a?.body||`<p>${s.dek}</p>`}</div><a class="neutral-link article-back" href="highlights.html">← BACK TO ALL STORIES</a></article>`;}
 function rulesPage(){return `${pageHero('LEAGUE','RULES','League rules · Markham Sports Dome')}<div class="rules-intro"><p>Review the rules below or open the official PDF.</p><a class="rules-download" href="assets/SNL-Rules-2026-27.pdf?v=regular-rules-20261220" target="_blank" rel="noopener noreferrer" download>↓ DOWNLOAD OFFICIAL RULES (PDF)</a></div>

<section class="rules-section" id="league-format"><h2>League Format · 2026–27 Fall</h2>
<p class="section-note">The Fall regular season has six teams playing across ten Sundays, with a holiday break on December 27, 2026. Every team plays two different opponents each playing Sunday: 20 games per team, 60 regular-season games in all. Each pair of teams meets four times over the season, twice with each club designated home.</p></section>
<section class="rules-section" id="standings-tiebreakers"><h2>Standings &amp; Tiebreaker Procedures</h2>
<p class="section-note"><strong>2026–27 Fall scoring:</strong> 2 standings points for a win, 1 for a tie and 0 for a loss. The standings and playoff seeds use the following order:</p>
<ol class="rules-list"><li><strong>Standings points (PTS)</strong> — highest total first.</li>
<li><strong>Most wins (W)</strong> — among teams tied on points.</li>
<li><strong>Head-to-head points</strong> — most points earned in games among the tied teams.</li>
<li><strong>Season capped run differential (RD ±7)</strong> — add each game's run differential after capping it between −7 and +7.</li>
<li><strong>Fewest runs allowed (RA)</strong> — lower regular-season total ranks higher.</li>
<li><strong>Most runs scored (RF)</strong> — higher regular-season total ranks higher.</li>
<li><strong>Draw required</strong> — if teams remain level after all preceding criteria.</li></ol>
<p class="section-note">The uncapped RD column is for reference; <strong>RD ±7</strong> is used for ranking ties. These rules apply to the Fall regular-season standings and playoff seeding.</p></section>
<section class="rules-section" id="playoff-format"><h2>Playoff Format · 2026–27 Fall</h2>
<p class="section-note">The top two regular-season teams receive quarterfinal byes. The quarterfinal matchups are #3 vs #6 and #4 vs #5. Every round is best-of-three; a third game is played only if necessary. <strong>Quarterfinal games are six full innings; semifinals and the championship final are seven full innings</strong>, subject to applicable mercy rules. Home-team assignments follow the published playoff schedule.</p></section>
<section class="rules-section"><h2>Game Format &amp; Batting</h2>
<ol class="rules-list" start="1"><li>Batting lineup can be as long as you wish, no limit.</li><li><strong>Dome Ground Rules:</strong> All batted balls remain live when they first contact the dome, netting, equipment, or any other object or structure in fair territory. Once the ball makes contact with an object in fair territory, it is fair even if it subsequently travels into foul territory. A ball caught in the air after contacting an object in fair territory is an out. <strong>Bleachers exception:</strong> If a fair batted ball becomes lodged in or travels underneath the bleachers, the umpire shall call the ball dead and award the batter and all runners two bases from their positions at the time of the pitch for player safety.</li><li><strong>Regular season:</strong> Games are 45 minutes or 6 innings, whichever comes first. No new inning after 40 minutes. If a game goes over 45 minutes, scores revert to the previous inning. <strong>Playoffs:</strong> Quarterfinals are six full innings; semifinals and finals are seven full innings, subject to the applicable playoff mercy rule.</li><li>1–1 count to start (no Mexican). Wooden board used as strike zone. Legal pitches must be 6–12 feet.</li><li>Intentional walks are allowed.</li><li>Any foul tip that is caught will be an out.</li><li>Home runs can only be scored inside the park.</li></ol></section>
<section class="rules-section"><h2>Runners &amp; Defence</h2><ol class="rules-list" start="8"><li><strong>Courtesy Runners</strong><ul><li>Regular Season: Unlimited courtesy runners per game.</li><li>Playoffs: Maximum 5 courtesy runners. Cannot courtesy a courtesy. The same player may be used for multiple courtesies but not in the same inning.</li><li>Injured players must be declared at the beginning of each game; one courtesy is deducted per injured player per at-bat. If a runner is injured during a play, a courtesy runner is required. If no courtesies remain, the last person out must run.</li></ul></li><li>Any defence allowed, including a 5-man infield with an adjustment. If no one is on base, the fifth infielder (between shortstop and second base) may not throw to first. That infielder may throw to first when a player is already on base. Ten defenders may be on the field. Outfielders may throw runners out at first when a player is already on base.</li><li>Commitment line is in effect (identified by cones). Sliding is allowed, including at home plate. Touching home plate results in an out.</li><li>No bunting or chopped swings; batter is called out.</li></ol></section>
<section class="rules-section"><h2>Mercy Rules, Ties &amp; Playoffs</h2><ol class="rules-list" start="12"><li>Five-run limit per inning; last inning is open.<ul><li>Regular season: 15-run lead after 5 innings or when time expires.</li><li>Playoffs: 20-run lead after 4 innings or 15-run lead after 5 innings.</li></ul></li><li><strong>Ties</strong><ul><li>Regular season: Games may end in a tie.</li><li>Playoffs: No ties. Extra innings begin with the last batter on second base and no outs.</li></ul></li><li>Substitution rule applies only to playoffs.<ul><li>One substitute per game; no re-entry. Once a player is replaced, they cannot re-enter that game.</li><li>A player may be added to a game at any point, including into the batting order after play has begun.</li></ul></li></ol></section>
<section class="rules-section"><h2>Eligibility &amp; Sportsmanship</h2><ol class="rules-list" start="15"><li>Players may only play for their rostered teams. No picking up or sharing players from other or eliminated teams.</li><li>Umpires’ decisions are final.</li><li>Please arrive at the diamond on time. Games will begin right away, sometimes early if possible.</li></ol></section>
<div class="rules-end"><strong>Most importantly — let’s have some fun!</strong><p>These rules are transcribed for browsing from the official 2026–27 PDF. For game-day discrepancies, refer to the official PDF and confirm with league officials. The revised 2026–27 Fall PDF includes the current best-of-three playoff series format and inning lengths.</p><a class="rules-download" href="assets/SNL-Rules-2026-27.pdf?v=regular-rules-20261220" target="_blank" rel="noopener noreferrer">VIEW OFFICIAL RULES PDF ↗</a></div>`;}

function tournamentsPage(){return `${pageHero('S<span style="color:var(--yellow)">N</span>L','TOURNAMENTS','Upcoming tournaments at Markham Sports Dome')}
<section class="flat-card holiday-event"><div class="holiday-event-details"><span class="info-kicker">UPCOMING · DECEMBER 27, 2026</span><h2>Third Annual Holiday Tournament</h2><p class="section-note">Rob and Magzz present SNL’s annual holiday tournament.</p><dl class="holiday-event-facts"><div><dt>DATE</dt><dd>Sunday, December 27, 2026</dd></div><div><dt>START TIME</dt><dd>6:30 PM</dd></div><div><dt>VENUE</dt><dd>Markham Sports Dome<br>McCowan Road &amp; 14th Avenue</dd></div><div><dt>ENTRY FEE</dt><dd>$675 per team</dd></div><div><dt>FORMAT</dt><dd>3 round-robin games and guaranteed playoffs</dd></div><div><dt>PRIZES</dt><dd>Cash prizes</dd></div></dl><div class="holiday-event-actions"><a class="join-home-action" href="mailto:SundayNightLights416@gmail.com?subject=Holiday%20Tournament%20-%20Team%20Inquiry">INQUIRE ABOUT A TEAM SPOT ›</a><a class="join-individual-action" href="tel:+14167028812">CALL 416-702-8812</a></div><p class="hint">Contact SNL to confirm team availability.</p><a class="neutral-link" href="article.html?id=holiday-tournament">READ THE ANNOUNCEMENT ›</a></div><figure class="holiday-event-poster"><img src="assets/story-holiday-tournament.webp" alt="Official Third Annual Holiday Tournament poster" loading="lazy"></figure></section>`;}
function aboutPage(){return `${pageHero('ABOUT','SNL','Sunday Night Lights · Men’s indoor slo-pitch at Markham Sports Dome')}
<section class="flat-card info-landing"><span class="info-kicker">SUNDAY NIGHT LIGHTS</span><h2>FOUR YEARS. SEVEN SEASONS.</h2><p class="section-note">Sunday Night Lights brings six teams together for indoor softball at Markham Sports Dome. Entering its seventh season in its fourth year, SNL expanded from four to six teams for the 2026–27 season.</p><div class="about-numbers"><div><strong>6</strong><span>TEAMS</span></div><div><strong>7</strong><span>SEASONS</span></div><div><strong>2</strong><span>DIAMONDS</span></div></div><p class="section-note">Weekly doubleheaders, competitive regular-season play and best-of-three playoff series lead toward the championship. League updates, results and schedules are published throughout the season.</p><div class="info-links"><a class="neutral-link" href="teams.html">MEET THE TEAMS ›</a><a class="neutral-link" href="join.html">JOIN SNL ›</a><a class="neutral-link" href="rules.html">LEAGUE RULES ›</a></div></section>`;}
function joinPage(){return `${pageHero('JOIN','SNL','Two nights. One softball community.')}
<section class="join-simple" aria-label="Choose your league">
<div class="join-simple-intro"><h2>CHOOSE YOUR LEAGUE</h2><p class="section-note">Indoor slo-pitch at Markham Sports Dome. Bring a team or join as an individual player.</p></div>
<div class="join-choice-grid join-simple-grid">
<section class="join-choice join-simple-card" id="join-snl"><span>WINTER SEASON · FEBRUARY 7, 2027</span><h2>Sunday Night Lights</h2><p>Sunday nights · Doubleheaders · Cash prizes</p><div class="join-card-actions"><a class="join-home-action" href="mailto:SundayNightLights416@gmail.com?subject=Sunday%20Night%20Lights%20-%20Team%20Inquiry">JOIN AS A TEAM ›</a><a class="join-individual-action" href="mailto:SundayNightLights416@gmail.com?subject=Sunday%20Night%20Lights%20-%20Individual%20Player%20Inquiry">JOIN AS AN INDIVIDUAL ›</a></div></section>
<section class="join-choice join-simple-card fnl-join-choice" id="join-fnl"><span>INAUGURAL SEASON · FEBRUARY 12, 2027</span><h2>Friday Night Lights</h2><p>Friday nights · Doubleheaders · Cash prizes</p><div class="join-card-actions"><a class="join-home-action" href="mailto:SundayNightLights416@gmail.com?subject=Friday%20Night%20Lights%20-%20Team%20Inquiry">JOIN AS A TEAM ›</a><a class="join-individual-action" href="mailto:SundayNightLights416@gmail.com?subject=Friday%20Night%20Lights%20-%20Individual%20Player%20Inquiry">JOIN AS AN INDIVIDUAL ›</a></div></section>
</div>
<div class="join-shared-contact"><h3>Have questions?</h3><div class="join-simple-contact"><a class="neutral-link" href="mailto:SundayNightLights416@gmail.com?subject=League%20Inquiry">EMAIL ›</a><a class="neutral-link" href="tel:+14167028812">CALL 416-702-8812</a><a class="neutral-link" href="https://www.instagram.com/snl_416/" target="_blank" rel="noopener noreferrer">INSTAGRAM ↗</a></div></div>
<p class="hint">Inquiries only; team and player spots are subject to confirmation.</p>
<p class="join-existing">Already on a team? <a class="neutral-link" href="registration.html">Registration &amp; Waivers ›</a></p>
</section>`;}
 function registrationPage(){return `${pageHero('PLAYER','REGISTRATION & WAIVERS','Explore the SNL registration demo — waiver signing is not available')}
<section class="flat-card info-landing"><span class="info-kicker">SNL PLAYER REGISTRATION</span>
<h2>PLAYER REGISTRATION & STAFF DASHBOARD DEMOS.</h2>
<p class="section-note">Choose a demo below. The captain and administrator dashboards open directly to their own screens. All registration flows are demonstrations using fictional data. The SNL participation waiver is still being finalized and is not displayed or available to sign.</p>
<div class="snl-rp-demo-entrances" role="navigation" aria-label="Open registration and staff demo">
  <a class="snl-rp-demo-entrance" href="registration.html?snl_demo_role=captain"><strong>Captain dashboard</strong><span>View a team roster, invitations and captain approvals</span></a>
  <a class="snl-rp-demo-entrance" href="registration.html?snl_demo_role=admin"><strong>SNL administrator dashboard</strong><span>Review league waivers and tournament-only checks</span></a>
  <a class="snl-rp-demo-entrance" href="registration.html"><strong>Player registration</strong><span>Try league signup or the Holiday Tournament entry preview</span></a>
</div>
<div class="notice"><strong>TEST MODE — REGISTRATION AND WAIVER SIGNING ARE NOT OPEN.</strong> Use fictional details only. The waiver text has been removed while SNL finalizes it; no agreement or signature can be completed here. This page does not save information, send invitations or create accounts.</div>
</section>
<div id="snl-reg-preview" aria-label="Interactive SNL registration and waiver demo"></div>
<section class="flat-card info-landing" style="margin-top:20px"><h2>BEFORE LIVE REGISTRATION OPENS</h2>
<p class="section-note">Before real registration opens, SNL must address its uninsured liability exposure, verify any separate venue requirements, establish a secure signing and private recordkeeping system, confirm privacy/consent practices, and test captain/admin permissions. The unfinished waiver is not being shown on this website.</p>
<p class="section-note"><strong>Privacy by design:</strong> The public website will show approved roster names and sports records. Captains will eventually see permitted waiver and registration statuses, not private signing details. There are currently no real waivers.</p>
</section>`;}

 async function init(){
   document.getElementById('app').innerHTML='<div class="wrap"><div class="notice">Loading the latest SNL schedule and standings…</div></div>';
   try{
     const result=await fetchCalendarFeed();
     feed=result.data;
     feedWasCached=result.cached;
   }catch(error){feedFailed=true;console.warn('SNL live feed and fallback unavailable',error);}
   document.getElementById('siteHeader').innerHTML=header();
   syncScoreboardGameWindow();
   window.setInterval(syncScoreboardGameWindow,30000);
   // Check OneDrive-derived official schedule/results feed regularly without reloading the page.
   window.setInterval(refreshTickerFeed,120000);
   window.setInterval(refreshMatchupPanels,30000);
   const body={home, schedule,live:livePage,standings:standingsPage,playoffs:playoffsPage,teams:teamsPage,team:teamPage,stats:statsPage,highlights:highlightsPage,article:articlePage,rules:rulesPage,tournaments:tournamentsPage,about:aboutPage,join:joinPage,registration:registrationPage}[page]||home;
   document.getElementById('app').innerHTML=`<div class="wrap">${body()}${footer()}</div>`;
   if(page==='home')featureHomePosters();
   void initVisitCounter();
   if(page==='registration' && window.SNLRegistrationPreview?.init)window.SNLRegistrationPreview.init();
   // Show the approved Week 3 reel only after its actual MP4 exists on the website.
   // The former Week 2 highlights video must never be substituted.
   const week3VideoSlot=document.getElementById('snl-week3-video-slot');
   if(week3VideoSlot){
     const week3VideoPath='assets/SNL_Week_3_Highlights_FIXED_Web.mp4';
     fetch(week3VideoPath,{method:'HEAD',cache:'no-store'}).then(response=>{
       if(!response.ok)return;
       week3VideoSlot.innerHTML='<h2>Week 3 Highlights: Under the Dome</h2>'+
         '<p>Before looking ahead, revisit the biggest swings and standout moments from Week 3.</p>'+
         '<figure class="article-video week3-video">'+
         '<video controls playsinline preload="metadata" poster="assets/SNL_Week3_Approved_Video_Poster.webp" aria-label="Sunday Night Lights Week 3 softball highlights">'+
         '<source src="'+week3VideoPath+'" type="video/mp4">Your browser does not support this video.</video>'+
         '<figcaption>Week 3 highlights · Markham Sports Dome · November 15, 2026</figcaption></figure>';
       week3VideoSlot.hidden=false;
     }).catch(()=>{});
   }
   // Reveal the Week 6 video only when both approved assets have been published.
   const week6Slot=document.getElementById('snl-week6-video-slot');
   if(week6Slot){
     const cover='assets/SNL_Week6_Halfway_Home_Cover.webp';
     const video='assets/SNL_Week6_Halfway_Home_Final.mp4';
     Promise.all([cover,video].map(url=>fetch(url,{method:'HEAD',cache:'no-store'}))).then(responses=>{
       if(!responses.every(r=>r.ok))return;
       week6Slot.innerHTML='<h2>Under the Dome</h2><p>Before we turn our attention to the second half of the season, here\'s a look back at some of the action from Week 5 at the Markham Sports Dome.</p>'+
         '<figure class="article-video week3-video week6-video"><video controls playsinline preload="metadata" poster="'+cover+'" aria-label="SNL Week 5 game action"><source src="'+video+'" type="video/mp4">Your browser does not support this video.</video><figcaption>Markham Sports Dome · November 29, 2026</figcaption></figure>';
       week6Slot.hidden=false;
     }).catch(()=>{});
   }
   initFeaturedVideoPlayback();
   if (location.hash === '#league-news') requestAnimationFrame(() => document.getElementById('league-news')?.scrollIntoView());
   if (page === 'join' && ['#join-fnl','#join-snl','#join-team','#join-free-agent'].includes(location.hash)) requestAnimationFrame(() => document.getElementById(location.hash === '#join-fnl' ? 'join-fnl' : 'join-snl')?.scrollIntoView({block:'start'}));
   if (location.hash === '#standings-tiebreakers') requestAnimationFrame(() => document.getElementById('standings-tiebreakers')?.scrollIntoView());
   const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('.nav');
   menu.addEventListener('click',()=>{let open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});
   // FOX-style desktop edge controls; only reveal arrows at an edge with hidden scores.
   const scoreTrack=document.getElementById('scoreTrack');
   const scoreButtons=[...document.querySelectorAll('.score-viewport [data-score-step]')];
   const updateScoreArrows=()=>{
     if(!scoreTrack)return;
     const last=Math.max(0,scoreTrack.scrollWidth-scoreTrack.clientWidth);
     for(const btn of scoreButtons){
       const direction=Number(btn.dataset.scoreStep);
       const available=direction<0?scoreTrack.scrollLeft>2:scoreTrack.scrollLeft<last-2;
       const enabled=last>2&&available&&!btn.hidden;
       btn.disabled=!enabled;
       btn.classList.toggle('has-scroll',enabled);
     }
   };
   scoreButtons.forEach(btn=>btn.addEventListener('click',()=>{
     const distance=Math.min(410,Math.max(210,scoreTrack.clientWidth*.75));
     scoreTrack.scrollBy({left:Number(btn.dataset.scoreStep)*distance,behavior:'smooth'});
   }));
   if(scoreTrack){
     scoreTrack.addEventListener('scroll',updateScoreArrows,{passive:true});
     new MutationObserver(updateScoreArrows).observe(scoreTrack,{childList:true});
     if(typeof ResizeObserver==='function')new ResizeObserver(updateScoreArrows).observe(scoreTrack);
     window.addEventListener('resize',updateScoreArrows,{passive:true});
     updateScoreArrows();
   }
   // FOX-style headline carousel. Hover anywhere over the headline cards to reveal
   // only the arrows that can actually scroll more stories.
   document.querySelectorAll('.stories-viewport').forEach(viewport=>{
     const track=viewport.querySelector('.stories');
     const buttons=[...viewport.querySelectorAll('[data-story-step]')];
     if(!track)return;
     const updateArrows=()=>{
       const max=Math.max(0,track.scrollWidth-track.clientWidth);
       buttons.forEach(btn=>{
         const available=Number(btn.dataset.storyStep)<0?track.scrollLeft>2:track.scrollLeft<max-2;
         const enabled=max>2&&available;
         btn.disabled=!enabled;
         btn.classList.toggle('has-scroll',enabled);
       });
     };
     buttons.forEach(btn=>btn.addEventListener('click',()=>{
       const first=track.querySelector('.story');
       const gap=parseFloat(getComputedStyle(track).columnGap)||12;
       const step=(first?.getBoundingClientRect().width||track.clientWidth*.75)+gap;
       track.scrollBy({left:Number(btn.dataset.storyStep)*step,behavior:'smooth'});
     }));
     track.addEventListener('scroll',updateArrows,{passive:true});
     if(typeof ResizeObserver==='function')new ResizeObserver(updateArrows).observe(track);
     window.addEventListener('resize',updateArrows,{passive:true});
     updateArrows();
   });
   document.querySelectorAll('[data-week]').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('[data-week]').forEach(b=>b.classList.toggle('active',b===btn));document.getElementById('scheduleArea').innerHTML=btn.dataset.week==='all'?allWeeksPanel(true):gamesPanel(true,Number(btn.dataset.week))}));
   const opponentSelect=document.getElementById('snlOpponentSelect');
   if(opponentSelect){
     const rows=[...document.querySelectorAll('#snlTeamMatchupRows tr')];
     const count=document.getElementById('snlMatchupsCount');
     const applyOpponentFilter=()=>{
       const selected=opponentSelect.value;
       const visible=rows.filter(row=>{
         const show=selected==='all'||row.dataset.opponent===selected;
         row.hidden=!show;
         return show;
       });
       const home=visible.filter(row=>row.dataset.home==='1').length;
       const away=visible.length-home;
       const weeks=[...new Set(visible.map(row=>Number(row.dataset.week)))].sort((a,b)=>a-b);
       if(count)count.textContent=visible.length+' games · '+home+' home · '+away+' away'+
         (selected==='all'?'':' · Weeks '+weeks.join(', '));
     };
     opponentSelect.addEventListener('change',applyOpponentFilter);
     applyOpponentFilter();
   }

 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

// Loads the shared selector for the scoreboard ticker and season-specific pages; source feeds remain unchanged.
document.head.appendChild(Object.assign(document.createElement('script'), {src:'js/season-selector.js?v=snl-rules-20261107'}));
