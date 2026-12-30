'use strict';
// Aurora Sheet Curling • all distances are in rink pixels, time in seconds.
const $ = id => document.getElementById(id);
const canvas = $('sheet'), ctx = canvas.getContext('2d');
const query = new URLSearchParams(location.search);
const shot = ['start','play','end'].includes(query.get('shot')) ? query.get('shot') : '';
const seed = Number(query.get('seed') || 1);
const TAU = 2 * Math.PI;
const {sin, cos, hypot, abs, min, max} = Math;
const clamp = (v, a, b) => min(b, max(a, v));
function randomStream(s) {
  return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
}
const random = randomStream(query.has('seed') ? seed : Date.now());
function gradient(c,x,y,u,v,...colors) {
  const g=c.createLinearGradient(x,y,u,v);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
  return g;
}
function disk(c,x,y,r,color,stroke,width=1) {
  c.beginPath(); c.arc(x,y,r,0,TAU);
  if(color){ c.fillStyle=color; c.fill() }
  if(stroke){ c.strokeStyle=stroke; c.lineWidth=width; c.stroke() }
}
function box(c,x,y,w,h,r,color) {
  c.fillStyle=color; c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
}
function path(c,color,...coords) {
  c.fillStyle=color; c.beginPath();
  for(let i=0;i<coords.length;i+=2) c.lineTo(coords[i],coords[i+1]);
  c.closePath(); c.fill();
}
function line(c,color,width,...coords) {
  c.strokeStyle=color; c.lineWidth=width; c.beginPath();
  for(let i=0;i<coords.length;i+=2) c.lineTo(coords[i],coords[i+1]);
  c.stroke();
}
function glow(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
  disk(c,x,y,r,g);
}
function star(c,x,y,r,color) {
  path(c,color,x,y-r*1.4,x+r*.21,y-r*.21,x+r,y,x+r*.21,y+r*.21,x,y+r*1.4,x-r*.21,y+r*.21,x-r,y,x-r*.21,y-r*.21);
}
function layer(w,h,scale,paint) {
  const tile=document.createElement('canvas');
  tile.width=w*scale; tile.height=h*scale;
  const c=tile.getContext('2d');
  c.scale(scale,scale); paint(c);
  return tile;
}

// A polar sky of layered light curtains, broken ridgelines and conifers.
function landscape() {
  const c=$('sky').getContext('2d'), rand=randomStream(6872);
  c.scale(1.5,1.5);
  box(c,0,0,1280,800,0,gradient(c,0,0,0,650,'#040924','#092b58','#5777a9','#937abb','#ffc5ac'));
  glow(c,180,272,490,'#00efce66'); glow(c,1080,240,450,'#6252fa8a');
  c.globalCompositeOperation='lighter';
  // Broad folds give the aurora a soft lower edge. Fine streamers run up from it.
  for(let band=0;band<3;band++){
    const color=['#623dfb','#10dcda','#28ffa9'][band];
    for(let x=-80;x<1280;x++){
      const u=x+band*86;
      const y=117+sin(u*.009+1.6)*70+cos(u*.015)*21+sin(u*.026)*13+band*22+u*.026;
      const height=140+38*cos(u*.021)+37*sin(u*.011);
      const light=.72+.15*sin(u*.044)+.13*cos(u*.076);
      const g=c.createLinearGradient(x,y+30,x,y-height);
      g.addColorStop(0,color+'00');g.addColorStop(.15,color+'44');
      g.addColorStop(.23,color+'a0');g.addColorStop(.36,color+'55');
      g.addColorStop(1,color+'00');
      c.globalAlpha=light*(.043+.047*rand());
      path(c,g,x,y+30,x+8,y+30,x+79,y-height,x+66,y-height);
      c.globalAlpha=light*(.12+rand()*.19);
      path(c,g,x,y+33,x+1,y+33,x+71,y-height,x+69,y-height);
    }
  }
  c.globalAlpha=1; c.globalCompositeOperation='source-over';
  for(let i=0;i<690;i++){
    const x=rand()*1280,y=rand()*490;
    disk(c,x,y,rand()*1.25,'#daffffab');
    if(i%29===0){glow(c,x,y,16,'#8afffa77');star(c,x,y,2+rand()*4,'#ebffff')}
  }
  function peak(x,y,w,h,light,dark,snow) {
    const ridge=(a,b,u,v,n)=>{
      if(!n) return [a,b];
      const mx=(a+u)/2, my=(b+v)/2+(rand()-.5)*abs(u-a)*.38;
      return [...ridge(a,b,mx,my,n-1),...ridge(mx,my,u,v,n-1)];
    };
    const left=ridge(x-w,y+h,x,y,6),right=ridge(x,y,x+w,y+h,6);
    path(c,gradient(c,x,y,x,y+h,light,dark),...left,...right,x+w,y+h);
    path(c,dark,x,y,...right,x+w,y+h,x-w*.23,y+h,x+w*.06,y+h*.42,x-w*.05,y+h*.22);
    for(let k=0;k<27;k++){
      const d=rand()*.63, side=k%2?1:-1, edge=side>0?right:left;
      const j=Math.floor((side>0?d:1-d)*63)*2, a=edge[j], b=edge[j+1];
      path(c,side>0?light:snow,a,b,edge[j+2],edge[j+3],a+side*w*(rand()*.23-.09),b+h*(.05+rand()*.34));
    }
    path(c,snow,...left.slice(90),x,y,x-w*.04,y+h*.17,x-w*.13,y+h*.19,x-w*.23,y+h*.42,x-w*.21,y+h*.25);
  }
  for(let x=-80;x<1450;x+=105)peak(x,340+rand()*95,210,240,'#708cc2','#405288','#b9ecff');
  for(const [x,y,w,h] of [[260,308,300,320],[15,264,286,355],[950,282,320,380],[1250,216,320,385],[620,234,365,393]])
    peak(x,y,w,h,'#4875a6','#162e5b','#bcf3ff');
  function pine(x,y,h,shade,snow){
    path(c,shade,x-h*.022,y,x,y-h,x+h*.022,y);
    for(let j=0;j<14;j++){
      const b=y-h+j*h*.063, w=h*(.02+j*.011);
      for(const side of [-1,1]){
        const tip=x+w*side*(.75+rand()*.45);
        path(c,shade,x,b,tip,b+h*.123,tip-side*w*.45,b+h*.107,tip,b+h*.14,x,b+h*.122);
        if(snow)path(c,snow,x,b,tip,b+h*.123,x+w*side*.39,b+h*.082,x+w*side*.48,b+h*.101,x,b+h*.064);
      }
    }
  }
  for(let j=0;j<3;j++){
    const ground=x=>545+80*j+70*sin(.006*x+j*2);
    const shade=['#244377','#0a2146','#06142f'][j];
    for(let x=0;x<=1280;x+=4){
      const y=ground(x);
      box(c,x,y,5,800-y,0,shade);
      if(rand()<.42)pine(x,y,18+rand()*90,shade,j?'#20406b':null);
    }
  }
  for(const [x,y,h] of [[10,780,378],[92,819,285],[387,856,340],[560,804,280],[1154,812,286],[1267,805,412],[1214,831,262]])
    pine(x,y,h,'#041029','#295585');
  box(c,0,520,1280,280,0,gradient(c,0,520,0,800,'#030c2200','#020c26bb'));
}
landscape();

// Cut the wordmark out of geometric strokes so the silhouette is font independent.
const glyphs={
  A:'M0 96 L33 0 H65 L98 96 H70 L65 78 H32 L27 96 Z M39 57 H59 L49 23 Z',
  U:'M0 0 H26 V61 Q26 75 44 75 Q62 75 62 61 V0 H88 V63 Q88 98 44 98 Q0 98 0 63 Z',
  R:'M0 96 V0 H54 Q87 0 87 32 Q87 52 69 60 L92 96 H61 L43 65 H26 V96 Z M26 21 V44 H48 Q60 44 60 32 Q60 21 48 21 Z',
  O:'M0 48 Q0 -2 48 -2 Q96 -2 96 48 Q96 98 48 98 Q0 98 0 48 M25 48 Q25 76 48 76 Q71 76 71 48 Q71 20 48 20 Q25 20 25 48'
};
const logo=layer(650,270,2,c=>{
  c.translate(325,0);
  c.save(); c.scale(1,.46); glow(c,0,286,283,'#001029f5'); c.restore();
  path(c,'#102747',-169,113,-92,51,-70,65,-15,14,19,45,42,32,150,105);
  path(c,'#abffed',-166,110,-92,51,-70,65,-15,14,-41,60,-27,53,-94,106,-71,75,-95,65);
  path(c,'#f3ffff',-15,14,19,45,42,32,150,105,44,47,59,68,20,52,36,78,-17,40,-26,45);
  star(c,88,31,14,'#bffff6');
  c.save();
  c.translate(-282,93); c.transform(1,0,-.176,1,0,0);
  const letters=new Path2D();
  [...'AURORA'].forEach((ch,i)=>letters.addPath(new Path2D(glyphs[ch]),new DOMMatrix().translate([0,98,194,286,390,480][i],0)));
  c.lineJoin='round'; c.lineWidth=11; c.strokeStyle='#081a39';
  c.translate(0,7); c.stroke(letters); c.fillStyle='#227396'; c.fill(letters,'evenodd');
  c.translate(0,-7); c.stroke(letters);
  c.fillStyle=gradient(c,0,24,0,110,'#ffffff','#effdff','#96dff7'); c.fill(letters,'evenodd');
  star(c,334,48,15,'#53ffda');
  c.restore();
  c.transform(1,0,-.16,1,38,0);
  c.font='1000 40px "Noto Sans",sans-serif'; c.textAlign='center'; c.letterSpacing='6px';
  c.lineWidth=8; c.strokeStyle='#071935'; c.strokeText('SHEET CURLING',0,243);
  c.fillStyle='#70ffda'; c.fillText('SHEET CURLING',0,243);
  for(const side of [-1,1])path(c,'#75ffe0',side*209,223,side*285,227,side*209,232);
});

const radius=21, house=165, tee=202, hack=721, hog=446, edge=222, back=tee-house;
const ice=layer(480,1200,2,c=>{
  const rand=randomStream(593);
  c.translate(240,200);
  box(c,-239,-200,478,1200,0,gradient(c,-239,0,239,0,'#263d57','#051126','#051126','#253f5a'));
  for(const side of [-1,1]){
    line(c,'#58ffdf',3,side*235,-200,side*235,1000);
    line(c,'#afcfe9',2,side*226,-200,side*226,1000);
    for(let i=-180;i<1000;i+=55)line(c,'#46809b',1,side*226,i,side*235,i);
  }
  box(c,-edge,-200,edge*2,1200,0,gradient(c,-edge,0,edge,0,'#99bdd9','#d6eafa','#edf8ff','#e1f2fc','#abcee7'));
  for(let j=0;j<380;j++){
    const x=rand()*444-edge;
    line(c,rand()<.5?'#5386ba07':'#ffffff19',rand()*4,x,-200,x,1000);
  }
  line(c,'#365e81a0',1.5,-edge,back,edge,back);
  for(const y of [hog,635]){
    line(c,'#cd334cdd',6,-edge,y,edge,y);
    for(const side of [-1,1])path(c,'#b42040',side*222,y-11,side*209,y,side*222,y+11);
  }
  disk(c,0,tee,house,gradient(c,-90,40,108,342,'#2764ce','#103da0','#176ae1'),'#114291',2);
  disk(c,0,tee,house*.74,gradient(c,-100,115,100,300,'#ffffff','#dbf2ff','#ffffff'));
  disk(c,0,tee,house*.487,gradient(c,-60,132,55,288,'#ff3f55','#d91c41','#ff4355'));
  disk(c,0,tee,house*.21,'#f6ffff');
  line(c,'#102e5680',1.5,0,-200,0,1000);
  line(c,'#102e5680',1.5,-edge,tee,edge,tee);
  disk(c,0,tee,4,'#173964');
  for(let j=0;j<100;j++){
    const x=rand()*444-edge,y=rand()*980-60;
    glow(c,x,y,rand()*52,rand()<.5?'#ffffff29':'#409ae114');
  }
  for(let j=0;j<42000;j++){
    const x=rand()*444-edge,y=rand()*1200-200;
    box(c,x,y,rand()*1.45,.85,0,rand()<.5?'#0d52931b':'#ffffff44');
    if(j%24===0){
      const a=rand()*TAU, l=rand()**3*115;
      line(c,j%48?'#559bb61a':'#ffffff42',rand()*.95,x,y,clamp(x+l*sin(a),-edge,edge),y+l*cos(a));
    }
  }
  for(const d of [-1,1]){
    box(c,d*31-15,751,30,25,6,'#758ca2');
    box(c,d*31-13,753,26,20,4,'#142742');
    for(let y=757;y<772;y+=4)line(c,'#42607a',2,d*31-10,y,d*31+10,y);
  }
});

// Pre-render granite and enamel separately so the handle turns under a fixed light.
const stoneBase=layer(120,120,2,c=>{
  const r=randomStream(764);
  c.translate(60,58);
  glow(c,3,7,53,'#031331de');
  disk(c,0,5,40,'#15243a');
  disk(c,0,0,40,gradient(c,-14,-40,20,40,'#dde9ed','#899aa4','#3e4753','#1e2a38'),'#324058',1.5);
  for(let i=0;i<2350;i++){
    const a=r()*TAU,d=24+r()*15;
    disk(c,d*sin(a),d*cos(a),r()*.91,r()>.52?'#f0f9ff8c':'#0c17247a');
  }
  disk(c,0,0,31,'#14223c','#edf6ff80',1);
});
const enamel=['#eb103a','#ffb500'].map((color,i)=>layer(100,100,2,c=>{
  c.translate(50,50);
  const dark=i?'#ac4d00':'#850027', highlight=i?'#fff58b':'#ff7a80',mid=i?'#ffce06':'#ff1c42';
  disk(c,0,0,29.5,gradient(c,-5,-29,0,29,highlight,color,dark));
  disk(c,0,-1,25,gradient(c,0,-25,0,23,mid,color,mid),dark,1);
  disk(c,0,-1,17,null,'#ffffff4d',1.4);
  c.shadowColor='#230823c4'; c.shadowBlur=7; c.shadowOffsetY=7;
  box(c,-22,-7,44,15,7,dark);
  c.shadowColor='transparent';
  box(c,-22,-9,44,14,7,gradient(c,0,-9,0,5,'#fff4cf',highlight,mid,color,dark));
  box(c,-17,-7,32,2,1,'#ffffffab');
  c.beginPath(); c.arc(0,0,26,-2.64,-1.78);
  c.strokeStyle='#ffffefb0'; c.lineWidth=1.8; c.stroke();
  disk(c,-14,-22,1.7,'#ffffff');
}));
function drawStone(s,scale=1){
  ctx.save(); ctx.translate(s.x,s.y);
  ctx.scale(radius/40*scale,radius/40*scale);
  ctx.drawImage(stoneBase,-60,-58,120,120);
  ctx.rotate(s.angle);
  ctx.drawImage(enamel[s.team],-50,-50,100,100);
  ctx.restore();
}
function brush(x,y,phase){
  const wave=sin(phase);
  ctx.save(); ctx.translate(x+wave*28,y-43); ctx.rotate(-.27+wave*.1);
  ctx.shadowBlur=7; ctx.shadowColor='#0c356897'; ctx.shadowOffsetY=5;
  box(ctx,-34,-9,68,21,6,'#072442');
  ctx.shadowColor='transparent';
  box(ctx,-32,-7,64,12,4,'#ff424b');
  for(let i=-26;i<=26;i+=4)line(ctx,'#ffce87',1,i,6,i,10);
  box(ctx,-27,-7,54,3,2,'#ffa190');
  ctx.rotate(1.09);
  ctx.shadowBlur=6; ctx.shadowColor='#122e677a';
  box(ctx,-5,-153,10,157,5,gradient(ctx,-5,0,5,0,'#09233b','#60869b','#061934'));
  ctx.shadowColor='transparent';
  box(ctx,-5,-141,10,37,2,'#192b47');
  for(const i of [-104,-98,-38,-32])box(ctx,-5,i,10,3,0,'#64fbdc');
  box(ctx,-7,-21,14,25,4,'#112440'); disk(ctx,0,0,4,'#d1efff');
  ctx.restore();
}
let trail=[], time=0;
const frost=layer(120,54,2,c=>{
  c.translate(60,27);
  c.save(); c.scale(1,.47);
  glow(c,0,0,51,'#10cbecad');c.restore();
  const r=randomStream(865);
  for(let i=0;i<36;i++){
    const x=r()*48-24,y=r()*18-9;
    line(c,i%4?'#ffffff93':'#2aacc745',.6+r(),x-9-r()*14,y+2,x+10+r()*15,y-2);
    disk(c,r()*108-54,r()*24-12,r()*1.7,'#ffffffdb');
  }
});
function drawTrail(){
  for(const m of trail){
    ctx.globalAlpha=clamp(1-(time-m.t)/1.65,0,1)*.71;
    ctx.save();ctx.translate(m.x,m.y);ctx.rotate(-.18+sin(m.t*19)*.18);
    ctx.drawImage(frost,-60,-27,120,54);ctx.restore();
  }
  ctx.globalAlpha=1;
  if(!sweeping || !active)return;
  const r=randomStream(643);
  for(let i=0;i<66;i++){
    const age=(time*2.5+r())%1;
    const x=active.x+(i%2?-1:1)*(28+r()*49*age)+sin(time*19)*12;
    const y=active.y-44+age*(r()*95-32);
    disk(ctx,x,y,r()*2*(1-age)+.4,'white','#79ceddaa',.6);
    if(i%14===0)star(ctx,x,y,5*(1-age)+1,'white');
  }
}
function flurries(){
  const r=randomStream(741);
  for(let i=0;i<115;i++){
    const y=(r()*800+time*(8+r()*25))%800;
    const x=(r()*1280+sin(time*.47+i)*18+20)%1280;
    disk(ctx,x,y,.4+r()*1.8,'#e1fbff99');
    if(i%10===1)glow(ctx,x,y,6,'#addbff88');
  }
}

// Sources feed a single gain bus. Only the first gesture opens an audio context.
let audio,master,rumble,swish,muted=false;
function enableAudio(){
  if(audio || !window.AudioContext || shot)return;
  audio=new AudioContext();
  master=audio.createGain(); master.connect(audio.destination);
  master.gain.value=muted?0:.35;
  const noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  function loop(freq) {
    const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
    src.buffer=noise; src.loop=true;
    filter.type='bandpass'; filter.frequency.value=freq;
    gain.gain.value=0; src.connect(filter).connect(gain).connect(master); src.start();
    return gain.gain;
  }
  rumble=loop(175); swish=loop(2900);
}
function soundMotion(speed=0,sweep=false) {
  if(!audio)return;
  rumble.setTargetAtTime(min(speed/440,.8),audio.currentTime,.05);
  swish.setTargetAtTime(sweep?.15*abs(cos(time*19)):0,audio.currentTime,.018);
}
function tone(freq,duration,gain,delay=0,type='sine') {
  if(!audio || muted)return;
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;
  o.frequency.value=freq; o.type=type; o.connect(g).connect(master);
  g.gain.setValueAtTime(gain,t); g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.start(t); o.stop(t+duration);
}
function clack(speed) {
  const volume=min(speed/230,1);
  tone(412,.091,volume,0,'triangle'); tone(1820,.054,volume*.42); tone(873,.08,volume*.3,.009);
}
function chime(){ [523,659,784,1047].forEach((f,i)=>tone(f,.54,.29,i*.09)) }

// Match state. Team 0 is crimson. The team without the hammer always leads.
const names=['Crimson','Gold'], levels=['Rookie','Club','Pro'];
const step=1/120, drag=95;
let mode='title', level=1, paused=false, hammer=1, end=1, thrown=0, scores=[];
let stones=[], active=null, aim=0, power=61, curl=1, waiting=0, sweeping=false;
let plan=null, report='', keySweep=false, pointer=null, scrub=0;
const keys=new Set();
const teamToThrow=()=> (thrown%2 ? hammer : 1-hammer);
const total=team=>scores.reduce((sum,row)=>sum+row[team],0);
const distance=s=>hypot(s.x,s.y-tee);
const speed=s=>hypot(s.vx,s.vy);
function stone(team,x,y,angle=0) {
  return {team,x,y,angle,vx:0,vy:0,spin:0,touched:false};
}
function countHouse(list) {
  const inHouse=list.filter(s=>distance(s)<=house+radius).sort((a,b)=>distance(a)-distance(b));
  const first=inHouse[0];
  if(!first)return [];
  const other=inHouse.find(s=>s.team!==first.team);
  return inHouse.filter(s=>s.team===first.team && (!other || distance(s)<distance(other)-1e-6));
}
function launch(team,offset,weight,spin) {
  const s=stone(team,0,hack),a=Math.atan2(offset,hack-tee);
  const v=Math.sqrt(2*drag*(145+720*(weight/100)**1.5));
  s.vx=v*sin(a); s.vy=-v*cos(a); s.spin=spin;
  return s;
}
function slide(s,dt,sweep) {
  const v=speed(s);
  if(!v)return;
  const next=max(0,v-drag*(sweep?.72:1)*dt);
  const bend=.166*s.spin*(1-min(v/430,1))*dt*(sweep?.34:1);
  const a=Math.atan2(s.vy,s.vx)+bend;
  s.vx=next*cos(a); s.vy=next*sin(a);
  s.x+=s.vx*dt; s.y+=s.vy*dt;
  s.angle+=s.spin*dt*(.55+v/225);
}
function resolve(a,b) {
  const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy);
  if(d>=radius*2 || !d)return;
  const nx=dx/d,ny=dy/d,overlap=(2*radius-d)*.5;
  a.x-=nx*overlap; a.y-=ny*overlap; b.x+=nx*overlap; b.y+=ny*overlap;
  const approach=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
  if(approach<=0)return;
  const impulse=approach*.976;
  a.vx-=nx*impulse; a.vy-=ny*impulse; b.vx+=nx*impulse; b.vy+=ny*impulse;
  a.touched=b.touched=true;
  if(approach>8)clack(approach);
}
function predict(offset,weight,spin,stopAt=null) {
  const s=launch(0,offset,weight,spin), points=[];
  for(let i=0;i<650 && speed(s);i++){
    slide(s,step,false);
    if(i%6===0)points.push([s.x,s.y]);
    if(stopAt!==null && s.y<=stopAt)break;
  }
  return {s,points};
}
// Compare lanes in both turns. A blocked takeout can become a draw behind cover.
function aiShot() {
  const best=countHouse(stones)[0];
  const hit=best?.team===0 && random()<[.46,.78,.94][level];
  const guard=best?.team===1 && thrown<6 && random()<.58;
  let choice;
  function consider(x,y,name,penalty,target=null){
    const depth=hack-y, scale=(hack-tee)/depth;
    for(const spin of [-1,1,-3,3,-5,5]){
      let offset=x*scale, range=hypot(x,depth)+(target?215:0);
      let weight, path;
      // Refine launch direction and weight using the actual friction and curl.
      for(let i=0;i<4;i++){
        weight=clamp(100*(max(0,range-145)/720)**(2/3),0,100);
        path=predict(offset,weight,spin,target?y:null);
        if(i===3)break;
        offset=clamp(offset+(x-path.s.x)*scale,-290,290);
        if(!target)range+=path.s.y-y;
      }
      let cost=penalty+hypot(path.s.x-x,path.s.y-y)+abs(spin)*.7;
      for(const obstacle of stones){
        if(obstacle===target)continue;
        let gap=Infinity;
        for(const [u,v] of path.points)gap=min(gap,hypot(u-obstacle.x,v-obstacle.y));
        if(gap<radius*2)cost+=obstacle.team?500:290;
        else cost+=max(0,radius*2+10-gap)*2;
      }
      if(!choice || cost<choice.cost)choice={aim:offset,power:weight,curl:spin,target:y,name,cost};
    }
  }
  if(hit)consider(best.x,best.y+2*radius,'Takeout',0,best);
  if(guard)consider(best.x*(hack-395)/(hack-best.y),395,'Guard',0);
  for(const x of [0,-48,48])consider(x,tee,'Draw',(hit||guard?65:0)+abs(x)*.5);
  const error=[48,23,8][level];
  choice.aim=clamp(choice.aim+error*(random()*2-1),-290,290);
  choice.power=clamp(choice.power+error*.26*(random()-.5),0,100);
  choice.sweep=random()<.43;
  return choice;
}
function clearInput(){
  pointer=null; keys.clear(); scrub=0; keySweep=false; sweeping=false;
}
function nextThrow(){
  clearInput(); active=null; plan=null;
  if(teamToThrow()){
    mode='think'; plan=aiShot(); waiting=1.35;
    ({aim,power,curl}=plan);
  }else{
    mode='aim'; aim=0; power=61; curl=1;
  }
  hud();
}
function newEnd(){
  stones=[]; trail=[]; thrown=0; report='';
  nextThrow();
}
function restart(){
  paused=false; end=1; hammer=1; scores=[]; soundMotion(); newEnd();
}
function release(){
  if(paused || !['aim','think'].includes(mode))return;
  active=launch(teamToThrow(),aim,power,curl);
  stones.push(active); thrown++; mode='slide'; report=''; clearInput();
  tone(216,.13,.14); hud();
}
function settle(){
  if(stones.includes(active) && active.y+radius>hog && !active.touched){
    stones=stones.filter(s=>s!==active); report='Short of the hog line';
  }else if(!stones.includes(active))report='Out of play';
  else report=active.touched?'Contact':distance(active)<=house+radius?'In the house':'Guard';
  const counting=countHouse(stones);
  const closest=counting[0];
  const near=closest && stones.some(s=>s.team!==closest.team &&
    distance(s)<=house+radius && distance(s)-distance(closest)<12);
  if(closest===active && distance(active)<=house*.21)report='On the button!';
  else if(near && stones.includes(active))report='Close call!';
  mode='rest'; waiting=near?1.85:1.2; soundMotion(); clearInput(); hud();
  if(closest){
    const n=counting.length;
    $('advice').textContent=names[closest.team]+' holds '+n+(n===1?' point':' points')+' in the house.';
    if(closest===active)tone(880,.29,.16);
  }else $('advice').textContent='Neither side is counting. The hammer stays with the same team on a blank end.';
}
let lastHammer=1;
function finishEnd(){
  lastHammer=hammer;
  const winners=countHouse(stones), row=[0,0];
  if(winners.length) {
    const team=winners[0].team;
    row[team]=winners.length; hammer=1-team;
  }
  scores.push(row); mode='end'; active=null; chime(); hud();
}
function advance(){
  if(mode==='match'){restart();return}
  if(end===4){mode='match'; hud();return}
  end++; newEnd();
}
function updateMotion(dt){
  scrub=max(0,scrub-dt);
  const shouldSweep=active.team ? plan.sweep && active.y>plan.target+40 &&
    (active.y-speed(active)**2/(2*drag)>plan.target || plan.name==='Takeout') : keySweep || scrub>0;
  const now=!!(shouldSweep && stones.includes(active) && speed(active)>8 && !active.touched);
  if(now!==sweeping){sweeping=now; hud()}
  if(sweeping && (!trail.length || time-trail.at(-1).t>.023)){
    trail.push({x:active.x+sin(time*19)*12,y:active.y-38,t:time});
  }
  for(const s of stones)slide(s,dt,s===active && sweeping);
  for(let i=0;i<stones.length;i++)for(let j=0;j<i;j++)resolve(stones[i],stones[j]);
  stones=stones.filter(s=>abs(s.x)+radius<edge && s.y+radius>=back && s.y<800 &&
    (s===active || s.y-radius<=hog));
  const fast=max(0,...stones.map(speed));
  soundMotion(fast,sweeping);
  if(!fast)settle();
}
function adjust(dt){
  const x=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
  const y=Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown'));
  if(!x && !y)return;
  aim=clamp(aim+x*dt*133,-290,290); power=clamp(power+y*dt*23,0,100); hud();
}
function tick(dt){
  time+=dt;
  if(mode==='title'){for(const m of trail)m.t+=dt;return}
  trail=trail.filter(m=>time-m.t<1.65);
  if(mode==='aim')adjust(dt);
  if(mode==='slide')updateMotion(dt);
  else if(mode==='think' && (waiting-=dt)<=0)release();
  else if(mode==='rest' && (waiting-=dt)<=0){
    if(thrown===8)finishEnd();
    else nextThrow();
  }
}

function updateBoard(){
  $('difficulty').textContent=levels[level];
  $('endNo').innerHTML='End '+end+' <small>/ 4</small>';
  const table=['Team','1','2','3','4','Total'];
  for(let t=0;t<2;t++){
    const color=t?'gold':'crimson';
    table.push('<strong class="'+color+'">'+names[t]+'</strong>');
    for(let i=0;i<4;i++)table.push(scores[i]?.[t]??'·');
    table.push('<strong class="total '+color+'">'+total(t)+'</strong>');
    const used=thrown===8?4:Math.floor(thrown/2)+(t!==hammer?thrown%2:0);
    $(t?'yellow':'red').innerHTML=Array.from({length:4},(_,i)=>
      '<i class="rock '+color+(i>=4-used?' spent':'')+'"></i>').join('');
  }
  $('board').innerHTML=table.map((v,i)=>'<span class="'+(i%6===end?'current':'')+'">'+v+'</span>').join('');
  const shown=end===4 && scores.length===4 ? lastHammer : hammer;
  $('last').textContent=names[shown]+(mode==='end' && end<4?' next':'');
  $('last').className=shown?'gold':'crimson';
}
function hud(){
  const title=mode==='title',done=['end','match'].includes(mode), ai=plan!=null;
  $('match').hidden=title; $('title').hidden=!title;
  $('pause').hidden=title; $('veil').hidden=!paused;
  $('tools').hidden=paused;
  canvas.style.cursor=mode==='aim'?'crosshair':'default';
  for(const b of document.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',String(+b.dataset.level===level));
  if(title)return;
  updateBoard();
  $('delivery').hidden=done; $('summary').hidden=!done;
  if(done){
    const final=mode==='match', row=final?[total(0),total(1)]:scores[end-1];
    const team=row[1]>row[0]?1:0, tie=row[0]===row[1];
    $('overline').textContent=final?'Match complete':'End '+end+' complete';
    $('outcome').textContent=final?(tie?'A draw':team?'Gold wins':'You win!'):(tie?'Blank end':names[team]+' scores');
    $('points').className=tie?'':team?'gold':'crimson';
    $('points').textContent=final?row.join(' – '):'+'+row[team];
    $('detail').textContent=final?'Four ends played · '+levels[level]:end===4?'All four ends played.':names[hammer]+(tie?' keeps':' takes')+' the hammer for end '+(end+1)+'.';
    $('next').innerHTML=(final?'Rematch':end===4?'Final score':'Next end')+' <kbd>Space</kbd>';
    return;
  }
  const moving=mode==='slide';
  $('throwNo').textContent=(ai?'Gold · CPU':'Crimson · You')+'  /  '+Math.ceil((thrown+(moving||mode==='rest'?0:1))/2)+' of 4';
  $('throwNo').style.color=ai?'var(--gold)':'var(--red)';
  $('phase').textContent=mode==='aim'?'Your throw':mode==='think'?'Gold aims':mode==='rest'?report:sweeping?'Sweeping!':'In motion';
  $('powerLabel').textContent=Math.round(power)+'%';
  $('fill').style.width=power+'%';
  $('turn').textContent=curl?(curl<0?'Left ':'Right ')+abs(curl):'Straight';
  $('pips').innerHTML=Array.from({length:11},(_,i)=>'<i class="'+((i-5)*curl>0 && abs(i-5)<=abs(curl)?'lit':'')+'"></i>').join('');
  $('less').disabled=$('more').disabled=mode!=='aim';
  $('launch').disabled=ai || mode==='rest';
  $('launch').innerHTML=ai?plan.name:mode==='aim'?'Throw <kbd>Space</kbd>':moving?'Hold to sweep':'Stone down';
  $('advice').innerHTML=ai?'Gold is playing a '+plan.name.toLowerCase()+'.<br>You throw the crimson stones.':
    mode==='aim'?'Move to aim · Drag up for power<br>Arrow keys fine-tune · A / D curl':
    'Hold Space or scrub with the mouse to go farther and curl less.';
}
function drawPreview(){
  const {s,points}=predict(aim,power,curl);
  const color=mode==='think'?'#ae6500':'#b21240';
  ctx.save(); ctx.lineCap='round'; ctx.setLineDash([6,10]); ctx.lineDashOffset=time*-20;
  line(ctx,'#ffffffdf',6,0,hack,...points.flat());
  line(ctx,color,3,0,hack,...points.flat());
  ctx.setLineDash([]);
  disk(ctx,s.x,s.y,radius,'#ffffff6b',color,2.5);
  disk(ctx,s.x,s.y,4,color);
  ctx.restore();
  drawStone(stone(teamToThrow(),0,hack,curl*.19));
}
function draw(){
  const title=mode==='title';
  ctx.setTransform(1.5,0,0,1.5,0,0);
  ctx.clearRect(0,0,1280,800);
  flurries();
  ctx.save();
  if(title){
    ctx.translate(1005,243); ctx.rotate(.265); ctx.scale(1.26,1.26); ctx.translate(0,-tee);
  }else ctx.translate(640,0);
  ctx.shadowColor='#000714ab'; ctx.shadowBlur=38;
  ctx.drawImage(ice,-240,-200,480,1200);
  ctx.shadowColor='transparent';
  ctx.beginPath(); ctx.rect(-edge,-200,edge*2,1200); ctx.clip();
  drawTrail();
  if(mode==='aim' || mode==='think')drawPreview();
  // Re-project the path as the player sweeps, up to first contact.
  if(mode==='slide' && !active.team && !active.touched && stones.includes(active)){
    const p={...active}, pts=[p.x,p.y];
    for(let i=0;i<600 && speed(p);i++){
      slide(p,step,false);
      if(i%7===0)pts.push(p.x,p.y);
      if(stones.some(s=>s!==active && hypot(p.x-s.x,p.y-s.y)<2*radius))break;
    }
    ctx.save();ctx.lineCap='round';ctx.setLineDash([2,12]);
    line(ctx,'#ffffffcc',6,...pts);line(ctx,'#9b153b',3,...pts);
    ctx.restore();disk(ctx,p.x,p.y,8,'#ce2858cc','white',2);
  }
  if(mode==='rest' || mode==='end' || mode==='match'){
    for(const s of countHouse(stones)){
      glow(ctx,s.x,s.y,55,'#47ffdb');
      disk(ctx,s.x,s.y,29,null,'#06294b',5);
      disk(ctx,s.x,s.y,29,null,'#62ffdc',3);
    }
  }else if(!title){
    const leader=countHouse(stones)[0];
    if(leader && !speed(leader)){
      ctx.save();ctx.setLineDash([12,6]);ctx.lineDashOffset=-time*16;
      disk(ctx,leader.x,leader.y,27,null,'#0b2345',5);
      disk(ctx,leader.x,leader.y,27,null,'#74ffdd',3);
      ctx.restore();
    }
  }
  for(const s of stones)drawStone(s,title?1.36:1);
  if(sweeping && active)brush(active.x,active.y,time*19);
  ctx.restore();
  if(title){
    ctx.drawImage(logo,9,19,650,270);
    ctx.save(); ctx.font='700 15px "Noto Sans",sans-serif'; ctx.textAlign='center';
    ctx.shadowColor='#06142f'; ctx.shadowBlur=5;
    ctx.fillStyle='#0a2546ba'; box(ctx,96,278,474,32,16,'#071933c9');
    ctx.fillStyle='white';ctx.fillText('4 ends   •   4 stones each   •   Closest to the button scores',333,300);
    ctx.restore();
  }else ctx.drawImage(logo,37,38,338,141);
}
function changeCurl(n){ if(mode==='aim'){curl=clamp(curl+n,-5,5);hud()} }
function togglePause(){
  if(mode==='title')return;
  paused=!paused; clearInput(); soundMotion(); hud();
}
function toggleMute(){
  muted=!muted; $('sound').classList.toggle('muted',muted);
  if(master)master.gain.value=muted?0:.35;
}
function showTitle(){
  paused=false; soundMotion(); clearInput(); mode='title'; arrange('start'); hud();
}
function confirmAction(){
  if(mode==='title')restart();
  else if(mode==='aim')release();
  else if(mode==='end'||mode==='match')advance();
  else if(mode==='slide' && !active.team)keySweep=true;
}
function point(e){
  const r=canvas.getBoundingClientRect();
  return {x:(e.clientX-r.left)*1280/r.width-640,y:(e.clientY-r.top)*800/r.height};
}
function setAim(p){
  aim=clamp(p.x*(hack-tee)/max(145,hack-p.y),-290,290);
}
function bindControls(){
  document.addEventListener('pointerdown',enableAudio,true);
  for(const b of document.querySelectorAll('[data-level]'))b.onclick=()=>{level=+b.dataset.level;hud()};
  $('start').onclick=$('restart').onclick=restart;
  $('next').onclick=advance; $('home').onclick=showTitle;
  $('pause').onclick=$('resume').onclick=togglePause;
  $('sound').onclick=toggleMute;
  $('more').onclick=()=>changeCurl(1); $('less').onclick=()=>changeCurl(-1);
  $('meter').onpointerdown=e=>{
    if(mode!=='aim')return;
    const rect=$('meter').getBoundingClientRect();
    power=clamp((e.clientX-rect.left)/rect.width*100,0,100);hud();
  };
  $('launch').onpointerdown=e=>{if(e.button===0)confirmAction()};
  canvas.onpointerdown=e=>{
    if(paused || e.button!==0)return;
    const p=point(e);
    if(mode==='aim' && abs(p.x)<edge){
      setAim(p);pointer={...p,power,aim,throwing:true};
    }else if(mode==='slide' && !active.team)pointer=p;
    if(pointer)canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(paused)return;
    const p=point(e);
    if(mode==='aim'){
      if(pointer){
        power=clamp(pointer.power+(pointer.y-p.y)*.19,0,100);
        aim=clamp(pointer.aim+p.x-pointer.x,-290,290);hud();
      }else if(abs(p.x)<edge)setAim(p);
    }else if(pointer && mode==='slide'){
      if(hypot(p.x-pointer.x,p.y-pointer.y)>3){scrub=.19;pointer=p}
    }
  };
  window.addEventListener('pointerup',()=>{
    if(pointer?.throwing && mode==='aim')release();
    pointer=null;keySweep=false;
  });
  window.addEventListener('pointercancel',clearInput);
  window.addEventListener('keydown',e=>{
    if(e.altKey || e.ctrlKey || e.metaKey)return;
    enableAudio();
    const k=e.code;
    if(k==='Space' || k.startsWith('Arrow'))e.preventDefault();
    if(e.repeat)return;
    if(k==='KeyM')toggleMute();
    if(k==='KeyP')togglePause();
    if(k==='KeyR')restart();
    if(k==='Escape'){if(paused)showTitle();else togglePause()}
    if(paused)return;
    if(mode==='title' && /^Digit[123]$/.test(k)){level=+k.at(-1)-1;hud()}
    if(k==='KeyA' || k==='KeyD')changeCurl(k==='KeyA'?-1:1);
    if(k==='Space')confirmAction();
    if(mode==='aim' && k.startsWith('Arrow')){keys.add(k);adjust(.035)}
  });
  window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')keySweep=false});
  window.addEventListener('blur',()=>{if(!paused && ['aim','think','slide'].includes(mode))togglePause()});
}

// Still poses use the regular match renderer, including scoring, ice and sweeper.
function arrange(scene){
  const r=randomStream(seed), title=scene==='start';
  time=1.7; trail=[]; sweeping=false; active=null; plan=null;
  const layout=title?[[1,-88,-59],[0,41,-46],[1,84,55],[0,-48,58],[1,-128,137]]:
    scene==='play'?[[0,-55,-47],[1,92,-32],[0,110,94],[1,24,22],[1,-91,141]]:
    [[0,-19,18],[0,35,-49],[1,93,31],[1,-69,-64],[0,-113,67],[1,12,121],[0,78,166],[1,-71,192]];
  stones=layout.map(([t,x,y])=>stone(t,x+r()*6-3,tee+y+r()*6-3,r()*2.6-1.3));
  if(!title){
    scores=[[2,0],[0,1]]; end=3; hammer=0; thrown=6;
    if(scene==='end'){
      scores.push([0,2]);end=4;thrown=8;finishEnd();return;
    }
    mode='slide'; power=68; aim=-95; curl=3;
  }
  const y=title?492:534;
  active=stone(0,-32,y,-.38); active.vy=-245; active.vx=-30; active.spin=3;
  stones.push(active);sweeping=true;
  for(let i=0;i<45;i++){
    trail.push({x:-32+i*i*.034+sin(time*19-i*.58)*11,y:y-38+i*6,t:time-i*.033});
  }
}
let previous=0, bank=0;
function frame(ms){
  if(!paused){
    bank+=min((ms-previous)/1000,.06);
    while(bank>=step){tick(step);bank-=step}
    draw();
  }
  previous=ms; requestAnimationFrame(frame);
}
arrange(shot || 'start'); hud(); draw();
if(!shot){bindControls(); requestAnimationFrame(frame)}
