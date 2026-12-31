(function(){ var y=document.getElementById('dashYear'); if(y) y.textContent=new Date().getFullYear(); })();
  (function(){
    'use strict';
    var db=function(){return window.db;}, auth=function(){return window.auth;}, FV=function(){return firebase.firestore.FieldValue;};
    function fmtTs(v){ if(!v) return ''; try{ var d=v&&v.toDate?v.toDate():(v&&v.seconds?new Date(v.seconds*1000):new Date(v)); if(isNaN(d)) return ''; return d.toLocaleString([], {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});}catch(_){ return ''; } }
    function bookingCountdownText(b){ if(!b || ['approved','confirmed'].indexOf(b.status||'')===-1) return ''; var t=String(b.eventTime||'09:00').slice(0,5); var d=b.eventDate?new Date(String(b.eventDate).slice(0,10)+'T'+t+':00'):null; if(!d||isNaN(d)) return 'Approved — event date/time pending'; var ms=d.getTime()-Date.now(); if(ms<=0) return 'Event time reached'; var s=Math.floor(ms/1000), days=Math.floor(s/86400), hrs=Math.floor((s%86400)/3600), mins=Math.floor((s%3600)/60), secs=s%60; return 'Time remaining: '+days+'d '+hrs+'h '+mins+'m '+secs+'s'; }
    function renderBookingCountdowns(){ var nodes=document.querySelectorAll('[data-booking-countdown]'); for(var i=0;i<nodes.length;i++){ var id=nodes[i].getAttribute('data-booking-countdown'); var b=(state.bookings||[]).filter(function(x){ return String(x.reservationId||x.id)===id || String(x.id)===id; })[0]; var txt=bookingCountdownText(b); nodes[i].textContent=txt; nodes[i].style.display=txt?'block':'none'; } }
    function startBookingCountdownTicker(){ clearInterval(state.countdownTimer); renderBookingCountdowns(); state.countdownTimer=setInterval(renderBookingCountdowns,1000); }
    var state={user:null,profile:null,services:[],gallery:[],announcements:[],reviews:[],bookings:[],active:'home',carouselTimer:null,countdownTimer:null,conversation:null,messages:[],msgUnsub:null,replyTarget:null};
    function el(id){return document.getElementById(id);} function esc(s){var d=document.createElement('div');d.textContent=s==null?'':String(s);return d.innerHTML;}
    function notice(id,msg,type){var n=el(id);if(!n)return;n.textContent=msg||'';n.className='notice show '+(type==='ok'?'ok':'err');}
    function clearNotices(){el('authNotice').className='notice';el('authOk').className='notice';}
    function fbError(err){var c=err&&err.code||''; if(c.indexOf('auth/invalid-credential')===0||c==='auth/wrong-password'||c==='auth/user-not-found') return 'Email or password is incorrect.'; if(c==='auth/email-already-in-use') return 'An account with that email already exists.'; if(c==='auth/invalid-email') return 'Please enter a valid email address.'; if(c==='auth/missing-email') return 'Enter your email (or username that resolves to an email) first.'; if(c==='auth/user-disabled') return 'This account has been disabled.'; if(c==='auth/too-many-requests') return 'Too many attempts. Please wait a few minutes and try again.'; if(c==='auth/unauthorized-continue-uri'||c==='auth/invalid-continue-uri'||c==='auth/missing-continue-uri') return 'Password reset link settings are not configured correctly in Firebase. Contact support.'; if(c==='auth/configuration-not-found'||c==='auth/operation-not-allowed') return 'Email/Password or password reset is not enabled in Firebase Authentication (Console > Authentication > Sign-in method / Templates).'; if(c==='permission-denied') return 'Permission denied by Firestore rules.'; return (err&&err.message)||'Something went wrong.';}
    function setAuthTab(login){ var lf=el('loginForm'), rf=el('registerForm'); if(lf) lf.style.display=login?'':'none'; if(rf) rf.style.display=login?'none':''; var tl=el('tabLogin'), tr=el('tabRegister'); if(tl) tl.setAttribute('aria-selected',login?'true':'false'); if(tr) tr.setAttribute('aria-selected',login?'false':'true'); clearNotices(); }
    function normUsername(v){ return String(v||'').trim().toLowerCase().replace(/[^a-z0-9._-]/g,''); }
    async function resolveLoginEmail(input){ var v=String(input||'').trim(); if(!v) throw new Error('Enter username or email.'); if(v.indexOf('@')!==-1) return v; var id=normUsername(v); if(id.length<3) throw new Error('Enter a valid username or email.'); var snap=await db().collection('usernames').doc(id).get(); if(!snap.exists) throw new Error('Username not found. Try your email address.'); var data=snap.data()||{}; if(!data.email) throw new Error('Username record is incomplete. Please sign in with your email.'); return data.email; }
    function normPhone(p){ return String(p||'').replace(/\D/g,'').slice(-9); }
    async function sha256Hex(text){ var bytes=new TextEncoder().encode(text); var digest=await crypto.subtle.digest('SHA-256',bytes); return Array.from(new Uint8Array(digest)).map(function(b){return b.toString(16).padStart(2,'0');}).join(''); }
    function generateBookingRef(){ var chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; var part=''; var bytes=new Uint8Array(4); (crypto.getRandomValues?crypto.getRandomValues(bytes):bytes).forEach(function(b){part+=chars[b%chars.length];}); var d=new Date(), y=d.getFullYear(), m=String(d.getMonth()+1).padStart(2,'0'), day=String(d.getDate()).padStart(2,'0'); return 'UTK-'+y+m+day+'-'+part; }
    function openResModal(serviceName){ if(!state.user){ showPanel('profile'); return; } var m=el('reservationModal'); if(!m) return; var sel=el('rmService'); if(sel){
      var val=String(serviceName||'').trim();
      if(val){
        var found=false; for(var i=0;i<sel.options.length;i++){ if(String(sel.options[i].value||sel.options[i].text).toLowerCase()===val.toLowerCase()){ sel.selectedIndex=i; found=true; break; } }
        if(!found){ var opt=document.createElement('option'); opt.value=val; opt.textContent=val; opt.setAttribute('data-dynamic','1'); sel.appendChild(opt); sel.value=val; }
      } else { sel.selectedIndex=0; }
    } notice('resModalNotice','',''); m.classList.add('open'); m.setAttribute('aria-hidden','false'); try{ (el('rmDate')||el('rmLocation')).focus(); }catch(_){} }
    function closeResModal(){ var m=el('reservationModal'); if(m){ m.classList.remove('open'); m.setAttribute('aria-hidden','true'); } }
    // Support direct signup links from reservation gate
    try { var qp=new URLSearchParams(location.search); if((qp.get('mode')||'').toLowerCase()==='signup'){ setAuthTab(false); } if(qp.get('openReserve')==='1' || location.hash==='#reserve'){ window.__openReserveAfterBoot=true; window.__openReserveService=qp.get('service')||''; } } catch(_) {}
    function bindAuthUi(){
      var tl=el('tabLogin'), tr=el('tabRegister'), lf=el('loginForm'), rf=el('registerForm'), fb=el('forgotBtn');
      if(tl) tl.addEventListener('click', function(ev){ ev.preventDefault(); setAuthTab(true); });
      if(tr) tr.addEventListener('click', function(ev){ ev.preventDefault(); setAuthTab(false); });
      function maskEmail(v){ return String(v||'').replace(/(^.).*(@.*$)/,'$1***$2'); }
      function showResetHelp(show){ var b=el('resetHelpBox'); if(b) b.style.display=show?'block':'none'; var n=el('resetHelpNotice'); if(n){n.className='notice'; n.textContent='';} }
      async function submitResetRequest(){
        var raw=(el('loginEmail')&&el('loginEmail').value||'').trim();
        var channel=(el('resetChannel')&&el('resetChannel').value)||'email';
        var contact=(el('resetContact')&&el('resetContact').value||'').trim();
        if(!raw){ notice('resetHelpNotice','Enter your username/email above first.','err'); return; }
        if(channel==='whatsapp' && !contact){ notice('resetHelpNotice','Enter the WhatsApp number to receive a verification follow-up.','err'); return; }
        var btn=el('resetRequestBtn'), old=btn?btn.textContent:''; if(btn){btn.disabled=true;btn.textContent='Sending...';}
        try{
          if(channel==='email'){
            var email=raw.indexOf('@')!==-1 ? raw : await resolveLoginEmail(raw);
            email=String(email||'').trim().toLowerCase();
            await auth().sendPasswordResetEmail(email);
            notice('resetHelpNotice','Password reset email requested for '+maskEmail(email)+'. Check inbox/spam/junk.','ok');
          }
          await db().collection('passwordResetRequests').add({
            identifier: raw.toLowerCase(),
            identifierType: raw.indexOf('@')!==-1 ? 'email' : /^[0-9+ ]{7,}$/.test(raw) ? 'phone' : 'username',
            channel: channel,
            maskedContact: channel==='whatsapp' ? contact.replace(/(d{2,3})d+(?=d{2})/,'$1****') : (raw.indexOf('@')!==-1 ? maskEmail(raw) : ''),
            userHint: channel==='whatsapp' ? contact : '',
            message: channel==='whatsapp' ? 'Customer requested WhatsApp verification/reset follow-up.' : 'Customer requested email reset verification follow-up.',
            status: 'pending',
            source: 'account-login',
            createdAt: FV().serverTimestamp()
          });
          if(channel==='whatsapp') notice('resetHelpNotice','WhatsApp verification request submitted. The SORELLA team will follow up after confirming your account. For automated WhatsApp codes, a configured backend provider is required.','ok');
        }catch(err){ console.warn('reset request',err); notice('resetHelpNotice', err&&err.code?fbError(err):(err&&err.message?err.message:fbError(err)), 'err'); }
        finally{ if(btn){btn.disabled=false;btn.textContent=old||'Send request';} }
      }
      if(fb && !fb._bound){ fb._bound=true; fb.addEventListener('click', async function(ev){
        ev.preventDefault();
        var raw=(el('loginEmail')&&el('loginEmail').value||'').trim();
        if(!raw){ notice('authNotice','Enter your email (or username) first, then click Forgot password.','err'); return; }
        var old=fb.textContent; fb.disabled=true; fb.textContent='Sending...';
        try{
          var email=raw.indexOf('@')!==-1 ? raw : await resolveLoginEmail(raw);
          email=String(email||'').trim().toLowerCase();
          await auth().sendPasswordResetEmail(email);
          notice('authOk','Password reset email requested for '+maskEmail(email)+'. If that account exists, check inbox/spam/junk in 1–5 minutes.','ok');
          showResetHelp(true);
          try{ await db().collection('passwordResetRequests').add({identifier:raw.toLowerCase(),identifierType:raw.indexOf('@')!==-1?'email':'username',channel:'email',maskedContact:maskEmail(email),status:'pending',source:'account-login-auto',createdAt:FV().serverTimestamp()}); }catch(_){}
        }
        catch(err){ console.warn('password reset', err); notice('authNotice', err&&err.code?fbError(err):(err&&err.message?err.message:fbError(err)), 'err'); showResetHelp(true); }
        finally{ fb.disabled=false; fb.textContent=old; }
      }); }
      var rrb=el('resetRequestBtn'); if(rrb && !rrb._bound){ rrb._bound=true; rrb.addEventListener('click', function(e){ e.preventDefault(); submitResetRequest(); }); }
      var rhc=el('resetHelpClose'); if(rhc && !rhc._bound){ rhc._bound=true; rhc.addEventListener('click', function(e){ e.preventDefault(); showResetHelp(false); }); }
      if(lf && !lf._bound){ lf._bound=true; lf.addEventListener('submit', async function(e){
        e.preventDefault(); clearNotices();
        var btn=e.submitter||this.querySelector('button[type="submit"]'); if(btn){btn.disabled=true; btn.textContent='Signing in...';}
        try{
          var raw=(el('loginEmail')&&el('loginEmail').value||'').trim();
          var email=raw.indexOf('@')!==-1 ? raw : await resolveLoginEmail(raw);
          await auth().signInWithEmailAndPassword(email, (el('loginPassword')&&el('loginPassword').value)||'');
        }catch(err){ notice('authNotice', err&&err.code?fbError(err):(err&&err.message?err.message:fbError(err)), 'err'); }
        finally{ if(btn){btn.disabled=false; btn.textContent='Sign in';} }
      }); }
      if(rf && !rf._bound){ rf._bound=true; rf.addEventListener('submit', async function(e){
        e.preventDefault(); clearNotices();
        var btn=e.submitter||this.querySelector('button[type="submit"]'); if(btn){btn.disabled=true; btn.textContent='Creating account...';}
        var fullName=(el('regName')&&el('regName').value||'').trim(), username=normUsername(el('regUsername')&&el('regUsername').value), phone=(el('regPhone')&&el('regPhone').value||'').trim(), email=(el('regEmail')&&el('regEmail').value||'').trim().toLowerCase(), password=(el('regPassword')&&el('regPassword').value)||'';
        if(!fullName||!phone||!email||!password){ notice('authNotice','Please fill in all required fields.','err'); if(btn){btn.disabled=false; btn.textContent='Create account';} return; }
        if(username.length<3){ notice('authNotice','Username must be at least 3 characters (letters, numbers, . _ -).','err'); if(btn){btn.disabled=false; btn.textContent='Create account';} return; }
        try{
          var unameRef=db().collection('usernames').doc(username), existing=await unameRef.get();
          if(existing.exists){ notice('authNotice','That username is already taken. Please choose another.','err'); return; }
          var cred=await auth().createUserWithEmailAndPassword(email, password);
          try{ await cred.user.updateProfile({displayName:fullName}); }catch(_){}
          await ensureProfile(cred.user,{fullName:fullName,phone:phone,email:email}); try{ await db().collection('users').doc(cred.user.uid).set({username:username,usernameChangedAt:firebase.firestore.FieldValue.serverTimestamp(),updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true}); }catch(_){}
          try{ await unameRef.set({uid:cred.user.uid,email:email,createdAt:FV().serverTimestamp()}); }catch(_){ }
          notice('authOk','Account created. Welcome to SORELLA!','ok');
        }catch(err){ notice('authNotice', fbError(err), 'err'); }
        finally{ if(btn){btn.disabled=false; btn.textContent='Create account';} }
      }); }
    }
    bindAuthUi();
    function showPanel(name){state.active=name||'home';document.body.classList.toggle('messages-active',state.active==='messages');document.querySelectorAll('.panel').forEach(function(p){p.classList.toggle('active',p.id==='panel-'+state.active);});document.querySelectorAll('[data-panel]').forEach(function(a){a.classList.toggle('active',a.getAttribute('data-panel')===state.active);}); if(location.hash!=='#'+state.active) try{history.replaceState(null,'','#'+state.active);}catch(_){} if(state.active==='messages') loadMessages(); }
    document.body.addEventListener('click',function(e){var back=e.target.closest('[data-messages-back]');if(back){showPanel('home');return;}var a=e.target.closest('[data-panel]'); if(a){e.preventDefault(); showPanel(a.getAttribute('data-panel'));}});

    async function ensureProfile(user, extra){var ref=db().collection('users').doc(user.uid), snap=await ref.get(); var base={role:'customer',fullName:(extra&&extra.fullName)||user.displayName||'',phone:(extra&&extra.phone)||'',email:(user.email||'').toLowerCase(),updatedAt:FV().serverTimestamp()}; if(extra&&extra.username) base.username=extra.username; if(!snap.exists){base.createdAt=FV().serverTimestamp(); await ref.set(base,{merge:true}); snap=await ref.get();} return Object.assign({uid:user.uid},snap.data()||{});}    

    async function loadPublicContent(){
      try { var ss=await db().collection('services').where('active','!=',false).limit(18).get(); state.services=ss.docs.map(function(d){return Object.assign({id:d.id},d.data());}); } catch(e){ state.services=[]; }
      try { var gs=await db().collection('gallery').where('active','!=',false).limit(120).get(); state.gallery=gs.docs.map(function(d){return Object.assign({id:d.id},d.data());}); } catch(e){ state.gallery=[]; }
      try { var pub=await db().collection('settings').doc('public').get(); var pd=pub.exists?pub.data():{}; state.announcements=Array.isArray(pd.announcements)?pd.announcements.filter(function(a){return a&&a.active!==false;}):[]; } catch(e){ state.announcements=[]; }
      try { var rs=await db().collection('companyReviews').where('status','==','approved').limit(8).get(); state.reviews=rs.docs.map(function(d){return Object.assign({id:d.id},d.data());}); } catch(e){ state.reviews=[]; }
      state.systemGallery=[
        {imageUrl:'chatgpt.png',title:'Signature Experience',category:'System gallery'},
        {imageUrl:'hero.png',title:'Event Styling',category:'System gallery'},
        {imageUrl:'main-hero-image.jpg',title:'Featured Setup',category:'System gallery'},
        {imageUrl:'gallery1.png',title:'SORELLA Gallery',category:'System gallery'},
        {imageUrl:'gallery2.png',title:'SORELLA Gallery',category:'System gallery'},
        {imageUrl:'SaveClip.App_650039724_17938809207174885_1033418786220352694_n.jpg',title:'Event Moment',category:'System gallery'},
        {imageUrl:'SaveClip.App_652678572_17964969255049674_4365298592662604547_n.jpg',title:'Event Moment',category:'System gallery'},
        {imageUrl:'SaveClip.App_655573242_18081283250373992_5678729420767959907_n.jpg',title:'Event Moment',category:'System gallery'},
        {imageUrl:'SaveClip.App_660449604_18221257936315039_1273563735380399893_n.jpg',title:'Event Moment',category:'System gallery'},
        {imageUrl:'SaveClip.App_681070861_18321655057264913_5078417580691169709_n.jpg',title:'Event Moment',category:'System gallery'},
        {imageUrl:'SaveClip.App_681774402_18321655048264913_1100819700525904591_n.jpg',title:'Event Moment',category:'System gallery'},
        {imageUrl:'SaveClip.App_683420047_18321655039264913_7969217272899394961_n.jpg',title:'Event Moment',category:'System gallery'},
        {imageUrl:'SaveClip.App_684999732_18321655084264913_480222557042428883_n.jpg',title:'Event Moment',category:'System gallery'}
      ];
      var seen={}, merged=[];
      [].concat(state.gallery||[], state.systemGallery).forEach(function(g){ var url=g&& (g.imageUrl||g.image||g.img||g.url); if(!url||seen[url]) return; seen[url]=1; merged.push(g); });
      state.gallery=merged;
    }
    function renderCarousel(){ var c=el('heroCarousel'); var imgs=(state.gallery.length?state.gallery:[{imageUrl:'chatgpt.png',title:'Luxury picnic experiences',description:'Bespoke setups crafted with care.'},{imageUrl:'hero.png',title:'Beautiful event styling',description:'Request your reservation and discuss details privately.'}]).slice(0,5);
      c.innerHTML=imgs.map(function(it,i){return '<div class="hero-slide'+(i===0?' active':'')+'"><img src="'+esc(it.imageUrl||it.image||it.img||'chatgpt.png')+'" alt="'+esc(it.title||'SORELLA')+'"><div class="hero-copy"><span class="eyebrow">SORELLA Events</span><h2>Welcome, '+esc((state.profile&&state.profile.fullName)||'Guest')+'</h2><p>'+esc(it.description||'Discover services, browse our gallery, and request your next experience. Pricing is confirmed privately with our team.')+'</p><a class="dash-cta" href="#" data-open-reservation-modal><i class="fa-solid fa-calendar-plus"></i> Request Reservation</a></div></div>';}).join('')+'<div class="hero-dots">'+imgs.map(function(_,i){return '<button aria-label="Slide '+(i+1)+'" class="'+(i===0?'active':'')+'" data-slide="'+i+'"></button>';}).join('')+'</div>';
      var idx=0; clearInterval(state.carouselTimer); clearInterval(state.countdownTimer); state.carouselTimer=setInterval(function(){idx=(idx+1)%imgs.length; setSlide(idx);},4500);
      c.onclick=function(e){var b=e.target.closest('[data-slide]'); if(b){idx=+b.getAttribute('data-slide'); setSlide(idx);}};
      function setSlide(i){c.querySelectorAll('.hero-slide').forEach(function(s,j){s.classList.toggle('active',j===i);}); c.querySelectorAll('.hero-dots button').forEach(function(b,j){b.classList.toggle('active',j===i);});}
    }
    function serviceCard(s){return '<article class="service-card"><img loading="lazy" src="'+esc(s.imageUrl||s.image||'hero.png')+'" alt="'+esc(s.name||s.title||'Service')+'"><div class="body"><h3 style="margin:0 0 6px;font-family:\"Cormorant Garamond\",serif;color:var(--dash-forest)">'+esc(s.name||s.title||'Service')+'</h3><p class="muted" style="margin:0 0 12px">'+esc(s.description||'')+'</p><a class="btn primary" href="#" data-open-reservation-modal data-res-service="'+esc(s.name||s.title||'')+'">Request Reservation</a></div></article>';}
    function galleryDesc(g){
      var s=String((g&& (g.serviceName||g.title||g.category))||'').toLowerCase();
      if(s.indexOf('picnic')>-1) return 'Ideal for romantic dates, birthdays, proposals, and relaxed outdoor celebrations. Tap to reserve a private picnic setup.';
      if(s.indexOf('table')>-1) return 'Perfect for dinners, anniversaries, and elegant gatherings. Tap to reserve a bespoke table setting.';
      if(s.indexOf('floral')>-1||s.indexOf('flower')>-1) return 'Beautiful for proposals, weddings, showers, and décor styling. Tap to reserve floral styling for your event.';
      if(s.indexOf('cinema')>-1||s.indexOf('movie')>-1) return 'Great for date nights, birthdays, and cozy group experiences. Tap to reserve a garden cinema night.';
      if(s.indexOf('proposal')>-1) return 'A memorable setup for proposals and special “yes” moments. Tap to reserve and customize your proposal experience.';
      if(s.indexOf('birthday')>-1) return 'A festive setup for birthdays and milestones. Tap to reserve and personalize your celebration.';
      return 'Use this style as inspiration for your event. Tap Reserve to open the reservation form with this service preselected.';
    }
    function galleryCard(g){ var svc=esc(g.serviceName||g.title||'Custom Event'); var title=esc(g.title||'SORELLA Gallery'); var desc=esc(g.description||galleryDesc(g)); var cat=esc(g.category||'Inspiration'); return '<article class="gallery-card-d"><img loading="lazy" src="'+esc(g.imageUrl||g.image||g.img||'')+'" alt="'+title+'" onclick="window.open(this.src,\'_blank\')"><div class="body"><strong>'+title+'</strong><div class="muted" style="font-size:.9rem">'+cat+'</div><div class="muted" style="margin-top:6px;line-height:1.45">'+desc+'</div><div style="margin-top:10px"><a class="btn primary" href="#" data-open-reservation-modal data-res-service="'+svc+'">Reserve this style</a></div></div></article>';}
    function renderServicesList(){
      var q=(el('dashServiceSearch')&&el('dashServiceSearch').value||'').toLowerCase().trim();
      var rows=(state.services||[]).filter(function(s){ if(!q) return true; var hay=[s.name,s.title,s.description,s.category,s.type].filter(Boolean).join(' ').toLowerCase(); return hay.indexOf(q)!==-1; });
      var st=el('dashServiceSearchStatus'); if(st) st.textContent=q?('Showing '+rows.length+' service'+(rows.length===1?'':'s')+' for "'+q+'"'):'';
      el('servicesList').innerHTML=(rows.map(serviceCard).join(''))||'<p class="muted">'+(q?'No services match your search.':'No active services published yet.')+'</p>';
    }
    function renderContent(){ renderCarousel(); el('homeServices').innerHTML=(state.services.slice(0,4).map(serviceCard).join(''))||'<p class="muted">No active services published yet.</p>'; renderServicesList(); el('homeGallery').innerHTML=(state.gallery.slice(0,6).map(galleryCard).join(''))||'<p class="muted">Gallery photos will appear here when published by admin.</p>'; el('galleryList').innerHTML='<p class="muted" style="margin:0 0 12px">Showing all published and system gallery images.</p><div class="grid gallery-grid">'+(state.gallery.map(galleryCard).join(''))+'</div>' || '<p class="muted">No gallery photos available yet.</p>';
      el('homeAnnouncements').innerHTML=(state.announcements.length?state.announcements.map(function(a){return '<div class="list-item"><strong>'+esc(a.title||'Announcement')+'</strong><div class="muted">'+esc(a.body||a.message||'')+'</div></div>';}).join(''):'<p class="muted">No announcements or offers right now.</p>');
      el('homeTestimonials').innerHTML=(state.reviews.length?state.reviews.map(function(r){return '<div class="list-item"><strong>'+esc(r.customerName||'Customer')+'</strong> <span class="badge b-approved">★ '+esc(r.rating||5)+'</span><div class="muted">'+esc(r.reviewText||r.comment||'')+'</div></div>';}).join(''):'<p class="muted">Approved company reviews will appear here.</p>');
      var ds=el('dashServiceSearch'); if(ds && !ds._bound){ ds._bound=true; ds.addEventListener('input', renderServicesList); }
    }

    async function loadBookings(){ try { var snap=await db().collection('users').doc(state.user.uid).collection('bookings').orderBy('createdAt','desc').limit(50).get(); state.bookings=snap.docs.map(function(d){return Object.assign({id:d.id,reservationId:d.data().reservationId||d.id},d.data());}); } catch(e){ state.bookings=[]; }
      var canCancel=function(s){ return ['pending','under_review','price_discussion','awaiting_response','alternative_proposed','approved','confirmed'].indexOf(s)!==-1; };
      el('reservationsList').innerHTML=state.bookings.length?state.bookings.map(function(b){var s=b.status||'pending'; var label=({pending:'Pending',under_review:'Under Review',price_discussion:'Price Discussion',approved:'Approved',confirmed:'Confirmed',rejected:'Rejected',completed:'Completed',cancelled:'Cancelled',awaiting_response:'Action Required',alternative_proposed:'Alternative Proposed'})[s]||s; var cancelBtn=canCancel(s)?'<button class="btn" type="button" data-cancel-booking="'+esc(b.reservationId||b.id)+'" data-cancel-ref="'+esc(b.bookingRef||b.id)+'">Cancel Request</button>':''; var fb=b.adminFeedback||b.lastAdminNote||b.decisionNote||''; var fbHtml=fb?'<div class="notice '+(s==='rejected'||s==='cancelled'?'err':'ok')+' show" style="margin-top:10px"><strong>Admin feedback:</strong> '+esc(fb)+'</div>':''; var hist=Array.isArray(b.statusHistory)?b.statusHistory.slice(-3).reverse():[]; var histHtml=hist.length?'<details style="margin-top:10px"><summary class="muted" style="cursor:pointer">Status updates</summary><div style="margin-top:8px">'+hist.map(function(h){ return '<div class="list-item" style="margin:6px 0;padding:10px"><strong>'+esc(({pending:'Pending',under_review:'Under Review',price_discussion:'Price Discussion',approved:'Approved',confirmed:'Confirmed',rejected:'Rejected',completed:'Completed',cancelled:'Cancelled',awaiting_response:'Action Required',alternative_proposed:'Alternative Proposed'})[h.status]||h.status||'Update')+'</strong><div class="muted" style="font-size:.88rem">'+esc(h.note||h.feedback||'')+'</div></div>'; }).join('')+'</div></details>':''; var cdId=esc(b.reservationId||b.id); return '<article class="card" style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><strong>'+esc(b.bookingRef||b.id)+'</strong><span class="badge b-'+esc(s)+'">'+esc(label)+'</span></div><div class="muted" style="margin-top:8px">'+esc(b.service||'—')+' · '+esc(b.eventDate||'—')+' '+(b.eventTime?('· '+esc(b.eventTime)):'')+' · '+esc(b.location||'—')+'</div><div data-booking-countdown="'+cdId+'" class="notice ok show" style="display:none;margin-top:10px;font-weight:600"></div>'+fbHtml+histHtml+'<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><a class="btn primary" href="#" data-open-reservation-modal data-res-service="'+esc(b.service||'')+'"><i class="fa-solid fa-calendar-plus"></i> New Reservation</a>'+cancelBtn+'</div></article>';}).join(''):'<div class="card"><p class="muted">No reservations yet.</p><a class="btn primary" href="#" data-open-reservation-modal><i class="fa-solid fa-calendar-plus"></i> Create Reservation</a></div>';
      startBookingCountdownTicker();
    }
    function renderProfile(){
      var p=state.profile||{}; var email=p.email|| (state.user&&state.user.email) ||'';
      var last=p.usernameChangedAt&&p.usernameChangedAt.toDate ? p.usernameChangedAt.toDate() : (p.usernameChangedAt&&p.usernameChangedAt.seconds ? new Date(p.usernameChangedAt.seconds*1000) : null);
      var next=null, canU=true;
      if(last){ next=new Date(last.getTime()+14*24*60*60*1000); canU=Date.now()>=next.getTime(); }
      var unameHelp=!p.username ? 'Set a username (can be changed later, once every 14 days).' : (canU ? 'You can change your username now. After changing, you must wait 14 days.' : ('Username can be changed after '+next.toLocaleDateString()+'.'));
      el('profileArea').innerHTML='<div id="profileNotice" class="notice"></div><div class="grid grid-2"><div><form id="profileForm"><div class="field"><label for="pfName">Full name</label><input id="pfName" value="'+esc(p.fullName||'')+'" required></div><div class="field"><label for="pfPhone">Phone</label><input id="pfPhone" value="'+esc(p.phone||'')+'" required placeholder="078..."></div><div class="field"><label for="pfEmail">Email (login)</label><input id="pfEmail" value="'+esc(email)+'" disabled></div><div class="field"><label for="pfUsername">Username</label><input id="pfUsername" value="'+esc(p.username||'')+'" minlength="3" maxlength="30" pattern="[A-Za-z0-9._-]{3,30}" '+(canU?'':'disabled')+' placeholder="username"><div class="muted" style="font-size:.82rem;margin-top:4px">'+esc(unameHelp)+'</div></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" id="saveProfileBtn" type="submit">Save profile</button><button class="btn" id="resetPwBtn" type="button">Send password reset</button></div></form></div><div><div class="card" style="box-shadow:none;border-style:dashed"><h3>Account</h3><p class="muted" style="margin:0 0 8px"><strong>Role:</strong> '+esc(p.role||'customer')+'</p><p class="muted" style="margin:0 0 8px">You can update name, phone, and username. Username changes are limited to once every 14 days for account safety. Email/password are managed through secure sign-in.</p><p class="muted" style="margin:0">Reservation requests use your saved phone number.</p></div></div></div>';
      var form=el('profileForm');
      if(form) form.onsubmit=async function(e){
        e.preventDefault(); if(!state.user) return;
        var btn=el('saveProfileBtn'); if(btn){btn.disabled=true; btn.textContent='Saving...';}
        try{
          var fullName=(el('pfName').value||'').trim(), phone=(el('pfPhone').value||'').trim(), username=normUsername(el('pfUsername')&&el('pfUsername').value);
          if(fullName.length<2){ notice('profileNotice','Please enter your full name.','err'); return; }
          if(normPhone(phone).length<9){ notice('profileNotice','Please enter a valid phone number.','err'); return; }
          var patch={fullName:fullName,phone:phone,updatedAt:FV().serverTimestamp()};
          var oldU=normUsername(p.username||'');
          if(canU && username && username!==oldU){
            if(username.length<3){ notice('profileNotice','Username must be at least 3 characters.','err'); return; }
            var uref=db().collection('usernames').doc(username), usnap=await uref.get();
            if(usnap.exists && (usnap.data()||{}).uid!==state.user.uid){ notice('profileNotice','That username is already taken.','err'); return; }
            if(oldU && oldU!==username){ try{ await db().collection('usernames').doc(oldU).delete(); }catch(_){} }
            await uref.set({uid:state.user.uid,email:(state.user.email||'').toLowerCase(),createdAt:FV().serverTimestamp()});
            patch.username=username; patch.usernameChangedAt=FV().serverTimestamp();
          } else if(!canU && username && username!==oldU){
            notice('profileNotice', unameHelp, 'err'); return;
          }
          await db().collection('users').doc(state.user.uid).set(patch,{merge:true});
          try{ await state.user.updateProfile({displayName:fullName}); }catch(_){}
          state.profile=await ensureProfile(state.user,{});
          renderProfile();
          notice('profileNotice','Profile updated.','ok');
          el('welcomeTitle').textContent='Welcome, '+(fullName.split(' ')[0]||'Customer');
        }catch(err){ notice('profileNotice', fbError(err), 'err'); }
        finally{ if(btn){btn.disabled=false; btn.textContent='Save profile';} }
      };
      var btn=el('resetPwBtn'); if(btn) btn.onclick=async function(){ try{ var em=(state.user&&state.user.email)||email; await auth().sendPasswordResetEmail(String(em||'').trim().toLowerCase()); notice('profileNotice','Password reset email requested. Check inbox/spam/junk. If not received, verify Firebase Auth email templates/authorized domains in Console.','ok'); }catch(e){ console.warn(e); notice('profileNotice',fbError(e),'err'); } };
    }
    function convRef(uid){ return db().collection('conversations').doc(uid||state.user.uid); }
    function msgCol(uid){ return convRef(uid).collection('messages').orderBy('createdAt','asc').limit(200); }
    async function ensureConversation(){
      if(!state.user) return null;
      var ref=convRef(), snap=await ref.get();
      if(!snap.exists){
        await ref.set({customerId:state.user.uid,customerName:(state.profile&&state.profile.fullName)||state.user.displayName||'Customer',customerEmail:(state.user.email||'').toLowerCase(),reservationId:(state.bookings[0]&& (state.bookings[0].reservationId||state.bookings[0].id))||'',bookingRef:(state.bookings[0]&&state.bookings[0].bookingRef)||'',lastMessage:'',lastMessageAt:FV().serverTimestamp(),unreadByAdmin:0,unreadByCustomer:0,status:'open',createdAt:FV().serverTimestamp(),updatedAt:FV().serverTimestamp()});
        snap=await ref.get();
      }
      state.conversation=Object.assign({id:snap.id},snap.data()||{});
      return state.conversation;
    }
    function msgStatus(m){
      if(m.senderRole!=='customer') return '';
      if(m.readByAdmin || m.readAt) return 'Read';
      return 'Sent';
    }
    async function markAdminMessagesRead(){
      if(!state.user) return;
      try{
        var snap=await convRef().collection('messages').where('senderRole','==','admin').get();
        var batch=db().batch(), n=0;
        snap.docs.forEach(function(d){ var m=d.data()||{}; if(m.readByCustomer) return; batch.update(d.ref,{readByCustomer:true,readAt:FV().serverTimestamp()}); n++; });
        if(n) batch.update(convRef(),{unreadByCustomer:0,updatedAt:FV().serverTimestamp()});
        if(n) await batch.commit();
      }catch(e){ console.warn('mark read',e); }
    }
    function renderMessages(){
      var area=el('messagesArea'); if(!area) return;
      var c=state.conversation||{};
      area.innerHTML='<div class="msg-shell"><div class="msg-sidebar"><div class="msg-side-head"><strong>Conversations</strong><span class="badge b-pending" id="msgUnreadBadge" style="display:none">0 new</span></div><div class="msg-search"><input id="msgSearch" placeholder="Search messages..." /></div><div class="msg-conv-list" id="msgConvList"><button class="msg-conv active" type="button"><span class="msg-avatar">U</span><span class="msg-conv-body"><strong>SORELLA Administration</strong><span class="muted" id="msgConvPreview">'+esc(c.lastMessage||'Start a conversation about your reservation')+'</span></span><span class="msg-conv-meta"><span id="msgConvTime">'+fmtTs(c.lastMessageAt)+'</span><span class="msg-dot" id="msgConvDot" style="display:none"></span></span></button></div><div class="muted" style="padding:10px 12px;font-size:.82rem">Linked reservation: '+esc(c.bookingRef|| (state.bookings[0]&&state.bookings[0].bookingRef) || '—')+'</div></div><div class="msg-main"><div class="msg-head"><div style="display:flex;gap:10px;align-items:center"><span class="msg-avatar lg">U</span><div><strong>SORELLA Administration</strong><div class="muted" style="font-size:.84rem">Private reservation & event support</div></div></div><button class="btn" type="button" id="msgRefreshBtn">Refresh</button></div><div class="msg-thread" id="msgThread"><p class="muted">Loading conversation...</p></div><div id="msgAttachPreview" class="msg-attach-preview" style="display:none"></div><div id="msgReplyPreview" class="msg-attach-preview" style="display:none"></div><form id="msgForm" class="msg-compose"><label class="btn" style="cursor:pointer" title="Attach event reference picture"><i class="fa-solid fa-paperclip"></i><input id="msgFile" type="file" accept="image/*" style="display:none"></label><input id="msgInput" placeholder="Write a message to administration..." maxlength="4000" autocomplete="off" /><button class="btn primary" id="msgSendBtn" type="submit"><i class="fa-solid fa-paper-plane"></i> Send</button></form><div id="msgAttachUrlRow" style="display:none;padding:0 12px 10px;background:#fff"><input id="msgAttachUrl" placeholder="Optional: paste image URL if upload is unavailable" style="width:100%;padding:10px 12px;border:1px solid rgba(30,58,47,.14);border-radius:10px;font:inherit" /></div><div style="padding:0 12px 10px;background:#fff"><button type="button" class="btn" id="msgAttachUrlToggle" style="font-size:.82rem;padding:6px 10px">Use image URL instead</button></div><div id="msgNotice" class="notice" style="margin:0 12px 10px"></div></div></div>';
      bindMessageUi();
      renderThread();
    }
    function renderThread(){
      var t=el('msgThread'); if(!t) return;
      var msgs=state.messages||[];
      if(!msgs.length){ t.innerHTML='<div class="msg-empty"><i class="fa-solid fa-comments" style="font-size:1.6rem;color:var(--dash-gold)"></i><p class="muted">No messages yet. Ask about reservations, event arrangements, customization, or send a reference picture.</p></div>'; return; }
      t.innerHTML=msgs.map(function(m){
        var mine=m.senderRole==='customer';
        var att=m.attachmentUrl?'<div class="msg-attach"><a href="'+esc(m.attachmentUrl)+'" target="_blank" rel="noopener"><img src="'+esc(m.attachmentUrl)+'" alt="Attachment" loading="lazy"></a></div>':'';
        var status=mine?'<span class="msg-status">'+esc(msgStatus(m))+'</span>':'';
        var reply=m.replyToText?'<div class="msg-reply-quote"><strong>'+esc(m.replyToName||'Message')+'</strong><div>'+esc(m.replyToText)+'</div></div>':'';
         var liked=Array.isArray(m.likedBy)?m.likedBy.indexOf(state.user.uid)!==-1:false; var actions='<div class="msg-actions"><button class="btn" type="button" data-msg-reply="'+esc(m.id)+'">Reply</button><button class="btn" type="button" data-msg-like="'+esc(m.id)+'">'+(liked?'♥':'♡')+' '+(Array.isArray(m.likedBy)?m.likedBy.length:0)+'</button>'+(mine?'<button class="btn" type="button" data-msg-edit="'+esc(m.id)+'">Edit</button><button class="btn" type="button" data-msg-delete="'+esc(m.id)+'">Delete</button>':'')+'</div>';
         return '<div class="msg-row '+(mine?'mine':'theirs')+'"><span class="msg-avatar sm">'+(mine?esc(((state.profile&&state.profile.fullName)||'C').charAt(0).toUpperCase()):'U')+'</span><div class="msg-bubble"><div class="msg-meta"><strong>'+esc(mine?(state.profile&&state.profile.fullName||'You'):'SORELLA Admin')+'</strong></div>'+reply+(m.message?'<div class="msg-text">'+esc(m.message).replace(/\n/g,'<br>')+'</div>':'')+att+'<div class="msg-time">'+fmtTs(m.createdAt)+' '+(m.edited?'· edited':'')+' '+status+'</div>'+actions+'</div></div>';
      }).join('');
      t.scrollTop=t.scrollHeight;
      var prev=el('msgConvPreview'); if(prev) prev.textContent=(msgs[msgs.length-1]&&(msgs[msgs.length-1].message||'Photo attachment'))||'';
      var tm=el('msgConvTime'); if(tm) tm.textContent=fmtTs(msgs[msgs.length-1]&&msgs[msgs.length-1].createdAt);
    }
    function bindMessageUi(){
      var form=el('msgForm'), file=el('msgFile'), search=el('msgSearch'), refBtn=el('msgRefreshBtn'), urlToggle=el('msgAttachUrlToggle'), thread=el('msgThread');
       if(thread && !thread._actionsBound){thread._actionsBound=true;thread.addEventListener('click',async function(ev){var rb=ev.target.closest('[data-msg-reply]');if(rb){var target=(state.messages||[]).filter(function(m){return m.id===rb.getAttribute('data-msg-reply');})[0];if(!target)return;state.replyTarget=target;var rp=el('msgReplyPreview');if(rp){rp.style.display='flex';rp.innerHTML='<span><strong>Replying to '+esc(target.senderName||'Message')+'</strong><br>'+esc(target.message||'Photo attachment')+'</span><button type="button" class="btn" id="msgCancelReply">Cancel</button>';var x=el('msgCancelReply');if(x)x.onclick=function(){state.replyTarget=null;rp.style.display='none';rp.innerHTML='';};}if(el('msgInput'))el('msgInput').focus();return;}var lb=ev.target.closest('[data-msg-like]');if(lb){var target=(state.messages||[]).filter(function(m){return m.id===lb.getAttribute('data-msg-like');})[0];if(!target)return;var likes=Array.isArray(target.likedBy)?target.likedBy.slice():[];var pos=likes.indexOf(state.user.uid);if(pos>=0)likes.splice(pos,1);else likes.push(state.user.uid);try{await convRef().collection('messages').doc(target.id).update({likedBy:likes});}catch(err){alert(fbError(err));}return;}var eb=ev.target.closest('[data-msg-edit]');if(eb){var target=(state.messages||[]).filter(function(m){return m.id===eb.getAttribute('data-msg-edit');})[0];if(!target||target.senderRole!=='customer'||target.senderId!==state.user.uid)return;var edited=prompt('Edit your message:',target.message||'');if(edited===null)return;edited=edited.trim();if(!edited){alert('Message cannot be empty.');return;}if(edited.length>4000){alert('Message is too long (maximum 4000 characters).');return;}try{await convRef().collection('messages').doc(target.id).update({message:edited,edited:true,editedAt:FV().serverTimestamp()});}catch(err){alert(fbError(err));}return;}var del=ev.target.closest('[data-msg-delete]');if(del){var target=(state.messages||[]).filter(function(m){return m.id===del.getAttribute('data-msg-delete');})[0];if(!target||target.senderRole!=='customer'||target.senderId!==state.user.uid)return;if(!confirm('Delete this message?'))return;try{await convRef().collection('messages').doc(target.id).delete();}catch(err){alert(fbError(err));}return;}});}
      if(refBtn) refBtn.onclick=function(){ loadMessages(true); };
      if(urlToggle && !urlToggle._bound){ urlToggle._bound=true; urlToggle.onclick=function(){ var row=el('msgAttachUrlRow'); if(row) row.style.display = row.style.display==='none'?'block':'none'; var inp=el('msgAttachUrl'); if(inp && row && row.style.display!=='none') try{inp.focus();}catch(_){} }; }
      if(search) search.oninput=function(){ var q=(this.value||'').toLowerCase(); document.querySelectorAll('#msgThread .msg-row').forEach(function(r){ r.style.display=!q || r.textContent.toLowerCase().indexOf(q)!==-1?'':'none'; }); };
      if(file && !file._bound){ file._bound=true; file.onchange=function(){ var f=file.files&&file.files[0]; var p=el('msgAttachPreview'); if(!f||!p){ if(p)p.style.display='none'; return; } p.style.display='flex'; p.innerHTML='<span><i class="fa-solid fa-image"></i> '+esc(f.name)+'</span><button type="button" class="btn" id="msgClearAttach">Remove</button>'; var cb=el('msgClearAttach'); if(cb) cb.onclick=function(){ file.value=''; p.style.display='none'; p.innerHTML=''; }; }; }
      if(form && !form._bound){ form._bound=true; form.onsubmit=async function(e){
        e.preventDefault(); if(!state.user) return;
        var input=el('msgInput'), btn=el('msgSendBtn'), f=el('msgFile');
        var text=(input&&input.value||'').trim(); var fileObj=f&&f.files&&f.files[0];
        var manualUrl=(el('msgAttachUrl')&&el('msgAttachUrl').value||'').trim();
        if(!text && !fileObj && !manualUrl){ notice('msgNotice','Write a message, attach an image, or paste an image URL.','err'); return; }
        if(btn){ btn.disabled=true; btn.textContent='Sending...'; }
        try{
          await ensureConversation();
          var attachmentUrl=/^https?:\/\//i.test(manualUrl)?manualUrl:'';
          if(fileObj && !attachmentUrl){
            if(fileObj.size > 8*1024*1024){ throw new Error('Image is too large (max 8 MB). Use a smaller image or paste an image URL.'); }
            if(!/^image\//.test(fileObj.type||'')){ throw new Error('Only image attachments are allowed.'); }
            var st = window.storage || (typeof firebase!=='undefined' && firebase.storage ? firebase.storage() : null);
            if(st){
              try{
                var path='messageAttachments/'+state.user.uid+'/'+Date.now()+'_'+fileObj.name.replace(/[^a-zA-Z0-9._-]/g,'_');
                var ref=st.ref().child(path);
                await ref.put(fileObj,{contentType:fileObj.type||'image/jpeg'});
                attachmentUrl=await ref.getDownloadURL();
              }catch(upErr){
                console.warn('Storage upload failed',upErr);
                var row=el('msgAttachUrlRow'); if(row) row.style.display='block';
                notice('msgNotice','Photo upload failed (Firebase Storage may be unavailable or not enabled). Paste an image URL below and tap Send, or send your text without the file.','err');
                return;
              }
            } else {
              var row2=el('msgAttachUrlRow'); if(row2) row2.style.display='block';
              notice('msgNotice','Photo upload is unavailable because Firebase Storage is not configured. Paste an image URL below and tap Send, or send text only.','err');
              return;
            }
          }
          var reply=state.replyTarget;var msg={conversationId:state.user.uid,senderId:state.user.uid,senderRole:'customer',senderName:(state.profile&&state.profile.fullName)||state.user.displayName||'Customer',message:text,attachmentUrl:attachmentUrl||'',attachmentName:fileObj?fileObj.name:(attachmentUrl?'image-link':''),attachmentType:fileObj?(fileObj.type||'image'):(attachmentUrl?'image/url':''),replyToId:reply?reply.id:'',replyToName:reply?(reply.senderName||'Message'):'',replyToText:reply?String(reply.message||'Photo attachment').slice(0,500):'',createdAt:FV().serverTimestamp(),readAt:null,readByAdmin:false,readByCustomer:true};
          await convRef().collection('messages').add(msg);
          await convRef().set({customerName:msg.senderName,customerEmail:(state.user.email||'').toLowerCase(),reservationId:(state.bookings[0]&&(state.bookings[0].reservationId||state.bookings[0].id))||'',bookingRef:(state.bookings[0]&&state.bookings[0].bookingRef)||'',lastMessage:text||(attachmentUrl?'[Photo attachment]':'[Attachment]'),lastMessageAt:FV().serverTimestamp(),unreadByAdmin:FV().increment(1),updatedAt:FV().serverTimestamp(),status:'open'},{merge:true});
          if(input) input.value='';state.replyTarget=null;var rp=el('msgReplyPreview');if(rp){rp.style.display='none';rp.innerHTML='';}if(f) f.value=''; if(el('msgAttachUrl')) el('msgAttachUrl').value=''; var row3=el('msgAttachUrlRow'); if(row3) row3.style.display='none'; var p=el('msgAttachPreview'); if(p){p.style.display='none';p.innerHTML='';}
          notice('msgNotice','Message sent.','ok');
          if(!state.msgUnsub) await loadMessages(true);
        }catch(err){ console.warn(err); notice('msgNotice', fbError(err), 'err'); }
        finally{ if(btn){ btn.disabled=false; btn.innerHTML='<i class="fa-solid fa-paper-plane"></i> Send'; } }
      }; }
    }
    async function loadMessages(force){
      if(!state.user) return;
      try{
        await ensureConversation();
        if(state.msgUnsub){ try{state.msgUnsub();}catch(_){} state.msgUnsub=null; }
        state.msgUnsub=msgCol().onSnapshot(function(snap){
          state.messages=snap.docs.map(function(d){return Object.assign({id:d.id},d.data());});
          renderThread();
          markAdminMessagesRead();
          var unread=(state.conversation&&state.conversation.unreadByCustomer)||0;
          var dot=el('msgConvDot'), badge=el('msgUnreadBadge');
          if(dot) dot.style.display=unread>0?'inline-block':'none';
          if(badge){ badge.style.display=unread>0?'inline-flex':'none'; badge.textContent=unread+' new'; }
        }, function(e){ console.warn('messages listener',e); var t=el('msgThread'); if(t) t.innerHTML='<p class="muted">Could not load messages. '+esc(fbError(e))+'</p>'; });
        if(force) renderThread();
      }catch(e){ console.warn(e); var t=el('msgThread'); if(t) t.innerHTML='<p class="muted">Messages unavailable. '+esc(fbError(e))+'</p>'; }
    }

    // Target-specific 48-hour rating cooldowns
    async function enforceReviewCooldown(collectionName,reviewId){var snap=await db().collection(collectionName).doc(reviewId).get();if(!snap.exists)return;var data=snap.data()||{};var stamp=data.updatedAt||data.createdAt;var last=stamp&&stamp.toDate?stamp.toDate():(stamp&&stamp.seconds?new Date(stamp.seconds*1000):new Date(stamp));if(!last||isNaN(last.getTime()))return;var next=new Date(last.getTime()+48*60*60*1000);if(Date.now()<next.getTime())throw new Error('You can rate again after 2 days. You may submit another rating on '+next.toLocaleString()+'.');}
     function renderReviews(){
      var completed=(state.bookings||[]).filter(function(b){return b.status==='completed';});
      var html='<div class="card"><h2>Submit Reviews</h2><p class="muted">Rate SORELLA (company) and any workers involved in your completed reservations. Reviews are saved as pending for moderation and become visible publicly only after approval.</p>';
      if(!completed.length){ html+='<p class="muted">No completed reservations found yet. Reviews can be submitted after your reservation is marked completed.</p></div>'; el('reviewsArea').innerHTML=html; return; }
      html+='<div style="margin-top:14px;display:flex;flex-direction:column;gap:14px">';
      completed.forEach(function(b){
        var rid=b.reservationId||b.id;
        var workers=Array.isArray(b.assignedWorkers)?b.assignedWorkers:[];
        html+='<div class="card" style="box-shadow:none;border:1px dashed var(--dash-border)"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><strong>'+esc(b.bookingRef||rid)+'</strong><span class="badge b-completed">Completed</span></div><div class="muted" style="margin-top:6px">'+esc(b.service||'—')+' · '+esc(b.eventDate||'—')+' · '+esc(b.location||'—')+'</div>';
        html+='<div style="margin-top:12px"><div style="font-weight:600;font-size:.9rem;margin-bottom:6px">Rate SORELLA (company review)</div><div id="companyStars-'+esc(rid)+'" style="display:flex;gap:4px;font-size:1.4rem;color:#d1d5db;cursor:pointer"></div><textarea id="companyText-'+esc(rid)+'" placeholder="Share your experience (optional)" rows="2" style="width:100%;margin-top:6px;padding:8px 10px;border:1px solid var(--dash-border);border-radius:8px;font:inherit;resize:vertical"></textarea><button class="btn primary" style="margin-top:8px" data-submit-company-review="'+esc(rid)+'">Submit company review</button></div>';
         var serviceName=b.serviceName||b.service||'Service'; var serviceId=String(b.serviceId||b.service||'service');
         html+='<div style="margin-top:12px"><div style="font-weight:600;font-size:.9rem;margin-bottom:6px">Rate service: '+esc(serviceName)+'</div><div id="serviceStars-'+esc(rid)+'" style="display:flex;gap:4px;font-size:1.3rem;color:#d1d5db;cursor:pointer"></div><input id="serviceText-'+esc(rid)+'" placeholder="Service feedback (optional)" style="width:100%;margin-top:6px;padding:8px 10px;border:1px solid var(--dash-border);border-radius:8px;font:inherit"><button class="btn" style="margin-top:8px" data-submit-service-review="'+esc(rid)+'|'+esc(serviceId)+'|'+esc(serviceName)+'">Submit service review</button></div>';
        if(workers.length){
          html+='<div style="margin-top:14px"><div style="font-weight:600;font-size:.9rem;margin-bottom:6px">Rate workers</div><div style="display:flex;flex-direction:column;gap:10px">';
          workers.forEach(function(w){
            var wid=w.workerId||w.id||w.uid||JSON.stringify(w);
            var wname=w.name||w.fullName||('Worker '+wid.slice(-4));
            html+='<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="min-width:140px;font-weight:600">'+esc(wname)+'</span><div id="workerStars-'+esc(rid)+'-'+esc(wid)+'" style="display:flex;gap:4px;font-size:1.3rem;color:#d1d5db;cursor:pointer" aria-label="Choose a star rating"></div><button class="btn" data-submit-worker-review="'+esc(rid)+'|'+esc(wid)+'">Submit rating</button></div>';
          });
          html+='</div></div>';
        } else {
          html+='<div class="muted" style="margin-top:12px;font-size:.85rem">No workers recorded for this reservation. You can still leave a company review.</div>';
        }
        html+='</div>';
      });
      html+='</div></div>';
      el('reviewsArea').innerHTML=html;
      // bind star widgets
      completed.forEach(function(b){
        var rid=b.reservationId||b.id;
        bindStars('companyStars-'+esc(rid), 'company-'+rid, function(rating){ /* preview only */ });
         bindStars('serviceStars-'+esc(rid), 'service-'+rid, function(){});
        var workers=Array.isArray(b.assignedWorkers)?b.assignedWorkers:[];
        workers.forEach(function(w){
          var wid=w.workerId||w.id||w.uid||JSON.stringify(w);
          bindStars('workerStars-'+esc(rid)+'-'+esc(wid), 'worker-'+rid+'-'+wid, function(){});
        });
      });
      // wire submit buttons via event delegation (handled in click handler below)
    }
    function bindStars(containerId, key, onChange){
      var c=el(containerId); if(!c) return;
      var rating=0;
      function render(){
        c.innerHTML='';
        for(var i=1;i<=5;i++){ var s=document.createElement('span'); s.textContent='★'; s.style.color=i<=rating?'#f59e0b':'#d1d5db'; s.style.cursor='pointer'; s.style.fontSize=i<=rating?'1.5rem':'1.3rem'; s.setAttribute('data-star',i); s.addEventListener('click', function(){ rating=+this.getAttribute('data-star'); render(); if(onChange) onChange(rating); }); c.appendChild(s); }
      }
      render();
    }
    function getStarRating(containerId){ var c=el(containerId); if(!c) return 0; var active=c.querySelector('span[style*="f59e0b"]'); if(!active) return 0; return +active.getAttribute('data-star'); }

    async function boot(user){ state.user=user; state.profile=await ensureProfile(user,{}); el('authView').style.display='none'; el('dashView').style.display=''; el('mobileNav').style.display=''; el('welcomeTitle').textContent='Welcome, '+((state.profile.fullName||user.email||'Customer').split('@')[0]); try{ var d=new Date(); d.setDate(d.getDate()+5); var min=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); if(el('rmDate')) el('rmDate').min=min; }catch(_){} await Promise.all([loadPublicContent(), loadBookings()]); startBookingCountdownTicker(); renderContent(); renderProfile(); renderMessages(); renderReviews(); showPanel((location.hash||'#home').replace('#','')||'home'); if(state.active==='messages' || location.hash==='#messages') loadMessages(true); }
    auth().onAuthStateChanged(function(user){ if(!user){ state.user=null; state.profile=null; clearInterval(state.carouselTimer); el('dashView').style.display='none'; el('mobileNav').style.display='none'; el('authView').style.display=''; return; } var next=''; try{next=new URLSearchParams(location.search).get('next')||'';}catch(_){} if(next && /^\/(?!\/)/.test(next)){ location.replace(next); return; } boot(user).catch(function(e){console.error(e); notice('authNotice', fbError(e), 'err');}); });

    function doLogout(e){ if(e) e.preventDefault(); auth().signOut().then(function(){ location.href='/'; }).catch(function(){ location.href='/'; }); }
    document.body.addEventListener('click',async function(e){
      if(e.target && e.target.id==='logoutBtn'){ doLogout(e); return; }
      if(e.target && e.target.id==='logoutTopBtn'){ doLogout(e); return; }
      if(e.target.closest('#logoutBtn')||e.target.closest('#logoutTopBtn')){ doLogout(e); return; }

      var openRes=e.target.closest('[data-open-reservation-modal]');
      if(openRes){ e.preventDefault(); openResModal(openRes.getAttribute('data-res-service')||''); return; }
      if(e.target.closest('[data-close-res-modal]')){ e.preventDefault(); closeResModal(); return; }

var cb=e.target.closest('[data-cancel-booking]');
      if(cb && state.user){
        var resId=cb.getAttribute('data-cancel-booking');
        var ref=cb.getAttribute('data-cancel-ref')||'this reservation';
        if(!resId) return;
        if(!confirm('Cancel '+ref+'? This will notify the admin via your reservation status.')) return;
        cb.disabled=true; cb.textContent='Cancelling...';
        try {
          var now=firebase.firestore.Timestamp.now();
          var entry={status:'cancelled',note:'Cancelled by customer from dashboard.',timestamp:now,by:'customer'};
          var rref=db().collection('reservations').doc(resId);
          var rs=await rref.get();
          if(!rs.exists) throw new Error('Reservation not found.');
          var rd=rs.data()||{}; var hist=Array.isArray(rd.statusHistory)?rd.statusHistory.slice():[]; hist.push(entry);
          await rref.update({status:'cancelled',statusHistory:hist,updatedAt:FV().serverTimestamp(),cancelledBy:'customer',cancelledAt:FV().serverTimestamp()});
          try { var bref=db().collection('users').doc(state.user.uid).collection('bookings').doc(rd.bookingRef||ref); var bs=await bref.get(); if(bs.exists){ var bd=bs.data()||{}; var bh=Array.isArray(bd.statusHistory)?bd.statusHistory.slice():[]; bh.push(entry); await bref.update({status:'cancelled',statusHistory:bh,updatedAt:FV().serverTimestamp(),cancelledBy:'customer',cancelledAt:FV().serverTimestamp()}); } } catch(_){ }
          await loadBookings();
          alert('Reservation cancelled.');
        } catch(err){ console.error(err); alert(fbError(err)||'Could not cancel reservation.'); cb.disabled=false; cb.textContent='Cancel Request'; }
      }
      var scr=e.target.closest('[data-submit-company-review]');
      if(scr && state.user){
        var rid=scr.getAttribute('data-submit-company-review');
        var stars=getStarRating('companyStars-'+esc(rid));
        var text=(el('companyText-'+esc(rid))||{}).value||'';
        if(stars<1){ notice('authNotice','Please select a rating.','err'); return; }
        (async function(){
          try{
            var rref=db().collection('reservations').doc(rid); var rs=await rref.get();
            if(!rs.exists) throw new Error('Reservation not found.');
            var rd=rs.data()||{};
            if(rd.uid!==state.user.uid) throw new Error('You can only review your own reservations.');
            if(rd.status!=='completed') throw new Error('Reservation must be completed before reviewing.');
            var reviewId='company_'+state.user.uid+'_'+rid;
            await enforceReviewCooldown('companyReviews','company_'+state.user.uid+'_'+rid);
             var doc={type:'company',reservationId:rid,bookingRef:rd.bookingRef||'',customerUid:state.user.uid,customerName:rd.fullName||(state.profile&&state.profile.fullName)||'Customer',rating:stars,reviewText:text.trim(),status:'pending',createdAt:FV().serverTimestamp(),updatedAt:FV().serverTimestamp()};
            await db().collection('companyReviews').doc(reviewId).set(doc,{merge:true});
            notice('authOk','Thank you for your company review. It is pending moderation.','ok');
            renderReviews();
          }catch(err){ notice('authNotice', fbError(err), 'err'); }
        })();
        return;
      }
      var ssr=e.target.closest('[data-submit-service-review]');
      if(ssr && state.user){
        var sp=ssr.getAttribute('data-submit-service-review').split('|');
        var srid=sp[0], serviceId=sp[1], serviceName=sp.slice(2).join('|');
        var serviceStars=getStarRating('serviceStars-'+esc(srid));
        var serviceText=(el('serviceText-'+esc(srid))||{}).value||'';
        if(serviceStars<1){ notice('authNotice','Please select a service rating.','err'); return; }
        (async function(){
          try{
            var sref=db().collection('reservations').doc(srid); var srs=await sref.get();
            if(!srs.exists) throw new Error('Reservation not found.');
            var srd=srs.data()||{};
            if(srd.uid!==state.user.uid) throw new Error('You can only review your own reservations.');
            if(srd.status!=='completed') throw new Error('Reservation must be completed before reviewing.');
            var serviceReviewId='service_'+state.user.uid+'_'+serviceId;
            await enforceReviewCooldown('companyReviews',serviceReviewId);
            var serviceDoc={type:'service',reservationId:srid,bookingRef:srd.bookingRef||'',serviceId:serviceId,serviceName:serviceName||srd.service||'Service',customerUid:state.user.uid,customerName:srd.fullName||(state.profile&&state.profile.fullName)||'Customer',rating:serviceStars,reviewText:serviceText.trim(),status:'pending',createdAt:FV().serverTimestamp(),updatedAt:FV().serverTimestamp()};
            await db().collection('companyReviews').doc(serviceReviewId).set(serviceDoc,{merge:true});
            notice('authOk','Thank you for your service review. It is pending moderation.','ok');
            renderReviews();
          }catch(err){ notice('authNotice', fbError(err), 'err'); }
        })();
        return;
      }
      var swr=e.target.closest('[data-submit-worker-review]');
      if(swr && state.user){
        var parts=swr.getAttribute('data-submit-worker-review').split('|');
        var rid=parts[0], wid=parts[1];
        var stars=getStarRating('workerStars-'+esc(rid)+'-'+esc(wid));
        var text='';
        if(stars<1){ notice('authNotice','Please select a rating.','err'); return; }
        (async function(){
          try{
            var rref=db().collection('reservations').doc(rid); var rs=await rref.get();
            if(!rs.exists) throw new Error('Reservation not found.');
            var rd=rs.data()||{};
            if(rd.uid!==state.user.uid) throw new Error('You can only review your own reservations.');
            if(rd.status!=='completed') throw new Error('Reservation must be completed before reviewing.');
            var assigned=Array.isArray(rd.assignedWorkers)?rd.assignedWorkers:[];
            var match=null; for(var i=0;i<assigned.length;i++){ var a=assigned[i]; if(String(a.workerId||a.id||a.uid||JSON.stringify(a))===wid){ match=a; break; } }
            if(!match) throw new Error('Worker not assigned to this reservation.');
            var reviewId='worker_'+state.user.uid+'_'+rid+'_'+wid;
            await enforceReviewCooldown('workerReviews','worker_'+state.user.uid+'_'+rid+'_'+wid);
             var doc={reservationId:rid,bookingRef:rd.bookingRef||'',workerId:wid,workerName:match.name||match.fullName||'Worker',customerUid:state.user.uid,customerName:rd.fullName||(state.profile&&state.profile.fullName)||'Customer',rating:stars,reviewText:text.trim(),status:'pending',createdAt:FV().serverTimestamp(),updatedAt:FV().serverTimestamp()};
            await db().collection('workerReviews').doc(reviewId).set(doc,{merge:true});
            notice('authOk','Thank you. Your worker rating was submitted.','ok');
            renderReviews();
          }catch(err){ notice('authNotice', fbError(err), 'err'); }
        })();
        return;
      }
    });

    var rmf=el('resModalForm');
    if(rmf) rmf.onsubmit=async function(e){
      e.preventDefault();
      if(!state.user){ notice('resModalNotice','Please sign in first.','err'); return; }
      var btn=el('rmSubmitBtn'); if(btn){btn.disabled=true; btn.textContent='Sending...';}
      notice('resModalNotice','','');
      try{
        var service=(el('rmService').value||'').trim(), eventDate=el('rmDate').value, eventTime=el('rmTime').value, guests=el('rmGuests').value, location=(el('rmLocation').value||'').trim(), requirements=(el('rmRequirements').value||'').trim();
        if(!service||!eventDate||!location){ notice('resModalNotice','Please select service, event date, and location.','err'); return; }
        var chosen=new Date(eventDate+'T00:00:00'), min=new Date(); min.setHours(0,0,0,0); min.setDate(min.getDate()+5);
        if(chosen<min){ notice('resModalNotice','Reservations can be requested from 5 days ahead.','err'); return; }
        var prof=state.profile||{}; var phone=prof.phone||''; var phoneNorm=normPhone(phone);
        if(phoneNorm.length<9){ notice('resModalNotice','Please add your phone number in Profile first so we can contact you.','err'); return; }
        var bookingRef=generateBookingRef(); var now=firebase.firestore.Timestamp.now(); var uid=state.user.uid;
        var guestsValue=guests!==''?parseInt(guests,10):null;
        var reservationDoc={bookingRef:bookingRef,fullName:prof.fullName||state.user.displayName||'Customer',phone:phone,phoneNormalised:phoneNorm,whatsapp:phone,email:(prof.email||state.user.email||null),service:service,eventDate:eventDate,eventTime:eventTime||null,guests:guestsValue,location:location,budget:null,requirements:requirements||null,status:'pending',statusHistory:[{status:'pending',timestamp:now,note:'Initial submission'}],createdAt:now,updatedAt:now,source:'dashboard-modal',uid:uid,assignedWorkers:[]};
        var trackingId=await sha256Hex(bookingRef.toUpperCase()+'|'+phoneNorm); var guardId=await sha256Hex(phoneNorm+'|'+eventDate);
        var trackingDoc={bookingRef:bookingRef,fullName:reservationDoc.fullName,service:service,eventDate:eventDate,eventTime:eventTime||null,guests:guestsValue,location:location,status:'pending',statusHistory:[{status:'pending',timestamp:now,note:'Initial submission'}],createdAt:now,updatedAt:now};
        var reservationRef=db().collection('reservations').doc(); var batch=db().batch();
        batch.set(reservationRef,reservationDoc);
        batch.set(db().collection('tracking').doc(trackingId),trackingDoc);
        batch.set(db().collection('guards').doc(guardId),{createdAt:now});
        batch.set(db().collection('users').doc(uid).collection('bookings').doc(bookingRef),{reservationId:reservationRef.id,bookingRef:bookingRef,service:service,eventDate:eventDate,eventTime:eventTime||null,guests:guestsValue,location:location,assignedWorkers:[],status:'pending',statusHistory:[{status:'pending',timestamp:now,note:'Initial submission'}],createdAt:now,updatedAt:now});
        await batch.commit();
        rmf.reset();
        closeResModal();
        await loadBookings();
        showPanel('reservations');
        alert('Reservation request sent. Reference: '+bookingRef);
      }catch(err){
        console.error(err);
        var msg=fbError(err);
        if(err && (err.code==='already-exists'||err.code==='failed-precondition')) msg='You may already have a request for this date. Check My Reservations.';
        notice('resModalNotice',msg,'err');
      }finally{ if(btn){btn.disabled=false; btn.textContent='Send Request';} }
    };

    var __origBoot=boot;
    boot=async function(user){ await __origBoot(user); if(window.__openReserveAfterBoot){ window.__openReserveAfterBoot=false; var svc=''; try{svc=new URLSearchParams(location.search).get('service')||'';}catch(_){} setTimeout(function(){ openResModal(svc || window.__openReserveService || ''); }, 150); } };
  })();