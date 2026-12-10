/* Burmalda: эффекты профиля, переходы на весь экран, анимация реакций, эндермен. */
(function(){
'use strict';
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var DPR=Math.min(2,window.devicePixelRatio||1);
var LOW=(navigator.hardwareConcurrency||4)<=4||Math.min(screen.width,screen.height)<500;
var R=Math.random,PI2=Math.PI*2;
function rr(a,b){return a+R()*(b-a)}
function pick(a){return a[Math.floor(R()*a.length)]}
function rgb(h){var n=parseInt(h.slice(1),16);return [n>>16&255,n>>8&255,n&255]}
function rgba(h,a){var c=rgb(h);return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')'}

/* светящиеся точки рисуются заранее, потом только копируются (быстро) */
var SPR={};
function glow(col,soft){var k=col+(soft?'s':'');if(SPR[k])return SPR[k];var s=64,c=document.createElement('canvas');c.width=c.height=s;var x=c.getContext('2d'),g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
 g.addColorStop(0,soft?rgba(col,.9):'#fff');g.addColorStop(soft?.25:.12,rgba(col,soft?.55:.95));g.addColorStop(.45,rgba(col,soft?.18:.35));g.addColorStop(1,rgba(col,0));x.fillStyle=g;x.fillRect(0,0,s,s);SPR[k]=c;return c}
function dot(x,col,px,py,size,a){if(a<=0)return;x.globalAlpha=Math.min(1,a);var s=size;x.drawImage(glow(col,false),px-s,py-s,s*2,s*2)}
function bokeh(x,col,px,py,size,a){if(a<=0)return;x.globalAlpha=Math.min(1,a);x.drawImage(glow(col,true),px-size,py-size,size*2,size*2)}

/* ===================== описания эффектов =====================
 n: сколько частиц; init(p,first); step(p,dt,t) -> false = частица закончилась; draw(x,p); pre/post(x,t) — фон и слой сверху. */
function layer(p){p.z=R()<.55?0:R()<.7?1:2;p.k=[.55,1,1.7][p.z];return p}
function mkFX(W,H){
 var S={W:W,H:H,flash:0,bolt:null,nextBolt:0,shoot:[],nextShoot:0,rockets:[],nextRocket:0};
 function wrapX(p){if(p.x<-30)p.x=S.W+30;else if(p.x>S.W+30)p.x=-30}
 var D={
 snow:{n:90,init:function(p,f){layer(p);p.x=R()*S.W;p.y=f?R()*S.H:-20;p.s=[1.2,2.2,4.5][p.z]*rr(.8,1.3);p.vy=[.25,.5,.9][p.z]*rr(.8,1.3);p.ph=R()*9;p.rot=R()*6;p.vr=rr(-.02,.02);p.cr=p.z===1&&R()<.5},
  step:function(p,dt,t){p.y+=p.vy*dt;p.x+=Math.sin(t/1400+p.ph)*.35*p.k*dt;p.rot+=p.vr*dt;wrapX(p);return p.y<S.H+20},
  draw:function(x,p){if(p.z===2){bokeh(x,'#e6f6ff',p.x,p.y,p.s*3.2,.55);return}if(p.cr){crystal(x,p.x,p.y,p.s*2.4,p.rot,.85);return}dot(x,'#dff4ff',p.x,p.y,p.s*1.8,p.z?.9:.55)},
  pre:function(x,t){var g=x.createLinearGradient(0,S.H,0,S.H*.55);g.addColorStop(0,'rgba(170,225,255,.20)');g.addColorStop(1,'rgba(170,225,255,0)');x.fillStyle=g;x.fillRect(0,0,S.W,S.H);
   for(var i=0;i<3;i++){var cx=(t/90*(i%2?1:-1)+i*S.W/2.4)%(S.W*1.6)-S.W*.3,cy=S.H*(.86+.05*Math.sin(t/2000+i));x.globalAlpha=.12;x.drawImage(glow('#cfefff',true),cx-S.W*.25,cy-60,S.W*.5,120)}x.globalAlpha=1}},
 flame:{n:150,comp:'lighter',init:function(p,f){layer(p);p.x=R()*S.W;p.y=f?S.H-R()*S.H*.8:S.H+10;p.vy=-[.5,.9,1.4][p.z]*rr(.7,1.4);p.vx=rr(-.3,.3);p.life=f?R():1;p.dec=rr(.004,.01);p.s=[1.5,2.5,5][p.z]},
  step:function(p,dt,t){p.y+=p.vy*dt*(1+S.flash);p.x+=(p.vx+Math.sin(t/260+p.y*.03)*.35)*dt;p.life-=p.dec*dt;return p.life>0&&p.y>-20},
  draw:function(x,p){var l=p.life,c=l>.7?'#fff0a0':l>.45?'#ffb12a':l>.2?'#ff5a0a':'#a01800';if(p.z===2)bokeh(x,c,p.x,p.y,p.s*2.6,l*.6);else dot(x,c,p.x,p.y,p.s*2,l*1.2)},
  pre:function(x,t){var n=performance.now();if(n>S.nextBolt){S.flash=1;S.nextBolt=n+2800+R()*3000}S.flash*=.94;var f=.5+.5*Math.sin(t/180)*Math.sin(t/77);
   var g=x.createLinearGradient(0,S.H,0,S.H*.2);g.addColorStop(0,'rgba(255,90,0,'+(.34+.12*f+S.flash*.35)+')');g.addColorStop(.4,'rgba(200,30,0,'+(.12+S.flash*.15)+')');g.addColorStop(1,'rgba(120,0,0,0)');x.fillStyle=g;x.fillRect(0,0,S.W,S.H)}},
 end:{n:110,init:function(p,f){layer(p);p.up=R()<.35;p.x=R()*S.W;p.y=f?R()*S.H:(p.up?S.H+10:-10);p.vy=(p.up?-1:1)*[.18,.35,.6][p.z]*rr(.7,1.3);p.ph=R()*9;p.s=[1.5,2.5,4][p.z]*rr(.8,1.3);p.c=pick(['#b45cff','#d9a6ff','#8a2be2','#e7c4ff']);p.rot=R()*6;p.life=1},
  step:function(p,dt,t){p.y+=p.vy*dt;p.x+=Math.sin(t/1700+p.ph)*.4*dt;p.rot+=.01*dt;if(p.up){p.life-=.0025*dt;return p.life>0}wrapX(p);return p.y<S.H+12},
  draw:function(x,p){var a=p.up?p.life:1;if(p.z===2){bokeh(x,p.c,p.x,p.y,p.s*3,.45*a);return}if(p.up){dot(x,p.c,p.x,p.y,p.s*1.8,a);return}
   x.globalAlpha=.85;x.save();x.translate(p.x,p.y);x.rotate(p.rot);x.fillStyle=p.z?p.c:'#5a2a7a';x.fillRect(-p.s/2,-p.s/2,p.s,p.s);x.restore()},
  pre:function(x){var g=x.createRadialGradient(S.W/2,S.H/2,S.H*.2,S.W/2,S.H/2,S.W*.75);g.addColorStop(0,'rgba(40,0,70,0)');g.addColorStop(1,'rgba(40,0,70,.4)');x.fillStyle=g;x.fillRect(0,0,S.W,S.H)}},
 ash:{n:90,init:function(p,f){layer(p);p.x=R()*S.W;p.y=f?R()*S.H:-10;p.vy=[.15,.3,.55][p.z]*rr(.7,1.3);p.vx=rr(.1,.45)*p.k;p.ph=R()*9;p.s=[1.5,2.5,4][p.z];p.em=R()<.12;p.rot=R()*6},
  step:function(p,dt,t){p.y+=p.vy*dt;p.x+=(p.vx+Math.sin(t/1500+p.ph)*.3)*dt;p.rot+=.02*dt;wrapX(p);return p.y<S.H+12},
  draw:function(x,p){if(p.em){dot(x,'#ff8a2a',p.x,p.y,p.s*1.6,.6+.4*Math.sin(p.ph+performance.now()/300));return}if(p.z===2){bokeh(x,'#9a9a9a',p.x,p.y,p.s*3,.35);return}
   x.globalAlpha=p.z?.8:.5;x.save();x.translate(p.x,p.y);x.rotate(p.rot);x.fillStyle=p.z?'#8f8f8f':'#5b5b5b';x.fillRect(-p.s/2,-p.s/3,p.s,p.s*.66);x.restore()}},
 sparks:{n:80,comp:'lighter',init:function(p,f){layer(p);p.x=R()*S.W;p.y=f?R()*S.H:S.H+6;p.vy=-[.5,1,1.8][p.z]*rr(.7,1.4);p.vx=rr(-.5,.5);p.life=f?R():1;p.dec=rr(.003,.007);p.s=[1.2,2,3.5][p.z];p.px=p.x;p.py=p.y},
  step:function(p,dt){p.px=p.x;p.py=p.y;p.y+=p.vy*dt;p.x+=p.vx*dt;p.vx+=rr(-.05,.05);p.life-=p.dec*dt;return p.life>0&&p.y>-10},
  draw:function(x,p){var c=p.life>.5?'#ffd36b':'#ff7a2e';x.globalAlpha=p.life;x.strokeStyle=c;x.lineWidth=p.s*.6;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-p.vx*6,p.y-p.vy*6);x.stroke();dot(x,c,p.x,p.y,p.s*2.2,p.life)}},
 flies:{n:38,comp:'lighter',init:function(p){layer(p);p.x=R()*S.W;p.y=R()*S.H;p.vx=rr(-.4,.4);p.vy=rr(-.4,.4);p.ph=R()*9;p.s=[2,3,5][p.z];p.c=pick(['#e8ff7a','#c6ff5a','#fff59a'])},
  step:function(p,dt){p.vx+=rr(-.06,.06)*dt;p.vy+=rr(-.06,.06)*dt;p.vx*=.985;p.vy*=.985;p.x+=p.vx*dt*p.k;p.y+=p.vy*dt*p.k;if(p.x<0||p.x>S.W)p.vx*=-1;if(p.y<0||p.y>S.H)p.vy*=-1;return true},
  draw:function(x,p){var a=.25+.75*Math.pow(Math.abs(Math.sin(performance.now()/900+p.ph)),3);if(p.z===2)bokeh(x,p.c,p.x,p.y,p.s*4,a*.5);else dot(x,p.c,p.x,p.y,p.s*2.6,a)},
  pre:function(x){x.fillStyle='rgba(0,10,0,.18)';x.fillRect(0,0,S.W,S.H)}},
 storm:{n:170,init:function(p,f){layer(p);p.x=R()*S.W*1.2;p.y=f?R()*S.H:-30;p.v=[6,9,13][p.z]*rr(.8,1.2);p.l=[8,14,24][p.z]},
  step:function(p,dt){p.y+=p.v*dt;p.x-=p.v*.22*dt;if(p.x<-20)p.x+=S.W*1.2;return p.y<S.H+30},
  draw:function(x,p){x.globalAlpha=[.25,.4,.55][p.z];x.strokeStyle='#cfe0ff';x.lineWidth=p.z===2?1.6:1;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x+p.l*.22,p.y-p.l);x.stroke()},
  pre:function(x){var n=performance.now();if(n>S.nextBolt){S.nextBolt=n+3500+R()*5000;S.bolt={pts:boltPath(rr(S.W*.15,S.W*.85),0,S.H*rr(.55,.9)),t:n};S.flash=1}
   x.fillStyle='rgba(10,14,30,.28)';x.fillRect(0,0,S.W,S.H)},
  post:function(x){var n=performance.now();if(S.flash>.01){x.globalAlpha=S.flash*.5;x.fillStyle='#e8f0ff';x.fillRect(0,0,S.W,S.H);S.flash*=.86}
   if(S.bolt&&n-S.bolt.t<260){drawBolt(x,S.bolt.pts,1-(n-S.bolt.t)/260)}}},
 petals:{n:55,init:function(p,f){layer(p);p.x=R()*S.W;p.y=f?R()*S.H:-20;p.vy=[.3,.55,.9][p.z]*rr(.8,1.2);p.vx=rr(.2,.7)*p.k;p.s=[3,5,8][p.z]*rr(.8,1.2);p.rot=R()*6;p.vr=rr(-.03,.03);p.fl=R()*6;p.c=pick(['#ffb7d5','#ff9ec7','#ffd1e3','#ff86b8'])},
  step:function(p,dt,t){p.y+=p.vy*dt;p.x+=(p.vx+Math.sin(t/900+p.fl)*.5)*dt;p.rot+=p.vr*dt;p.fl+=.04*dt;wrapX(p);return p.y<S.H+20},
  draw:function(x,p){x.globalAlpha=p.z===2?.6:.9;x.save();x.translate(p.x,p.y);x.rotate(p.rot);x.scale(Math.cos(p.fl),1);x.fillStyle=p.c;x.beginPath();x.ellipse(0,0,p.s,p.s*.55,0,0,PI2);x.fill();x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.ellipse(-p.s*.3,-p.s*.15,p.s*.4,p.s*.18,0,0,PI2);x.fill();x.restore()}},
 bubbles:{n:45,init:function(p,f){layer(p);p.x=R()*S.W;p.y=f?R()*S.H:S.H+20;p.vy=-[.3,.6,1][p.z]*rr(.8,1.2);p.r=[3,6,11][p.z]*rr(.7,1.4);p.ph=R()*9;p.pop=0},
  step:function(p,dt,t){if(p.pop){p.pop+=dt*.08;return p.pop<1}p.y+=p.vy*dt;p.x+=Math.sin(t/600+p.ph)*.4*dt;if(p.y<S.H*rr(.05,.4)&&R()<.004*dt)p.pop=.01;return p.y>-20},
  draw:function(x,p){if(p.pop){x.globalAlpha=1-p.pop;x.strokeStyle='#bff4ff';x.lineWidth=1;x.beginPath();x.arc(p.x,p.y,p.r*(1+p.pop*1.2),0,PI2);x.stroke();return}
   x.globalAlpha=p.z===2?.5:.8;x.strokeStyle='rgba(190,240,255,.85)';x.lineWidth=1.2;x.beginPath();x.arc(p.x,p.y,p.r,0,PI2);x.stroke();x.fillStyle='rgba(190,240,255,.12)';x.fill();
   x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.arc(p.x-p.r*.35,p.y-p.r*.35,p.r*.22,0,PI2);x.fill()},
  pre:function(x){var g=x.createLinearGradient(0,0,0,S.H);g.addColorStop(0,'rgba(0,60,120,0)');g.addColorStop(1,'rgba(0,90,160,.22)');x.fillStyle=g;x.fillRect(0,0,S.W,S.H)}},
 stars:{n:110,init:function(p){layer(p);p.x=R()*S.W;p.y=R()*S.H*.85;p.s=[.8,1.3,2][p.z];p.ph=R()*9;p.sp=rr(.6,2)},step:function(){return true},
  draw:function(x,p){dot(x,p.z===2?'#fff2c0':'#dfe8ff',p.x,p.y,p.s*2.4,.35+.65*Math.abs(Math.sin(performance.now()/1000*p.sp+p.ph)))},
  pre:function(x){var g=x.createLinearGradient(0,0,0,S.H);g.addColorStop(0,'rgba(5,8,30,.45)');g.addColorStop(1,'rgba(5,8,30,0)');x.fillStyle=g;x.fillRect(0,0,S.W,S.H)},
  post:function(x,t,dt){var n=performance.now();if(n>S.nextShoot){S.nextShoot=n+1400+R()*2600;S.shoot.push({x:rr(S.W*.2,S.W*1.1),y:rr(-10,S.H*.35),v:rr(9,15),life:1})}
   for(var i=S.shoot.length-1;i>=0;i--){var s=S.shoot[i];s.x-=s.v*dt;s.y+=s.v*.45*dt;s.life-=.018*dt;if(s.life<=0){S.shoot.splice(i,1);continue}
    var g=x.createLinearGradient(s.x,s.y,s.x+90,s.y-40);g.addColorStop(0,'rgba(255,255,255,'+s.life+')');g.addColorStop(1,'rgba(255,255,255,0)');x.globalAlpha=1;x.strokeStyle=g;x.lineWidth=2;x.beginPath();x.moveTo(s.x,s.y);x.lineTo(s.x+90,s.y-40);x.stroke();dot(x,'#fff',s.x,s.y,6,s.life)}}},
 rain:{n:150,init:function(p,f){layer(p);p.x=R()*S.W;p.y=f?R()*S.H:-30;p.v=[5,8,12][p.z]*rr(.8,1.2);p.l=[7,12,20][p.z];p.sp=0},
  step:function(p,dt){if(p.sp){p.sp+=dt*.09;return p.sp<1}p.y+=p.v*dt;if(p.y>S.H-rr(0,25)&&p.z>0){p.sp=.01;return true}return p.y<S.H+20},
  draw:function(x,p){if(p.sp){x.globalAlpha=(1-p.sp)*.6;x.strokeStyle='#cfe3ff';x.lineWidth=1;x.beginPath();x.ellipse(p.x,p.y,6*p.sp+2,2*p.sp+.5,0,Math.PI,PI2);x.stroke();return}
   x.globalAlpha=[.22,.38,.5][p.z];x.strokeStyle='#bcd6ff';x.lineWidth=p.z===2?1.5:1;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x,p.y-p.l);x.stroke()},
  pre:function(x){x.fillStyle='rgba(10,20,40,.18)';x.fillRect(0,0,S.W,S.H)}},
 leaves:{n:45,init:function(p,f){layer(p);p.x=R()*S.W;p.y=f?R()*S.H:-20;p.vy=[.35,.6,1][p.z]*rr(.8,1.2);p.s=[3,5,8][p.z];p.rot=R()*6;p.vr=rr(-.04,.04);p.ph=R()*9;p.c=pick(['#ff8a1c','#ffb42a','#e0491b','#c9341a','#ffd25a'])},
  step:function(p,dt,t){p.y+=p.vy*dt;p.x+=Math.sin(t/800+p.ph)*.9*dt;p.rot+=p.vr*dt+Math.sin(t/500+p.ph)*.01;wrapX(p);return p.y<S.H+20},
  draw:function(x,p){x.globalAlpha=p.z===2?.65:.95;x.save();x.translate(p.x,p.y);x.rotate(p.rot);var s=p.s;x.fillStyle=p.c;x.fillRect(-s,-s/2,s*2,s);x.fillRect(-s/2,-s,s,s*2);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(-s,-.5,s*2,1);x.restore()}},
 aurora:{n:60,init:function(p){p.x=R()*S.W;p.y=R()*S.H*.7;p.s=rr(.6,1.6);p.ph=R()*9;p.z=0},step:function(){return true},
  draw:function(x,p){dot(x,'#e8f4ff',p.x,p.y,p.s*2.2,.3+.5*Math.abs(Math.sin(performance.now()/1300+p.ph)))},
  pre:function(x,t){x.fillStyle='rgba(2,10,24,.3)';x.fillRect(0,0,S.W,S.H);var cols=[['#3dffb0','#2ad0ff'],['#8a5cff','#3dffb0'],['#2ad0ff','#c06bff']];x.globalCompositeOperation='lighter';
   for(var b=0;b<3;b++){var base=S.H*(.18+b*.1),amp=S.H*.07;for(var i=0;i<=S.W;i+=6){var y=base+Math.sin(i/170+t/2600+b*2)*amp+Math.sin(i/63-t/1700+b)*amp*.35,h=S.H*(.22+.08*Math.sin(i/120+t/1900+b));
     var g=x.createLinearGradient(0,y-h,0,y);g.addColorStop(0,rgba(cols[b][1],0));g.addColorStop(.7,rgba(cols[b][0],.08));g.addColorStop(1,rgba(cols[b][0],.02));x.fillStyle=g;x.fillRect(i,y-h,6,h)}}x.globalCompositeOperation='source-over'}},
 salute:{n:0,comp:'lighter',init:function(){},step:function(){return true},
  post:function(x,t,dt){var n=performance.now();if(n>S.nextRocket){S.nextRocket=n+700+R()*1300;S.rockets.push({x:rr(S.W*.15,S.W*.85),y:S.H+5,vy:-rr(6,8.5),ty:S.H*rr(.15,.45),c:pick(['#ff4d6d','#ffd36b','#5ee7ff','#b36bff','#7dff8a','#ff9a3c']),p:null})}
   for(var i=S.rockets.length-1;i>=0;i--){var r=S.rockets[i];if(!r.p){r.y+=r.vy*dt;dot(x,'#ffe0a0',r.x,r.y,4,1);if(r.y<=r.ty){r.p=[];var m=LOW?40:70;for(var k=0;k<m;k++){var a=PI2*k/m,v=rr(1.6,3.4);r.p.push({x:r.x,y:r.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1})}}continue}
    var alive=false;for(var k=0;k<r.p.length;k++){var q=r.p[k];if(q.l<=0)continue;alive=true;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=.04*dt;q.vx*=.985;q.vy*=.985;q.l-=.012*dt;dot(x,r.c,q.x,q.y,3.2,q.l)}if(!alive)S.rockets.splice(i,1)}}},
 blizzard:{n:200,init:function(p,f){layer(p);p.x=f?R()*S.W:S.W+rr(0,40);p.y=f?R()*S.H:rr(-20,S.H);p.vx=-[2,3.5,6][p.z]*rr(.8,1.2);p.vy=[.7,1.2,2][p.z]*rr(.8,1.2);p.s=[1.2,2,4][p.z];p.ph=R()*9},
  step:function(p,dt,t){p.x+=p.vx*dt*(1+.6*Math.sin(t/900));p.y+=p.vy*dt;if(p.y>S.H+10){p.y=-10}return p.x>-20},
  draw:function(x,p){if(p.z===2){bokeh(x,'#ffffff',p.x,p.y,p.s*2.6,.5);return}dot(x,'#f2f8ff',p.x,p.y,p.s*1.8,p.z?.85:.5)},
  pre:function(x,t){x.fillStyle='rgba(220,235,255,'+(.08+.05*Math.sin(t/900))+')';x.fillRect(0,0,S.W,S.H)}},
 lights:{n:0,init:function(){},step:function(){return true},
  post:function(x,t){var cols=['#ff4d4d','#ffd36b','#5cff7a','#5ee7ff','#ff6bd0','#ff9a3c'],n=Math.max(8,Math.round(S.W/46));for(var row=0;row<2;row++){var y0=row?S.H*.92:S.H*.04,sag=row?-26:30;
   x.globalAlpha=.6;x.strokeStyle='#1d2a1d';x.lineWidth=2;x.beginPath();for(var i=0;i<=40;i++){var u=i/40;x.lineTo(u*S.W,y0+Math.sin(u*Math.PI*3)*sag*.5+sag*4*u*(1-u)*.3)}x.stroke();
   for(var i=0;i<n;i++){var u=(i+.5)/n,px=u*S.W,py=y0+Math.sin(u*Math.PI*3)*sag*.5+sag*4*u*(1-u)*.3+5,c=cols[(i+row)%cols.length],on=.35+.65*Math.max(0,Math.sin(t/420+i*1.7+row));dot(x,c,px,py,13,on);x.globalAlpha=1;x.fillStyle=c;x.fillRect(px-2,py-3,4,6)}}}},
 confetti:{n:90,init:function(p,f){layer(p);p.x=R()*S.W;p.y=f?R()*S.H:-20;p.vy=[.6,1,1.6][p.z]*rr(.8,1.2);p.w=[3,5,8][p.z];p.h=p.w*.5;p.rot=R()*6;p.vr=rr(-.08,.08);p.fl=R()*6;p.c=pick(['#ff4d6d','#ffd36b','#5ee7ff','#b36bff','#7dff8a','#ff9a3c','#ffffff'])},
  step:function(p,dt,t){p.y+=p.vy*dt;p.x+=Math.sin(t/700+p.fl)*.6*dt;p.rot+=p.vr*dt;p.fl+=.1*dt;wrapX(p);return p.y<S.H+20},
  draw:function(x,p){x.globalAlpha=p.z===2?.7:1;x.save();x.translate(p.x,p.y);x.rotate(p.rot);x.scale(1,Math.cos(p.fl));x.fillStyle=p.c;x.fillRect(-p.w/2,-p.h/2,p.w,p.h);x.restore()}}
 };
 D._S=S;return D}
function crystal(x,px,py,s,rot,a){x.globalAlpha=a;x.strokeStyle='#eaf8ff';x.lineWidth=1;x.save();x.translate(px,py);x.rotate(rot);x.beginPath();for(var i=0;i<6;i++){var an=i*Math.PI/3,cx=Math.cos(an),sy=Math.sin(an);x.moveTo(0,0);x.lineTo(cx*s,sy*s);x.moveTo(cx*s*.55,sy*s*.55);x.lineTo(cx*s*.55+Math.cos(an+.7)*s*.3,sy*s*.55+Math.sin(an+.7)*s*.3);x.moveTo(cx*s*.55,sy*s*.55);x.lineTo(cx*s*.55+Math.cos(an-.7)*s*.3,sy*s*.55+Math.sin(an-.7)*s*.3)}x.stroke();x.restore()}
function boltPath(x0,y0,y1){var pts=[[x0,y0]],x=x0,y=y0;while(y<y1){y+=rr(10,26);x+=rr(-22,22);pts.push([x,y])}return pts}
function drawBolt(x,pts,a){x.save();x.globalAlpha=a;x.shadowColor='#bcd4ff';x.shadowBlur=18;x.strokeStyle='#ffffff';x.lineWidth=2.4;x.beginPath();pts.forEach(function(p,i){if(i)x.lineTo(p[0],p[1]);else x.moveTo(p[0],p[1])});x.stroke();x.lineWidth=1;x.strokeStyle='#cfe0ff';x.stroke();x.restore()}

/* ===================== движок для холста ===================== */
function Engine(canvas,id,opt){
 opt=opt||{};var x=canvas.getContext('2d'),W=0,H=0,D,d,parts=[],raf=0,last=0,alive=true,ptr={x:-999,y:-999},mult=opt.mult||1,ER=1,seen=true,slow=0,cnt=0,io=null;
 /* рисуем в обычном разрешении: частицы мягкие, разницы не видно, а нагрузка в 4 раза меньше */
 function size(){W=canvas.clientWidth||innerWidth;H=canvas.clientHeight||innerHeight;canvas.width=Math.round(W*ER);canvas.height=Math.round(H*ER);x.setTransform(ER,0,0,ER,0,0)}
 function build(){size();D=mkFX(W,H);d=D[id];parts=[];if(!d)return;var n=Math.min(260,Math.round(d.n*mult*(LOW?.55:1)));for(var i=0;i<n;i++){var p={};d.init(p,true);parts.push(p)}}
 /* эффект не на экране — не рисуем */
 if('IntersectionObserver' in window){io=new IntersectionObserver(function(es){var v=es[0].isIntersecting;if(v&&!seen&&alive){seen=true;last=0;raf=requestAnimationFrame(frame)}else if(!v){seen=false;cancelAnimationFrame(raf)}});io.observe(canvas)}
 function frame(t){if(!alive||!seen)return;var dt=last?Math.min(3,(t-last)/16.7):1;last=t;
  /* если кадры идут медленно, частиц становится меньше */
  if(dt>1.45)slow++;cnt++;if(cnt>=90){if(slow>45&&parts.length>24)parts.length=Math.round(parts.length*.65);slow=0;cnt=0}
  x.globalAlpha=1;x.clearRect(0,0,W,H);if(!d)return;
  if(d.pre)d.pre(x,t,dt);x.globalCompositeOperation=d.comp||'source-over';
  for(var i=0;i<parts.length;i++){var p=parts[i];if(!RM&&!d.step(p,dt,t)){parts[i]={};d.init(parts[i],false);continue}
   if(ptr.x>-900){var dx=p.x-ptr.x,dy=p.y-ptr.y,q=dx*dx+dy*dy;if(q<8100&&q>1){var f=(1-Math.sqrt(q)/90)*1.6*dt;p.x+=dx/Math.sqrt(q)*f;p.y+=dy/Math.sqrt(q)*f}}
   if(d.draw)d.draw(x,p)}
  x.globalCompositeOperation=d.comp||'source-over';x.globalAlpha=1;if(d.post)d.post(x,t,dt);x.globalCompositeOperation='source-over';x.globalAlpha=1;
  if(!RM)raf=requestAnimationFrame(frame)}
 build();raf=requestAnimationFrame(frame);
 return {stop:function(){alive=false;if(io)io.disconnect();cancelAnimationFrame(raf);x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,canvas.width,canvas.height)},
  resize:function(){build()},pointer:function(px,py){ptr.x=px;ptr.y=py},id:id}}

/* ===================== переход на весь экран ===================== */
var trEl=null,trEng=null,trTimer=0,trRaf=0;
var TR={

 flame:{fx:'flame',mult:3,ms:1600,tint:'#ff4a00',over:fireWall,shake:1},
 end:{fx:'end',mult:3,ms:1700,tint:'#2a0050',over:darken('#14001f',.75)},
 sparks:{fx:'sparks',mult:3,ms:1400,tint:'#ff9a3c',over:darken('#1a0a00',.4)},
 flies:{fx:'flies',mult:4,ms:1700,tint:'#e8ff7a',over:darken('#000a00',.7)},
 storm:{fx:'storm',mult:2,ms:1500,tint:'#cfe0ff',over:stormFlash},
 petals:{fx:'petals',mult:4,ms:1600,tint:'#ffb7d5',over:sweep('#ff9ec7',.18)},
 bubbles:{fx:'bubbles',mult:4,ms:1600,tint:'#5ee7ff',over:darken('#00305a',.45)},
 stars:{fx:'stars',mult:2,ms:1700,tint:'#9fb8ff',over:darken('#02041a',.8)},
 rain:{fx:'rain',mult:2.5,ms:1500,tint:'#9fc2ff',over:darken('#0a1426',.5)},
 leaves:{fx:'leaves',mult:4,ms:1500,tint:'#ff8a1c',over:sweep('#a04a10',.2)},
 aurora:{fx:'aurora',mult:1,ms:1900,tint:'#3dffb0',over:darken('#020a18',.75)},
 blizzard:{fx:'blizzard',mult:1.6,ms:1700,tint:'#bfe9ff',over:frost},
 lights:{fx:'lights',mult:1,ms:1700,tint:'#ffd36b',over:darken('#05030a',.65)},
};
function ease(k){return k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2}
function env(k){return k<.25?k/.25:k>.7?(1-k)/.3:1}
function darken(col,a){return function(x,k,W,H){x.globalAlpha=env(k)*a;x.fillStyle=col;x.fillRect(0,0,W,H)}}
function sweep(col,a){return function(x,k,W,H){var c=ease(k)*(W*1.6)-W*.3;var g=x.createLinearGradient(c-W*.5,0,c+W*.2,0);g.addColorStop(0,rgba(col,0));g.addColorStop(.6,rgba(col,(a||.35)));g.addColorStop(1,rgba(col,0));x.globalAlpha=env(k);x.fillStyle=g;x.fillRect(0,0,W,H)}}
function stormFlash(x,k,W,H){x.globalAlpha=env(k)*.6;x.fillStyle='#0a0e1e';x.fillRect(0,0,W,H);if(k>.12&&k<.3){x.globalAlpha=(.3-k)/.18*.8;x.fillStyle='#f0f4ff';x.fillRect(0,0,W,H)}if(!stormFlash.p||k<.05)stormFlash.p=boltPath(W*rr(.3,.7),0,H*.95);if(k>.12&&k<.42)drawBolt(x,stormFlash.p,1-(k-.12)/.3)}
/* иней рисуется один раз в отдельный холст, потом только открывается от краёв (раньше перерисовывался каждый кадр и лагал) */
var frostCv=null,frostKey='';
function frostLayer(W,H){var key=W+'x'+H;if(frostCv&&frostKey===key)return frostCv;frostKey=key;
 var c=document.createElement('canvas');c.width=W;c.height=H;var x=c.getContext('2d');x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=1.1;x.beginPath();
 for(var i=0;i<(LOW?20:30);i++){var side=i%4,s=R();fern(side===0?s*W:side===1?W:side===2?s*W:0,side===0?0:side===1?s*H:side===2?H:s*H,side,Math.min(W,H)*rr(.2,.36)).forEach(function(g){x.moveTo(g[0],g[1]);x.lineTo(g[2],g[3])})}
 x.stroke();frostCv=c;return c}
function frost(x,k,W,H){
 var a=env(k),grow=Math.min(1,k/.55);
 var g=x.createRadialGradient(W/2,H/2,Math.max(W,H)*(.62-.42*grow),W/2,H/2,Math.max(W,H)*.75);g.addColorStop(0,'rgba(200,240,255,0)');g.addColorStop(.6,'rgba(210,240,255,.55)');g.addColorStop(1,'rgba(240,252,255,.95)');
 x.globalAlpha=a;x.fillStyle=g;x.fillRect(0,0,W,H);x.globalAlpha=a*.22;x.fillStyle='#7fd0ff';x.fillRect(0,0,W,H);
 var fc=frostLayer(W,H);x.save();x.beginPath();x.rect(0,0,W,H);x.ellipse(W/2,H/2,W*(.78-.5*grow),H*(.78-.5*grow),0,0,PI2);x.clip('evenodd');x.globalAlpha=a*.9;x.drawImage(fc,0,0,W,H);x.restore()}
function fern(x0,y0,side,len){var segs=[],an=[Math.PI/2,Math.PI,-Math.PI/2,0][side]+rr(-.6,.6);
 (function br(x,y,a,l,depth){if(depth>2||l<6)return;var n=4,px=x,py=y;for(var i=1;i<=n;i++){var nx=x+Math.cos(a)*l*i/n,ny=y+Math.sin(a)*l*i/n;segs.push([px,py,nx,ny]);
  if(depth<2){br(nx,ny,a+.85,l*.42,depth+1);br(nx,ny,a-.85,l*.42,depth+1)}px=nx;py=ny}})(x0,y0,an,len,0);return segs}
function fireWall(x,k,W,H){var a=env(k),h=H*Math.min(1.1,ease(Math.min(1,k/.5))*1.1);var g=x.createLinearGradient(0,H,0,H-h);g.addColorStop(0,'rgba(255,240,160,.95)');g.addColorStop(.25,'rgba(255,120,0,.85)');g.addColorStop(.6,'rgba(200,20,0,.55)');g.addColorStop(1,'rgba(120,0,0,0)');x.globalAlpha=a;x.fillStyle=g;x.fillRect(0,H-h,W,h);
 x.globalAlpha=a*.35;x.fillStyle='#5a0000';x.fillRect(0,0,W,H)}
function transition(id){
 if(RM||!TR[id])return;endTransition();var T=TR[id];
 var x2=document.createElement('canvas');x2.className='bm-trans';x2.style.pointerEvents='none';x2.setAttribute('aria-hidden','true');document.body.appendChild(x2);
 trEl=document.createElement('canvas');trEl.className='bm-trans top';trEl.setAttribute('aria-hidden','true');document.body.appendChild(trEl);trEl._over=x2;
 trEng=Engine(trEl,T.fx,{mult:T.mult});var ox=x2.getContext('2d'),t0=performance.now();
 function sz(){x2.width=innerWidth;x2.height=innerHeight}sz();
 if(T.shake){var pg=document.querySelector('.page.active');if(pg){pg.classList.remove('bm-shake');void pg.offsetWidth;pg.classList.add('bm-shake');setTimeout(function(){pg.classList.remove('bm-shake')},700)}}
 (function loop(){var k=(performance.now()-t0)/T.ms;if(k>=1){endTransition();return}ox.clearRect(0,0,innerWidth,innerHeight);T.over(ox,k,innerWidth,innerHeight);
  trEl.style.opacity=Math.min(1,env(k)*1.3);trRaf=requestAnimationFrame(loop)})();
 trEl.addEventListener('click',endTransition);trTimer=setTimeout(endTransition,T.ms+200)}
function endTransition(){cancelAnimationFrame(trRaf);clearTimeout(trTimer);if(trEng){trEng.stop();trEng=null}if(trEl){if(trEl._over)trEl._over.remove();trEl.remove();trEl=null}}

/* ===================== анимация реакции ===================== */
var HEARTS={2:'#ff3b4e',41:'#d0303c',42:'#ffd640',43:'#5cff7a',44:'#4db4ff',47:'#c06bff',48:'#ff7aa8',32:'#7a7a8a'};
var bCv=null,bx=null,bParts=[],bRaf=0;
function bEnsure(){if(bCv)return;bCv=document.createElement('canvas');bCv.className='bm-burst';document.body.appendChild(bCv);bx=bCv.getContext('2d');addEventListener('resize',bSize);bSize()}
function bSize(){if(!bCv)return;bCv.width=Math.round(innerWidth*DPR);bCv.height=Math.round(innerHeight*DPR);bx.setTransform(DPR,0,0,DPR,0,0)}
function bLoop(){bx.clearRect(0,0,innerWidth,innerHeight);for(var i=bParts.length-1;i>=0;i--){var p=bParts[i];p.t+=1;
  if(p.img){p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.vx*=.985;p.rot+=p.vr;var a=p.t<p.life*.7?1:1-(p.t-p.life*.7)/(p.life*.3);if(p.t>=p.life){bParts.splice(i,1);continue}
   bx.globalAlpha=Math.max(0,a);bx.save();bx.translate(p.x,p.y);bx.rotate(p.rot);var s=p.s*Math.min(1,p.t/6);bx.imageSmoothingEnabled=false;bx.drawImage(p.img,-s/2,-s/2,s,s);bx.restore()}
  else{p.x+=p.vx;p.y+=p.vy;p.vy+=.06;p.vx*=.96;p.vy*=.96;var l=1-p.t/p.life;if(l<=0){bParts.splice(i,1);continue}dot(bx,p.c,p.x,p.y,p.s*l+1,l)}}
 bx.globalAlpha=1;if(bParts.length)bRaf=requestAnimationFrame(bLoop);else{bRaf=0;bx.clearRect(0,0,innerWidth,innerHeight)}}
function burst(el,src,pinId){
 if(RM||!el)return;bEnsure();var r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,img=new Image();img.src=src;var heart=HEARTS[pinId];
 var big=document.createElement('img');big.src=src;big.alt='';big.className='bm-pop'+(heart?' heart':'');big.style.left=cx+'px';big.style.top=cy+'px';document.body.appendChild(big);setTimeout(function(){big.remove()},heart?1100:750);
 if(heart){for(var i=0;i<(LOW?14:24);i++){var a=rr(-Math.PI*.95,-Math.PI*.05),v=rr(3,8.5);bParts.push({img:img,x:cx,y:cy-20,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.22,s:rr(14,30),rot:rr(-.4,.4),vr:rr(-.06,.06),t:0,life:rr(55,85)})}
  for(var j=0;j<18;j++){var a2=R()*PI2,v2=rr(2,6);bParts.push({x:cx,y:cy-20,vx:Math.cos(a2)*v2,vy:Math.sin(a2)*v2,c:heart,s:rr(4,8),t:0,life:rr(30,50)})}}
 else{for(var k=0;k<22;k++){var a3=R()*PI2,v3=rr(2,6);bParts.push({x:cx,y:cy,vx:Math.cos(a3)*v3,vy:Math.sin(a3)*v3-1.5,c:pick(['#ffd36b','#ffffff','#ff9a3c']),s:rr(3,6),t:0,life:rr(25,45)})}
  for(var m=0;m<5;m++){var a4=rr(-Math.PI*.9,-Math.PI*.1),v4=rr(2.5,5);bParts.push({img:img,x:cx,y:cy,vx:Math.cos(a4)*v4,vy:Math.sin(a4)*v4,g:.2,s:rr(12,18),rot:0,vr:rr(-.1,.1),t:0,life:rr(40,60)})}}
 if(!bRaf)bRaf=requestAnimationFrame(bLoop)}

/* ===================== эндермен ===================== */
var EN_ROWS=['..KKKKKKKK..','..KKKKKKKK..','..KKKKKKKK..','..KKKKKKKK..','..KPMKKMPK..','..KKKKKKKK..','..KKKKKKKK..','..KKKKKKKK..','...KKKKKK...','...KKKKKK...','KK.KKKKKK.KK','KK.KKKKKK.KK','KK.KKKKKK.KK','KK.KKKKKK.KK','KK.KKKKKK.KK','KK.KKKKKK.KK'];
var EN_COL={K:'#141016',P:'#e079fa',M:'#cc00fa'};
function enSprite(){var c=document.createElement('canvas');c.width=12;c.height=16;var x=c.getContext('2d');EN_ROWS.forEach(function(r,y){for(var i=0;i<12;i++){var ch=r[i];if(ch==='.')continue;x.fillStyle=EN_COL[ch];x.fillRect(i,y,1,1)}});
 x.fillStyle='rgba(255,255,255,.06)';x.fillRect(2,0,8,1);return c.toDataURL()}
var EN={el:null,stage:0,timer:0,src:null};
function enTargets(){var out=[];document.querySelectorAll('.page.active img, .page.active .pf-row, .page.active .pf-post, .page.active .mcard, .page.active .acard, .page.active .wk-pic, .page.active .tile').forEach(function(e){var r=e.getBoundingClientRect();if(r.width>110&&r.height>90&&r.top>90&&r.bottom<innerHeight-20&&r.left>=0&&r.right<=innerWidth)out.push(e)});return out}
function enParticles(x,y,n){bEnsure();for(var i=0;i<n;i++){var a=R()*PI2,v=rr(1,4);bParts.push({x:x+rr(-10,10),y:y+rr(-20,20),vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,c:pick(['#cc00fa','#e079fa','#8a2be2']),s:rr(2,5),t:0,life:rr(30,60)})}if(!bRaf)bRaf=requestAnimationFrame(bLoop)}
function enPlace(t){var r=t.getBoundingClientRect(),side=R()<.5?'l':'r',el=EN.el,h=Math.min(150,Math.max(96,r.height*.7));el.style.height=h+'px';el.style.width=(h*12/16)+'px';
 el.className='bm-ender '+side;var y=r.top+rr(0,Math.max(0,r.height-h));el.style.top=y+'px';el.style.left=(side==='l'?r.left-h*12/16*.55:r.right-h*12/16*.45)+'px';el.style.clipPath=side==='l'?'inset(0 0 0 55%)':'inset(0 55% 0 0)';
 requestAnimationFrame(function(){el.classList.add('in')});enParticles(side==='l'?r.left:r.right,y+h*.3,14)}
function enGone(){clearTimeout(EN.timer);if(EN.el){var e=EN.el,r=e.getBoundingClientRect();enParticles(r.left+r.width/2,r.top+r.height/3,24);e.remove()}EN.el=null;EN.stage=0;removeEventListener('pointermove',enNear)}
function enNear(e){if(!EN.el||EN.stage!==1)return;var r=EN.el.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
 if(dx*dx+dy*dy<120*120){var ts=enTargets();if(!ts.length){enGone();return}EN.stage=2;var o=EN.el.getBoundingClientRect();enParticles(o.left+o.width/2,o.top+o.height/3,22);EN.el.classList.remove('in');
  setTimeout(function(){if(!EN.el)return;enPlace(pick(ts));clearTimeout(EN.timer);EN.timer=setTimeout(enGone,3200)},180)}}
function ender(onCatch){
 if(RM||EN.el)return false;var ts=enTargets();if(!ts.length)return false;if(!EN.src)EN.src=enSprite();
 var el=document.createElement('button');el.type='button';el.setAttribute('aria-label','Эндермен');el.style.backgroundImage='url('+EN.src+')';document.body.appendChild(el);EN.el=el;EN.stage=matchMedia('(hover:hover)').matches?1:2;
 el.addEventListener('click',function(e){e.stopPropagation();if(EN.stage===1){enNear({clientX:e.clientX,clientY:e.clientY});return}var r=el.getBoundingClientRect();enParticles(r.left+r.width/2,r.top+r.height/3,60);el.classList.add('caught');var cur=EN.el;EN.el=null;clearTimeout(EN.timer);removeEventListener('pointermove',enNear);setTimeout(function(){cur.remove()},400);if(onCatch)onCatch()});
 enPlace(pick(ts));addEventListener('pointermove',enNear);EN.timer=setTimeout(enGone,3000);return true}

window.BMFX={Engine:Engine,transition:transition,endTransition:endTransition,burst:burst,ender:ender,RM:RM,LOW:LOW,glow:glow};
})();
