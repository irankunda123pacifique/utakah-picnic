/**
 * Sorella Admin Dashboard — Firebase-only (Auth + Firestore)
 * Login: Firebase Auth Email/Password. Role: Firestore users/{uid} admin|super_admin.
 * No /api backend. Admin updates keep tracking + users/{uid}/bookings mirrors in sync.
 */
(function () {
  'use strict';
  var db = function () { return window.db; };
  var auth = function () { return window.auth; };
  var FV = function () { return firebase.firestore.FieldValue; };
  var TS = function () { return firebase.firestore.Timestamp; };
  var state = { user:null, profile:null, role:null, reservations:[], users:[], workers:[], services:[], reviews:[], logs:[], gallery:[], settings:{}, selectedReservationId:null, selectedReservation:null, activeSection:'dashboard', resFilter:'all', countdownTimer:null, conversations:[], chatCustomers:[], chatUsersUnsub:null, presenceRefreshTimer:null, selectedConversationId:null, selectedConversation:null, msgUnsub:null, convUnsub:null, usersLoaded:false, logsLoaded:false, galleryLoaded:false };

  var el = function (id) { return document.getElementById(id); };
  var esc = function (s) { var d=document.createElement('div'); d.textContent=s==null?'':String(s); return d.innerHTML; };
  var show = function (id,on) { var n=el(id); if(n) n.classList.toggle('hidden', !on); };
  function toast(msg,type,ms){ var t=el('adminToast'); if(!t){t=document.createElement('div');t.id='adminToast';t.className='admin-toast';document.body.appendChild(t);} t.textContent=msg; t.className='admin-toast show '+(type==='error'?'error':type==='success'?'success':''); clearTimeout(t._tm); t._tm=setTimeout(function(){t.classList.remove('show');},ms||3500); }
  function setBusy(btn,busy,label){ if(!btn) return; btn.disabled=!!busy; if(label!=null) btn.dataset.label=btn.dataset.label||btn.textContent; btn.textContent=busy?(label||'Working...'):(btn.dataset.label||btn.textContent); }
  function fbError(err){ var c=err&&err.code||''; if(c==='auth/invalid-credential'||c==='auth/wrong-password'||c==='auth/user-not-found') return 'Email or password is incorrect.'; if(c==='auth/invalid-email') return 'Invalid email address.'; if(c==='auth/configuration-not-found'||c==='auth/operation-not-allowed') return 'Email/Password sign-in is not enabled in Firebase Console (Authentication > Sign-in method).'; if(c==='auth/too-many-requests') return 'Too many attempts. Please wait and try again.'; if(c==='permission-denied') return 'Permission denied. Confirm users/'+(state.user&&state.user.uid||'{uid}')+' has role admin/super_admin and Firestore rules are deployed.'; if(c==='unavailable') return 'Network unavailable.'; return (err&&err.message)||'Something went wrong.'; }
  function fmtDate(v){ if(!v) return '—'; var d=new Date(String(v).length<=10?v+'T00:00:00':v); return isNaN(d)?String(v):d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}); }
  function fmtTs(v){ if(!v) return '—'; var d=v&&v.toDate?v.toDate():v&&v.seconds?new Date(v.seconds*1000):new Date(v); return isNaN(d)?'—':d.toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}); }
  function statusLabel(s){ return ({pending:'Pending',under_review:'Under Review',price_discussion:'Price Discussion',approved:'Approved',awaiting_response:'Action required',alternative_proposed:'Alternative proposed',confirmed:'Confirmed',rejected:'Rejected',completed:'Completed',cancelled:'Cancelled'})[s]||s||'Pending'; }
  function statusClass(s){ return ({pending:'status-pending',under_review:'status-awaiting',price_discussion:'status-alt',approved:'status-confirmed',awaiting_response:'status-awaiting',alternative_proposed:'status-alt',confirmed:'status-confirmed',rejected:'status-rejected',completed:'status-completed',cancelled:'status-cancelled'})[s]||'status-pending'; }
  function waNum(v){ var d=String(v||'').replace(/\D/g,''); if(!d) return '250798644524'; return d.indexOf('0')===0?'250'+d.slice(1):d; }
  function normPhone(p){ return String(p||'').replace(/\D/g,'').slice(-9); }
  function sha256Hex(text){ var buf=new TextEncoder().encode(text); return crypto.subtle.digest('SHA-256',buf).then(function(ab){ return Array.from(new Uint8Array(ab)).map(function(b){return b.toString(16).padStart(2,'0');}).join(''); }); }
  function eventTargetDate(r){ if(!r||!r.eventDate) return null; var t=String(r.eventTime||'09:00').slice(0,5); var d=new Date(r.eventDate+'T'+t+':00'); return isNaN(d)?null:d; }
  function countdownText(r){
    if(!r || ['approved','confirmed'].indexOf(r.status)===-1) return '';
    var d=eventTargetDate(r); if(!d) return 'Countdown: event date/time missing';
    var ms=d.getTime()-Date.now();
    if(ms<=0) return 'Countdown: event time reached or passed';
    var s=Math.floor(ms/1000), days=Math.floor(s/86400), hrs=Math.floor((s%86400)/3600), mins=Math.floor((s%3600)/60), secs=s%60;
    return 'Time remaining until event: '+days+'d '+hrs+'h '+mins+'m '+secs+'s';
  }
  function renderCountdown(){
    var n=el('modalCountdown'); if(n){ var r=state.selectedReservation; var txt=countdownText(r); n.textContent=txt; n.style.display=txt?'block':'none'; }
    // refresh inline countdowns in reservation table without rebuilding whole table
    var nodes=document.querySelectorAll('[data-res-countdown]'); for(var i=0;i<nodes.length;i++){ var id=nodes[i].getAttribute('data-res-countdown'); var rr=state.reservations.filter(function(x){return x._id===id;})[0]; var t=countdownText(rr); nodes[i].textContent=t?t.replace('Time remaining until event: ','⏳ '):''; nodes[i].style.display=t?'':'none'; }
  }
  function startCountdownTicker(){ clearInterval(state.countdownTimer); renderCountdown(); state.countdownTimer=setInterval(renderCountdown,1000); }
  function setView(dash){ show('loginView',!dash); show('dashboardView',!!dash); }
  function setLoginError(msg){ var b=el('loginError'); if(b){ b.textContent=msg||''; b.classList.toggle('hidden',!msg); } }
  function loadProfile(uid){ return db().collection('users').doc(uid).get().then(function(s){ return s.exists?Object.assign({uid:s.id},s.data()):null; }); }
  function handleLogin(e){ e.preventDefault(); setLoginError(''); var email=el('adminEmail').value.trim(), pass=el('adminPassword').value; var btn=e.submitter||(el('loginForm')&&el('loginForm').querySelector('button[type=submit]')); setBusy(btn,true,'Signing in...');
    return auth().signInWithEmailAndPassword(email,pass).then(function(cred){ return loadProfile(cred.user.uid).then(function(profile){ if(!profile||['admin','super_admin'].indexOf(profile.role)===-1){ return auth().signOut().then(function(){ setLoginError('This account does not have admin access. Firestore users/'+cred.user.uid+' must have role admin or super_admin.'); }); } }); }).catch(function(err){ setLoginError(fbError(err)); }).finally(function(){ setBusy(btn,false); }); }
  function signOut(){ stopReservationsListener(); stopAuxListeners(); return auth().signOut().catch(function(e){ toast(fbError(e),'error'); }); }
  function safeGet(q,label){ return q.get().then(function(s){ return s.docs.map(function(d){ return Object.assign({_id:d.id},d.data()); }); }).catch(function(e){ console.warn(label,e); toast(label+': '+fbError(e),'error',5000); return []; }); }
  function stopReservationsListener(){ if(state.resUnsub){ try{state.resUnsub();}catch(_){} state.resUnsub=null; } }
  function startReservationsListener(){
    if(!state.profile || state.resUnsub) return;
    state.resUnsub=db().collection('reservations').orderBy('createdAt','desc').limit(200).onSnapshot(function(snap){
      var prev=state.selectedReservation;
      state.reservations=snap.docs.map(function(d){ return Object.assign({_id:d.id},d.data()); });
      renderStats(); renderReservations(); renderRecentActivity();
      if(state.selectedReservationId){
        var cur=state.reservations.filter(function(x){return x._id===state.selectedReservationId;})[0];
        if(cur){
          state.selectedReservation=cur;
          var modalOpen=el('reservationModal')&&!el('reservationModal').classList.contains('hidden');
          if(modalOpen && (!prev || prev.status!==cur.status || (prev.statusHistory||[]).length!==(cur.statusHistory||[]).length)) openReservation(cur._id);
        }
      }
    }, function(e){ console.warn('Reservations live listener', e); });
  }
  function stopAuxListeners(){ (state.auxUnsubs||[]).forEach(function(u){ try{u();}catch(_){} }); state.auxUnsubs=[]; }
  function startAuxListeners(){
    if(!state.profile || (state.auxUnsubs&&state.auxUnsubs.length)) return;
    state.auxUnsubs=[];
    function sub(col,key,after,notifyLabel){
      var first=true, prevLen=0;
      var u=db().collection(col).orderBy('createdAt','desc').limit(100).onSnapshot(function(snap){
        if(!first && notifyLabel && snap.size>prevLen) toast('New '+notifyLabel+' received.','success',4000);
        first=false; prevLen=snap.size;
        state[key]=snap.docs.map(function(d){ return Object.assign({_id:d.id},d.data()); });
        if(after) after();
      }, function(e){ console.warn(col+' live listener', e); });
      state.auxUnsubs.push(u);
    }
    sub('reviews','reviews',function(){ renderStats(); renderReviews(); },'review');
    sub('workerReviews','workerReviews',function(){ renderStats(); renderReviews(); renderWorkers(); },'worker review');
    sub('companyReviews','companyReviews',function(){ renderStats(); renderReviews(); },'company review');
    sub('passwordResetRequests','resetRequests',function(){ renderResetRequests(); },'password reset request');
  }
  function loadWorkers(){ return safeGet(db().collection('workers').limit(200),'Workers').then(function(w){ state.workers=w; renderWorkers(); }); }
  function loadServices(){ return safeGet(db().collection('services').limit(200),'Services').then(function(s){ state.services=s; renderServices(); }); }
  function loadUsers(){ if(!state.profile) return Promise.resolve(); return safeGet(db().collection('users').limit(200),'Users').then(function(u){ state.users=u; state.usersLoaded=true; renderUsers(); }); }
  function loadLogs(){ if(!state.profile) return Promise.resolve(); return safeGet(db().collection('communicationLogs').orderBy('createdAt','desc').limit(100),'Communication logs').then(function(l){ state.logs=l; state.logsLoaded=true; renderLogs(); }); }
  function loadGallery(){ if(!state.profile) return Promise.resolve(); return safeGet(db().collection('gallery'),'Gallery').then(function(g){ state.gallery=g; state.galleryLoaded=true; renderGallery(); }); }
  function loadSettings(){ return db().collection('settings').get().catch(function(){ return {docs:[]}; }).then(function(s){ state.settings={}; (s.docs||[]).forEach(function(d){ state.settings[d.id]=Object.assign({_id:d.id},d.data()); }); renderSettings(); }); }
function loadAll(){ if(!state.profile) return Promise.resolve(); startReservationsListener(); startAuxListeners(); return Promise.all([
    loadWorkers(),
    loadServices(),
    loadSettings()
  ]).then(function(){ renderAll(); if(state.usersLoaded) loadUsers(); if(state.logsLoaded) loadLogs(); if(state.galleryLoaded) loadGallery(); }); }
  function renderStats(){ var rs=state.reservations, today=new Date().toISOString().slice(0,10); var set=function(id,v){var n=el(id); if(n) n.textContent=v;}; set('totalReservations',rs.length); set('newReservations',rs.filter(function(r){return resFilterMatch(r,'new');}).length); set('pendingReservations',rs.filter(function(r){return resFilterMatch(r,'pending');}).length); set('confirmedReservations',rs.filter(function(r){return resFilterMatch(r,'approved');}).length); set('completedReservations',rs.filter(function(r){return resFilterMatch(r,'done');}).length); set('cancelledReservations',rs.filter(function(r){return resFilterMatch(r,'rejected');}).length); set('upcomingEvents',rs.filter(function(r){return ['confirmed','approved','pending','under_review','price_discussion','awaiting_response','alternative_proposed'].indexOf(r.status)!==-1&&r.eventDate>=today;}).length);
    var allReviews=[].concat(state.reviews||[], state.workerReviews||[], state.companyReviews||[]); set('totalReviews',allReviews.length); var approved=allReviews.filter(function(r){return r.status==='approved';});
    set('averageRating',approved.length?(approved.reduce(function(a,r){return a+(+r.rating||0);},0)/approved.length).toFixed(1):'0.0');
    var companyApproved=approved.filter(function(r){return !r.workerId && !r.serviceId && r.type!=='service';});
    var workerApproved=approved.filter(function(r){return !!r.workerId;});
    function setRating(valueId,countId,list){ var vn=el(valueId), cn=el(countId); if(vn) vn.textContent=list.length?(list.reduce(function(a,r){return a+(+r.rating||0);},0)/list.length).toFixed(1):'—'; if(cn) cn.textContent=list.length?(list.length+' approved rating'+(list.length===1?'':'s')):'No approved ratings'; }
    setRating('companyRating','companyRatingCount',companyApproved);
    setRating('workerRating','workerRatingCount',workerApproved);
    renderRatingsSummary(); }
  function ratingStats(list){ if(!list.length) return {avg:0,count:0}; return {avg:list.reduce(function(a,r){return a+(+r.rating||0);},0)/list.length,count:list.length}; }
  function groupRatings(list,keyFn,labelFn){ var map={}; list.forEach(function(r){ var k=keyFn(r); if(!k) return; if(!map[k]) map[k]={label:labelFn(r)||k,sum:0,count:0}; map[k].sum+=(+r.rating||0); map[k].count++; }); return Object.keys(map).map(function(k){ return {label:map[k].label,count:map[k].count,avg:map[k].sum/map[k].count}; }).sort(function(a,b){ return b.count-a.count; }); }
  function renderRatingsSummary(){ var n=el('ratingsSummary'); if(!n) return; var all=[].concat(state.reviews||[], state.workerReviews||[], state.companyReviews||[]).filter(function(r){return r.status==='approved';}); var companyList=all.filter(function(r){ return !r.workerId && !r.serviceId && r.type!=='service'; }); var serviceList=all.filter(function(r){ return r.type==='service' || !!r.serviceId; }); var workerList=all.filter(function(r){ return !!r.workerId; }); var c=ratingStats(companyList), parts=groupRatings(serviceList,function(r){return r.serviceId||r.serviceName;},function(r){return r.serviceName||'Service';}), workers=groupRatings(workerList,function(r){return r.workerId;},function(r){return r.workerName||'Worker'; });
    function card(label,stats){ return '<div class="rating-total"><div class="rt-label">'+esc(label)+'</div><div class="rt-value">★ '+(stats.count?stats.avg.toFixed(1):'—')+'</div><div class="rt-meta">'+stats.count+' approved rating'+(stats.count===1?'':'s')+'</div></div>'; }
    function group(title,rows,empty){ return '<div class="rating-group"><div class="rating-group-title">'+esc(title)+'</div>'+(rows.length?rows.map(function(r){ return '<div class="rating-row"><span class="rr-name">'+esc(r.label)+'</span><span class="rr-score">★ '+r.avg.toFixed(1)+' <span class="small-muted">('+r.count+')</span></span></div>'; }).join(''):'<div class="small-muted" style="padding:6px 2px">'+esc(empty)+'</div>')+'</div>'; }
    n.innerHTML='<div class="ratings-totals-row">'+card('Company — SORELLA',c)+'</div><div class="ratings-groups">'+group('Services',parts,'No approved service ratings yet.')+group('Workers',workers,'No approved worker ratings yet.')+'</div>';
  }
  function adminTouched(r){ var h=Array.isArray(r.statusHistory)?r.statusHistory:[]; return !!(r.lastAdminNote||r.adminFeedback||r.acceptedAt||r.decisionAt||h.some(function(e){ return e&&e.by&&String(e.by).toLowerCase()!=='customer'; })); }
  function toDateValue(v){ if(!v) return null; if(v.toDate) return v.toDate(); if(v.seconds) return new Date(v.seconds*1000); var d=new Date(v); return isNaN(d)?null:d; }
  function timeAgo(v){ var d=toDateValue(v); if(!d) return ''; var ms=Date.now()-d.getTime(); if(ms<60000) return 'just now'; var m=Math.floor(ms/60000); if(m<60) return m+'m ago'; var h=Math.floor(m/60); if(h<24) return h+'h ago'; var days=Math.floor(h/24); return days+'d ago'; }
  function eventTiming(r){ if(!r||!r.eventDate) return {label:'Date TBC',cls:''}; var d=new Date(r.eventDate+'T00:00:00'); if(isNaN(d)) return {label:String(r.eventDate),cls:''}; var t=new Date(); t.setHours(0,0,0,0); var n=Math.round((d-t)/86400000); if(n<0) return {label:'Past event',cls:'past'}; if(n===0) return {label:'Today',cls:'soon'}; if(n===1) return {label:'Tomorrow',cls:'soon'}; if(n<=3) return {label:'In '+n+' days',cls:'soon'}; return {label:'In '+n+' days',cls:''}; }
  function fmtBudget(v){ if(v==null||v==='') return ''; var raw=String(v); var digits=raw.replace(/[^\d.]/g,''); if(digits && !isNaN(+digits)) return (+digits).toLocaleString('en-RW')+' RWF'; return raw; }
  function nextAction(r){ var s=r.status||'pending'; if(s==='pending'&&!adminTouched(r)) return 'New request — approve or reject'; if(['pending','under_review','price_discussion','awaiting_response','alternative_proposed'].indexOf(s)!==-1) return s==='awaiting_response'?'Waiting for the customer to reply':'Review the details and decide'; if(s==='approved'||s==='confirmed') return 'Approved — assign workers and prepare'; if(s==='completed') return 'Event done — review customer feedback'; if(s==='rejected'||s==='cancelled') return 'Closed — no action needed'; return 'Review the details'; }
  function resFilterMatch(r,f){ var s=r.status||'pending'; if(f==='all'||!f) return true; if(f==='new') return s==='pending' && !adminTouched(r); if(f==='pending') return ['pending','under_review','price_discussion','awaiting_response','alternative_proposed'].indexOf(s)!==-1 && !(s==='pending'&&!adminTouched(r)); if(f==='approved') return s==='approved'||s==='confirmed'; if(f==='done') return s==='completed'; if(f==='rejected') return s==='rejected'||s==='cancelled'; return true; }
  function filteredReservations(){ var q=(el('reservationSearch')&&el('reservationSearch').value||'').toLowerCase().trim(); var f=state.resFilter||'all'; var dt=(el('reservationDateFilter')&&el('reservationDateFilter').value)||''; return state.reservations.filter(function(r){ if(!resFilterMatch(r,f)) return false; if(dt&&String(r.eventDate||'')!==dt) return false; if(!q) return true; return [r.bookingRef,r.fullName,r.phone,r.email,r.service,r.location,r.eventDate,fmtDate(r.eventDate)].some(function(v){return String(v||'').toLowerCase().indexOf(q)!==-1;}); }); }
  function renderResFilterCounts(){ var nodes=document.querySelectorAll('[data-res-count]'); for(var i=0;i<nodes.length;i++){ var key=nodes[i].getAttribute('data-res-count'); nodes[i].textContent=state.reservations.filter(function(r){ return resFilterMatch(r,key); }).length; } }
  function kanbanCard(r){ var id=esc(r._id), s=r.status||'pending'; var canDecide=['pending','under_review','price_discussion','awaiting_response','alternative_proposed'].indexOf(s)!==-1; var canComplete=['approved','confirmed'].indexOf(s)!==-1; var isNew=s==='pending'&&!adminTouched(r); var timing=eventTiming(r); var cd=(canComplete)?'<div class="kc-countdown" data-res-countdown="'+id+'" style="display:none"></div>':''; var note=r.lastAdminNote||r.adminFeedback||r.decisionNote||''; var phone=r.phone||r.whatsapp||''; var assigned=Array.isArray(r.assignedWorkers)?r.assignedWorkers:[]; var workerNames=assigned.map(function(a){return a.workerName||a.name||a.fullName;}).filter(Boolean); var meta=[];
    meta.push('<span>📅 '+fmtDate(r.eventDate)+'</span>');
    if(r.eventTime) meta.push('<span>⏰ '+esc(r.eventTime)+'</span>');
    if(r.service) meta.push('<span>✦ '+esc(r.service)+'</span>');
    if(r.guests!=null) meta.push('<span>👥 '+esc(r.guests)+' guest'+(+r.guests===1?'':'s')+'</span>');
    if(r.location) meta.push('<span>📍 '+esc(r.location)+'</span>');
    if(phone) meta.push('<span>📞 '+esc(phone)+'</span>');
    var budget=fmtBudget(r.budget); if(budget) meta.push('<span>💰 '+esc(budget)+'</span>');
    if(workerNames.length) meta.push('<span>👷 '+esc(workerNames.join(', '))+'</span>');
    var tags=(isNew?'<span class="kc-tag new">NEW</span>':'')+(timing.cls?'<span class="kc-tag '+timing.cls+'">'+esc(timing.label)+'</span>':'');
    var created=timeAgo(r.createdAt);
    var actions='<div class="kc-actions">'+(canDecide?'<button type="button" data-status-action="accept" data-res-id="'+id+'">Confirm Reservation</button><button type="button" data-status-action="reject" data-res-id="'+id+'">Reject</button>':'')+(canComplete?'<button type="button" data-status-action="complete" data-res-id="'+id+'">Mark done</button>':'')+'<button type="button" data-open-reservation="'+id+'">Manage</button>'+(phone?'<a class="kc-link" href="tel:'+esc(String(phone).replace(/[^\d+]/g,''))+'">Call</a><a class="kc-link" href="https://wa.me/'+esc(waNum(phone))+'" target="_blank" rel="noopener">WhatsApp</a>':'')+'</div>';
    return '<article class="kanban-card'+(isNew?' is-new':'')+'" data-open-reservation="'+id+'"><div class="kc-top"><span class="kc-ref">'+esc(r.bookingRef||'—')+(created?' · '+esc(created):'')+'</span><span class="status-badge '+statusClass(s)+'">'+esc(statusLabel(s))+'</span></div><div class="kc-name">'+esc(r.fullName||'Customer')+'</div>'+(tags?'<div class="kc-tags">'+tags+'</div>':'')+'<div class="kc-meta">'+meta.join('')+'</div>'+(note?'<div class="kc-note">'+esc(String(note).slice(0,110))+'</div>':'')+'<div class="kc-next">'+esc(nextAction(r))+'</div>'+cd+actions+'</article>'; }
  function renderReservations(){
    var board=el('reservationKanban'); if(!board) return;
    var rows=filteredReservations().sort(function(a,b){ return String(a.eventDate||'9999-99-99').localeCompare(String(b.eventDate||'9999-99-99')); });
    var active=state.resFilter||'all';
    var cols=board.querySelectorAll('.kanban-column');
    for(var i=0;i<cols.length;i++){
      var col=cols[i], key=col.getAttribute('data-column-filter')||col.getAttribute('data-status');
      var items=rows.filter(function(r){ return resFilterMatch(r,key); });
      var body=col.querySelector('.kanban-column-body');
      if(body) body.innerHTML=items.length?items.map(kanbanCard).join(''):'<div class="empty-state" style="padding:8px 4px;font-size:12px">None</div>';
      var cnt=col.querySelector('.kanban-col-count'); if(cnt) cnt.textContent=items.length;
      col.style.display=(active==='all'||active===key)?'':'none';
      col.style.opacity=items.length?'1':'0.6';
    }
    renderResFilterCounts();
    renderCountdown();
  }
  function renderRecentActivity(){ var n=el('recentActivity'); if(!n) return; var recent=state.reservations.slice().sort(function(a,b){ var ad=a.updatedAt&&a.updatedAt.toDate?a.updatedAt.toDate():a.updatedAt; var bd=b.updatedAt&&b.updatedAt.toDate?b.updatedAt.toDate():b.updatedAt; return new Date(bd||0)-new Date(ad||0); }).slice(0,8); n.innerHTML=recent.length?recent.map(function(r){ return '<div class="activity-item"><div class="activity-dot"></div><div class="activity-copy"><div class="activity-title">'+esc(r.fullName)+' · '+esc(r.bookingRef)+'</div><div class="activity-meta">'+statusLabel(r.status)+' · '+fmtTs(r.updatedAt||r.createdAt)+'</div></div></div>'; }).join(''):'<div class="empty-state">No recent activity yet.</div>'; }
  function renderUsers(){ var n=el('usersTableBody'); if(!n) return; if(!state.usersLoaded){ n.innerHTML='<tr><td colspan="5" class="empty-state">Open this section or refresh to load users.</td></tr>'; return; } if(!state.users.length){ n.innerHTML='<tr><td colspan="5" class="empty-state">No users found.</td></tr>'; return; } n.innerHTML=state.users.map(function(u){ return '<tr><td>'+esc(u.fullName||'—')+'</td><td>'+esc(u.email||'—')+'</td><td>'+esc(u.phone||'—')+'</td><td><span class="badge-role">'+esc(u.role||'customer')+'</span></td><td class="small-muted">'+esc(u.uid||u._id)+'</td></tr>'; }).join(''); }
  function renderResetRequests(){ var n=el('resetRequestsTableBody'); if(!n) return; var list=(state.resetRequests||[]); if(!list.length){ n.innerHTML='<tr><td colspan="6" class="empty-state">No password reset requests yet.</td></tr>'; return; } n.innerHTML=list.map(function(r){ var contact=r.userHint||r.identifier||''; var phone=/^[0-9+ ]{7,}$/.test(String(r.userHint||r.identifier||''))?String(r.userHint||r.identifier).replace(/[^0-9+]/g,''):''; var status=r.status||'pending'; var actions=status==='pending'?'<div class="inline-actions compact">'+(phone?'<a class="whatsapp-button small" href="https://wa.me/'+esc(waNum(phone))+'" target="_blank" rel="noopener">WhatsApp</a>':'')+'<button class="secondary-button small" data-reset-resolve="'+esc(r._id)+'">Mark resolved</button></div>':'<span class="small-muted">Resolved</span>'; return '<tr><td>'+fmtTs(r.createdAt)+'</td><td>'+esc(r.identifier||'—')+'<div class="small-muted">'+esc(r.identifierType||'')+'</div></td><td>'+esc(r.channel||'—')+'</td><td>'+esc(contact||'—')+'</td><td><span class="status-badge '+(status==='pending'?'status-awaiting':'status-completed')+'">'+esc(status)+'</span></td><td>'+actions+'</td></tr>'; }).join(''); }
  function renderWorkers(){ var n=el('workersTableBody'); if(!n) return; if(!state.workers.length){ n.innerHTML='<tr><td colspan="6" class="empty-state">No workers found. Add a worker below.</td></tr>'; return; } n.innerHTML=state.workers.map(function(w){ var wid=String(w._id); var wr=(state.workerReviews||[]).filter(function(r){return String(r.workerId)===wid && r.status!=='rejected';}); var count=wr.length; var avg=count?wr.reduce(function(a,r){return a+(+r.rating||0);},0)/count:0; return '<tr><td>'+esc(w.name||w.fullName||'—')+'</td><td>'+esc(w.phone||'—')+'</td><td>'+esc(w.specialization||w.role||'—')+'</td><td>'+ (w.active===false?'Inactive':'Active')+'</td><td><span class="small-muted">'+esc(count)+' reviews · ★ '+esc(count?avg.toFixed(1):'—')+'</span></td><td><button class="secondary-button small" data-edit-worker="'+esc(w._id)+'">Edit</button></td></tr>'; }).join(''); }
  function renderServices(){ var n=el('servicesTableBody'); if(!n) return; if(!state.services.length){ n.innerHTML='<tr><td colspan="4" class="empty-state">No services found. Add a service below.</td></tr>'; return; } n.innerHTML=state.services.map(function(s){ return '<tr><td>'+esc(s.name||s.title||'—')+'</td><td>'+esc(s.priceRange||s.price!=null?s.price:'—')+'</td><td>'+ (s.active===false?'Inactive':'Active')+'</td><td><button class="secondary-button small" data-edit-service="'+esc(s._id)+'">Edit</button></td></tr>'; }).join(''); }
  function renderReviews(){ var n=el('reviewsTableBody'); if(!n) return; var all=[].concat((state.reviews||[]).map(function(r){return Object.assign({_reviewSource:'legacy'},r);}), (state.workerReviews||[]).map(function(r){return Object.assign({_reviewSource:'worker'},r);}), (state.companyReviews||[]).map(function(r){return Object.assign({_reviewSource:'company'},r);})); if(!all.length){ n.innerHTML='<tr><td colspan="6" class="empty-state">No reviews found.</td></tr>'; return; } n.innerHTML=all.map(function(r){ var stars='★'.repeat(Math.max(0,Math.min(5,+r.rating||0)))+'☆'.repeat(Math.max(0,5-(+r.rating||0))); var isService=r.type==='service'||!!r.serviceId; var typeLabel=r._reviewSource==='legacy'?'Legacy':(isService?'Service':(r.workerId?'Worker':'Company')); var target=isService?(r.serviceName||'Service'):(r.workerId?(r.workerName||'Worker'):'Company'); var ref=r.bookingRef||r.reservationId||'Not linked to a reservation'; var who=(r.customerName?'Customer: '+r.customerName:''); var modType=r._reviewSource==='worker'?'worker':(r._reviewSource==='company'?'company':'legacy'); return '<tr><td><strong>'+esc(target)+'</strong><div class="small-muted">'+esc(ref)+'</div></td><td>'+stars+'</td><td>'+esc(String(r.reviewText||r.comment||'').slice(0,120))+'</td><td><span class="status-badge '+statusClass(r.status)+'">'+esc(r.status||'pending')+'</span></td><td>'+fmtTs(r.createdAt)+(who?'<div class="small-muted">'+esc(who)+'</div>':'')+'</td><td><div class="inline-actions compact"><span class="small-muted">'+esc(typeLabel)+'</span> <button class="primary-button small" data-review-status="'+esc(r._id)+'" data-status="approved" data-review-type="'+modType+'">Approve</button><button class="danger-button small" data-review-status="'+esc(r._id)+'" data-status="rejected" data-review-type="'+modType+'">Reject</button></div></td></tr>'; }).join(''); }
  function renderLogs(){ var n=el('logsTableBody'); if(!n) return; if(!state.logsLoaded){ n.innerHTML='<tr><td colspan="5" class="empty-state">Open this section or refresh to load logs.</td></tr>'; return; } if(!state.logs.length){ n.innerHTML='<tr><td colspan="5" class="empty-state">No communication logs found.</td></tr>'; return; } n.innerHTML=state.logs.map(function(l){ return '<tr><td>'+fmtTs(l.createdAt||l.timestamp)+'</td><td>'+esc(l.channel||l.type||'—')+'</td><td>'+esc(l.to||l.recipient||'—')+'</td><td>'+esc(l.status||'—')+'</td><td>'+esc(String(l.message||l.note||'').slice(0,140))+'</td></tr>'; }).join(''); }
  function renderGallery(){ var n=el('galleryTableBody'); if(!n) return; if(!state.galleryLoaded){ n.innerHTML='<tr><td colspan="5" class="empty-state">Open this section or refresh to load gallery items.</td></tr>'; return; } if(!state.gallery.length){ n.innerHTML='<tr><td colspan="5" class="empty-state">No gallery items yet. Add one above.</td></tr>'; return; } n.innerHTML=state.gallery.slice().sort(function(a,b){ return String(a.title||'').localeCompare(String(b.title||'')); }).map(function(g){ var url=g.imageUrl||g.url||''; var title=g.title||g.name||'—'; return '<tr><td>'+(url?'<img src="'+esc(url)+'" alt="" style="width:54px;height:40px;object-fit:cover;border-radius:6px;border:1px solid var(--border-light)" loading="lazy">':'—')+'</td><td>'+esc(title)+'</td><td>'+esc(g.category||'—')+'</td><td>'+(g.active===false?'Hidden':'Active')+'</td><td><div class="inline-actions compact"><button class="secondary-button small" data-edit-gallery="'+esc(g._id)+'">Edit</button><button class="danger-button small" data-delete-gallery="'+esc(g._id)+'">Delete</button></div></td></tr>'; }).join(''); }
  function renderSettings(){ var n=el('settingsFormArea'); if(!n) return; var g=state.settings.general||state.settings.site||{}; n.innerHTML='<div class="grid-2"><div><label>Business name</label><input id="setBusinessName" value="'+esc(g.businessName||g.siteName||'Sorella Picnics')+'" /></div><div><label>Primary WhatsApp</label><input id="setWhatsapp" value="'+esc(g.whatsapp||g.primaryPhone||'')+'" /></div><div><label>Support email</label><input id="setEmail" value="'+esc(g.email||'')+'" /></div><div><label>Service area</label><input id="setServiceArea" value="'+esc(g.serviceArea||'Kigali & Nationwide')+'" /></div></div><div style="margin-top:10px"><label>Notice</label><textarea id="setNotice" rows="3">'+esc(g.notice||'')+'</textarea></div><div class="inline-actions top-gap" style="margin-top:12px"><button id="saveSettingsBtn" class="primary-button small" type="button">Save settings</button></div><p class="small-muted" style="margin-top:8px">Stored in Firestore <code>settings/general</code>.</p>'; }
  function renderAll(){ renderStats(); renderReservations(); renderRecentActivity(); renderUsers(); renderResetRequests(); renderWorkers(); renderServices(); renderReviews(); renderLogs(); renderGallery(); renderSettings(); renderCountdown(); if(state.activeSection==='messages') loadConversations(); }

  function syncReservationMirrors(r,patch,historyEntry){ var tasks=[]; var phoneNorm=r.phoneNormalised||normPhone(r.phone); if(r.bookingRef&&phoneNorm&&phoneNorm.length===9){ tasks.push(sha256Hex(String(r.bookingRef).toUpperCase()+'|'+phoneNorm).then(function(tid){ return db().collection('tracking').doc(tid).get().then(function(ts){ if(!ts.exists) return; var tdata=ts.data()||{}; var th=Array.isArray(tdata.statusHistory)?tdata.statusHistory.slice():[]; if(historyEntry) th.push(historyEntry); var tup={status:patch.status||tdata.status,statusHistory:th,updatedAt:FV().serverTimestamp()};
            if(patch.eventDate) tup.eventDate=patch.eventDate;
            if(patch.eventTime!==undefined) tup.eventTime=patch.eventTime;
            if(patch.guests!==undefined) tup.guests=patch.guests;
            if(patch.location) tup.location=patch.location;
            if(patch.service) tup.service=patch.service;
            if(patch.fullName) tup.fullName=patch.fullName;
            if(patch.assignedWorkers!==undefined) tup.assignedWorkers=patch.assignedWorkers;
            return db().collection('tracking').doc(tid).update(tup); }); }).catch(function(e){ console.warn('tracking sync',e); })); }
if(r.uid&&r.bookingRef){ tasks.push(db().collection('users').doc(r.uid).collection('bookings').doc(r.bookingRef).get().then(function(bs){ if(!bs.exists) return; var bd=bs.data()||{}; var bh=Array.isArray(bd.statusHistory)?bd.statusHistory.slice():[]; if(historyEntry) bh.push(historyEntry); var bup={status:patch.status||bd.status,statusHistory:bh,updatedAt:FV().serverTimestamp()};
          if(patch.adminFeedback!==undefined) bup.adminFeedback=patch.adminFeedback;
          if(patch.lastAdminNote!==undefined) bup.lastAdminNote=patch.lastAdminNote;
          if(patch.decisionNote!==undefined) bup.decisionNote=patch.decisionNote;
          if(patch.eventDate) bup.eventDate=patch.eventDate;
          if(patch.eventTime!==undefined) bup.eventTime=patch.eventTime;
          if(patch.acceptedAt) bup.acceptedAt=patch.acceptedAt;
          if(patch.decisionAt) bup.decisionAt=patch.decisionAt;
          if(patch.assignedWorkers!==undefined) bup.assignedWorkers=patch.assignedWorkers;
          return db().collection('users').doc(r.uid).collection('bookings').doc(r.bookingRef).update(bup); }).catch(function(e){ console.warn('booking mirror sync',e); })); }
    return Promise.all(tasks); }
  function logComm(entry){ return db().collection('communicationLogs').add(Object.assign({createdAt:FV().serverTimestamp(),by:(state.profile&&state.profile.email)|| (state.user&&state.user.email)||'admin'},entry)).catch(function(e){ console.warn('comm log',e); }); }
  function updateReservationStatus(status,note,feedback,reservationId){
    var r = reservationId ? state.reservations.filter(function(x){return x._id===reservationId;})[0] : state.selectedReservation;
    if(!r || !r._id){ toast('Reservation not found. Refresh the page and try again.','error',6000); return Promise.resolve(); }
    var actor=(state.profile&&state.profile.email)||(state.user&&state.user.email)||'admin'; var fbText = feedback!=null ? String(feedback).trim() : '';
    var entry={status:status,note:note||fbText||('Status set to '+statusLabel(status)),timestamp:TS().now(),by:actor};
    if(fbText) entry.feedback=fbText;
    var history=Array.isArray(r.statusHistory)?r.statusHistory.slice():[]; history.push(entry);
    var patch={status:status,statusHistory:history,updatedAt:FV().serverTimestamp()};
    if(Array.isArray(r.assignedWorkers)) patch.assignedWorkers=r.assignedWorkers;
    if(fbText){ patch.adminFeedback=fbText; patch.lastAdminNote=fbText; patch.decisionNote=fbText; }
    if(status==='approved'||status==='confirmed'){ patch.acceptedAt=FV().serverTimestamp(); patch.acceptedBy=actor; }
    if(status==='rejected'||status==='cancelled'){ patch.decisionAt=FV().serverTimestamp(); patch.decisionBy=actor; }
    var prevStatus=r.status, prevHistory=r.statusHistory;
    r.status=status; r.statusHistory=history;
    if(state.selectedReservation&&state.selectedReservation._id===r._id) state.selectedReservation=r;
    try{ renderReservations(); renderStats(); if(el('modalStatus')) el('modalStatus').textContent=statusLabel(status); }catch(_){}
    return db().collection('reservations').doc(r._id).update(patch).then(function(){ return syncReservationMirrors(r,patch,entry); }).then(function(){ toast('Reservation '+statusLabel(status).toLowerCase()+'.','success'); if(el('reservationModal')&&!el('reservationModal').classList.contains('hidden')) openReservation(r._id); return logComm({channel:'admin',to:r.whatsapp||r.phone||'',recipientName:r.fullName||'',bookingRef:r.bookingRef||'',status:'recorded',message:note||('Status changed to '+statusLabel(status)),relatedId:r._id}); }).catch(function(e){ console.error('Reservation status update failed',e); r.status=prevStatus; r.statusHistory=prevHistory; try{ renderReservations(); renderStats(); if(el('modalStatus')) el('modalStatus').textContent=statusLabel(prevStatus); }catch(_){} toast('Could not update reservation: '+fbError(e),'error',7000); }); }
  function saveInternalNote(){ var r=state.selectedReservation; if(!r) return; var note=el('modalNote')&&el('modalNote').value.trim(); if(!note){ toast('Add a note first.','error'); return; } updateReservationStatus(r.status||'pending',note).then(function(){ if(el('modalNote')) el('modalNote').value=''; }); }
  function openReservation(id){ var r=state.reservations.filter(function(x){return x._id===id;})[0]; if(!r) return; state.selectedReservationId=id; state.selectedReservation=r; var set=function(i,v){var n=el(i); if(n) n.textContent=v;}; set('modalTitle','Reservation · '+(r.bookingRef||'—')); set('modalCustomer',r.fullName||'—'); var cPhone=r.phone||r.whatsapp||'', cWa=r.whatsapp||r.phone||''; var pn=el('modalPhone'), wn=el('modalWhatsapp'); if(pn) pn.innerHTML=cPhone?('<a href="tel:'+esc(String(cPhone).replace(/[^\d+]/g,''))+'">'+esc(cPhone)+'</a>'):'—'; if(wn) wn.innerHTML=cWa?('<a href="https://wa.me/'+esc(waNum(cWa))+'" target="_blank" rel="noopener">'+esc(cWa)+'</a>'):'—'; var ca=el('modalContactActions'), wb=el('modalWhatsappBtn'), cb=el('modalCallBtn'); if(ca) ca.style.display=cWa?'flex':'none'; if(wb&&cWa) wb.href='https://wa.me/'+waNum(cWa); if(cb){ cb.href='tel:'+String(cPhone).replace(/[^\d+]/g,''); cb.style.display=cPhone?'':'none'; } set('modalEmail',r.email||'—'); set('modalService',r.service||'—'); var photoBox=el('modalServicePhoto'); var servicePhotoUrl=''; var matchedService=(state.services||[]).filter(function(x){return String(x.name||x.title||'').toLowerCase()===String(r.service||'').toLowerCase();})[0]; if(matchedService) servicePhotoUrl=matchedService.imageUrl||matchedService.image||matchedService.photoUrl||matchedService.coverImage||''; if(!servicePhotoUrl){ var serviceKey=String(r.service||'').toLowerCase(); if(/cinema|movie|film/.test(serviceKey)) servicePhotoUrl='/SaveClip.App_683420047_18321655039264913_7969217272899394961_n.jpg'; else if(/birthday|bridal|shower|floral|flower/.test(serviceKey)) servicePhotoUrl='/SaveClip.App_650039724_17938809207174885_1033418786220352694_n.jpg'; else if(/baby|garden/.test(serviceKey)) servicePhotoUrl='/SaveClip.App_660449604_18221257936315039_1273563735380399893_n.jpg'; else if(/proposal|engagement|anniversary|romantic|date/.test(serviceKey)) servicePhotoUrl='/SaveClip.App_681774402_18321655048264913_1100819700525904591_n.jpg'; else if(/dinner|table|corporate|picnic|family/.test(serviceKey)) servicePhotoUrl='/SaveClip.App_684999732_18321655084264913_480222557042428883_n.jpg'; else if(/graduation|kids|custom|event|celebration|wedding/.test(serviceKey)) servicePhotoUrl='/main-hero-image.jpg'; } if(photoBox){ photoBox.innerHTML=servicePhotoUrl?'<img src="'+esc(servicePhotoUrl)+'" alt="'+esc(r.service||'Selected service')+'" style="display:block;width:100%;max-height:260px;object-fit:cover;border-radius:12px;border:1px solid var(--border-light)">':'<div class="small-muted">Service photo not available.</div>'; } set('modalDate',fmtDate(r.eventDate)); set('modalTime',r.eventTime||'Not specified'); set('modalGuests',r.guests!=null?r.guests+' guests':'—'); set('modalLocation',r.location||'—'); set('modalBudget',r.budget||'Not provided'); set('modalRequests',r.requirements||'No special requests'); set('modalStatus',statusLabel(r.status)); var hl=el('statusHistoryList'); if(hl){ var h=Array.isArray(r.statusHistory)?r.statusHistory.slice().reverse():[]; hl.innerHTML=h.length?h.map(function(e){ return '<div class="history-item"><div class="history-status">'+statusLabel(e.status)+'</div><div class="history-note">'+esc(e.note||'Updated')+'</div><div class="history-time">'+fmtTs(e.timestamp)+(e.by?' · '+esc(e.by):'')+'</div></div>'; }).join(''):'<div class="empty-state">No status history yet.</div>'; } renderCountdown(); startCountdownTicker(); renderWorkerAssign(); if(el('reservationModal')) el('reservationModal').classList.remove('hidden'); }
  function renderWorkerAssign(){ var area=el('workerAssignList'); if(!area) return; var assigned=Array.isArray(state.selectedReservation.assignedWorkers)?state.selectedReservation.assignedWorkers:[]; var assignedIds={}; assigned.forEach(function(a){ assignedIds[String(a.workerId||a.id||a.uid||JSON.stringify(a))]=true; }); if(!state.workers.length){ area.innerHTML='<div class="empty-state">No workers found. Add workers on the Workers tab first.</div>'; return; } area.innerHTML=state.workers.map(function(w){ var wid=String(w._id); var checked=assignedIds[wid]?'checked':''; return '<label style="display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--border-light);border-radius:8px;cursor:pointer"><input type="checkbox" value="'+esc(wid)+'" '+checked+' style="width:16px;height:16px"><strong>'+esc(w.name||w.fullName||'—')+'</strong><span class="small-muted">· '+esc(w.specialization||'—')+' · '+(w.active===false?'Inactive':'Active')+'</span></label>'; }).join(''); }
  function saveWorkerAssign(){ var r=state.selectedReservation; if(!r) return; var checked=[].slice.call((el('workerAssignList')||[]).querySelectorAll('input[type=checkbox]:checked')).map(function(c){return c.value;}); var workers=checked.map(function(wid){ var w=(state.workers||[]).filter(function(x){return String(x._id)===wid;})[0]; return {workerId:wid,workerName:w?(w.name||w.fullName||'Worker'):'Worker',specialization:w?(w.specialization||''):''}; }); db().collection('reservations').doc(r._id).update({assignedWorkers:workers,updatedAt:FV().serverTimestamp()}).then(function(){ r.assignedWorkers=workers; state.reservations.forEach(function(x){ if(x._id===r._id) x.assignedWorkers=workers; }); return syncReservationMirrors(r,{assignedWorkers:workers},null); }).then(function(){ toast('Worker assignments saved.','success'); }).catch(function(e){ toast(fbError(e),'error',6000); }); }
  function closeModal(){ if(el('reservationModal')) el('reservationModal').classList.add('hidden'); }
  var templates={receive:'Hello {name}, thank you for your reservation request for {service}. We have received it and will contact you shortly to confirm availability.',details:'Hello {name}, to confirm your {service}, could you please share any additional details (location/timing/special requests)?',availability:'Hello {name}, we can confirm availability for {service} on {date} at {time}. Please reply to confirm.',confirm:'Hello {name}, your {service} for {date} is confirmed. Thank you for choosing SORELLA.',unavailable:'Hello {name}, the requested date for {service} is not available. We can suggest an alternative date if helpful.',followup:'Hello {name}, following up on your {service} request. Please let us know how you would like to proceed.'};
  function applyTemplate(key){ var r=state.selectedReservation; if(!r) return; var msg=(templates[key]||'').replace('{name}',r.fullName||'Customer').replace('{service}',r.service||'your service').replace('{date}',fmtDate(r.eventDate)).replace('{time}',r.eventTime||'your preferred time'); window.open('https://wa.me/'+waNum(r.whatsapp||r.phone)+'?text='+encodeURIComponent(msg),'_blank','noopener'); logComm({channel:'whatsapp',to:r.whatsapp||r.phone||'',recipientName:r.fullName||'',bookingRef:r.bookingRef||'',status:'template-opened',message:msg,relatedId:r._id}).then(function(){ if(state.logsLoaded) loadLogs(); }); }
  function saveWorker(ev){ ev.preventDefault(); var id=el('workerId')&&el('workerId').value.trim(); var data={name:el('workerName').value.trim(),phone:el('workerPhone').value.trim(),specialization:el('workerSpec').value.trim(),active:el('workerActive').value!=='false',updatedAt:FV().serverTimestamp()}; if(!data.name){ toast('Worker name is required.','error'); return; } var p=id?db().collection('workers').doc(id).update(data):(data.createdAt=FV().serverTimestamp(),db().collection('workers').add(data)); p.then(function(){ if(el('workerForm')) el('workerForm').reset(); if(el('workerId')) el('workerId').value=''; toast('Worker saved.','success'); return loadWorkers(); }).catch(function(e){ toast(fbError(e),'error',6000); }); }
  function saveService(ev){ ev.preventDefault(); var id=el('serviceId')&&el('serviceId').value.trim(); var data={name:el('serviceName').value.trim(),description:el('serviceDesc').value.trim(),priceRange:el('servicePrice').value.trim(),active:el('serviceActive').value!=='false',updatedAt:FV().serverTimestamp()}; if(!data.name){ toast('Service name is required.','error'); return; } var p=id?db().collection('services').doc(id).update(data):(data.createdAt=FV().serverTimestamp(),db().collection('services').add(data)); p.then(function(){ if(el('serviceForm')) el('serviceForm').reset(); if(el('serviceId')) el('serviceId').value=''; toast('Service saved.','success'); return loadServices(); }).catch(function(e){ toast(fbError(e),'error',6000); }); }
  function saveGallery(ev){ ev.preventDefault(); var id=el('galleryId')&&el('galleryId').value.trim(); var data={title:el('galleryTitle').value.trim(),category:el('galleryCategory').value.trim(),imageUrl:el('galleryImageUrl').value.trim(),active:el('galleryActive').value!=='false',updatedAt:FV().serverTimestamp()}; if(!data.title){ toast('Gallery title is required.','error'); return; } if(!data.imageUrl){ toast('Image URL is required.','error'); return; } var p=id?db().collection('gallery').doc(id).update(data):(data.createdAt=FV().serverTimestamp(),db().collection('gallery').add(data)); p.then(function(){ if(el('galleryForm')) el('galleryForm').reset(); if(el('galleryId')) el('galleryId').value=''; toast('Gallery item saved.','success'); return loadGallery(); }).catch(function(e){ toast(fbError(e),'error',6000); }); }
  function recomputeWorkerRating(wid){ wid=String(wid||''); if(!wid) return Promise.resolve(); return db().collection('workerReviews').where('workerId','==',wid).get().then(function(snap){ var approved=snap.docs.map(function(d){return d.data();}).filter(function(r){return r.status==='approved';}); var count=approved.length, avg=count?approved.reduce(function(a,r){return a+(+r.rating||0);},0)/count:0; avg=Math.round(avg*10)/10; (state.workers||[]).forEach(function(w){ if(String(w._id)===wid){ w.ratingAvg=avg; w.ratingCount=count; } }); renderWorkers(); return db().collection('workers').doc(wid).update({ratingAvg:avg,ratingCount:count,ratingUpdatedAt:FV().serverTimestamp()}); }).catch(function(e){ console.warn('rating aggregate',e); }); }
  function setReviewStatus(id,status,type){ type=type||'legacy'; var col=(type==='company'||type==='service')?'companyReviews':(type==='worker'?'workerReviews':'reviews'); var list=(type==='company'||type==='service')?state.companyReviews:(type==='worker'?state.workerReviews:state.reviews); var item=(list||[]).filter(function(r){return r._id===id;})[0]; var wid=item&&item.workerId; if(item) item.status=status; db().collection(col).doc(id).update({status:status,moderatedAt:FV().serverTimestamp(),moderatedBy:(state.profile&&state.profile.email)||(state.user&&state.user.email)||'admin'}).then(function(){ toast('Review '+status+'.','success'); renderStats(); renderReviews(); renderWorkers(); if(type==='worker'&&wid) return recomputeWorkerRating(wid); }).catch(function(e){ toast(fbError(e),'error',6000); }); }
  var SAMPLE_WORKERS=[{slug:'alice-uwase',name:'Alice Uwase',phone:'0788000101',specialization:'Floral Styling'},{slug:'eric-mugisha',name:'Eric Mugisha',phone:'0788000102',specialization:'Table Setting & Décor'},{slug:'diane-ingabire',name:'Diane Ingabire',phone:'0788000103',specialization:'Event Coordination'},{slug:'patrick-niyonsaba',name:'Patrick Niyonsaba',phone:'0788000104',specialization:'Sound & Garden Cinema'},{slug:'claudine-uwera',name:'Claudine Uwera',phone:'0788000105',specialization:'Photography'}];
  var SAMPLE_SERVICES=[{slug:'luxury-picnic',name:'Luxury Picnic Setup',priceRange:'From 150,000 RWF',description:'Romantic or group picnic with cushions, low tables, lanterns and fresh florals.',imageUrl:'hero.png'},{slug:'garden-cinema',name:'Garden Cinema Night',priceRange:'From 200,000 RWF',description:'Outdoor movie setup with projector, screen, lounge seating and ambient lighting.',imageUrl:'gallery1.png'},{slug:'floral-decor',name:'Floral & Décor Styling',priceRange:'From 120,000 RWF',description:'Bespoke floral arches, centerpieces and décor for proposals, weddings and showers.',imageUrl:'gallery2.png'},{slug:'table-setting',name:'Bespoke Table Setting',priceRange:'From 180,000 RWF',description:'Elegant candlelit tablescape with premium tableware and curated details.',imageUrl:'main-hero-image.jpg'},{slug:'proposal',name:'Proposal Experience',priceRange:'From 250,000 RWF',description:'A private, styled proposal moment with floral arch, candles and photography support.',imageUrl:'SaveClip.App_681070861_18321655057264913_5078417580691169709_n.jpg'},{slug:'birthday',name:'Birthday Celebration Styling',priceRange:'From 160,000 RWF',description:'Festive themed styling, balloon installations and table décor for birthdays.',imageUrl:'SaveClip.App_684999732_18321655084264913_480222557042428883_n.jpg'}];
  function seedSampleData(kind,btn){
    if(!state.profile){ toast('Sign in as admin first.','error'); return; }
    var items=kind==='workers'?SAMPLE_WORKERS:SAMPLE_SERVICES, col=kind==='workers'?'workers':'services';
    if(!window.confirm('Add '+items.length+' sample '+col+' to Firestore?')) return;
    if(btn) setBusy(btn,true,'Saving...');
    var batch=db().batch();
    items.forEach(function(item){ var data={name:item.name,slug:item.slug,active:true,createdAt:FV().serverTimestamp(),updatedAt:FV().serverTimestamp()}; if(kind==='workers'){ data.phone=item.phone; data.specialization=item.specialization; } else { data.priceRange=item.priceRange; data.description=item.description; data.imageUrl=item.imageUrl; } batch.set(db().collection(col).doc('sample-'+item.slug),data,{merge:true}); });
    batch.commit().then(function(){ toast(items.length+' sample '+col+' saved.','success'); return kind==='workers'?loadWorkers():loadServices(); }).catch(function(e){ toast(fbError(e),'error',6000); }).finally(function(){ if(btn) setBusy(btn,false); });
  }
  function saveSettings(){ var data={businessName:el('setBusinessName')&&el('setBusinessName').value.trim()||'',whatsapp:el('setWhatsapp')&&el('setWhatsapp').value.trim()||'',email:el('setEmail')&&el('setEmail').value.trim()||'',serviceArea:el('setServiceArea')&&el('setServiceArea').value.trim()||'',notice:el('setNotice')&&el('setNotice').value.trim()||'',updatedAt:FV().serverTimestamp(),updatedBy:(state.profile&&state.profile.email)||(state.user&&state.user.email)||'admin'}; db().collection('settings').doc('general').set(data,{merge:true}).then(function(){ state.settings.general=Object.assign({_id:'general'},(state.settings.general||{}),data); toast('Settings saved.','success'); renderSettings(); }).catch(function(e){ toast(fbError(e),'error',6000); }); }
  function switchSection(name){ state.activeSection=name||'dashboard'; var secs=document.querySelectorAll('.admin-section'); for(var i=0;i<secs.length;i++) secs[i].classList.toggle('active', secs[i].getAttribute('data-section')===state.activeSection); var links=document.querySelectorAll('.sidebar-nav a[data-section], .admin-nav-links a[data-section]'); for(var j=0;j<links.length;j++) links[j].classList.toggle('active', links[j].getAttribute('data-section')===state.activeSection); var pt=el('pageTitleText'); if(pt) pt.textContent=({dashboard:'Dashboard Overview',reservations:'Reservations',messages:'Free Chat',customers:'Customers',workers:'Workers',services:'Services',reviews:'Reviews',gallery:'Gallery',logs:'Communication Logs',settings:'Settings'})[state.activeSection]||'Dashboard'; if(state.activeSection==='messages'){ loadConversations(); } if(state.activeSection==='customers' && !state.usersLoaded){ loadUsers(); } if(state.activeSection==='logs' && !state.logsLoaded){ loadLogs(); } if(state.activeSection==='gallery' && !state.galleryLoaded){ loadGallery(); } }

  function updateUserMeta(){ var label=(state.profile&&(state.profile.fullName||state.profile.email))||(state.user&&state.user.email)||'Admin'; var initial=String(label).charAt(0).toUpperCase(); ['sidebarUserName','headerUserLabel'].forEach(function(id){var n=el(id); if(n) n.textContent=String(label).split('@')[0];}); ['sidebarUserInitial','headerUserInitial'].forEach(function(id){var n=el(id); if(n) n.textContent=initial;});   var r=el('sidebarUserRole'); if(r) r.textContent=state.role||'role';
  document.querySelectorAll('.admin-meta-name').forEach(function(n){ n.textContent=String(label).split('@')[0]; });
  document.querySelectorAll('.admin-meta-role').forEach(function(n){ n.textContent=state.role||'role'; });
  document.querySelectorAll('.admin-meta-avatar').forEach(function(n){ n.textContent=initial; });
}
  function toggleAdminSidebar(open){ var sb=el('adminSidebar'), ov=el('adminSidebarOverlay'); if(!sb) return; var on = open==null ? !sb.classList.contains('open') : !!open; sb.classList.toggle('open', on); if(ov){ ov.classList.toggle('open', on); ov.setAttribute('aria-hidden', on?'false':'true'); } var closeBtn=el('adminSidebarClose'); if(closeBtn) closeBtn.style.display = on ? 'inline-flex' : ''; }
  function attachEvents(){ if(el('loginForm')) el('loginForm').addEventListener('submit', handleLogin);   if(el('signOutBtn')) el('signOutBtn').addEventListener('click', signOut);
  if(el('adminMenubarSignOut')) el('adminMenubarSignOut').addEventListener('click', signOut);
  if(el('adminMobileSignOut')) el('adminMobileSignOut').addEventListener('click', signOut);
  var adminNavLinks=el('adminNavLinks');
  function closeAdminMobileNav(){ if(adminNavLinks) adminNavLinks.classList.remove('active'); }
  if(el('adminMobileToggle')) el('adminMobileToggle').addEventListener('click', function(e){ e.stopPropagation(); if(adminNavLinks) adminNavLinks.classList.toggle('active'); });
  if(el('adminNavCloseBtn')) el('adminNavCloseBtn').addEventListener('click', closeAdminMobileNav);
  document.addEventListener('click', function(e){ if(adminNavLinks&&adminNavLinks.classList.contains('active')&&!adminNavLinks.contains(e.target)&&!(el('adminMobileToggle')&&el('adminMobileToggle').contains(e.target))){ closeAdminMobileNav(); } }); if(el('reservationSearch')) el('reservationSearch').addEventListener('input', renderReservations); if(el('reservationDateFilter')) el('reservationDateFilter').addEventListener('change', renderReservations); if(el('refreshDataBtn')) el('refreshDataBtn').addEventListener('click', function(){ loadAll().then(function(){ toast('Data refreshed.','success'); }); }); if(el('workerForm')) el('workerForm').addEventListener('submit', saveWorker); if(el('serviceForm')) el('serviceForm').addEventListener('submit', saveService); if(el('galleryForm')) el('galleryForm').addEventListener('submit', saveGallery); if(el('adminMenuBtn')) el('adminMenuBtn').addEventListener('click', function(){ toggleAdminSidebar(); }); if(el('adminSidebarClose')) el('adminSidebarClose').addEventListener('click', function(){ toggleAdminSidebar(false); }); if(el('adminSidebarOverlay')) el('adminSidebarOverlay').addEventListener('click', function(){ toggleAdminSidebar(false); });
    document.body.addEventListener('click', function(e){
      var seed=e.target.closest('[data-seed]');
      if(seed){ seedSampleData(seed.getAttribute('data-seed'), seed); return; }
      var rrs=e.target.closest('[data-reset-resolve]');
      if(rrs){ var rrId=rrs.getAttribute('data-reset-resolve'); rrs.disabled=true; db().collection('passwordResetRequests').doc(rrId).update({status:'resolved',resolvedAt:FV().serverTimestamp(),resolvedBy:(state.profile&&state.profile.email)||(state.user&&state.user.email)||'admin'}).then(function(){ toast('Reset request marked resolved.','success'); }).catch(function(e){ toast(fbError(e),'error',6000); rrs.disabled=false; }); return; }
      var back=e.target.closest('#adminMsgBack');
      if(back){if(state.msgUnsub){try{state.msgUnsub();}catch(_){}state.msgUnsub=null;}state.selectedConversationId=null;state.selectedConversation=null;var sh=document.querySelector('.admin-msg-shell');if(sh)sh.classList.remove('chat-open');renderConversations();renderAdminMsgHeader();var th=el('adminMsgThread');if(th){th.innerHTML='<div class="empty-state">Choose a customer from the left to open Free Chat.</div>';th._messageCache=[];th._conversationId=null;}var fm=el('adminMsgForm');if(fm)fm.style.display='none';return;}
      var oc=e.target.closest('[data-open-customer],[data-open-conversation]');
      if(oc){openConversation(oc.getAttribute('data-open-customer')||oc.getAttribute('data-open-conversation'));return;}
      var sec=e.target.closest('.sidebar-nav a[data-section], .admin-nav-links a[data-section]');
      if(sec){ e.preventDefault(); switchSection(sec.getAttribute('data-section')); if(sec.closest('.sidebar-nav')&&window.innerWidth<=900) toggleAdminSidebar(false); if(sec.closest('.admin-nav-links')&&window.innerWidth<=900){ var an=el('adminNavLinks'); if(an) an.classList.remove('active'); } return; }
      var chip=e.target.closest('[data-res-filter]');
      if(chip){ state.resFilter=chip.getAttribute('data-res-filter')||'all'; document.querySelectorAll('[data-res-filter]').forEach(function(b){ b.classList.toggle('active', b===chip); }); renderReservations(); return; }
      var action=e.target.closest('[data-status-action]');
      if(action){
        var pickId=action.getAttribute('data-res-id');
        if(pickId){ var picked=state.reservations.filter(function(x){return x._id===pickId;})[0]; if(picked){ state.selectedReservationId=pickId; state.selectedReservation=picked; } }
        var map={confirm:'confirmed',accept:'confirmed',request_info:'awaiting_response',reschedule:'alternative_proposed',cancel:'rejected',complete:'completed',reject:'rejected',under_review:'under_review',price_discussion:'price_discussion'};
        var st=map[action.getAttribute('data-status-action')];
        if(st){
          var defaultFb = st==='approved' ? 'Your reservation has been approved. We will share final details privately.' : st==='rejected' ? 'Your reservation could not be approved for the selected details. Please check messages for options.' : st==='cancelled' ? 'This reservation was cancelled by administration.' : '';
          action.disabled=true;
          updateReservationStatus(st, null, defaultFb, pickId).then(function(){ if(st==='approved'||st==='confirmed') startCountdownTicker(); }).finally(function(){ action.disabled=false; });
        }
        return;
      }
      var open=e.target.closest('[data-open-reservation]');
      if(open){ if(e.target.closest('a')) return; openReservation(open.getAttribute('data-open-reservation')); return; }
      if(e.target.matches('[data-close-modal="true"]')||e.target.closest('[data-close-modal="true"]')){ closeModal(); return; }
      var tpl=e.target.closest('[data-template]');
      if(tpl){ applyTemplate(tpl.getAttribute('data-template')); return; }
var rs=e.target.closest('[data-review-status]');
      if(rs){ setReviewStatus(rs.getAttribute('data-review-status'), rs.getAttribute('data-status'), rs.getAttribute('data-review-type')||'legacy'); return; }
      var ew=e.target.closest('[data-edit-worker]');
      if(ew){ var w=state.workers.filter(function(x){return x._id===ew.getAttribute('data-edit-worker');})[0]; if(w){ el('workerId').value=w._id; el('workerName').value=w.name||w.fullName||''; el('workerPhone').value=w.phone||''; el('workerSpec').value=w.specialization||''; el('workerActive').value=w.active===false?'false':'true'; toast('Editing worker — update and save.'); switchSection('workers'); } return; }
      var es=e.target.closest('[data-edit-service]');
      if(es){ var s=state.services.filter(function(x){return x._id===es.getAttribute('data-edit-service');})[0]; if(s){ el('serviceId').value=s._id; el('serviceName').value=s.name||s.title||''; el('serviceDesc').value=s.description||''; el('servicePrice').value=s.priceRange||(s.price!=null?s.price:''); el('serviceActive').value=s.active===false?'false':'true'; toast('Editing service — update and save.'); switchSection('services'); } return; }
      var eg=e.target.closest('[data-edit-gallery]');
      if(eg){ var g=state.gallery.filter(function(x){return x._id===eg.getAttribute('data-edit-gallery');})[0]; if(g){ el('galleryId').value=g._id; el('galleryTitle').value=g.title||g.name||''; el('galleryCategory').value=g.category||''; el('galleryImageUrl').value=g.imageUrl||g.url||''; el('galleryActive').value=g.active===false?'false':'true'; toast('Editing gallery item — update and save.'); switchSection('gallery'); } return; }
      var dg=e.target.closest('[data-delete-gallery]');
      if(dg){ var dgId=dg.getAttribute('data-delete-gallery'); var dgItem=state.gallery.filter(function(x){return x._id===dgId;})[0]; if(!window.confirm('Delete gallery item "'+((dgItem&&(dgItem.title||dgItem.name))||dgId)+'"? The image file in Storage is NOT deleted — only the gallery record is removed.')) return; dg.disabled=true; db().collection('gallery').doc(dgId).delete().then(function(){ state.gallery=state.gallery.filter(function(x){return x._id!==dgId;}); renderGallery(); toast('Gallery item deleted.','success'); }).catch(function(err){ toast(fbError(err),'error',6000); dg.disabled=false; }); return; }
if(e.target.id==='saveSettingsBtn'){ saveSettings(); return; }
      if(e.target.id==='saveNoteBtn'){ saveInternalNote(); return; }
      if(e.target.id==='saveWorkerAssignBtn'){ saveWorkerAssign(); return; }
      if(e.target.id==='adminMsgStatusBtn'){ saveAdminConversationStatus(); return; }
    });
 }
  auth().onAuthStateChanged(function(user){ if(!user){ stopReservationsListener(); stopAuxListeners(); if(state.msgUnsub){try{state.msgUnsub();}catch(_){}state.msgUnsub=null;} if(state.convUnsub){try{state.convUnsub();}catch(_){}state.convUnsub=null;} if(state.chatUsersUnsub){try{state.chatUsersUnsub();}catch(_){}state.chatUsersUnsub=null;} state.user=null; state.profile=null; state.role=null; setView(false); return; } loadProfile(user.uid).then(function(profile){ if(!profile||['admin','super_admin'].indexOf(profile.role)===-1){ toast('Access denied: admin/super_admin role required in users/{uid}.','error',6000); return auth().signOut().then(function(){ setView(false); setLoginError('Access denied. Firestore users/'+user.uid+' must have role "admin" or "super_admin".'); }); } state.user=user; state.profile=profile; state.role=profile.role; updateUserMeta(); setView(true); switchSection('dashboard'); startCountdownTicker(); return loadAll(); }).catch(function(e){ console.error(e); setLoginError(fbError(e)); setView(false); }); });

  // ---- Messaging (conversations/messages) ----
  function convLastAt(c){ var v=c.lastMessageAt; return v&&v.toDate?v.toDate():(v&&v.seconds?new Date(v.seconds*1000):new Date(v||0)); }
  function filteredConversations(){ return state.chatCustomers||[]; }
  function customerPresenceDate(v){ return v&&v.toDate?v.toDate():(v&&v.seconds?new Date(v.seconds*1000):(v?new Date(v):null)); }
  function customerIsOnline(u){ var d=customerPresenceDate(u&&u.lastActiveAt); return !!(d&&!isNaN(d.getTime())&&Date.now()-d.getTime()<120000); }
  function renderConversations(){
    var n=el('adminConvList'); if(!n) return;
    var rows=filteredConversations().slice().map(function(u){var c=(state.conversations||[]).filter(function(x){return x._id===u._id;})[0]||null;return {user:u,conversation:c};});
    rows.sort(function(a,b){var at=a.conversation?convLastAt(a.conversation).getTime():0,bt=b.conversation?convLastAt(b.conversation).getTime():0;return bt-at||String(a.user.fullName||a.user.email||'').localeCompare(String(b.user.fullName||b.user.email||''));});
    var totalUnread=rows.reduce(function(a,x){return a+(+(x.conversation&&x.conversation.unreadByAdmin)||0);},0);
    document.querySelectorAll('.admin-msg-badge').forEach(function(b){b.style.display=totalUnread>0?'inline-flex':'none';b.textContent=totalUnread>99?'99+':String(totalUnread);});
    if(!rows.length){n.innerHTML='<div class="empty-state">No registered customers found.</div>';return;}
    n.innerHTML=rows.map(function(row){
      var u=row.user,c=row.conversation,unread=+(c&&c.unreadByAdmin)||0,active=c&&c._id===state.selectedConversationId?' active':'',online=customerIsOnline(u);
      var name=u.fullName||u.username||u.email||'Customer',preview=c?(c.lastMessage||'Open conversation'):'Start a conversation';
      var stamp=c?fmtTs(c.lastMessageAt||c.updatedAt):'';
      return '<button type="button" class="admin-conv'+active+'" data-open-customer="'+esc(u._id)+'"><div class="admin-conv-top"><strong class="'+(unread?'admin-chat-unread':'')+'">'+esc(name)+'</strong>'+(unread?'<span class="admin-unread">NEW '+unread+'</span>':'')+'</div><div class="admin-conv-sub '+(unread?'admin-chat-unread':'')+'">'+esc(preview)+'</div><div class="admin-presence"><span class="admin-presence-dot '+(online?'online':'')+'"></span>'+ (online?'Active now':'Offline')+(stamp?' · '+esc(stamp):'')+'</div></button>';
    }).join('');
  }
  function loadConversations(){
    if(!state.profile) return;
    if(!state.presenceRefreshTimer)state.presenceRefreshTimer=setInterval(renderConversations,30000);
    if(!state.chatUsersUnsub){
      state.chatUsersUnsub=db().collection('users').where('role','==','customer').limit(300).onSnapshot(function(snap){
        state.chatCustomers=snap.docs.map(function(d){return Object.assign({_id:d.id},d.data());});
        renderConversations();
      },function(e){console.warn('chat customers',e);var n=el('adminConvList');if(n)n.innerHTML='<div class="empty-state">Could not load customers. '+esc(fbError(e))+'</div>';});
    }
    if(state.convUnsub){try{state.convUnsub();}catch(_){}state.convUnsub=null;}
    state.convUnsub=db().collection('conversations').orderBy('lastMessageAt','desc').limit(300).onSnapshot(function(snap){
      state.conversations=snap.docs.map(function(d){return Object.assign({_id:d.id},d.data());});
      renderConversations();
      if(state.selectedConversationId){var c=state.conversations.filter(function(x){return x._id===state.selectedConversationId;})[0];if(c){state.selectedConversation=c;renderAdminMsgHeader();}}
    },function(e){console.warn('conversations',e);var n=el('adminConvList');if(n)n.innerHTML='<div class="empty-state">Could not load conversations. '+esc(fbError(e))+'</div>';});
  }
  function renderAdminMsgHeader(){
    var h=el('adminMsgHeader'),c=state.selectedConversation;
    if(!h)return;
    if(!c){h.innerHTML='<div class="empty-state" style="margin:0">Select a customer to open Free Chat.</div>';return;}
    var u=(state.chatCustomers||[]).filter(function(x){return x._id===c._id;})[0]||{};
    var online=customerIsOnline(u);
    h.innerHTML='<div class="admin-msg-head-inner"><button type="button" class="secondary-button small admin-msg-back" id="adminMsgBack"><span aria-hidden="true">←</span> Back</button><div style="min-width:0;flex:1"><h3>'+esc(c.customerName||u.fullName||u.username||'Customer')+'</h3><div class="meta"><span class="admin-presence-dot '+(online?'online':'')+'"></span> '+(online?'Active now':'Offline')+' · '+esc(c.customerEmail||u.email||'')+'</div></div><div class="inline-actions"><button type="button" class="secondary-button small" id="adminMsgStatusBtn">Apply status</button></div></div>';
    var sel=el('adminMsgStatus');if(sel)sel.value=c.status||'open';
  }
  async function markCustomerMessagesRead(conversationId){
    try{
      var snap=await db().collection('conversations').doc(conversationId).collection('messages').where('senderRole','==','customer').get();
      var batch=db().batch(), n=0;
      snap.docs.forEach(function(d){ var m=d.data()||{}; if(m.readByAdmin) return; batch.update(d.ref,{readByAdmin:true,readAt:FV().serverTimestamp()}); n++; });
      if(n){ batch.update(db().collection('conversations').doc(conversationId),{unreadByAdmin:0,updatedAt:FV().serverTimestamp()}); await batch.commit(); }
    }catch(e){ console.warn('mark admin read',e); }
  }
  async function openConversation(id){
    var c=(state.conversations||[]).filter(function(x){return x._id===id;})[0]||null;
    var u=(state.chatCustomers||[]).filter(function(x){return x._id===id;})[0]||{};
    var ref=db().collection('conversations').doc(id);
    if(!c){
      try{
        var existing=await ref.get();
        if(existing.exists)c=Object.assign({_id:existing.id},existing.data()||{});
        else{
          var data={customerId:id,customerName:u.fullName||u.username||u.email||'Customer',customerEmail:(u.email||'').toLowerCase(),reservationId:'',bookingRef:'',lastMessage:'',lastMessageAt:FV().serverTimestamp(),unreadByAdmin:0,unreadByCustomer:0,status:'open',createdAt:FV().serverTimestamp(),updatedAt:FV().serverTimestamp()};
          await ref.set(data);c=Object.assign({_id:id},data);
        }
      }catch(e){toast(fbError(e),'error',6000);return;}
      var ix=(state.conversations||[]).findIndex(function(x){return x._id===id;});if(ix>=0)state.conversations[ix]=c;else state.conversations.push(c);
    }
    state.selectedConversationId=id;state.selectedConversation=c;
    var shell=document.querySelector('.admin-msg-shell');if(shell)shell.classList.add('chat-open');
    renderConversations();renderAdminMsgHeader();
    var form=el('adminMsgForm');if(form)form.style.display='';
    if(state.msgUnsub){try{state.msgUnsub();}catch(_){}state.msgUnsub=null;}
    state.msgUnsub=ref.collection('messages').orderBy('createdAt','asc').limit(300).onSnapshot(function(snap){
      var thread=el('adminMsgThread');if(!thread)return;
      var msgs=snap.docs.map(function(d){return Object.assign({id:d.id},d.data());});thread._messageCache=msgs;thread._conversationId=id;
      if(!msgs.length){thread.innerHTML='<div class="empty-state">No messages yet. Send the first message to this customer.</div>';return;}
      thread.innerHTML=msgs.map(function(m){
        var mine=m.senderRole==='admin',status=mine?(m.readByCustomer||m.readAt?'Read':'Sent'):'';
        var att=m.attachmentUrl?'<div class="msg-attach"><a href="'+esc(m.attachmentUrl)+'" target="_blank" rel="noopener"><img src="'+esc(m.attachmentUrl)+'" alt="Attachment" loading="lazy"></a></div>':'';
        var reply=m.replyToText?'<div class="msg-reply-quote"><strong>'+esc(m.replyToName||'Message')+'</strong><div>'+esc(m.replyToText)+'</div></div>':'';
        var liked=Array.isArray(m.likedBy)&&m.likedBy.indexOf(state.user.uid)!==-1;
        var actions='<div class="msg-actions"><button class="secondary-button small" type="button" data-admin-reply="'+esc(m.id)+'">Reply</button><button class="secondary-button small" type="button" data-admin-like="'+esc(m.id)+'">'+(liked?'♥':'♡')+' '+(Array.isArray(m.likedBy)?m.likedBy.length:0)+'</button>'+(mine?'<button class="secondary-button small" type="button" data-admin-edit="'+esc(m.id)+'">Edit</button><button class="danger-button small" type="button" data-admin-delete="'+esc(m.id)+'">Delete</button>':'')+'</div>';
        return '<div class="msg-row '+(mine?'mine':'theirs')+'"><span class="msg-avatar sm">'+(mine?'U':esc(String(c.customerName||u.fullName||'C').charAt(0).toUpperCase()))+'</span><div class="msg-bubble"><div class="msg-meta"><strong>'+esc(mine?'Sorella Admin':(c.customerName||u.fullName||'Customer'))+'</strong></div>'+reply+(m.message?'<div class="msg-text">'+esc(m.message).replace(/\n/g,'<br>')+'</div>':'')+att+'<div class="msg-time">'+fmtTs(m.createdAt)+' '+(m.edited?'· edited':'')+' '+(status?'<span class="msg-status">· '+esc(status)+'</span>':'')+'</div>'+actions+'</div></div>';
      }).join('');
      thread.scrollTop=thread.scrollHeight;markCustomerMessagesRead(id);
    },function(e){console.warn('admin messages',e);var thread=el('adminMsgThread');if(thread)thread.innerHTML='<div class="empty-state">Could not load messages. '+esc(fbError(e))+'</div>';});
  }
  function saveAdminConversationStatus(){
    var c=state.selectedConversation; if(!c) return;
    var status=el('adminMsgStatus')&&el('adminMsgStatus').value;
    if(!status){ toast('Choose a status.','error'); return; }
    db().collection('conversations').doc(c._id).update({status:status,updatedAt:FV().serverTimestamp()}).then(function(){ toast('Conversation marked '+status+'.','success'); }).catch(function(e){ toast(fbError(e),'error',6000); });
  }
  function bindAdminMessaging(){
    var form=el('adminMsgForm'), file=el('adminMsgFile'), search=el('adminMsgSearch'), thread=el('adminMsgThread');
    if(thread&&!thread._actionsBound){thread._actionsBound=true;thread.addEventListener('click',async function(ev){var btn=ev.target.closest('[data-admin-reply],[data-admin-like],[data-admin-edit],[data-admin-delete]');if(!btn)return;var id=thread._conversationId;if(!id)return;var mid=btn.getAttribute('data-admin-reply')||btn.getAttribute('data-admin-like')||btn.getAttribute('data-admin-edit')||btn.getAttribute('data-admin-delete');var m=(thread._messageCache||[]).filter(function(x){return x.id===mid;})[0];if(!m)return;var col=db().collection('conversations').doc(id).collection('messages');if(btn.hasAttribute('data-admin-reply')){state.adminReplyTarget=m;var p=el('adminMsgReplyPreview');if(p){p.style.display='flex';p.innerHTML='<span><strong>Replying to '+esc(m.senderName||'message')+'</strong><br>'+esc(m.message||'Photo attachment')+'</span><button type="button" class="secondary-button small" id="adminMsgCancelReply">Cancel</button>';var x=el('adminMsgCancelReply');if(x)x.onclick=function(){state.adminReplyTarget=null;p.style.display='none';p.innerHTML='';};}if(el('adminMsgInput'))el('adminMsgInput').focus();return;}if(btn.hasAttribute('data-admin-like')){var likes=Array.isArray(m.likedBy)?m.likedBy.slice():[];var p=likes.indexOf(state.user.uid);if(p>=0)likes.splice(p,1);else likes.push(state.user.uid);try{await col.doc(mid).update({likedBy:likes});}catch(e){toast(fbError(e),'error');}return;}if(m.senderRole!=='admin'||m.senderId!==state.user.uid)return;if(btn.hasAttribute('data-admin-edit')){var value=prompt('Edit your message:',m.message||'');if(value===null)return;value=value.trim();if(!value||value.length>4000){toast('Message must contain 1–4000 characters.','error');return;}try{await col.doc(mid).update({message:value,edited:true,editedAt:FV().serverTimestamp()});}catch(e){toast(fbError(e),'error');}return;}if(btn.hasAttribute('data-admin-delete')){if(!confirm('Delete this message?'))return;try{await col.doc(mid).delete();}catch(e){toast(fbError(e),'error');}}});}
    if(search && !search._bound){ search._bound=true; search.addEventListener('input', renderConversations); }
    if(file && !file._bound){ file._bound=true; file.addEventListener('change', function(){ var f=file.files&&file.files[0], p=el('adminMsgAttachPreview'); if(!f||!p){ if(p)p.style.display='none'; return; } p.style.display='flex'; p.innerHTML='<span>'+esc(f.name)+'</span><button type="button" class="secondary-button small" id="adminMsgClearAttach">Remove</button>'; var cb=el('adminMsgClearAttach'); if(cb) cb.onclick=function(){ file.value=''; p.style.display='none'; p.innerHTML=''; }; }); }
    if(form && !form._bound){ form._bound=true; form.addEventListener('submit', async function(e){
      e.preventDefault(); var c=state.selectedConversation; if(!c){ toast('Select a conversation first.','error'); return; }
      var input=el('adminMsgInput'), btn=el('adminMsgSendBtn'); var text=(input&&input.value||'').trim(); var fileObj=file&&file.files&&file.files[0];
      if(!text && !fileObj){ toast('Write a reply or attach an image.','error'); return; }
      if(btn){ btn.disabled=true; btn.textContent='Sending...'; }
      try{
        var attachmentUrl='';
        if(fileObj){
          if(fileObj.size > 8*1024*1024) throw new Error('Image is too large (max 8 MB).');
          if(!/^image\//.test(fileObj.type||'')) throw new Error('Only image attachments are allowed.');
          var st = window.storage || (typeof firebase!=='undefined' && firebase.storage ? firebase.storage() : null);
          if(st){
            try{
              if(!window.SORELLAMedia) throw new Error('Media helper did not load.');
              var prepared=await window.SORELLAMedia.prepare(fileObj, window.SORELLAMedia.PRESETS.attachment);
              var up=await window.SORELLAMedia.uploadPrepared('messageAttachments/admin/'+c._id, prepared, {kind:'admin-attachment', conversationId:c._id});
              attachmentUrl=up.url;
              fileObj=Object.assign({}, {name:prepared.originalName, type:prepared.contentType});
            }catch(upErr){ console.warn(upErr); var url=window.prompt('Photo upload failed (Storage may not be enabled). Paste image URL, or Cancel to send text only:'); if(url && /^https?:\/\//i.test(url.trim())) attachmentUrl=url.trim(); else if(!text) throw new Error('No attachment added.'); }
          } else { var url=window.prompt('Firebase Storage is not configured. Paste image URL, or Cancel to send text only:'); if(url && /^https?:\/\//i.test(url.trim())) attachmentUrl=url.trim(); else if(!text) throw new Error('No attachment added.'); }
        }
        var senderName=(state.profile&&state.profile.fullName)||(state.user&&state.user.email)||'Sorella Admin'; var replyTarget=state.adminReplyTarget||null;
        await db().collection('conversations').doc(c._id).collection('messages').add({conversationId:c._id,senderId:state.user.uid,senderRole:'admin',senderName:senderName,message:text,attachmentUrl:attachmentUrl||'',attachmentName:fileObj?fileObj.name:(attachmentUrl?'image-link':''),attachmentType:fileObj?(fileObj.type||'image'):(attachmentUrl?'image/url':''),replyToId:replyTarget?replyTarget.id:'',replyToName:replyTarget?(replyTarget.senderName||'Message'):'',replyToText:replyTarget?String(replyTarget.message||'Photo attachment').slice(0,500):'',createdAt:FV().serverTimestamp(),readAt:null,readByAdmin:true,readByCustomer:false}); state.adminReplyTarget=null; var rp=el('adminMsgReplyPreview');if(rp){rp.style.display='none';rp.innerHTML='';}
        await db().collection('conversations').doc(c._id).set({lastMessage:text||(attachmentUrl?'[Photo attachment]':'[Attachment]'),lastMessageAt:FV().serverTimestamp(),unreadByCustomer:FV().increment(1),updatedAt:FV().serverTimestamp(),status: (el('adminMsgStatus')&&el('adminMsgStatus').value)||c.status||'open'},{merge:true});
        if(input) input.value=''; if(file) file.value=''; var p=el('adminMsgAttachPreview'); if(p){p.style.display='none';p.innerHTML='';}
        toast('Reply sent.','success');
      }catch(err){ console.warn(err); toast(fbError(err),'error',6000); }
      finally{ if(btn){ btn.disabled=false; btn.textContent='Send'; } }
    }); }
  }

  bindAdminMessaging();
  attachEvents();
})();
