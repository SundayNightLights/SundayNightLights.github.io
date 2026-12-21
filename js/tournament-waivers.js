/* Holiday Tournament waiver demo. No legal agreement or real identity is collected. */
window.SNLTournamentWaivers=(()=>{
'use strict';
const url='https://sundaynightlights.github.io/tournaments.html';
const table='/rest/v1/snl_holiday_2026_waiver_demo';
const teamNames=Object.freeze({1:'Buffaloes',2:'Pacific Maul',3:'Dos Diamond',4:'Team Fun',5:'Cold Blooded',6:'Dinger Bringers',7:'Tru Hittaz',8:'Out The Mud'});
const teams=Object.entries(teamNames).sort((a,b)=>a[1].localeCompare(b[1]));
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=team=>url+(team?'?team='+encodeURIComponent(team):'')+'#tn-waivers';
const invited=Number(new URLSearchParams(location.search).get('team'));
const optionTeams=selected=>'<option value="">Select team</option>'+teams.map(([id,n])=>'<option value="'+id+'"'+(Number(id)===selected?' selected':'')+'>'+esc(n)+'</option>').join('');
const playerLabel=n=>'Sample Player '+String(n).padStart(2,'0');
const options=Array.from({length:20},(_,i)=>'<option value="'+(i+1)+'">'+playerLabel(i+1)+'</option>').join('');
const valid=(team,player)=>Object.hasOwn(teamNames,team)&&Number.isInteger(player)&&player>=1&&player<=20;
const sampleId=(team,player)=>'DEMO-'+team+'-'+String(player).padStart(2,'0');
function publicMarkup(){
 return '<div class="tn-waiver-page"><div class="tn-waiver-hero"><div><h3>Tournament Waiver</h3><p>Third Annual Holiday Tournament</p><p class="tn-muted">December 27–28, 2026 · Markham Sports Dome</p></div><span class="tn-waiver-pill">In Progress</span></div>'+
 '<div class="tn-waiver-notice"><strong>Official waiver coming soon.</strong><p>Every player will need to complete the tournament waiver before playing, including current SNL league players. The final agreement and actual signing are not available yet.</p></div>'+
 '<div class="tn-card tn-waiver-form-card"><h3>Try the check-in demo</h3><p class="tn-muted">Use a fictional sample player. No legal names, signatures, or real consent are collected.</p>'+
 '<form class="tn-form" id="tn-waiver-demo-form"><label>Team<select name="team" required>'+optionTeams(invited)+'</select></label><label>Sample player<select name="player" required><option value="">Select a fictional player</option>'+options+'</select></label>'+
 '<div class="tn-waiver-example"><strong>Sample waiver — demonstration only</strong><p>The final tournament agreement will appear here for review before signing. This sample does not contain legal terms and does not clear anyone to play.</p></div>'+
 '<button type="submit" class="tn-primary">Submit demo waiver</button><p id="tn-waiver-demo-result" role="status" aria-live="polite"></p></form></div>'+
 '<div class="tn-card tn-waiver-share"><h3>Registration desk</h3><div class="tn-waiver-share-row"><a class="tn-waiver-qr" href="'+link()+'"><img src="assets/tournament/holiday-waiver-qr.svg" width="148" height="148" alt="Scan to open the tournament waiver page"></a><div><p>Scan to open this page on your phone.</p><a href="assets/tournament/holiday-waiver-desk.html" target="_blank" rel="noopener">Open printable desk QR</a></div></div></div></div>';
}
async function publicSubmit(form,config){
 const result=form.querySelector('#tn-waiver-demo-result'),button=form.querySelector('button[type=submit]');
 if(button.disabled)return;
 const fd=new FormData(form),team=Number(fd.get('team')),player=Number(fd.get('player'));
 if(!valid(team,player)){result.textContent='Choose a team and sample player.';return}
 if(!config){result.textContent='Demo service is not connected. Please try again shortly.';return}
 button.disabled=true;result.textContent='Submitting fictional demo record…';
 try{
  const res=await fetch(config.url.replace(/\/$/,'')+table,{method:'POST',headers:{apikey:config.key,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({team_id:team,sample_player:player}),cache:'no-store'});
  if(res.status===409){result.textContent='That fictional player has already submitted a demo. Choose another sample player or ask the desk to review it.';return}
  if(!res.ok)throw Error('Demo submission unavailable.');
  result.textContent='Demo submitted: '+sampleId(team,player)+' — '+teamNames[team]+'. This is not a signed waiver or clearance to play.';
  form.elements.player.value='';
 }catch(e){result.textContent='Unable to submit the demo. Please try again.'}
 finally{button.disabled=false}
}
let rows=[],loading=false,loaded=false,message='',filter='',search='',working=false,requestId=0;
function reset(){rows=[];loading=false;loaded=false;message='';filter='';search='';working=false;requestId++}
function adminMarkup(){
 const view=rows.filter(r=>(!filter||String(r.team_id)===filter)&&(!search||(playerLabel(r.sample_player)+' '+sampleId(r.team_id,r.sample_player)+' '+teamNames[r.team_id]).toLowerCase().includes(search.toLowerCase())));
 const checked=rows.filter(x=>x.checked_in).length;
 return '<div class="tn-waiver-page"><div class="tn-waiver-hero"><div><h3>Waiver Check-In</h3><p class="tn-muted">Holiday Tournament · December 27–28</p></div><span class="tn-waiver-pill">Demo Only</span></div>'+
 '<div class="tn-waiver-notice"><strong>No official waivers are being collected.</strong><p>All records below are fictional sample players, not legal agreements or player clearances.</p></div>'+
 '<div class="tn-card tn-waiver-share"><h3>Desk QR &amp; team invitations</h3><div class="tn-waiver-share-row"><a class="tn-waiver-qr" href="'+link()+'" target="_blank" rel="noopener"><img src="assets/tournament/holiday-waiver-qr.svg" width="148" height="148" alt="Scan to open the tournament waiver page"></a><div><a class="tn-primary" href="assets/tournament/holiday-waiver-desk.html" target="_blank" rel="noopener">Open printable desk QR</a><p class="tn-muted">Share this link or choose a team to pre-populate the team field.</p><label>Team invitation<select id="tn-waiver-invite">'+ '<option value="">All teams</option>'+teams.map(([id,n])=>'<option value="'+id+'">'+esc(n)+'</option>').join('')+'</select></label><div class="tn-waiver-link"><input id="tn-waiver-link" readonly aria-label="Waiver invitation link" value="'+esc(link())+'"><button type="button" data-waiver-copy>Copy link</button></div><span id="tn-waiver-copy-result" role="status"></span></div></div></div>'+
 '<div class="tn-kpis tn-waiver-kpis"><div><strong>'+(loaded?rows.length:'–')+'</strong>Demo submitted</div><div><strong>'+(loaded?checked:'–')+'</strong>Demo checked in</div><div><strong>'+(loaded?rows.length-checked:'–')+'</strong>Awaiting desk check</div></div>'+
 '<div class="tn-card"><h3>By Team</h3><div class="tn-scroll"><table><thead><tr><th>Team</th><th>Submitted</th><th>Checked In</th></tr></thead><tbody>'+teams.map(([id,n])=>{const tr=rows.filter(r=>String(r.team_id)===id);return '<tr><td>'+esc(n)+'</td><td>'+(loaded?tr.length:'–')+'</td><td>'+(loaded?tr.filter(r=>r.checked_in).length:'–')+'</td></tr>'}).join('')+'</tbody></table></div></div>'+
 '<div class="tn-card tn-section"><div class="tn-waiver-hero"><h3>Sample Submissions</h3><button type="button" data-waiver-refresh'+(loading||working?' disabled':'')+'>Refresh</button></div><p class="tn-muted" role="status">'+esc(message||(loading?'Loading demo records…':loaded?'Demo records only.':'Load demo records to begin.'))+'</p>'+
 '<div class="tn-waiver-filters"><label>Filter team<select id="tn-waiver-filter"><option value="">All teams</option>'+teams.map(([id,n])=>'<option value="'+id+'"'+(filter===id?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label><label>Search sample ID<input id="tn-waiver-search" value="'+esc(search)+'" placeholder="e.g. DEMO-1-01" maxlength="50"></label></div><div id="tn-waiver-rows">'+recordsMarkup(view)+'</div></div></div>';
}
function recordsMarkup(view){
 if(!view.length)return '<p class="tn-muted">'+(loading?'Loading…':loaded?'No matching demo submissions.':'No demo records loaded.')+'</p>';
 return '<div class="tn-waiver-records">'+view.map(r=>'<article class="tn-waiver-record"><div><strong>'+esc(playerLabel(r.sample_player))+'</strong><small>'+esc(teamNames[r.team_id])+' · '+esc(sampleId(r.team_id,r.sample_player))+'</small><small>'+esc(new Date(r.submitted_at).toLocaleString('en-CA',{timeZone:'America/Toronto',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))+' ET</small></div><div><span class="tn-waiver-pill '+(r.checked_in?'is-checked':'')+'">'+(r.checked_in?'Demo checked in':'Demo submitted')+'</span><div class="tn-waiver-record-actions"><button type="button" data-waiver-check="'+r.team_id+':'+r.sample_player+'"'+(working?' disabled':'')+'>'+(r.checked_in?'Undo check-in':'Check in')+'</button><button type="button" data-waiver-remove="'+r.team_id+':'+r.sample_player+'"'+(working?' disabled':'')+'>Remove demo</button></div></div></article>').join('')+'</div>';
}
function refreshList(root){const node=root.querySelector('#tn-waiver-rows');if(node)node.innerHTML=recordsMarkup(rows.filter(r=>(!filter||String(r.team_id)===filter)&&(!search||(playerLabel(r.sample_player)+' '+sampleId(r.team_id,r.sample_player)+' '+teamNames[r.team_id]).toLowerCase().includes(search.toLowerCase()))))}
async function refresh(api,render){
 if(loading||working)return;const id=++requestId;loading=true;message='';render();
 try{const res=await api(table+'?select=team_id,sample_player,submitted_at,checked_in&order=submitted_at.desc');if(id!==requestId)return;rows=res.filter(r=>valid(r.team_id,r.sample_player));loaded=true;message='Demo records refreshed.'}
 catch(e){if(id!==requestId)return;message='Could not load demo records. Refresh or sign in again.'}
 finally{if(id===requestId){loading=false;render()}}
}
async function action(b,api,render){
 if(b.hasAttribute('data-waiver-refresh')){await refresh(api,render);return}
 const raw=b.dataset.waiverCheck||b.dataset.waiverRemove;if(!raw||working||loading)return;
 const [team,player]=raw.split(':').map(Number);if(!valid(team,player))return;
 const record=rows.find(r=>r.team_id===team&&r.sample_player===player);if(!record)return;
 const remove=b.hasAttribute('data-waiver-remove');if(remove&&!confirm('Remove this fictional demo record?'))return;
 const id=++requestId;working=true;message='Saving demo change…';render();
 try{const res=await api(table+'?team_id=eq.'+team+'&sample_player=eq.'+player,{method:remove?'DELETE':'PATCH',headers:{Prefer:'return=representation'},...(remove?{}:{body:JSON.stringify({checked_in:!record.checked_in})})});if(id!==requestId)return;if(res.length!==1)throw Error('Record unavailable');if(remove)rows=rows.filter(r=>r!==record);else rows=rows.map(r=>r===record?res[0]:r);message=remove?'Demo record removed.':'Demo check-in updated.'}
 catch(e){if(id!==requestId)return;message='Unable to save demo change. Refresh and retry.'}
 finally{if(id===requestId){working=false;render()}}
}
function change(e,root){
 const t=e.target;
 if(t.id==='tn-waiver-invite'){root.querySelector('#tn-waiver-link').value=link(t.value);root.querySelector('#tn-waiver-copy-result').textContent=''}
 if(t.id==='tn-waiver-filter'){filter=t.value;refreshList(root)}
 if(t.id==='tn-waiver-search'){search=t.value;refreshList(root)}
}
async function copy(root){const field=root.querySelector('#tn-waiver-link'), msg=root.querySelector('#tn-waiver-copy-result');try{await navigator.clipboard.writeText(field.value);msg.textContent='Link copied.'}catch(e){field.focus();field.select();msg.textContent='Select and copy the link.'}}
return {publicMarkup,publicSubmit,adminMarkup,refresh,action,change,copy,reset};
})();
