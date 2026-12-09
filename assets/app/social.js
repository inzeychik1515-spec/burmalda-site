/* Burmalda: вход через Discord, профили, Лента. Работает через Supabase (адрес и публичный ключ берутся из config.js). */
(function(){
'use strict';
var CFG=window.BM_CFG||{},API=String(CFG.url||'').replace(/\/+$/,''),KEY=CFG.key||'';
var READY=!!(API&&KEY);
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var DPR=Math.min(2,window.devicePixelRatio||1);
var DISCORD=window.DISCORD_URL||'';
function $(s,r){return (r||document).querySelector(s)}
function E(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function pad(n){return n<10?'0'+n:''+n}
function pin(n){return 'assets/pins/e'+pad(n)+'.png'}
function bannerSrc(i){return 'assets/banners/b'+pad(i)+'.webp'}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}

/* ---------- данные оформления ---------- */
var BANNERS=['Летающий остров','Лес под берёзами','Гигантские ели','Гора с козами','Незер','Закат над лесом','Город Энда','Пещера с ягодами','Волк в синем биоме','Руины с лавой','Ночной лес','Пляж','Лес у озера','Комната в городе Энда','Багровый Незер'];
var PINS=[];for(var i0=1;i0<=38;i0++)if(i0!==22)PINS.push(i0);
var HINT={6:['Корона','Только для администрации'],14:['Подарок','Раздаётся на Новый год'],15:['Клавиша F','За все достижения на сайте']};
var SECRET={3:1,19:1,27:1};
var FREE={30:'Подарок за создание профиля'};
var COLORS=[['Красный','#ff4d4d'],['Оранжевый','#ff9a3c'],['Жёлтый','#ffe14d'],['Зелёный','#5cff7a'],['Голубой','#5ee7ff'],['Синий','#4d7cff'],['Фиолетовый','#b36bff'],['Розовый','#ff6bd0'],['Белый','#ffffff'],['Золотой','#e8b84a']];
var THEMES=[['Чёрный','#000000','#000000'],['Графит','#2a2a2e','#0c0c0e'],['Ночь','#0b1a3a','#02040a'],['Энд','#2a0f4a','#06010d'],['Незер','#3a0a06','#0a0100'],['Лес','#0d3020','#020a06'],['Лёд','#123a52','#03101a'],['Закат','#5a1f3a','#120612'],['Снег','#ffffff','#d5dee8'],['Песок','#f1e3c0','#c9b48a']];
var POSES=['Стоит','Герой','Победа','Задумался','Машет','Танец','Боевая стойка','Сидит','Поклон','Показывает','Скрестил руки','Идёт','Бежит'];
var FXS=[['none','Нет'],['snow','Снег'],['sparks','Искры'],['ash','Пепел'],['flies','Светлячки'],['end','Частицы Энда'],['flame','Пламя']];
var NS=[['plain','Обычный'],['pixel','Пиксельный'],['neon','Неон'],['shine','Перелив']];
var FR=[['neon','Неоновая'],['pixel','Пиксельная'],['ice','Ледяная'],['fire','Огненная']];
var DIRS=[['180deg','Сверху вниз'],['135deg','По диагонали'],['radial','От центра']];
var TABS=[['bg','Фон'],['em','Пин'],['col','Цвет'],['theme','Тема'],['fx','Эффект'],['ns','Ник'],['fr','Рамка'],['pose','Поза'],['sig','Подпись'],['skin','Скин']];
var NICK_RE=/^[A-Za-z0-9_]{3,16}$/;

/* ---------- сессия и запросы ---------- */
var ST={sess:null,uid:null,member:null,me:null,unlocks:{},pendingPT:null,loginErr:null,inited:false};
function lsGet(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
function lsSet(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function jwtSub(t){try{var p=t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(decodeURIComponent(escape(atob(p)))).sub}catch(e){return null}}
function setSess(s){ST.sess=s;ST.uid=s?jwtSub(s.access_token):null;lsSet('bm_sess',s)}
ST.sess=lsGet('bm_sess');if(ST.sess)ST.uid=jwtSub(ST.sess.access_token);

/* возврат после входа через Discord: токены приходят в адресе после # */
(function(){
 var hs=location.hash.slice(1);if(hs.indexOf('access_token=')<0&&hs.indexOf('error=')<0)return;
 var q=new URLSearchParams(hs),ret=lsGet('bm_ret')||'#me';lsSet('bm_ret',null);
 if(q.get('access_token')){
  var exp=+q.get('expires_at')||Math.floor(Date.now()/1000)+(+q.get('expires_in')||3600);
  setSess({access_token:q.get('access_token'),refresh_token:q.get('refresh_token'),expires_at:exp});
  ST.pendingPT=q.get('provider_token')||null;
 }else ST.loginErr=(q.get('error_description')||'Вход не удался').replace(/\+/g,' ');
 history.replaceState(null,'',location.pathname+location.search+ret);
})();

var refreshing=null;
async function token(){
 if(!ST.sess)return null;
 if(ST.sess.expires_at*1000-60000>Date.now())return ST.sess.access_token;
 if(!refreshing)refreshing=(async function(){
  try{var r=await fetch(API+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:ST.sess.refresh_token})});
   if(!r.ok){logout(true);return}
   var j=await r.json();setSess({access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||Math.floor(Date.now()/1000)+j.expires_in});
  }catch(e){}finally{refreshing=null}})();
 await refreshing;return ST.sess?ST.sess.access_token:null;
}
var ERRS=[['rate_limit_post','Пост можно публиковать раз в 5 часов'],['rate_limit_comment','Писать можно раз в минуту'],['pin_locked','Этот пин у тебя ещё закрыт'],['profiles_nick_ci','Такой ник уже занят'],['nick_fmt','Ник: от 3 до 16 символов, латиница, цифры и _'],['bad_skin_path','Не удалось сохранить скин'],['bad_best_comment','Этот ответ нельзя отметить'],['bad_parent','Отвечать можно только на комментарий'],['row-level security','Нет прав на это действие'],['JWT expired','Войди заново'],['discord_token_invalid','Discord не ответил. Войди ещё раз'],['Payload too large','Файл слишком большой'],['mime type','Такой тип файла нельзя загрузить'],['duplicate key','Уже есть']];
function errText(d,status){var m=(d&&(d.message||d.msg||d.error_description||d.error))||(typeof d==='string'?d:'')||'';
 for(var i=0;i<ERRS.length;i++)if(m.indexOf(ERRS[i][0])>-1)return ERRS[i][1];
 if(status===401)return 'Войди заново';if(status===409)return 'Уже есть';if(status===413)return 'Файл слишком большой';
 return 'Ошибка. Попробуй ещё раз'}
async function req(method,path,body,opt){
 opt=opt||{};var t=await token(),hd={apikey:KEY};if(t)hd.Authorization='Bearer '+t;
 var isBlob=typeof Blob!=='undefined'&&body instanceof Blob;
 if(body!==undefined)hd['Content-Type']=opt.type||(isBlob?body.type:'application/json');
 if(opt.prefer)hd.Prefer=opt.prefer;
 var r=await fetch(API+path,{method:method,headers:hd,body:body===undefined?undefined:(isBlob?body:JSON.stringify(body))});
 var tx=await r.text(),d=null;try{d=tx?JSON.parse(tx):null}catch(e){d=tx}
 if(!r.ok){var er=new Error(errText(d,r.status));er.status=r.status;er.raw=d;throw er}
 return d}
var db={
 get:function(p){return req('GET','/rest/v1/'+p)},
 ins:function(t,b){return req('POST','/rest/v1/'+t,b,{prefer:'return=representation'})},
 upd:function(t,q,b){return req('PATCH','/rest/v1/'+t+'?'+q,b,{prefer:'return=representation'})},
 del:function(t,q){return req('DELETE','/rest/v1/'+t+'?'+q)},
 rpc:function(n,a){return req('POST','/rest/v1/rpc/'+n,a||{})}};
function upload(bucket,path,blob){return req('POST','/storage/v1/object/'+bucket+'/'+path,blob,{type:blob.type})}
function pub(bucket,path){return API+'/storage/v1/object/public/'+bucket+'/'+path}
function skinUrl(p){return p&&p.skin_path?pub('skins',p.skin_path):''}
function inList(ids){return 'in.('+ids.map(function(x){return '"'+x+'"'}).join(',')+')'}

function login(){
 if(!READY){toast('Вход пока не настроен');return}
 lsSet('bm_ret',location.hash&&location.hash.indexOf('access_token')<0?location.hash:'#me');
 location.href=API+'/auth/v1/authorize?provider=discord&redirect_to='+encodeURIComponent(location.origin+location.pathname)+'&scopes='+encodeURIComponent('identify guilds.members.read');
}
function logout(silent){
 var t=ST.sess&&ST.sess.access_token;
 if(t&&READY)fetch(API+'/auth/v1/logout',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+t}}).catch(function(){});
 setSess(null);ST.member=null;ST.me=null;ST.unlocks={};lsSet('bm_member',null);paintMe();
 if(!silent){toast('Ты вышел из аккаунта');rerender()}
}
function isAdmin(){return !!(ST.member&&ST.member.admin)}
function isOwnerMe(){return !!(ST.member&&ST.member.owner)}
function canPost(){return !!(ST.sess&&ST.me)}

/* ---------- загрузка своего аккаунта ---------- */
var readyP=Promise.resolve().then(init);
async function init(){
 if(!READY||!ST.sess){ST.inited=true;paintMe();return}
 try{
  if(ST.pendingPT){
   try{var v=await db.rpc('verify_member',{p_token:ST.pendingPT});ST.member={player:!!v.player,admin:!!v.admin,owner:!!v.owner}}
   catch(e){ST.member=null;ST.loginErr=e.message}
   ST.pendingPT=null;
  }
  if(!ST.member){var m=await db.get('members?select=is_player,is_admin&user_id=eq.'+ST.uid);
   if(m&&m[0])ST.member={player:m[0].is_player||m[0].is_admin,admin:m[0].is_admin,owner:false}}
  var me=await db.get('profile_list?user_id=eq.'+ST.uid);ST.me=me&&me[0]||null;
  if(ST.me&&ST.member)ST.member.owner=!!ST.me.is_owner;
  await loadUnlocks();
  lsSet('bm_member',ST.member);
 }catch(e){if(e.status===401)setSess(null)}
 ST.inited=true;paintMe();syncStats();
 if(ST.loginErr)toast(ST.loginErr);
}
async function loadUnlocks(){if(!ST.uid)return;var u=await db.get('pin_unlocks?select=pin&user_id=eq.'+ST.uid);ST.unlocks={};(u||[]).forEach(function(r){ST.unlocks[r.pin]=1})}
async function checkSecret(p){if(!ST.uid||ST.unlocks[p])return;try{await loadUnlocks();if(ST.unlocks[p]){secretToast(p);if(cur.page==='u')renderPanel()}}catch(e){}}
function pinAllowed(n){if(n===0)return true;if(isOwnerMe())return true;if(n===6)return isAdmin();if(HINT[n]||SECRET[n])return !!ST.unlocks[n];return true}

/* достижения и очи сайта -> в профиль */
async function syncStats(){
 if(!ST.me)return;
 var A=lsGet('bm_ach')||{},ids=(window.ACH||[]).map(function(a){return a.id});
 var ach=ids.filter(function(id){return A[id]}).length,eyes=(lsGet('bm_eyes')||[]).length;
 ach=Math.min(12,ach);eyes=Math.min(16,eyes);
 if(ach===ST.me.ach&&eyes===ST.me.eyes)return;
 try{await db.upd('profiles','user_id=eq.'+ST.uid,{ach:ach,eyes:eyes});ST.me.ach=ach;ST.me.eyes=eyes;
  if(V&&V.user_id===ST.uid){V.ach=ach;V.eyes=eyes;renderStats()}
  if(ach>=12)checkSecret(15)}catch(e){}
}

/* ---------- мелочи интерфейса ---------- */
var tipEl=E('div','pf-tip');document.body.appendChild(tipEl);
document.addEventListener('mousemove',function(e){var t=e.target.closest&&e.target.closest('[data-tip]');if(!t){tipEl.classList.remove('show');return}
 var p=t.dataset.tip.split('|');tipEl.textContent=p[0];if(p[1]){var em=E('em','',p[1]);tipEl.appendChild(em)}
 tipEl.style.left=Math.min(e.clientX+14,innerWidth-tipEl.offsetWidth-8)+'px';tipEl.style.top=(e.clientY+16)+'px';tipEl.classList.add('show')});
var toastEl=E('div','pf-toast');toastEl.setAttribute('role','status');document.body.appendChild(toastEl);var tt;
function toast(m,img){toastEl.innerHTML='';if(img){var i=E('img');i.src=img;i.alt='';toastEl.appendChild(i)}toastEl.appendChild(document.createTextNode(m));toastEl.classList.add('in');clearTimeout(tt);tt=setTimeout(function(){toastEl.classList.remove('in')},2800)}
function secretToast(p){toast(SECRET[p]?'Открыт секретный пин!':'Открыт новый пин!',pin(p))}
function rel(ts){var d=(Date.now()-new Date(ts).getTime())/1000;if(d<60)return 'только что';if(d<3600)return Math.floor(d/60)+' мин назад';if(d<86400)return Math.floor(d/3600)+' ч назад';if(d<172800)return 'вчера';
 return new Date(ts).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:new Date(ts).getFullYear()===new Date().getFullYear()?undefined:'numeric'})}
function plural(n,a,b,c){var m=n%10,k=n%100;return n+' '+(m===1&&k!==11?a:m>=2&&m<=4&&(k<10||k>=20)?b:c)}
function roleOf(p){return p.is_owner?['Владелец','owner']:p.is_admin?['Админ','admin']:['Игрок','']}
function rgb(h){var n=parseInt(h.slice(1),16);return [n>>16&255,n>>8&255,n&255]}
function rgba(h,a){var c=rgb(h);return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')'}
function lum(h){var c=rgb(h).map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]}
function themeCss(t){var b=t.one?t.a:t.b;return t.dir==='radial'?'radial-gradient(120% 90% at 50% 20%,'+t.a+','+b+')':'linear-gradient('+t.dir+','+t.a+','+b+')'}
function isLight(t){return (lum(t.a)+lum(t.one?t.a:t.b))/2>.45}
function paletteVars(el,p){
 var c=COLORS[p.color]?COLORS[p.color][1]:COLORS[6][1],t=p.theme||{a:'#2a0f4a',b:'#06010d',dir:'180deg'},L=isLight(t),s=el.style;
 s.setProperty('--ac',c);s.setProperty('--acg',rgba(c,.5));s.setProperty('--acs',rgba(c,.16));s.setProperty('--tbg',themeCss(t));
 var v=L?{fg:'#111',fg2:'#444',panel:'rgba(255,255,255,.45)',panelb:'rgba(0,0,0,.14)',shadow:'rgba(255,255,255,.6)',field:'rgba(255,255,255,.6)'}:{fg:'#fff',fg2:'#bdbdbd',panel:'rgba(255,255,255,.06)',panelb:'rgba(255,255,255,.14)',shadow:'rgba(0,0,0,.55)',field:'rgba(0,0,0,.35)'};
 for(var k in v)s.setProperty('--'+k,v[k]);el.classList.toggle('pf-light',L)}

/* лица из скина */
var skinImgs={};
function withSkin(url,cb){if(!url)return;var im=skinImgs[url];if(im){if(im.complete&&im.naturalWidth)cb(im);else im.addEventListener('load',function(){cb(im)});return}
 im=new Image();im.crossOrigin='anonymous';im.onload=function(){cb(im)};im.src=url;skinImgs[url]=im}
function paintFace(c,url){withSkin(url,function(im){var x=c.getContext('2d');x.imageSmoothingEnabled=false;x.clearRect(0,0,8,8);x.drawImage(im,8,8,8,8,0,0,8,8);x.drawImage(im,40,8,8,8,0,0,8,8)})}
function faceEl(p){var c=E('canvas','pf-face');c.width=c.height=8;paintFace(c,skinUrl(p));return c}

/* голова слева внизу */
var meBtn=E('a','pf pf-me');meBtn.href='#me';document.body.appendChild(meBtn);
function paintMe(){
 meBtn.innerHTML='';
 if(ST.me){var c=E('canvas');c.width=c.height=8;paintFace(c,skinUrl(ST.me));meBtn.appendChild(c);meBtn.href='#u/'+ST.me.nick;meBtn.appendChild(E('span','','Мой профиль'));paletteVars(meBtn,ST.me)}
 else{meBtn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';meBtn.href='#me';meBtn.appendChild(E('span','',ST.sess?'Создать профиль':'Войти через Discord'))}
 meBtn.setAttribute('aria-label',ST.me?'Мой профиль':'Профиль и вход');
}
paintMe();

/* skinview3d подгружается только когда нужен */
var svP=null;
function needSV(){if(window.skinview3d)return Promise.resolve();if(!svP)svP=new Promise(function(ok,no){var s=document.createElement('script');s.src='assets/lib/skinview3d.bundle.js';s.onload=function(){ok()};s.onerror=no;document.head.appendChild(s)});return svP}
function aim(v,y){v.controls.target.set(0,y,0);v.camera.position.set(0,y,v.camera.position.z);v.controls.update()}

/* ---------- баннер: средняя обработка ---------- */
var PXF=6,bImgs={},bCache={};
function loadBanner(i,cb){var im=bImgs[i];if(im){if(im.complete&&im.naturalWidth)cb(im);else im.addEventListener('load',function(){cb(im)});return}im=new Image();im.onload=function(){cb(im)};im.src=bannerSrc(i);bImgs[i]=im}
function pixelate(im,w,h,out){var sw=Math.max(8,Math.round(w/PXF)),sh=Math.max(5,Math.round(h/PXF)),s=document.createElement('canvas');s.width=sw;s.height=sh;var x=s.getContext('2d'),r=Math.max(sw/im.width,sh/im.height),dw=im.width*r,dh=im.height*r;x.drawImage(im,(sw-dw)/2,(sh-dh)/2,dw,dh);out.width=Math.round(w*DPR);out.height=Math.round(h*DPR);var o=out.getContext('2d');o.imageSmoothingEnabled=false;o.drawImage(s,0,0,out.width,out.height)}
function bannerUrl(i,cb){if(bCache[i])return cb(bCache[i]);loadBanner(i,function(im){var c=document.createElement('canvas');pixelate(im,700,180,c);bCache[i]=c.toDataURL('image/jpeg',.82);cb(bCache[i])})}

/* ---------- 3D-снимки для списка ---------- */
var shots={},shotQ=[],shotBusy=false,shotV=null;
function shot(p,cb){var k=p.skin_path+'|'+p.slim;if(shots[k])return cb(shots[k]);shotQ.push([p,k,cb]);runShots()}
function runShots(){
 if(shotBusy||!shotQ.length)return;shotBusy=true;
 needSV().then(function(){
  if(!shotV){var cv=document.createElement('canvas');shotV=new skinview3d.SkinViewer({canvas:cv,width:300,height:330,preserveDrawingBuffer:true,pixelRatio:2});shotV.renderPaused=true;shotV.fov=36;shotV.zoom=1.5;shotV.animation=null;aim(shotV,7);shotV.playerObject.rotation.y=-.5}
  var job=shotQ.shift();
  return Promise.resolve(shotV.loadSkin(skinUrl(job[0]),{model:job[0].slim?'slim':'default'})).then(function(){
   var s=shotV.playerObject.skin;s.leftArm.rotation.z=.06;s.rightArm.rotation.z=-.06;s.head.rotation.y=.18;s.head.rotation.x=-.04;
   shotV.render();var u=shotV.canvas.toDataURL('image/png');shots[job[1]]=u;job[2](u)});
 })['catch'](function(){}).then(function(){shotBusy=false;runShots()});
}

/* ===================== маршруты ===================== */
var cur={page:null,parts:[]};
function route(page,parts){
 cur={page:page,parts:parts||[]};
 if(page!=='u')stopProfileAnim();
 readyP.then(function(){
  if(cur.page!==page)return;
  if(page==='profiles')renderList();
  else if(page==='u')renderProfile(decodeURIComponent(parts[1]||''));
  else if(page==='me')renderMe();
  else if(page==='feed')renderFeed(parts[1]);
 });
}
function rerender(){if(cur.page)route(cur.page,cur.parts)}
function notReady(box){box.innerHTML='';var b=E('div','pf-box');b.appendChild(E('h2','','Скоро заработает'));b.appendChild(E('p','','Профили и Лента ещё подключаются. Загляни чуть позже.'));box.appendChild(b)}
function needLoginBox(box,title,text){
 var b=E('div','pf-box');b.appendChild(E('h2','',title));b.appendChild(E('p','',text));
 var btn=E('button','pf-btn dc','Войти через Discord');btn.type='button';btn.onclick=login;b.appendChild(btn);box.appendChild(b)}

/* ---------- мой профиль / создание ---------- */
function renderMe(){
 var box=$('#me-box');box.innerHTML='';
 if(!READY)return notReady(box);
 if(!ST.sess)return needLoginBox(box,'Профиль игрока','Войди через Discord. Профиль может создать каждый, у кого на нашем сервере в Discord есть роль игрока.');
 if(ST.me){location.replace('#u/'+encodeURIComponent(ST.me.nick));return}
 if(!ST.member||!ST.member.player){
  var b=E('div','pf-box');b.appendChild(E('h2','','Нужна роль игрока'));
  b.appendChild(E('p','',ST.member?'Ты вошёл, но на сервере Burmalda в Discord у тебя нет роли игрока. Профиль могут создать только игроки.':'Не получилось проверить роль в Discord. Попробуй войти ещё раз.'));
  var r=E('div','pf-row2');r.style.justifyContent='center';
  if(DISCORD){var a=E('a','pf-btn dc','Открыть Discord');a.href=DISCORD;a.target='_blank';a.rel='noopener';r.appendChild(a)}
  var again=E('button','pf-btn ghost','Проверить ещё раз');again.type='button';again.onclick=login;r.appendChild(again);
  var out=E('button','pf-btn ghost','Выйти');out.type='button';out.onclick=function(){logout()};r.appendChild(out);
  b.appendChild(r);box.appendChild(b);return}
 createForm(box);
}
function readSkin(file){return new Promise(function(ok,no){
 if(!file||file.type!=='image/png')return no(new Error('Нужен файл PNG'));
 if(file.size>65536)return no(new Error('Файл больше 64 КБ'));
 var u=URL.createObjectURL(file),im=new Image();
 im.onload=function(){if(im.width!==64||(im.height!==64&&im.height!==32)){URL.revokeObjectURL(u);return no(new Error('Скин должен быть 64×64 или 64×32'))}
  var c=document.createElement('canvas');c.width=64;c.height=64;var x=c.getContext('2d');x.drawImage(im,0,0);
  var slim=false;if(im.height===64){var d=x.getImageData(54,20,2,12).data,tr=0;for(var i=3;i<d.length;i+=4)if(d[i]===0)tr++;slim=tr===d.length/4}
  ok({url:u,file:file,slim:slim})};
 im.onerror=function(){URL.revokeObjectURL(u);no(new Error('Не получилось открыть картинку'))};im.src=u})}
function createForm(box){
 var f=E('form','pf pf-create');f.noValidate=true;
 f.innerHTML='<div><h2>Создание профиля</h2><p class="pf-hint">Ник и скин указываешь сам. Остальное оформление настроишь после создания.</p>'+
  '<label class="l" for="cf-nick">Ник в Minecraft</label><input class="pf-in" id="cf-nick" maxlength="16" autocomplete="off" placeholder="Например, Steve_123">'+
  '<p class="pf-hint">От 3 до 16 символов: латинские буквы, цифры и _</p>'+
  '<label class="l" for="cf-skin">Скин</label><div class="pf-file"><input type="file" id="cf-skin" accept="image/png"></div>'+
  '<p class="pf-hint">Файл PNG 64×64 из лаунчера или с сайта скинов.</p>'+
  '<label class="pf-chk"><input type="checkbox" id="cf-slim"> Тонкие руки (модель Alex)</label>'+
  '<div class="pf-gift"><img src="'+pin(30)+'" alt=""><span>За создание профиля ты получишь пин в подарок.</span></div>'+
  '<p class="pf-err" id="cf-err"></p><button class="pf-btn" id="cf-go" type="submit">Создать профиль</button></div>'+
  '<div class="pf-prev" id="cf-prev"><span>Здесь появится твой персонаж</span></div>';
 box.appendChild(f);
 var skin=null,pv=null,err=$('#cf-err',f);
 function preview(){needSV().then(function(){var host=$('#cf-prev',f);if(!skin)return;
  if(!pv){host.innerHTML='';var cv=E('canvas');host.appendChild(cv);var r=host.getBoundingClientRect();pv=new skinview3d.SkinViewer({canvas:cv,width:r.width,height:r.height});pv.zoom=.9;pv.autoRotate=!RM;pv.autoRotateSpeed=.6;pv.controls.enableZoom=false;pv.animation=new skinview3d.IdleAnimation()}
  Promise.resolve(pv.loadSkin(skin.url,{model:$('#cf-slim',f).checked?'slim':'default'}))['catch'](function(){})})}
 $('#cf-skin',f).addEventListener('change',function(){err.textContent='';var fl=this.files[0];readSkin(fl).then(function(s){skin=s;$('#cf-slim',f).checked=s.slim;preview()},function(e){skin=null;err.textContent=e.message})});
 $('#cf-slim',f).addEventListener('change',preview);
 f.addEventListener('submit',async function(e){e.preventDefault();err.textContent='';
  var nick=$('#cf-nick',f).value.trim();
  if(!NICK_RE.test(nick)){err.textContent='Ник: от 3 до 16 символов, латинские буквы, цифры и _';return}
  if(!skin){err.textContent='Выбери файл скина';return}
  var go=$('#cf-go',f);go.disabled=true;go.textContent='Создаю...';
  try{
   var path=ST.uid+'/'+Date.now()+'.png';await upload('skins',path,skin.file);
   var rows=await db.ins('profiles',{user_id:ST.uid,nick:nick,skin_path:path,slim:$('#cf-slim',f).checked,pin:30,bg:1+Math.floor(Math.random()*BANNERS.length),fx:'end'});
   var me=await db.get('profile_list?user_id=eq.'+ST.uid);ST.me=me&&me[0]||rows[0];
   if(pv){try{pv.dispose()}catch(x){}}
   paintMe();syncStats();toast('Профиль создан! Пин в подарок',pin(30));
   location.hash='#u/'+encodeURIComponent(ST.me.nick);
  }catch(x){err.textContent=x.message;go.disabled=false;go.textContent='Создать профиль'}
 });
}

/* ---------- список профилей ---------- */
var LIST=null;
async function renderList(){
 var box=$('#pl-rows'),q=$('#pl-q');
 if(!READY){notReady(box);return}
 box.innerHTML='<p class="pf-load">Загрузка...</p>';
 try{LIST=await db.get('profile_list?select=*&order=created_at.asc&limit=500')}catch(e){box.innerHTML='';box.appendChild(E('p','pf-empty',e.message));return}
 drawRows();
}
function drawRows(){
 var box=$('#pl-rows'),q=($('#pl-q').value||'').trim().toLowerCase();box.innerHTML='';var n=0;
 (LIST||[]).forEach(function(p){if(q&&p.nick.toLowerCase().indexOf(q)<0)return;n++;
  var r=E('a','pf pf-row fr-'+p.frame);r.href='#u/'+encodeURIComponent(p.nick);paletteVars(r,p);
  var rl=roleOf(p);
  r.innerHTML='<div class="rb"><div class="bgi"></div><img class="fig" alt=""></div><div class="rin"><div class="rnk">'+(p.pin?'<img src="'+pin(p.pin)+'" alt="">':'')+'<b class="ns-'+p.nick_style+'"></b></div><span class="pf-role '+rl[1]+'">'+rl[0]+'</span><div class="meta"><span>'+plural(p.views,'просмотр','просмотра','просмотров')+'</span></div></div>';
  $('b',r).textContent=p.nick;r.setAttribute('aria-label','Профиль '+p.nick);
  if(p.bg)bannerUrl(p.bg,function(u){$('.bgi',r).style.backgroundImage='url('+u+')'});
  if(p.skin_path){var fig=$('.fig',r);shot(p,function(u){fig.src=u;fig.classList.add('ok')})}
  if(matchMedia('(hover:hover)').matches&&!RM){r.addEventListener('mousemove',function(e){var b=r.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;r.style.transform='perspective(1100px) rotateY('+(x*5)+'deg) rotateX('+(-y*7)+'deg) translateY(-4px)'});r.addEventListener('mouseleave',function(){r.style.transform=''})}
  box.appendChild(r)});
 if(!n)box.appendChild(E('p','pf-empty',LIST&&LIST.length?'Никого не нашли':'Пока ни одного профиля. Создай первый!'));
}

/* ===================== страница профиля ===================== */
var V=null,OWN=false,curTab='bg',saveT=null,pending={},view3d=null,follow=false;
var PG=null;/* элементы страницы */
function buildProfileDom(){
 if(view3d){try{view3d.dispose()}catch(e){}view3d=null}
 var host=$('#u-box');host.innerHTML='';
 host.innerHTML='<article class="pf-prof fr-neon" id="pf-prof"><canvas class="pf-firecv" id="pf-fire" aria-hidden="true"></canvas>'+
 '<div class="pf-hero"><div class="pf-banner"><canvas class="pf-bn" id="pf-bn"></canvas><canvas id="pf-fx"></canvas></div><div class="pf-shade"></div>'+
 '<div class="pf-skin3d" id="pf-skin"><canvas id="pf-sv"></canvas></div><div class="pf-zoomhint">Нажми на персонажа. Колесо или два пальца: приблизить</div>'+
 '<div class="pf-info"><div class="pf-who"><img id="pf-emo" alt="" hidden><h1 class="pf-nick" id="pf-nick"></h1></div>'+
 '<div class="pf-meta"><span class="pf-role" id="pf-role"></span><span class="pf-views" data-tip="Просмотры профиля"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span id="pf-vc"></span></span></div>'+
 '<p class="pf-sig" id="pf-sig"></p><div class="pf-acts" id="pf-acts"></div></div></div>'+
 '<div class="pf-tabs" id="pf-tabs" role="tablist"></div><div class="pf-panel" id="pf-panel"></div><div class="pf-save" id="pf-save"></div>'+
 '<div class="pf-stats"><div class="pf-card"><h3>Медали</h3><div class="pf-slots" id="pf-medals"></div></div><div class="pf-card"><h3>Достижения</h3><div class="pf-pips" id="pf-pa"></div><div class="pf-cnt" id="pf-ca"></div></div><div class="pf-card"><h3>Очи Эндера</h3><div class="pf-pips" id="pf-pe"></div><div class="pf-cnt" id="pf-ce"></div></div></div>'+
 '<div class="pf-friends"><div class="pf-card"><h3>Друзья <span id="pf-fc"></span></h3><div id="pf-freq"></div><div class="pf-fl" id="pf-fl"></div></div></div>'+
 '<div class="pf-reacts" id="pf-rx"></div>'+
 '<section class="pf-wall" aria-label="Комментарии"><h3>Стена <span id="pf-wc"></span></h3><div id="pf-comp"></div><ul class="pf-cms" id="pf-cms"></ul></section></article>';
 PG={stage:$('#u-page'),prof:$('#pf-prof'),bn:$('#pf-bn'),fx:$('#pf-fx'),fire:$('#pf-fire')};
 PG.fctx=PG.fx.getContext('2d');PG.fc=PG.fire.getContext('2d');
 TABS.forEach(function(t){var b=E('button','pf-tab',t[1]);b.type='button';b.dataset.t=t[0];b.setAttribute('role','tab');b.addEventListener('click',function(){curTab=t[0];renderPanel()});$('#pf-tabs').appendChild(b)});
}
function stopProfileAnim(){cancelAnimationFrame(fxRaf);cancelAnimationFrame(fireRaf);if(view3d)view3d.renderPaused=true}

async function renderProfile(nick){
 var host=$('#u-box');
 if(!READY){notReady(host);return}
 if(!PG||!$('#pf-prof'))buildProfileDom();
 PG.prof.style.visibility='hidden';
 var rows;
 try{rows=await db.get('profile_list?nick=ilike.'+encodeURIComponent(nick.replace(/[%*]/g,''))+'&limit=20')}catch(e){host.innerHTML='';host.appendChild(E('p','pf-empty',e.message));PG=null;return}
 var p=(rows||[]).filter(function(r){return r.nick.toLowerCase()===nick.toLowerCase()})[0];
 if(cur.page!=='u')return;
 if(!p){host.innerHTML='';var b=E('div','pf-box');b.appendChild(E('h2','','Профиль не найден'));b.appendChild(E('p','','Такого игрока нет. Проверь ник или открой список профилей.'));var a=E('a','pf-btn','Все профили');a.href='#profiles';b.appendChild(a);host.appendChild(b);PG=null;paletteVars(PG?PG.stage:$('#u-page'),{color:6,theme:{a:'#000000',b:'#000000',dir:'180deg'}});return}
 V=p;OWN=!!(ST.uid&&ST.uid===p.user_id);if(OWN)ST.me=Object.assign(ST.me||{},p);
 document.title='Burmalda — '+p.nick;
 PG.prof.style.visibility='';
 applyAll();
 $('#pf-tabs').hidden=$('#pf-panel').hidden=$('#pf-save').hidden=!OWN;
 if(OWN)renderPanel();
 renderActs();renderStats();renderMedals();renderFriends();renderReacts();renderWall();
 initSkin();
 if(typeof window.unlock==='function')window.unlock('player');
 if(!OWN){var seen=lsGet('bm_seen')||{};var k=p.user_id+':'+new Date().toDateString();if(!seen[k]){seen[k]=1;lsSet('bm_seen',seen);
  db.rpc('add_view',{p:p.user_id}).then(function(r){V.views++;$('#pf-vc').textContent=V.views;if(r&&r.pin19){ST.unlocks[19]=1;secretToast(19)}}).catch(function(){})}}
}
function applyAll(){paletteVars(PG.stage,V);applyEmo();applyNick();applyFrame();$('#pf-sig').textContent=V.sig||'';applyRole();$('#pf-vc').textContent=V.views;drawBanner();startFx()}
function applyEmo(){var im=$('#pf-emo');if(V.pin){im.src=pin(V.pin);im.hidden=false}else im.hidden=true}
function applyNick(){var n=$('#pf-nick');n.textContent=V.nick;n.className='pf-nick ns-'+V.nick_style}
function applyFrame(){PG.prof.className='pf-prof fr-'+V.frame;startFire()}
function applyRole(){var r=roleOf(V),el=$('#pf-role');el.textContent=r[0];el.className='pf-role '+r[1]}

function save(fields){
 for(var k in fields){V[k]=fields[k];pending[k]=fields[k]}
 $('#pf-save').textContent='Сохраняю...';clearTimeout(saveT);
 saveT=setTimeout(async function(){var body=pending;pending={};
  try{await db.upd('profiles','user_id=eq.'+ST.uid,body);Object.assign(ST.me,body);$('#pf-save').textContent='Сохранено';paintMe()}
  catch(e){$('#pf-save').textContent='';toast(e.message)}},700)}

/* баннер и эффекты */
function drawBanner(){var bn=PG.bn,w=bn.clientWidth,h=bn.clientHeight;if(!w||!h)return;if(!V.bg){bn.width=1;bn.height=1;bn.getContext('2d').clearRect(0,0,1,1);return}var want=V.bg;loadBanner(want,function(im){if(V&&V.bg===want)pixelate(im,w,h,bn)})}
var fxRaf=0,parts=[],FW=0,FH=0,R=Math.random,FLASH=0,nextFlash=0;
function sizeFx(){FW=PG.fx.clientWidth;FH=PG.fx.clientHeight;PG.fx.width=Math.round(FW*DPR);PG.fx.height=Math.round(FH*DPR);PG.fctx.setTransform(DPR,0,0,DPR,0,0)}
function fireColor(p){var l=p.life;p.c=l>.75?'#fff1a8':l>.5?'#ffc23a':l>.28?'#ff7a12':'#c22a00'}
function flashTick(){var n=performance.now();if(n>nextFlash){FLASH=1;nextFlash=n+3200+R()*2600}FLASH*=.93}
var FXDEF={
 snow:{n:70,init:function(p,f){p.x=R()*FW;p.y=f?R()*FH:-6;p.s=2+Math.floor(R()*3);p.vy=.25+R()*.55;p.ph=R()*6;p.c='#fff';p.a=.5+R()*.45},step:function(p,t){p.y+=p.vy;p.x+=Math.sin(t/1100+p.ph)*.3;return p.y<FH+6}},
 sparks:{n:50,init:function(p,f){p.x=R()*FW;p.y=f?R()*FH:FH+4;p.s=2+Math.floor(R()*2);p.vy=-(.4+R()*1.1);p.vx=R()*.6-.3;p.life=1;p.c=R()<.5?'#ffb347':'#ff7a2e'},step:function(p){p.y+=p.vy;p.x+=p.vx;p.life-=.004;p.a=Math.max(0,p.life);return p.y>-6&&p.life>0}},
 ash:{n:55,init:function(p,f){p.x=R()*FW;p.y=f?R()*FH:-6;p.s=2+Math.floor(R()*3);p.vy=.15+R()*.35;p.ph=R()*6;p.c=R()<.5?'#8a8a8a':'#5a5a5a';p.a=1},step:function(p,t){p.y+=p.vy;p.x+=Math.sin(t/1600+p.ph)*.5;return p.y<FH+6}},
 flies:{n:26,init:function(p){p.x=R()*FW;p.y=R()*FH;p.s=3;p.vx=R()-.5;p.vy=R()-.5;p.ph=R()*6;p.c='#e8ff7a';p.glow=1},step:function(p,t){p.vx+=(R()-.5)*.08;p.vy+=(R()-.5)*.08;p.vx*=.98;p.vy*=.98;p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>FW)p.vx*=-1;if(p.y<0||p.y>FH)p.vy*=-1;p.a=.35+.65*Math.abs(Math.sin(t/700+p.ph));return true}},
 end:{n:55,init:function(p,f){p.x=R()*FW;p.y=f?R()*FH:FH+4;p.s=2+Math.floor(R()*3);p.vy=-(.2+R()*.5);p.life=1;p.c=R()<.6?'#c77dff':'#e0b3ff'},step:function(p){p.y+=p.vy;p.life-=.003;p.a=Math.max(0,p.life);return p.life>0}},
 flame:{n:170,comp:'lighter',init:function(p,f){p.x=R()*FW;p.y=FH+R()*8;p.vy=-(.7+R()*1.8);p.vx=(R()-.5)*.5;p.s=3+Math.floor(R()*4);p.dec=.007+R()*.012;p.life=f?R():1;if(f)p.y=FH-(1-p.life)*FH*.55},
  step:function(p,t){p.y+=p.vy*(1+FLASH*1.5);p.x+=p.vx+Math.sin(t/300+p.y*.05)*.3;p.life-=p.dec;fireColor(p);p.a=Math.max(0,Math.min(1,p.life*1.3));return p.life>0},
  pre:function(c){flashTick();var g=c.createLinearGradient(0,FH,0,FH*.35);g.addColorStop(0,'rgba(255,110,0,'+(.28+FLASH*.45)+')');g.addColorStop(1,'rgba(255,60,0,0)');c.fillStyle=g;c.fillRect(0,0,FW,FH)}}
};
function startFx(){cancelAnimationFrame(fxRaf);if(!PG)return;sizeFx();var c=PG.fctx;c.clearRect(0,0,FW,FH);parts=[];var d=FXDEF[V.fx];if(!d)return;for(var i=0;i<d.n;i++){var p={a:1};d.init(p,true);parts.push(p)}
 (function frame(t){c.clearRect(0,0,FW,FH);if(d.pre)d.pre(c,t||0);c.globalCompositeOperation=d.comp||'source-over';for(var i=0;i<parts.length;i++){var p=parts[i];if(!RM&&!d.step(p,t||0)){p.life=1;p.a=1;d.init(p,false)}c.globalAlpha=p.a==null?1:p.a;c.shadowBlur=p.glow?10:0;c.shadowColor=p.c;c.fillStyle=p.c;c.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s)}c.globalAlpha=1;c.globalCompositeOperation='source-over';if(!RM&&cur.page==='u')fxRaf=requestAnimationFrame(frame)})(0)}
var fireRaf=0,fparts=[],FRW=0,FRH=0,frNext=0;
function sizeFire(){FRW=PG.fire.clientWidth;FRH=PG.fire.clientHeight;PG.fire.width=Math.round(FRW*DPR);PG.fire.height=Math.round(FRH*DPR);PG.fc.setTransform(DPR,0,0,DPR,0,0)}
function edgePoint(){var o=40,w=FRW-2*o,h=FRH-2*o,r=R();if(r<.42)return [o+R()*w,o+h-2];if(r<.62)return [o+2,o+R()*h];if(r<.82)return [o+w-2,o+R()*h];return [o+R()*w,o+2]}
function spawnFire(n,boost){for(var i=0;i<n;i++){var e=edgePoint();fparts.push({x:e[0]+(R()-.5)*6,y:e[1]+(R()-.5)*6,vx:(R()-.5)*.5,vy:-(.5+R()*1.4)*(boost?1.8:1),s:3+Math.floor(R()*4),life:1,dec:.014+R()*.02})}}
function startFire(){cancelAnimationFrame(fireRaf);fparts=[];if(!PG)return;var fc=PG.fc;
 if(V.frame!=='fire'||cur.page!=='u'){fc.clearRect(0,0,FRW,FRH);return}
 sizeFire();
 (function loop(){var n=performance.now();if(n>frNext){frNext=n+3000+R()*2500;spawnFire(140,true);var pr=PG.prof;pr.classList.add('flash');setTimeout(function(){pr.classList.remove('flash')},260)}
  if(!RM)spawnFire(fparts.length<520?7:0);
  fc.clearRect(0,0,FRW,FRH);fc.globalCompositeOperation='lighter';
  for(var i=fparts.length-1;i>=0;i--){var p=fparts[i];p.y+=p.vy;p.x+=p.vx+Math.sin((p.y+n*.02)*.08)*.25;p.life-=p.dec;if(p.life<=0){fparts.splice(i,1);continue}fireColor(p);fc.globalAlpha=Math.min(1,p.life*1.4);fc.fillStyle=p.c;var sz=Math.max(1,Math.round(p.s*(.4+p.life*.6)));fc.fillRect(Math.round(p.x),Math.round(p.y),sz,sz)}
  fc.globalAlpha=1;fc.globalCompositeOperation='source-over';if(!RM&&cur.page==='u')fireRaf=requestAnimationFrame(loop)})()}
var rz;addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(function(){if(cur.page==='u'&&PG&&V){drawBanner();startFx();startFire();var b=$('#pf-skin');if(view3d&&b){var r=b.getBoundingClientRect();view3d.setSize(r.width,r.height)}}},150)});
document.addEventListener('visibilitychange',function(){if(document.hidden){cancelAnimationFrame(fxRaf);cancelAnimationFrame(fireRaf)}else if(cur.page==='u'&&PG&&V){startFx();startFire()}});

/* ---------- 3D: живые позы и тычок ---------- */
function sm(x){return Math.max(0,x)}
var POSE_FN=[
 function(t){var b=Math.sin(t*1.7);return {h:[.04*Math.sin(t*.5),.32*Math.sin(t*.31)*Math.abs(Math.sin(t*.31)),0],la:[.02*b,0,.07+.025*b],ra:[-.02*b,0,-.07-.025*b],lean:[.012*b,.01*Math.sin(t*.6)]}},
 function(t){var b=Math.sin(t*1.6);return {h:[-.16,.15*Math.sin(t*.4),0],la:[.38,0,.62+.02*b],ra:[.38,0,-.62-.02*b],ll:[0,0,.09],rl:[0,0,-.09],lean:[-.07+.012*b,0]}},
 function(t){var p=Math.abs(Math.sin(t*3.2));return {h:[-.22,.1*Math.sin(t*1.6),0],ra:[-.15,0,-2.6-.32*p],la:[.1,0,.28+.1*p],lean:[-.05,.04*Math.sin(t*1.6)],py:1.3*p,ll:[-.25*p,0,.05],rl:[.2*p,0,-.05]}},
 function(t){var s=Math.sin(t*.8);return {h:[.2+.03*s,.22,.16],ra:[-2.35,0,.5],la:[-.72,0,-.48],lean:[.06,.03*s],ll:[0,0,.03],rl:[.08,0,-.03]}},
 function(t){var w=Math.sin(t*7);return {h:[.08*Math.sin(t*3.5),.15,-.06],ra:[0,0,-2.55-.38*w],la:[0,0,.08],lean:[0,-.04+.02*w]}},
 function(t){var s=Math.sin(t*4.2),c=Math.sin(t*2.1);return {h:[.05*s,.25*c,-.12*s],ra:[-.2,0,-(1.1+1.4*sm(c))],la:[-.2,0,1.1+1.4*sm(-c)],lean:[.03,.14*s],py:.7*Math.abs(s),ll:[-.3*s,0,.08],rl:[.3*s,0,-.08]}},
 function(t){var b=Math.sin(t*2.4);return {h:[-.18,.05*b,0],ra:[-1.25+.05*b,0,.18],la:[-.95-.05*b,0,-.25],lean:[.2,0],py:-1.6+.25*b,ll:[-.45,0,.12],rl:[.38,0,-.12],ry:.12}},
 function(t){return {h:[.05*Math.sin(t*.6),.3*Math.sin(t*.35),0],ll:[-1.5,0,.18],rl:[-1.5,0,-.18],la:[.55,0,.28],ra:[.55,0,-.28],lean:[-.2+.015*Math.sin(t*1.5),0],py:-11,cam:-9}},
 function(t){var b=Math.pow(sm(Math.sin(t*1.3)),2)*.85;return {lean:[b,0],h:[b*.45,0,0],la:[-b*.95,0,.06],ra:[-b*.4-.9*Math.min(1,b*2),0,.45*Math.min(1,b*2)]}},
 function(t){var p=Math.sin(t*2.2);return {h:[.04,.06,0],ra:[-1.58+.05*p,-.1,.08],la:[.05,0,.08],lean:[.05+.02*p,0],ry:-.1}},
 function(t){var s=Math.sin(t*.8);return {h:[-.05,.22*Math.sin(t*.4),0],la:[-1.1,0,-.64],ra:[-1.1,0,.64],lean:[-.03,.035*s],ll:[0,0,.05+.02*s],rl:[0,0,-.05+.02*s]}},
 function(t){var s=Math.sin(t*5.5);return {h:[.03*Math.abs(s),0,0],ll:[.55*s,0,0],rl:[-.55*s,0,0],la:[-.5*s,0,.06],ra:[.5*s,0,-.06],lean:[.03,0],py:.35*Math.abs(Math.cos(t*5.5))}},
 function(t){var s=Math.sin(t*9);return {h:[-.1,0,0],ll:[1.0*s,0,0],rl:[-1.0*s,0,0],la:[-1.05*s,0,.1],ra:[1.05*s,0,-.1],lean:[.16,0],py:.9*Math.abs(Math.cos(t*9))}}
];
var KEYS=['h','la','ra','ll','rl'],C={h:[0,0,0],la:[0,0,0],ra:[0,0,0],ll:[0,0,0],rl:[0,0,0],lean:[0,0],py:0,ry:0,cam:0},camOff=0;
var PHd={x:0,y:0,z:0,vx:0,vy:0,vz:0},PBd={x:0,z:0,vx:0,vz:0},FL={y:0,p:0},BASE={head:[0,0,0],body:[0,-6,0],leftArm:[5,-2,0],rightArm:[-5,-2,0]},pokes=[],PTR={on:false,yaw:0,pitch:0};
function spring(o,keys,dt){keys.forEach(function(k){var v='v'+k;o[v]+=(-95*o[k]-9*o[v])*dt;o[k]+=o[v]*dt;if(o[k]>1)o[k]=1;if(o[k]<-1)o[k]=-1})}
function rigTick(pl,dt,t){
 dt=Math.min(dt,.05);var s=pl.skin,T=POSE_FN[(V&&V.pose)||0](t),k=1-Math.exp(-dt*7);
 KEYS.forEach(function(n){var a=T[n]||[0,0,0];for(var i=0;i<3;i++)C[n][i]+=(a[i]-C[n][i])*k});
 var L=T.lean||[0,0];C.lean[0]+=(L[0]-C.lean[0])*k;C.lean[1]+=(L[1]-C.lean[1])*k;C.py+=((T.py||0)-C.py)*k;C.ry+=((T.ry||0)-C.ry)*k;C.cam+=((T.cam||0)-C.cam)*k;
 var dc=C.cam-camOff;view3d.controls.target.y+=dc;view3d.camera.position.y+=dc;camOff=C.cam;
 spring(PHd,['x','y','z'],dt);spring(PBd,['x','z'],dt);
 var fk=1-Math.exp(-dt*5);FL.y+=((follow&&PTR.on?PTR.yaw:0)-FL.y)*fk;FL.p+=((follow&&PTR.on?PTR.pitch:0)-FL.p)*fk;
 var lx=C.lean[0]+PBd.x,lz=C.lean[1]+PBd.z,cx=Math.cos(lx),sx=Math.sin(lx),cz=Math.cos(lz),sz=Math.sin(lz);
 for(var n in BASE){var b=BASE[n],x=b[0],y=b[1]+12,z=b[2],y1=y*cx-z*sx,z1=y*sx+z*cx;s[n].position.set(x*cz-y1*sz,x*sz+y1*cz-12,z1)}
 var hy=follow?C.h[1]*.25:C.h[1];
 s.head.rotation.set(C.h[0]+lx+PHd.x+FL.p,hy+PHd.y+FL.y,C.h[2]+lz+PHd.z);
 s.body.rotation.set(lx,0,lz);var dang=PBd.vz*.05;
 s.leftArm.rotation.set(C.la[0]+lx,C.la[1],C.la[2]+lz+dang);s.rightArm.rotation.set(C.ra[0]+lx,C.ra[1],C.ra[2]+lz+dang);
 s.leftLeg.rotation.set(C.ll[0],C.ll[1],C.ll[2]);s.rightLeg.rotation.set(C.rl[0],C.rl[1],C.rl[2]);
 pl.position.y=C.py;s.rotation.y=C.ry}
function projPart(obj,ly){var v=view3d.camera.position.clone();v.set(0,ly,0);obj.localToWorld(v);v.project(view3d.camera);return v}
function poke(cx,cy){
 if(!view3d)return;var r=view3d.canvas.getBoundingClientRect(),s=view3d.playerObject.skin;
 function px(v){return [(v.x+1)/2*r.width,(1-v.y)/2*r.height]}
 var neck=px(projPart(s.head,0)),top=px(projPart(s.head,8)),hc=px(projPart(s.head,4)),hip=px(projPart(s.body,-6)),bc=px(projPart(s.body,0));
 var x=cx-r.left,y=cy-r.top,size=Math.hypot(top[0]-neck[0],top[1]-neck[1]);
 var now=performance.now();pokes=pokes.filter(function(p){return now-p<1300});pokes.push(now);var m=1+Math.min(1.6,(pokes.length-1)*.4);
 if(Math.hypot(x-hc[0],y-hc[1])<size*.8){var sd=x>=hc[0]?1:-1;PHd.vz+=sd*5.5*m;PHd.vy+=-sd*4.5*m;PHd.vx+=-3*m;return}
 var lo=Math.min(neck[1],hip[1]),hi=Math.max(neck[1],hip[1]);
 if(y>lo&&y<hi+size*.2&&Math.abs(x-bc[0])<size*.85){var sb=x>=bc[0]?1:-1;PBd.vz+=sb*3.6*m;PBd.vx+=-2.4*m;PHd.vz+=sb*1.5*m}}
addEventListener('pointermove',function(e){var b=$('#pf-skin');if(!b||cur.page!=='u')return;var r=b.getBoundingClientRect();var dx=(e.clientX-(r.left+r.width*.5))/(innerWidth*.5),dy=(e.clientY-(r.top+r.height*.32))/(innerHeight*.5);PTR.on=true;PTR.yaw=Math.max(-1,Math.min(1,.35+dx*.9));PTR.pitch=Math.max(-.5,Math.min(.55,dy*.55))});
function initSkin(){
 needSV().then(function(){
  if(cur.page!=='u'||!V)return;
  var box=$('#pf-skin'),r=box.getBoundingClientRect(),cv=$('#pf-sv');
  if(!view3d||view3d.canvas!==cv){
   view3d=new skinview3d.SkinViewer({canvas:cv,width:r.width,height:r.height});
   view3d.fov=38;view3d.zoom=1.3;
   var c=view3d.controls;c.enablePan=false;c.enableZoom=true;c.zoomSpeed=.5;c.enableDamping=true;c.dampingFactor=.06;c.rotateSpeed=.45;c.minPolarAngle=Math.PI*.3;c.maxPolarAngle=Math.PI*.62;
   aim(view3d,5);c.minDistance=14;c.maxDistance=60;camOff=0;C.cam=0;
   view3d.playerObject.rotation.y=-.35;
   var tt0=0;view3d.animation=new skinview3d.FunctionAnimation(function(pl,prog,dt){tt0+=RM?0:dt;rigTick(pl,dt,tt0)});
   var down=null;
   cv.addEventListener('pointerdown',function(e){down={x:e.clientX,y:e.clientY,t:performance.now()}});
   cv.addEventListener('pointerup',function(e){if(!down)return;var d=Math.hypot(e.clientX-down.x,e.clientY-down.y),q=performance.now()-down.t;down=null;if(d<7&&q<380)poke(e.clientX,e.clientY)});
  }else view3d.setSize(r.width,r.height);
  view3d.renderPaused=false;
  if(V.skin_path)Promise.resolve(view3d.loadSkin(skinUrl(V),{model:V.slim?'slim':'default'}))['catch'](function(){});
 }).catch(function(){var b=$('#pf-skin');if(b)b.innerHTML='<p style="padding-top:140px;text-align:center;opacity:.6">3D не поддерживается</p>'});
}

/* ---------- кнопки под ником ---------- */
function gbtn(t,fn){var b=E('button','pf-g');b.type='button';b.appendChild(E('i'));b.appendChild(document.createTextNode(t));b.addEventListener('click',fn);return b}
function copyLink(){var u=location.origin+location.pathname+'#u/'+encodeURIComponent(V.nick);try{navigator.clipboard.writeText(u).then(function(){toast('Ссылка скопирована')},function(){toast(u)})}catch(e){toast(u)}}
function openTab(t){curTab=t;renderPanel();$('#pf-tabs').scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})}
function renderActs(){
 var a=$('#pf-acts');a.innerHTML='';
 if(OWN){a.appendChild(gbtn('Оформление',function(){openTab('bg')}));a.appendChild(gbtn('Поза',function(){openTab('pose')}));a.appendChild(gbtn('Скопировать ссылку',copyLink));a.appendChild(gbtn('Изменить подпись',function(){openTab('sig')}));a.appendChild(gbtn('Выйти из аккаунта',function(){if(confirm('Выйти из аккаунта на этом устройстве?')){logout();location.hash='#profiles'}}))}
 else{a.appendChild(friendBtn());a.appendChild(gbtn('Скопировать ссылку',copyLink));a.appendChild(gbtn('Пожаловаться',function(){report('profile',V.user_id)}))}
}

/* ---------- вкладки оформления ---------- */
function opt(parent,html,cls,on,sel){var b=E('button','pf-op'+(cls?' '+cls:'')+(sel?' sel':''));b.type='button';b.innerHTML=html;b.addEventListener('click',function(){on();renderPanel()});parent.appendChild(b);return b}
function box(cls){return E('div',cls||'pf-opts')}
function ph(t){return E('p','pf-ph',t)}
function renderPanel(){
 if(!OWN)return;
 [].forEach.call($('#pf-tabs').children,function(b){var on=b.dataset.t===curTab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
 var P=$('#pf-panel');P.innerHTML='';var o;
 switch(curTab){
  case 'bg':P.appendChild(ph(BANNERS.length+' готовых фонов, обработка у всех одинаковая.'));o=box('pf-thumbs');
   opt(o,'<span>Без фона</span>','',function(){save({bg:0});drawBanner()},V.bg===0);
   BANNERS.forEach(function(n,i){var b=opt(o,'<img src="'+bannerSrc(i+1)+'" alt="" loading="lazy">','',function(){save({bg:i+1});drawBanner()},V.bg===i+1);b.dataset.tip=n;b.setAttribute('aria-label',n)});break;
  case 'em':var all=isOwnerMe();P.appendChild(ph(all?'У владельца открыты все '+PINS.length+' пинов.':'Один пин рядом с ником. Пины с замком открываются особым способом.'));o=box('pf-emos');
   opt(o,'<b>Нет</b>','',function(){save({pin:0});applyEmo()},V.pin===0);
   PINS.forEach(function(n){var ok=pinAllowed(n),sec=SECRET[n]&&!ok,b;
    if(ok){b=opt(o,'<img src="'+pin(n)+'" alt="">','',function(){save({pin:n});applyEmo()},V.pin===n);if(FREE[n])b.dataset.tip='Есть у всех|'+FREE[n];else if(HINT[n])b.dataset.tip=HINT[n][0]+'|Открыт';else if(SECRET[n])b.dataset.tip='Секретный пин|Открыт'}
    else if(sec){b=opt(o,'<b>???</b>','pf-lk',function(){toast('Секретный пин. Как его получить, догадайся сам')});b.dataset.tip='???|Секретный пин'}
    else{b=opt(o,'<img src="'+pin(n)+'" alt="">','pf-lk',function(){toast(HINT[n][0]+': '+HINT[n][1].toLowerCase())});b.dataset.tip=HINT[n][0]+'|'+HINT[n][1]}});
   P.appendChild(o);
   if(!all){var lg=E('div','pf-legend');lg.innerHTML='<span>Открыто: '+PINS.filter(pinAllowed).length+' из '+PINS.length+'</span><span>С подсказкой: 3</span><span>Секретных: 3</span>';P.appendChild(lg)}
   return;
  case 'col':P.appendChild(ph('Цвет кнопок, рамки, свечения ника и плашек.'));o=box();
   COLORS.forEach(function(c,i){var b=opt(o,'','pf-sw',function(){save({color:i});paletteVars(PG.stage,V)},V.color===i);b.style.background=c[1];b.dataset.tip=c[0];b.setAttribute('aria-label',c[0])});break;
  case 'theme':P.appendChild(ph('Цвет всего фона профиля. Готовые варианты или свой: один цвет или переход из двух.'));o=box();
   THEMES.forEach(function(t){var b=opt(o,'<span>'+t[0]+'</span>','pf-tsw',function(){save({theme:{a:t[1],b:t[2],dir:'180deg',one:false}});paletteVars(PG.stage,V)},V.theme.a===t[1]&&V.theme.b===t[2]&&!V.theme.one);b.style.background='linear-gradient(180deg,'+t[1]+','+t[2]+')'});
   P.appendChild(o);
   var cu=E('div','pf-custom');cu.innerHTML='<label>Цвет 1 <input type="color" class="c1"></label><label class="l2">Цвет 2 <input type="color" class="c2"></label><label>Направление <select class="cd"></select></label><label><input type="checkbox" class="one"> Один цвет</label>';P.appendChild(cu);
   var sel=$('.cd',cu);DIRS.forEach(function(d){var op=E('option','',d[1]);op.value=d[0];sel.appendChild(op)});
   $('.c1',cu).value=V.theme.a;$('.c2',cu).value=V.theme.b;sel.value=V.theme.dir;$('.one',cu).checked=!!V.theme.one;$('.l2',cu).style.opacity=V.theme.one?.4:1;
   var upd=function(){var t={a:$('.c1',cu).value,b:$('.c2',cu).value,dir:sel.value,one:$('.one',cu).checked};$('.l2',cu).style.opacity=t.one?.4:1;save({theme:t});paletteVars(PG.stage,V);[].forEach.call(o.children,function(b){b.classList.remove('sel')})};
   cu.addEventListener('change',upd);cu.addEventListener('input',function(){V.theme={a:$('.c1',cu).value,b:$('.c2',cu).value,dir:sel.value,one:$('.one',cu).checked};paletteVars(PG.stage,V)});return;
  case 'fx':P.appendChild(ph('Анимация поверх фона.'));o=box();FXS.forEach(function(f){opt(o,f[1],'',function(){save({fx:f[0]});startFx()},V.fx===f[0])});break;
  case 'ns':P.appendChild(ph('Как выглядит ник.'));o=box();NS.forEach(function(n){opt(o,n[1],'',function(){save({nick_style:n[0]});applyNick()},V.nick_style===n[0])});P.appendChild(o);
   var nr=E('div','pf-row2');var ni=E('input','pf-in');ni.maxLength=16;ni.value=V.nick;ni.style.maxWidth='260px';ni.setAttribute('aria-label','Ник');var nb=E('button','pf-btn ghost','Сменить ник');nb.type='button';
   nb.onclick=async function(){var v=ni.value.trim();if(v===V.nick)return;if(!NICK_RE.test(v)){toast('Ник: от 3 до 16 символов, латиница, цифры и _');return}
    try{await db.upd('profiles','user_id=eq.'+ST.uid,{nick:v});V.nick=ST.me.nick=v;applyNick();paintMe();history.replaceState(null,'','#u/'+encodeURIComponent(v));toast('Ник изменён')}catch(e){toast(e.message)}};
   nr.appendChild(ni);nr.appendChild(nb);P.appendChild(nr);return;
  case 'fr':P.appendChild(ph('Рамка вокруг всего профиля и карточки в списке.'));o=box();FR.forEach(function(f){opt(o,f[1],'',function(){save({frame:f[0]});applyFrame()},V.frame===f[0])});break;
  case 'pose':P.appendChild(ph('Поза персонажа. Переход между позами плавный. Нажми на голову или тело, и он отреагирует.'));o=box();POSES.forEach(function(p,i){opt(o,p,'',function(){save({pose:i})},V.pose===i)});P.appendChild(o);
   var ch=E('label','pf-chk');ch.innerHTML='<input type="checkbox"> Голова следит за курсором (на телефоне за пальцем)';P.appendChild(ch);
   var fi=$('input',ch);fi.checked=follow;fi.addEventListener('change',function(){follow=fi.checked;lsSet('bm_follow',follow)});return;
  case 'sig':P.appendChild(ph('До 60 символов.'));var inp=E('input','pf-in');inp.maxLength=60;inp.value=V.sig||'';inp.placeholder='Пара слов о себе';inp.style.maxWidth='520px';
   inp.addEventListener('input',function(){$('#pf-sig').textContent=inp.value;save({sig:inp.value})});P.appendChild(inp);return;
  case 'skin':P.appendChild(ph('Новый скин: файл PNG 64×64.'));var sr=E('div','pf-row2');var fin=E('input');fin.type='file';fin.accept='image/png';sr.appendChild(fin);
   var sl=E('label','pf-chk');sl.style.marginTop='0';sl.innerHTML='<input type="checkbox"> Тонкие руки (Alex)';$('input',sl).checked=!!V.slim;sr.appendChild(sl);P.appendChild(sr);
   $('input',sl).addEventListener('change',function(){save({slim:this.checked});initSkin();paintMe()});
   fin.addEventListener('change',function(){readSkin(fin.files[0]).then(async function(s){
    try{var path=ST.uid+'/'+Date.now()+'.png';await upload('skins',path,s.file);$('input',sl).checked=s.slim;await db.upd('profiles','user_id=eq.'+ST.uid,{skin_path:path,slim:s.slim});
     V.skin_path=ST.me.skin_path=path;V.slim=ST.me.slim=s.slim;initSkin();paintMe();toast('Скин обновлён')}catch(e){toast(e.message)}},function(e){toast(e.message)})});
   return;
 }
 P.appendChild(o);
}
follow=!!lsGet('bm_follow');

/* ---------- плашки ---------- */
function pips(el,n,on){el.innerHTML='';for(var i=0;i<n;i++){var e=E('i');if(i<on)e.className='on';el.appendChild(e)}}
function renderStats(){pips($('#pf-pa'),12,V.ach);pips($('#pf-pe'),16,V.eyes);$('#pf-ca').innerHTML='получено <b>'+V.ach+' из 12</b>';$('#pf-ce').innerHTML='найдено <b>'+V.eyes+' из 16</b>'}
async function renderMedals(){var el=$('#pf-medals');el.innerHTML='';var ms=[];try{ms=await db.get('medals?select=slot,title,descr&profile_id=eq.'+V.user_id)}catch(e){}
 for(var s=1;s<=3;s++){var m=ms.filter(function(x){return x.slot===s})[0],d=E('div','pf-slot'+(m?' on':''),m?'★':'');d.dataset.tip=m?(m.title+(m.descr?'|'+m.descr:'')):'Пустой слот|Медали выдаёт администрация';el.appendChild(d)}}

/* ---------- друзья ---------- */
var REL=null;
function friendBtn(){var b=gbtn('Добавить в друзья',onFriend);b.id='pf-fbtn';paintFriendBtn(b);return b}
function paintFriendBtn(b){b=b||$('#pf-fbtn');if(!b)return;var t='Добавить в друзья',done=false;
 if(REL){if(REL.accepted){t='Вы друзья';done=true}else if(REL.requester===ST.uid){t='Заявка отправлена';done=true}else t='Принять заявку'}
 b.lastChild.textContent=t;b.classList.toggle('done',done)}
async function onFriend(){
 if(!canPost()){toast(ST.sess?'Сначала создай свой профиль':'Войди через Discord');return}
 try{
  if(!REL){await db.ins('friendships',{requester:ST.uid,addressee:V.user_id});toast('Заявка в друзья отправлена')}
  else if(REL.accepted){if(!confirm('Убрать '+V.nick+' из друзей?'))return;await db.del('friendships','requester=eq.'+REL.requester+'&addressee=eq.'+REL.addressee);toast('Убрано из друзей')}
  else if(REL.requester===ST.uid){await db.del('friendships','requester=eq.'+ST.uid+'&addressee=eq.'+V.user_id);toast('Заявка отменена')}
  else{await db.upd('friendships','requester=eq.'+V.user_id+'&addressee=eq.'+ST.uid,{accepted:true});toast('Теперь вы друзья')}
 }catch(e){toast(e.message)}
 renderFriends()}
async function renderFriends(){
 var l=$('#pf-fl'),rq=$('#pf-freq'),id=V.user_id;l.innerHTML='';rq.innerHTML='';REL=null;
 try{
  var fr=await db.get('friendships?select=requester,addressee,accepted&accepted=is.true&or=(requester.eq.'+id+',addressee.eq.'+id+')');
  var ids=fr.map(function(f){return f.requester===id?f.addressee:f.requester});
  if(ST.uid&&!OWN){var r=await db.get('friendships?select=requester,addressee,accepted&or=(and(requester.eq.'+ST.uid+',addressee.eq.'+id+'),and(requester.eq.'+id+',addressee.eq.'+ST.uid+'))');REL=r[0]||null}
  var reqs=[];if(OWN)reqs=await db.get('friendships?select=requester&addressee=eq.'+id+'&accepted=is.false');
  var need=ids.concat(reqs.map(function(x){return x.requester})),map={};
  if(need.length)(await db.get('profile_list?select=user_id,nick,skin_path&user_id='+inList(need))).forEach(function(p){map[p.user_id]=p});
  reqs.forEach(function(x){var p=map[x.requester];if(!p)return;var d=E('div','pf-req');var c=faceEl(p);d.appendChild(c);var s=E('span','sp');var b=E('b','',p.nick);s.appendChild(b);s.appendChild(document.createTextNode(' хочет добавить тебя в друзья'));d.appendChild(s);
   var y=E('button','yes','Принять');y.type='button';y.onclick=async function(){try{await db.upd('friendships','requester=eq.'+p.user_id+'&addressee=eq.'+id,{accepted:true});toast('Теперь вы друзья');renderFriends()}catch(e){toast(e.message)}};
   var n=E('button','','Отклонить');n.type='button';n.onclick=async function(){try{await db.del('friendships','requester=eq.'+p.user_id+'&addressee=eq.'+id);renderFriends()}catch(e){toast(e.message)}};
   d.appendChild(y);d.appendChild(n);rq.appendChild(d)});
  ids.forEach(function(fid){var p=map[fid];if(!p)return;var a=E('a','pf-fri');a.href='#u/'+encodeURIComponent(p.nick);var c=E('canvas');c.width=c.height=8;paintFace(c,skinUrl(p));a.appendChild(c);a.appendChild(E('span','',p.nick));l.appendChild(a)});
  $('#pf-fc').textContent=ids.length?plural(ids.length,'друг','друга','друзей'):'';
  if(!ids.length)l.appendChild(E('span','pf-none','Пока никого'));
 }catch(e){l.appendChild(E('span','pf-none','Не удалось загрузить'))}
 paintFriendBtn()}

/* ---------- реакции (профиль и посты) ---------- */
var openPicker=null;
document.addEventListener('click',function(e){if(openPicker&&!e.target.closest('.pf-picker')&&!e.target.closest('.pf-addr'))closePicker()});
document.addEventListener('keydown',function(e){if(e.key==='Escape')closePicker()});
function closePicker(){if(openPicker){openPicker.el.remove();openPicker.btn.setAttribute('aria-expanded','false');openPicker=null}}
/* host: контейнер, list: [{user_id,pin}], onPick(pin|0) */
function drawReacts(host,list,opts){
 host.innerHTML='';var cnt={},mine=0;
 list.forEach(function(r){cnt[r.pin]=(cnt[r.pin]||0)+1;if(r.user_id===ST.uid)mine=r.pin});
 Object.keys(cnt).map(Number).sort(function(a,b){return cnt[b]-cnt[a]}).forEach(function(k){
  var b=E('button','pf-rc'+(mine===k?' mine':''));b.type='button';b.innerHTML='<img src="'+pin(k)+'" alt=""><span>'+cnt[k]+'</span>';b.setAttribute('aria-label','Реакция, '+cnt[k]);
  b.addEventListener('click',function(){opts.pick(mine===k?0:k,mine)});host.appendChild(b)});
 if(opts.canReact){var a=E('button','pf-addr');a.type='button';a.setAttribute('aria-label','Поставить реакцию');a.setAttribute('aria-expanded','false');a.dataset.tip='Поставить реакцию';
  a.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="14" height="14" rx="2"/><path d="M7 12h.01M13 12h.01M7.5 8.5h5"/><path d="M19 15v6M16 18h6"/></svg>';
  a.addEventListener('click',function(e){e.stopPropagation();if(openPicker&&openPicker.btn===a){closePicker();return}closePicker();
   var pk=E('div','pf-picker');pk.appendChild(E('p','','Выбери реакцию. Можно поставить только одну.'));var g=E('div','g');
   PINS.filter(pinAllowed).forEach(function(n){var b=E('button',mine===n?'mine':'');b.type='button';b.innerHTML='<img src="'+pin(n)+'" alt="">';b.addEventListener('click',function(){closePicker();opts.pick(n,mine)});g.appendChild(b)});
   pk.appendChild(g);host.appendChild(pk);a.setAttribute('aria-expanded','true');openPicker={el:pk,btn:a}});host.appendChild(a)}
 if(opts.note)host.appendChild(E('span','pf-rnote',opts.note));
}
async function renderReacts(){
 var host=$('#pf-rx'),list=[];try{list=await db.get('profile_reactions?select=user_id,pin&profile_id=eq.'+V.user_id)}catch(e){}
 var note=OWN?'Реакции ставят другие игроки':!ST.sess?'Войди, чтобы поставить реакцию':!ST.me?'Создай профиль, чтобы ставить реакции':list.length?'':'Будь первым, кто поставит реакцию';
 drawReacts(host,list,{canReact:!OWN&&canPost(),note:note,pick:async function(n,mine){
  if(OWN){toast('На свой профиль реакцию поставить нельзя');return}
  if(!canPost()){toast(ST.sess?'Сначала создай свой профиль':'Войди через Discord');return}
  try{var q='profile_id=eq.'+V.user_id+'&user_id=eq.'+ST.uid;
   if(!n)await db.del('profile_reactions',q);else if(mine)await db.upd('profile_reactions',q,{pin:n});else await db.ins('profile_reactions',{profile_id:V.user_id,user_id:ST.uid,pin:n});
   renderReacts();if(n)checkSecret(3)}catch(e){toast(e.message)}}});
}

/* ---------- жалобы ---------- */
async function report(kind,target){
 if(!canPost()){toast(ST.sess?'Жаловаться могут игроки с профилем':'Войди через Discord');return}
 var reason=prompt('Что не так? Жалобу увидят только модераторы.','');if(reason===null)return;
 try{await db.ins('reports',{kind:kind,target:String(target),reporter:ST.uid,reason:reason.slice(0,300)});toast('Жалоба отправлена')}catch(e){toast(e.status===409?'Ты уже жаловался на это':e.message)}}

/* ---------- комментарии (общая отрисовка) ---------- */
var lastSent=0;
function cooldownLeft(){return isAdmin()?0:Math.max(0,60-Math.floor((Date.now()-lastSent)/1000))}
function composer(host,o){
 host.innerHTML='';
 if(!canPost()){var d=E('div','pf-nocomm');d.textContent=ST.sess?'Писать могут игроки с профилем. ':'Читать могут все, писать могут игроки с профилем. ';
  var a=E('a','',ST.sess?'Создать профиль':'Войти через Discord');a.href='#me';if(!ST.sess)a.onclick=function(e){e.preventDefault();login()};d.appendChild(a);host.appendChild(d);return null}
 var c=E('div','pf-composer');c.appendChild(faceEl(ST.me));
 var col=E('div');col.style.flex='1';col.style.minWidth='0';
 var rto=E('div','pf-replyto');rto.hidden=true;col.appendChild(rto);
 var ta=E('textarea','pf-in');ta.maxLength=o.max;ta.placeholder=o.ph;ta.setAttribute('aria-label',o.ph);ta.style.width='100%';col.appendChild(ta);c.appendChild(col);
 var side=E('div','side2'),btn=E('button','pf-btn','Отправить'),hint=E('small','','1 комментарий в минуту');btn.type='button';side.appendChild(btn);side.appendChild(hint);c.appendChild(side);host.appendChild(c);
 var api={ta:ta,reply:null,setReply:function(cm,nick){api.reply=cm;rto.hidden=!cm;rto.innerHTML='';if(cm){rto.appendChild(document.createTextNode('Ответ для '+nick+' '));var x=E('button','pf-link','отменить');x.type='button';x.onclick=function(){api.setReply(null)};rto.appendChild(x);ta.focus()}}};
 var timer=null;function tick(){var l=cooldownLeft();btn.disabled=l>0;hint.textContent=l>0?'Следующий через '+l+' с':'1 комментарий в минуту';clearTimeout(timer);if(l>0)timer=setTimeout(tick,1000)}tick();
 btn.addEventListener('click',async function(){var v=ta.value.trim();if(!v){ta.focus();return}if(cooldownLeft()>0)return;btn.disabled=true;
  try{await o.send(v,api.reply);ta.value='';api.setReply(null);lastSent=Date.now()}catch(e){toast(e.message);if(String(e.message).indexOf('минуту')>-1)lastSent=Date.now()}tick()});
 return api}
function commentEl(cm,a,opts){
 var li=E('li','pf-cm'+(opts.best?' best':''));li.appendChild(faceEl(a||{}));var b=E('div','body'),top=E('div','top');
 var nk=E('a');nk.href=a?'#u/'+encodeURIComponent(a.nick):'#profiles';nk.appendChild(E('b','',a?a.nick:'Профиль удалён'));top.appendChild(nk);
 if(a&&a.pin){var im=E('img');im.src=pin(a.pin);im.alt='';top.appendChild(im)}
 if(a&&(a.is_owner||a.is_admin))top.appendChild(E('span','tagm',a.is_owner?'Владелец':'Админ'));
 if(opts.best)top.appendChild(E('span','bestt','Лучший ответ'));
 var tm=E('time','',rel(cm.created_at));tm.dateTime=cm.created_at;top.appendChild(tm);b.appendChild(top);b.appendChild(E('p','',cm.body));
 var acts=E('div','acts');
 (opts.extra||[]).forEach(function(x){var bt=E('button','',x[0]);bt.type='button';bt.onclick=x[1];acts.appendChild(bt)});
 if(ST.uid&&cm.author_id===ST.uid){var d=E('button','del','Удалить');d.type='button';d.onclick=function(){opts.del(li)};acts.appendChild(d)}
 else{if(ST.uid){var rp=E('button','','Пожаловаться');rp.type='button';rp.onclick=function(){report(opts.kind,cm.id)};acts.appendChild(rp)}
  if(isAdmin()){var dm=E('button','del','Удалить (модератор)');dm.type='button';dm.onclick=function(){opts.del(li)};acts.appendChild(dm)}}
 if(acts.children.length)b.appendChild(acts);li.appendChild(b);return li}
async function authorsOf(ids){var u=ids.filter(function(x,i){return x&&ids.indexOf(x)===i}),map={};if(!u.length)return map;
 (await db.get('profile_list?select=user_id,nick,skin_path,pin,is_admin,is_owner&user_id='+inList(u))).forEach(function(p){map[p.user_id]=p});return map}

/* ---------- стена профиля ---------- */
async function renderWall(){
 var list=$('#pf-cms'),pid=V.user_id;
 composer($('#pf-comp'),{max:300,ph:'Написать комментарий',send:async function(v){await db.ins('profile_comments',{profile_id:pid,author_id:ST.uid,body:v});await loadWall();if(!OWN)checkSecret(27)}});
 await loadWall();
 async function loadWall(){
  var cms=[];try{cms=await db.get('profile_comments?select=id,author_id,body,created_at&profile_id=eq.'+pid+'&order=created_at.desc&limit=100')}catch(e){}
  var map=await authorsOf(cms.map(function(c){return c.author_id}));list.innerHTML='';
  $('#pf-wc').textContent=plural(cms.length,'комментарий','комментария','комментариев');
  cms.forEach(function(cm){list.appendChild(commentEl(cm,map[cm.author_id],{kind:'profile_comment',del:async function(li){if(!confirm('Удалить комментарий?'))return;try{await db.del('profile_comments','id=eq.'+cm.id);li.classList.add('gone');setTimeout(loadWall,250)}catch(e){toast(e.message)}}}))});
  if(!cms.length){var d=E('li','pf-nocomm','Комментариев пока нет');list.appendChild(d)}
 }
}

/* ===================== Лента ===================== */
var FEED={off:0,done:false,lastPost:null};
async function renderFeed(id){
 var box=$('#feed-box');box.innerHTML='';
 if(!READY)return notReady(box);
 if(id)return renderPost(box,+id);
 document.title='Burmalda — Лента';
 var wrap=E('div','pf pf-feed');box.appendChild(wrap);
 wrap.appendChild(E('h1','pf-h1','Лента'));wrap.appendChild(E('p','pf-sub','Посты игроков сервера. Читать могут все, писать могут игроки с профилем.'));
 var nw=E('div');wrap.appendChild(nw);newPostForm(nw);
 var list=E('div');wrap.appendChild(list);
 var more=E('button','pf-btn ghost pf-more','Показать ещё');more.type='button';more.hidden=true;wrap.appendChild(more);
 FEED.off=0;FEED.done=false;
 async function page(){more.disabled=true;
  try{var posts=await db.get('posts?select=*&order=created_at.desc&limit=15&offset='+FEED.off);FEED.off+=posts.length;FEED.done=posts.length<15;
   await drawPosts(list,posts,false);if(!FEED.off)list.appendChild(E('p','pf-empty','Постов пока нет. Будь первым!'))}
  catch(e){list.appendChild(E('p','pf-empty',e.message))}
  more.hidden=FEED.done;more.disabled=false}
 more.onclick=page;await page();
}
async function drawPosts(list,posts,full){
 if(!posts.length)return;
 var ids=posts.map(function(p){return p.id}),map=await authorsOf(posts.map(function(p){return p.author_id}));
 var rx=[],cc=[];
 try{rx=await db.get('post_reactions?select=post_id,user_id,pin&post_id=in.('+ids.join(',')+')')}catch(e){}
 if(!full)try{cc=await db.get('post_comments?select=post_id&post_id=in.('+ids.join(',')+')')}catch(e){}
 posts.forEach(function(p){list.appendChild(postEl(p,map[p.author_id],rx.filter(function(r){return r.post_id===p.id}),cc.filter(function(c){return c.post_id===p.id}).length,full))});
}
function postEl(p,a,rx,ncom,full){
 var el=E('article','pf-post');var hd=E('div','hd');
 var au=E('a');au.href=a?'#u/'+encodeURIComponent(a.nick):'#profiles';au.appendChild(faceEl(a||{}));au.appendChild(E('b','',a?a.nick:'Профиль удалён'));
 if(a&&a.pin){var im=E('img','pin');im.src=pin(a.pin);im.alt='';au.appendChild(im)}hd.appendChild(au);
 if(a&&(a.is_owner||a.is_admin)){var rl=roleOf(a);hd.appendChild(E('span','pf-role '+rl[1],rl[0]))}
 var tm=E('time','',rel(p.created_at)+(p.edited_at?' · изменено':''));tm.dateTime=p.created_at;hd.appendChild(tm);el.appendChild(hd);
 var h=E('h2');if(full)h.textContent=p.title;else{var ln=E('a','',p.title);ln.href='#feed/'+p.id;h.appendChild(ln)}el.appendChild(h);
 if(p.body)el.appendChild(E('p','tx'+(full?'':' cut'),p.body));
 if(p.images&&p.images.length){var urls=p.images.map(function(x){return pub('feed',x)}),g=E('div','pf-imgs n'+urls.length);
  urls.forEach(function(u,i){var b=E('button');b.type='button';b.setAttribute('aria-label','Открыть фото');var im=E('img');im.src=u;im.alt='';im.loading='lazy';b.appendChild(im);b.onclick=function(){if(typeof window.lbOpen==='function')window.lbOpen(urls,i);else open(u,'_blank')};g.appendChild(b)});el.appendChild(g)}
 var ft=E('div','ft'),rxh=E('div','pf-reacts');ft.appendChild(rxh);
 function drawRx(list){drawReacts(rxh,list,{canReact:canPost(),pick:async function(n,mine){
  if(!canPost()){toast(ST.sess?'Сначала создай свой профиль':'Войди через Discord');return}
  try{var q='post_id=eq.'+p.id+'&user_id=eq.'+ST.uid;if(!n)await db.del('post_reactions',q);else if(mine)await db.upd('post_reactions',q,{pin:n});else await db.ins('post_reactions',{post_id:p.id,user_id:ST.uid,pin:n});
   drawRx(await db.get('post_reactions?select=post_id,user_id,pin&post_id=eq.'+p.id))}catch(e){toast(e.message)}}})}
 drawRx(rx);ft.appendChild(E('span','sp'));
 if(!full){var cl=E('a','pf-link',ncom?plural(ncom,'комментарий','комментария','комментариев'):'Обсудить');cl.href='#feed/'+p.id;ft.appendChild(cl)}
 if(ST.uid&&p.author_id!==ST.uid){var rp=E('button','pf-link','Пожаловаться');rp.type='button';rp.onclick=function(){report('post',p.id)};ft.appendChild(rp)}
 if(ST.uid&&(p.author_id===ST.uid||isAdmin())){var dl=E('button','pf-link del',p.author_id===ST.uid?'Удалить':'Удалить (модератор)');dl.type='button';
  dl.onclick=async function(){if(!confirm('Удалить пост? Это нельзя отменить.'))return;try{await db.del('posts','id=eq.'+p.id);
   if(p.author_id===ST.uid&&p.images.length)req('DELETE','/storage/v1/object/feed',{prefixes:p.images}).catch(function(){});
   toast('Пост удалён');if(full)location.hash='#feed';else el.remove()}catch(e){toast(e.message)}};ft.appendChild(dl)}
 el.appendChild(ft);return el}

/* новый пост */
function compress(file){return new Promise(function(ok,no){
 if(!/^image\//.test(file.type))return no(new Error('Можно загружать только картинки'));
 var u=URL.createObjectURL(file),im=new Image();
 im.onload=function(){var M=1600,r=Math.min(1,M/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*r);c.height=Math.round(im.height*r);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
  c.toBlob(function(b){if(b&&b.type==='image/webp')return ok(b);c.toBlob(function(j){j?ok(j):no(new Error('Не получилось сжать фото'))},'image/jpeg',.85)},'image/webp',.82)};
 im.onerror=function(){URL.revokeObjectURL(u);no(new Error('Не получилось открыть фото'))};im.src=u})}
async function newPostForm(host){
 if(!canPost()){var d=E('div','pf-nocomm');d.style.marginBottom='26px';d.textContent=ST.sess?'Публиковать посты могут игроки с профилем. ':'Публиковать посты могут игроки с профилем. ';
  var a=E('a','',ST.sess?'Создать профиль':'Войти через Discord');a.href='#me';if(!ST.sess)a.onclick=function(e){e.preventDefault();login()};d.appendChild(a);host.appendChild(d);return}
 var f=E('div','pf-new'),t=E('input','pf-in'),tx=E('textarea','pf-in'),th=E('div','pf-thumbsup'),bar=E('div','bar'),l=E('div','l'),fin=E('input'),addp=E('button','pf-btn ghost','Добавить фото'),go=E('button','pf-btn','Опубликовать'),hint=E('span','pf-hint');
 t.maxLength=100;t.placeholder='Заголовок';t.setAttribute('aria-label','Заголовок');tx.maxLength=4000;tx.placeholder='Текст поста';tx.setAttribute('aria-label','Текст поста');tx.rows=4;
 fin.type='file';fin.accept='image/*';fin.multiple=true;fin.hidden=true;addp.type='button';go.type='button';
 l.appendChild(addp);l.appendChild(hint);bar.appendChild(l);bar.appendChild(go);
 f.appendChild(t);f.appendChild(tx);f.appendChild(th);f.appendChild(fin);f.appendChild(bar);host.appendChild(f);
 var files=[];
 function drawTh(){th.innerHTML='';files.forEach(function(b,i){var d=E('div'),im=E('img');im.src=URL.createObjectURL(b);im.alt='';d.appendChild(im);var x=E('button','','×');x.type='button';x.setAttribute('aria-label','Убрать фото');x.onclick=function(){files.splice(i,1);drawTh()};d.appendChild(x);th.appendChild(d)});addp.disabled=files.length>=4;addp.textContent=files.length?'Фото: '+files.length+' из 4':'Добавить фото'}
 addp.onclick=function(){fin.click()};
 fin.onchange=async function(){var fs=[].slice.call(fin.files,0,4-files.length);fin.value='';for(var i=0;i<fs.length;i++){try{files.push(await compress(fs[i]))}catch(e){toast(e.message)}}drawTh()};
 var last=null;try{var r=await db.get('posts?select=created_at&author_id=eq.'+ST.uid+'&order=created_at.desc&limit=1');last=r[0]?new Date(r[0].created_at).getTime():null}catch(e){}
 var timer=null;
 function tick(){var left=isAdmin()||!last?0:last+5*3600e3-Date.now();clearTimeout(timer);
  if(left>0){var hh=Math.floor(left/3600e3),mm=Math.ceil((left%3600e3)/60e3);if(mm===60){hh++;mm=0}go.disabled=true;hint.textContent='Следующий пост через '+(hh?hh+' ч ':'')+mm+' мин';timer=setTimeout(tick,30000)}
  else{go.disabled=false;hint.textContent=isAdmin()?'Админам лимит не мешает':'1 пост в 5 часов, до 4 фото'}}
 tick();
 go.onclick=async function(){var title=t.value.trim(),body=tx.value.trim();if(!title){t.focus();toast('Напиши заголовок');return}
  go.disabled=true;go.textContent='Публикую...';
  try{var paths=[];for(var i=0;i<files.length;i++){var ext=files[i].type==='image/webp'?'webp':'jpg',pth=ST.uid+'/'+Date.now()+'-'+i+'.'+ext;await upload('feed',pth,files[i]);paths.push(pth)}
   var row=await db.ins('posts',{author_id:ST.uid,title:title,body:body,images:paths});last=Date.now();toast('Пост опубликован');location.hash='#feed/'+row[0].id}
  catch(e){toast(e.message);go.textContent='Опубликовать';tick()}}
}

/* один пост с обсуждением */
async function renderPost(box,id){
 var wrap=E('div','pf pf-feed');box.appendChild(wrap);var back=E('a','pf-back','← Вся Лента');back.href='#feed';wrap.appendChild(back);
 var p;try{p=(await db.get('posts?select=*&id=eq.'+id))[0]}catch(e){wrap.appendChild(E('p','pf-empty',e.message));return}
 if(!p){wrap.appendChild(E('p','pf-empty','Пост не найден или удалён'));return}
 document.title='Burmalda — '+p.title;
 var pl=E('div');wrap.appendChild(pl);await drawPosts(pl,[p],true);
 var sec=E('section','pf-wall');sec.style.padding='6px 0 0';var h=E('h3');h.appendChild(document.createTextNode('Обсуждение'));var hc=E('span');h.appendChild(hc);sec.appendChild(h);
 var comp=E('div');sec.appendChild(comp);var ul=E('ul','pf-cms');sec.appendChild(ul);wrap.appendChild(sec);
 var cApi=composer(comp,{max:1000,ph:'Написать комментарий',send:async function(v,reply){await db.ins('post_comments',{post_id:id,author_id:ST.uid,body:v,parent_id:reply||null});await load()}});
 async function load(){
  var cms=[];try{cms=await db.get('post_comments?select=*&post_id=eq.'+id+'&order=created_at.asc&limit=500')}catch(e){}
  var map=await authorsOf(cms.map(function(c){return c.author_id}));ul.innerHTML='';hc.textContent=plural(cms.length,'комментарий','комментария','комментариев');
  var tops=cms.filter(function(c){return !c.parent_id});
  if(p.best_comment)tops.sort(function(a,b){return (b.id===p.best_comment)-(a.id===p.best_comment)});
  function mk(cm,isTop){var a=map[cm.author_id],extra=[];
   if(isTop&&cApi)extra.push(['Ответить',function(){cApi.setReply(cm.id,a?a.nick:'')}]);
   if(ST.uid===p.author_id&&cm.author_id!==ST.uid)extra.push([p.best_comment===cm.id?'Убрать отметку':'Лучший ответ',async function(){try{var nb=p.best_comment===cm.id?null:cm.id;await db.upd('posts','id=eq.'+id,{best_comment:nb});p.best_comment=nb;load()}catch(e){toast(e.message)}}]);
   return commentEl(cm,a,{kind:'post_comment',best:p.best_comment===cm.id,extra:extra,del:async function(li){if(!confirm('Удалить комментарий?'))return;try{await db.del('post_comments','id=eq.'+cm.id);li.classList.add('gone');setTimeout(load,250)}catch(e){toast(e.message)}}})}
  tops.forEach(function(cm){var li=mk(cm,true),reps=cms.filter(function(c){return c.parent_id===cm.id});
   if(reps.length){var r=E('ul','pf-replies');reps.forEach(function(x){r.appendChild(mk(x,false))});$('.body',li).appendChild(r)}ul.appendChild(li)});
  if(!cms.length)ul.appendChild(E('li','pf-nocomm','Комментариев пока нет'));
 }
 await load();
}

/* наружу для основного скрипта сайта */
window.BMS={route:route,syncStats:syncStats,login:login,ready:READY};
})();
