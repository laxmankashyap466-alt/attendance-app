firebase.initializeApp({apiKey:"AIzaSyARZYFHf4CMvVcF7IwVV45-0Y4wjlWR-Pw",authDomain:"attendance-app-ade2f.firebaseapp.com",projectId:"attendance-app-ade2f",storageBucket:"attendance-app-ade2f.firebasestorage.app",messagingSenderId:"1045794240699",appId:"1:1045794240699:web:35d3eb092f833c3897d19e"});
const auth=firebase.auth(),fs=firebase.firestore();
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const hm=t=>new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
const card=(h,b,i=0)=>`<div class="card" style="--i:${i}"><h3>${h}</h3>${b}</div>`;
let me=null,tab='',mode='in',openC=null,unsubs=[],D={classes:[],enr:[],notices:[],att:[],sess:[]};
function toast(m){const t=$('#t');t.textContent=m;t.className='s';clearTimeout(t.k);t.k=setTimeout(()=>t.className='',2500);}
const go=t=>{tab=t;render(1)};
const nl=l=>l.slice().sort((a,b)=>b.at-a.at).map(n=>`<div class="row"><span>${esc(n.text)}<br><small>${esc(n.teacherName)}</small></span><small>${n.date}</small></div>`).join('')||'<small>No notices yet</small>';
const pc=c=>{const r=D.att.filter(a=>a.classId==c.id),p=r.filter(a=>a.status!='absent').length;return r.length?Math.round(p*100/r.length):null};
const joined=c=>D.enr.some(e=>e.classId==c.id);
const low=()=>{const w=D.classes.filter(c=>joined(c)&&pc(c)!==null&&pc(c)<75);return w.length?`<div class="card warn" style="--i:0">⚠️ Low attendance: ${w.map(c=>esc(c.name)+' '+pc(c)+'%').join(', ')}. You need 75%.</div>`:''};
const em=e=>({'auth/invalid-credential':'Wrong email or password','auth/email-already-in-use':'Email already registered','auth/weak-password':'Password needs 6+ characters','auth/invalid-email':'Invalid email','auth/network-request-failed':'No internet','auth/operation-not-allowed':'Enable Email/Password in Firebase'}[e.code]||e.message);

function render(f){
 if(!f&&me&&/INPUT|SELECT/.test(document.activeElement.tagName))return;
 if(!me)return login();
 const t=me.role=='teacher',N=t?[['c','📚','Classes'],['n','📢','Notices'],['m','✅','Attendance']]:[['k','📍','Check-in'],['j','➕','Join'],['s','🗓️','Schedule'],['n','📢','Notices'],['p','📊','Stats']];
 if(!N.find(x=>x[0]==tab))tab=N[0][0];
 $('#app').innerHTML=`<header><b>🎓 Attendance</b><span class="chip">${esc(me.name)} · ${me.role}<button onclick="logout()">Logout</button></span></header><main>${(t?tv:sv)()}</main><nav>${N.map(x=>`<button class="${x[0]==tab?'on':''}" onclick="go('${x[0]}')">${x[1]}<br>${x[2]}</button>`).join('')}</nav>`;
}
function login(){
 const i=mode=='in';
 $('#app').innerHTML=`<div class="hero"><div class="logo">🎓</div><h2>Attendance App</h2><p class="mu">Teachers and students, one place</p></div><main>${card(i?'Login':'Create account',`${i?'':'<input id="n" placeholder="Full name">'}<input id="e" type="email" placeholder="Email"><input id="p" type="password" placeholder="Password (6+ characters)">${i?'':'<select id="r"><option value="student">Student</option><option value="teacher">Teacher</option></select>'}<button onclick="${i?'doLogin()':'doReg()'}">${i?'Login':'Register'}</button><button class="g" onclick="mode='${i?'up':'in'}';login()">${i?'New here? Register':'Have an account? Login'}</button>`)}</main>`;
}
async function doReg(){
 const n=$('#n').value.trim(),e=$('#e').value.trim(),p=$('#p').value,r=$('#r').value;
 if(!n)return toast('Enter your name');
 try{const c=await auth.createUserWithEmailAndPassword(e,p);await fs.doc('users/'+c.user.uid).set({name:n,email:e,role:r});await boot(c.user);}catch(x){toast(em(x))}
}
async function doLogin(){try{await auth.signInWithEmailAndPassword($('#e').value.trim(),$('#p').value)}catch(x){toast(em(x))}}
const logout=()=>auth.signOut();
async function boot(u){
 unsubs.forEach(f=>f());unsubs=[];
 try{const s=await fs.doc('users/'+u.uid).get();if(!s.exists)return;me={id:u.uid,...s.data()};tab='';listen();render(1);}catch(x){toast(em(x))}
}
function listen(){
 const t=me.role=='teacher',col=c=>fs.collection(c),w=(c,f)=>col(c).where(f,'==',me.id);
 const on=(k,q)=>unsubs.push(q.onSnapshot(s=>{D[k]=s.docs.map(d=>({id:d.id,...d.data()}));render()},e=>toast(e.code)));
 on('notices',col('notices'));
 if(t){on('classes',w('classes','teacherId'));on('enr',w('enrollments','teacherId'));on('att',w('attendance','teacherId'));on('sess',w('sessions','teacherId'))}
 else{on('classes',col('classes'));on('enr',w('enrollments','studentId'));on('att',w('attendance','studentId'))}
}
auth.onAuthStateChanged(u=>u?boot(u):(unsubs.forEach(f=>f()),unsubs=[],me=null,mode='in',render(1)));

function tv(){
 const mine=D.classes,d=today();
 if(tab=='c')return card('Add class',`<input id="cn" placeholder="Class name"><select id="cd">${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map(x=>`<option>${x}</option>`).join('')}</select><input id="ct" type="time"><input id="cr" placeholder="Room"><button onclick="addClass()">Add class</button>`,0)
 +card('My classes',mine.map(c=>`<div class="row"><span>${esc(c.name)}<br><small>${c.day} ${c.time||''} ${esc(c.room)} · ${D.enr.filter(e=>e.classId==c.id).length} students</small></span><button onclick="openC='${c.id}';go('m')">Open</button></div>`).join('')||'<small>No classes yet</small>',1);
 if(tab=='n')return card('Post official notice',`<input id="nt" placeholder="Write notice"><button onclick="addNotice()">Post</button>`,0)+card('Posted',nl(D.notices.filter(n=>n.teacherId==me.id)),1);
 const c=mine.find(x=>x.id==openC)||mine[0];
 if(!c)return card('Attendance','<small>Add a class first</small>');
 openC=c.id;
 const s=D.sess.find(x=>x.id==c.id+'_'+d),live=s&&s.expiresAt>Date.now(),st=D.enr.filter(e=>e.classId==c.id);
 return card('Class',`<select onchange="openC=this.value;render(1)">${mine.map(x=>`<option value="${x.id}" ${x.id==c.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`,0)
 +card('Check-in code · '+d,live?`<div class="code">${s.code}</div><p class="mu" style="text-align:center">Valid until ${hm(s.expiresAt)}</p><button class="g" onclick="newCode()">New code</button>`:`<p class="mu">${s?'Code expired.':'No code yet.'}</p><button onclick="newCode()">Generate code (10 min)</button>`,1)
 +card('Students',st.map(e=>{const r=D.att.find(a=>a.id==c.id+'_'+d+'_'+e.studentId),v=r?r.status:'absent';return `<div class="row"><span>${esc(e.studentName)}</span><select data-s="${e.studentId}">${['present','late','absent'].map(o=>`<option ${o==v?'selected':''}>${o}</option>`).join('')}</select></div>`}).join('')||'<small>No students have joined yet</small>',2)
 +`<button onclick="saveAtt()">Save attendance</button>`;
}
async function addClass(){
 const n=$('#cn').value.trim();if(!n)return toast('Enter class name');
 try{await fs.collection('classes').add({name:n,day:$('#cd').value,time:$('#ct').value,room:$('#cr').value,teacherId:me.id,teacherName:me.name});toast('Class added ✅');render(1)}catch(x){toast(x.code)}
}
async function addNotice(){
 const t=$('#nt').value.trim();if(!t)return toast('Write a notice');
 try{await fs.collection('notices').add({text:t,date:today(),at:Date.now(),teacherId:me.id,teacherName:me.name});toast('Notice posted 📢');render(1)}catch(x){toast(x.code)}
}
async function newCode(){
 const d=today(),code=String(Math.floor(1000+Math.random()*9000));
 try{await fs.doc('sessions/'+openC+'_'+d).set({classId:openC,teacherId:me.id,date:d,code,expiresAt:Date.now()+6e5});toast('New code ready')}catch(x){toast(x.code)}
}
async function saveAtt(){
 const c=openC,d=today(),b=fs.batch(),rows=[...document.querySelectorAll('select[data-s]')];
 if(!rows.length)return toast('No students yet');
 rows.forEach(x=>{const e=D.enr.find(e=>e.classId==c&&e.studentId==x.dataset.s);b.set(fs.doc('attendance/'+c+'_'+d+'_'+e.studentId),{classId:c,teacherId:me.id,date:d,studentId:e.studentId,studentName:e.studentName,status:x.value},{merge:true})});
 try{await b.commit();toast('Attendance saved ✅')}catch(x){toast(x.code)}
}

function sv(){
 const my=D.classes.filter(joined);
 if(tab=='k')return low()+card('Check in',my.length?`<select id="cc">${my.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select><input id="cod" inputmode="numeric" placeholder="4-digit code"><button onclick="checkin()">Mark me present</button>`:'<small>Join a class first (➕ Join tab)</small>');
 if(tab=='j')return card('All classes',D.classes.map(c=>{const j=joined(c);return `<div class="row"><span>${esc(c.name)}<br><small>${esc(c.teacherName)} · ${c.day}</small></span><button class="${j?'g':''}" onclick="${j?'leave':'join'}('${c.id}')">${j?'Leave':'Join'}</button></div>`}).join('')||'<small>No classes yet</small>');
 if(tab=='s')return card('My schedule',my.map(c=>`<div class="row"><span>${esc(c.name)}</span><small>${c.day} ${c.time||''} ${esc(c.room)}</small></div>`).join('')||'<small>Join a class first</small>');
 if(tab=='n')return card('Official notices',nl(D.notices));
 return low()+card('My attendance',`<div class="rings">${my.map(c=>{const p=pc(c)||0,col=p>=75?'var(--ok)':'var(--bad)';return `<div class="ring"><div class="rw"><svg viewBox="0 0 64 64"><circle class="t" cx="32" cy="32" r="26"/><circle class="v" cx="32" cy="32" r="26" stroke="${col}" style="stroke-dashoffset:${163.4*(1-p/100)}"/></svg><b>${p}%</b></div>${esc(c.name)}</div>`}).join('')||'<small>Join a class first</small>'}</div>`);
}
async function join(id){const c=D.classes.find(x=>x.id==id);try{await fs.doc('enrollments/'+id+'_'+me.id).set({classId:id,studentId:me.id,studentName:me.name,teacherId:c.teacherId});toast('Joined ✅')}catch(x){toast(x.code)}}
async function leave(id){try{await fs.doc('enrollments/'+id+'_'+me.id).delete();toast('Left class')}catch(x){toast(x.code)}}
async function checkin(){
 const c=D.classes.find(x=>x.id==$('#cc').value),d=today(),code=$('#cod').value.trim();
 if(!c||!code)return toast('Enter the code');
 const id=c.id+'_'+d+'_'+me.id;
 if(D.att.find(a=>a.id==id&&a.status!='absent'))return toast('Already marked ✅');
 try{await fs.doc('attendance/'+id).set({classId:c.id,teacherId:c.teacherId,date:d,studentId:me.id,studentName:me.name,status:'present',code,at:Date.now()});toast('Marked present ✅');go('p')}
 catch(x){toast('Wrong or expired code ❌')}
}

/* ---- Part 2 ---- */
let hd=today(),csv='';D.leaves=[];
const _tv=tv,_sv=sv,_listen=listen;
const stc={pending:'⏳ Pending',approved:'✅ Approved',rejected:'❌ Rejected'};
const sf=s=>/^[=+\-@]/.test(s)?"'"+s:s;
render=function(f){
 if(!f&&me&&/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;
 if(!me)return login();
 const t=me.role=='teacher',N=t?[['c','📚','Classes'],['n','📢','Notices'],['m','✅','Today'],['h','📜','History'],['l','🙋','Leaves']]:[['k','📍','Check-in'],['j','➕','Join'],['n','📢','Notices'],['l','🙋','Leave'],['p','📊','Stats']];
 if(!N.find(x=>x[0]==tab))tab=N[0][0];
 $('#app').innerHTML=`<header><b>🎓 Attendance</b><span class="chip">${esc(me.name)} · ${me.role}<button onclick="logout()">Logout</button></span></header><main>${(t?tv:sv)()}</main><nav>${N.map(x=>`<button class="${x[0]==tab?'on':''}" onclick="go('${x[0]}')">${x[1]}<br>${x[2]}</button>`).join('')}</nav>`;
};
listen=function(){
 _listen();
 const q=me.role=='teacher'?'teacherId':'studentId';
 unsubs.push(fs.collection('leaves').where(q,'==',me.id).onSnapshot(s=>{D.leaves=s.docs.map(d=>({id:d.id,...d.data()}));render()},e=>toast(e.code)));
};
const lv=t=>(D.leaves||[]).slice().sort((a,b)=>b.at-a.at).map(l=>`<div class="row"><span>${esc(t?l.studentName:l.className)} · ${l.date}<br><small>${esc(l.reason)}${t?' · '+esc(l.className):''}</small><br><small>${stc[l.status]}</small></span>${l.status=='pending'?(t?`<span><button onclick="setL('${l.id}','approved')">✔</button> <button class="g" onclick="setL('${l.id}','rejected')">✖</button></span>`:`<button class="g" onclick="delL('${l.id}')">Cancel</button>`):''}</div>`).join('')||'<small>No requests</small>';
tv=function(){
 if(tab=='h')return hist();
 if(tab=='l')return card('Leave requests',lv(true),0);
 let h=_tv();
 if(tab=='c')h+=card('Manage classes',D.classes.map(c=>`<div class="row"><span>${esc(c.name)}</span><span><button class="g" onclick="editC('${c.id}')">Edit</button> <button onclick="delC('${c.id}')">Delete</button></span></div>`).join('')||'<small>None</small>',2);
 if(tab=='n')h+=card('Manage notices',D.notices.filter(n=>n.teacherId==me.id).map(n=>`<div class="row"><span>${esc(n.text)}</span><span><button class="g" onclick="editN('${n.id}')">Edit</button> <button onclick="delN('${n.id}')">Delete</button></span></div>`).join('')||'<small>None</small>',2);
 return h;
};
sv=function(){
 const my=D.classes.filter(joined);
 if(tab=='l')return card('Request leave',my.length?`<select id="lc">${my.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select><input id="ld" type="date" value="${today()}"><input id="lr" placeholder="Reason"><button onclick="sendL()">Send request</button>`:'<small>Join a class first</small>',0)+card('My requests',lv(false),1);
 let h=_sv();
 if(tab=='k')h+=card('My schedule',my.map(c=>`<div class="row"><span>${esc(c.name)}</span><small>${c.day} ${c.time||''} ${esc(c.room)}</small></div>`).join('')||'<small>Join a class first</small>',2);
 if(tab=='p')h+=card('History',D.att.slice().sort((a,b)=>a.date<b.date?1:-1).slice(0,30).map(a=>{const c=D.classes.find(x=>x.id==a.classId);return `<div class="row"><span>${esc(c?c.name:'')}</span><small>${a.date} · ${a.status}</small></div>`}).join('')||'<small>No records yet</small>',2);
 return h;
};
function hist(){
 const mine=D.classes,c=mine.find(x=>x.id==openC)||mine[0];
 if(!c)return card('History','<small>Add a class first</small>');
 openC=c.id;
 const st=D.enr.filter(e=>e.classId==c.id);
 return card('Class and date',`<select onchange="openC=this.value;csv='';render(1)">${mine.map(x=>`<option value="${x.id}" ${x.id==c.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select><input type="date" value="${hd}" onchange="hd=this.value;render(1)">`,0)
 +card('Attendance on '+hd,st.map(e=>{const r=D.att.find(a=>a.id==c.id+'_'+hd+'_'+e.studentId),v=r?r.status:'absent';return `<div class="row"><span>${esc(e.studentName)}</span><select data-s="${e.studentId}">${['present','late','absent'].map(o=>`<option ${o==v?'selected':''}>${o}</option>`).join('')}</select></div>`}).join('')||'<small>No students</small>',1)
 +`<button onclick="saveAtt(hd)">Save changes</button><button class="g" onclick="mkCsv()">Export CSV</button>`
 +(csv?card('CSV (copy into Excel or Sheets)',`<textarea id="csv" readonly rows="8" style="width:100%">${esc(csv)}</textarea><button onclick="cpCsv()">Copy</button>`,2):'');
}
saveAtt=async function(d){
 d=d||today();
 const c=openC,b=fs.batch(),rows=[...document.querySelectorAll('select[data-s]')];
 if(!rows.length)return toast('No students yet');
 rows.forEach(x=>{const e=D.enr.find(e=>e.classId==c&&e.studentId==x.dataset.s);b.set(fs.doc('attendance/'+c+'_'+d+'_'+e.studentId),{classId:c,teacherId:me.id,date:d,studentId:e.studentId,studentName:e.studentName,status:x.value},{merge:true})});
 try{await b.commit();toast('Attendance saved ✅')}catch(x){toast(x.code)}
};
function mkCsv(){
 const rows=D.att.filter(a=>a.classId==openC).sort((a,b)=>a.date<b.date?-1:1);
 csv='Date,Student,Status\n'+rows.map(a=>[a.date,'"'+sf(String(a.studentName)).replace(/"/g,'""')+'"',a.status].join(',')).join('\n');
 render(1);
}
async function cpCsv(){try{await navigator.clipboard.writeText(csv);toast('Copied ✅')}catch(x){$('#csv').select();toast('Select all and copy')}}
async function editC(id){const c=D.classes.find(x=>x.id==id),n=prompt('Class name',c.name);if(n===null)return;const r=prompt('Room',c.room||'');if(r===null)return;try{await fs.doc('classes/'+id).update({name:n.trim()||c.name,room:r});toast('Updated ✅')}catch(x){toast(x.code)}}
async function delC(id){if(!confirm('Delete this class?'))return;try{await fs.doc('classes/'+id).delete();toast('Class deleted')}catch(x){toast(x.code)}}
async function editN(id){const n=D.notices.find(x=>x.id==id),t=prompt('Notice',n.text);if(!t)return;try{await fs.doc('notices/'+id).update({text:t.trim()});toast('Updated ✅')}catch(x){toast(x.code)}}
async function delN(id){if(!confirm('Delete this notice?'))return;try{await fs.doc('notices/'+id).delete();toast('Notice deleted')}catch(x){toast(x.code)}}
async function sendL(){
 const c=D.classes.find(x=>x.id==$('#lc').value),dt=$('#ld').value,r=$('#lr').value.trim();
 if(!c||!dt||!r)return toast('Fill date and reason');
 try{await fs.collection('leaves').add({classId:c.id,className:c.name,teacherId:c.teacherId,studentId:me.id,studentName:me.name,date:dt,reason:r,status:'pending',at:Date.now()});toast('Request sent ✅');render(1)}catch(x){toast(x.code)}
}
async function setL(id,s){try{await fs.doc('leaves/'+id).update({status:s});toast(s=='approved'?'Approved ✅':'Rejected')}catch(x){toast(x.code)}}
async function delL(id){try{await fs.doc('leaves/'+id).delete();toast('Request cancelled')}catch(x){toast(x.code)}}
