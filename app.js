const $=id=>document.getElementById(id);
const canvas=$('view'),c=canvas.getContext('2d');
const pair=new Image(),night=new Image(),wide=new Image();
pair.src='pair.svg';night.src='sky.webp';wide.src='wide.webp';
let w,h,dpr,mode='draw',line,custom=false,pointer=null,points=[],ride,elapsed=0,then=0,sceneStart=0;
const body=document.body;
function defaultLine(){
 return Array.from({length:181},(_,i)=>{
  const u=i/180;
  const keys=[[0,.558],[.07,.558],[.30,.338],[.466,.565],[.64,.427],[.78,.548],[.9,.479],[1,.506]];
  let j=1;while(keys[j][0]<u)j++;
  const [a,b]=keys[j-1],[d,e]=keys[j];
  return {x:mix(.12,.89,u),y:mix(b,e,.5-.5*Math.cos(Math.PI*(u-a)/(d-a)))};
 });
}
line=defaultLine();
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight;
 dpr=Math.min(2,devicePixelRatio,Math.sqrt(2800000/(w*h)));
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);c.setTransform(dpr,0,0,dpr,0,0);
}
resize();window.addEventListener('resize',resize);
function point(e){
 const r=canvas.getBoundingClientRect();
 return {x:clamp((e.clientX-r.left)/r.width,.015,.985),y:clamp((e.clientY-r.top)/r.height,.035,.96)};
}
canvas.onpointerdown=e=>{
 if(mode!=='draw'||pointer!==null||e.button!==0)return;
 pointer=e.pointerId;canvas.setPointerCapture(pointer);points=[point(e)];
};
function collect(e){
 if(e.pointerId!==pointer)return;
 const p=point(e),q=points[points.length-1];
 if(Math.hypot((p.x-q.x)*w,(p.y-q.y)*h)<2)return;
 points.push(p);body.classList.add('drawing');
}
canvas.onpointermove=e=>{
 for(const item of e.getCoalescedEvents?.()||[])collect(item);
 collect(e);
};
function finish(e){
 if(pointer!==e.pointerId)return;
 if(e.type==='pointerup')collect(e);
 if(points.length>1 && points.some(p=>Math.hypot((p.x-points[0].x)*w,(p.y-points[0].y)*h)>13)){
  line=sampleLine(points,240,w,h);custom=true;
  $('tip').lastElementChild.textContent='轨道画好了，牵紧我的手';
 }
 pointer=null;points=[];body.classList.remove('drawing');
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=finish;
$('clear').onclick=()=>{
 if(pointer!==null)return;
 custom=false;line=[];
 $('tip').lastElementChild.textContent='随手画一条线，松手就画好了';
};
function drawTrack(arr,live){
 if(arr.length<2)return;
 const size=Math.min(w*.21,h*.118,122);
 const start=arr[0],end=arr[arr.length-1];
 const p=new Path2D();
 p.moveTo(start.x*w,start.y*h);
 for(let i=1;i<arr.length-1;i++){
  const a=arr[i],b=arr[i+1];
  p.quadraticCurveTo(a.x*w,a.y*h,(a.x+b.x)*w/2,(a.y+b.y)*h/2);
 }
 p.lineTo(end.x*w,end.y*h);
 c.save();
 const width=clamp(Math.min(w/390,h/750),.72,1.4);
 c.lineJoin='round';c.lineCap='round';
 function strip(color,r,off){
  c.save();c.translate(0,off*width);c.lineWidth=r*width;c.strokeStyle=color;c.stroke(p);c.restore();
 }
 strip('#82457877',12,3);strip('#fff9e3',13,0);strip('#fa6894',9.6,0);
 c.setLineDash([1.5*width,8*width]);strip('#ffdbaf',8,0);c.setLineDash([]);
 strip('#ffb8b3',2,0);strip('#fffbe7',2,-4);
 if(!live){
  const x=end.x*w,y=end.y*h;
  c.strokeStyle='#fff3d2';c.lineWidth=4*width;
  c.beginPath();c.moveTo(x,y);c.lineTo(x,y-39*width);c.stroke();
  heartShape(c,x,y-36*width,15*width,'#f85588','#fff9e6',2.5*width);
  sparkle(c,x-5*width,y-42*width,3.5*width,'white');
  if(pair.naturalWidth){
   const s=custom?size*.75:size;
   const sx=clamp(start.x*w,s*.5,w-s*.5),sy=start.y*h-4*width;
   c.save();c.translate(sx,sy);
   if(sy<s*.9)c.translate(0,s*.95);
   if(arr[Math.min(6,arr.length-1)].x<start.x)c.scale(-1,1);
   c.rotate(-.05);
   c.drawImage(pair,-s/2,-s*.88,s,s*.88);c.restore();
  }
 }
 c.restore();
}
function decorate(t){
 for(let i=1;i<58;i++){
  const x=(.5+Math.sin(i*29.1)*.5)*w,y=(i*.3191%1)*h;
  const a=.5+.5*Math.sin(i*7+t*2.2);
  sparkle(c,x,y,(1.6+4*a)*(i%5===0?1.5:.72),'rgba(255,250,215,'+(.25+.7*a)+')');
 }
}
function home(t){
 decorate(t);
 if(!custom&&!points.length){
  const r=Math.min(w*.041,h*.023);
  balloon(c,w*.826,h*.324+Math.sin(t)*5,r,-.19);
  balloon(c,w*.888,h*.35+Math.cos(t)*4,r*.7,.21);
  balloon(c,w*.115,h*.355+Math.cos(t)*5,r*.68,-.23);
 }
 drawTrack(points.length>1?points:line,points.length>1);
}
let audio,master,enabled=false,nextBeat=0,beatIndex=0;
function bell(hz,at,gain,length){
 const osc=audio.createOscillator(),amp=audio.createGain();
 osc.type='sine';osc.frequency.value=hz;
 amp.gain.setValueAtTime(.0001,at);amp.gain.exponentialRampToValueAtTime(gain,at+.024);
 amp.gain.exponentialRampToValueAtTime(.0001,at+length);
 osc.connect(amp);amp.connect(master);osc.start(at);osc.stop(at+length+.05);
}
function music(){
 if(!enabled||mode==='paused'||document.hidden)return;
 const t=audio.currentTime;
 if(nextBeat<t)nextBeat=t+.025;
 const melody=[4,7,11,14,16,14,11,7,2,7,9,14,11,9,7,2,0,4,7,11,14,11,7,4,-3,2,7,9,7,4,2,-1];
 while(nextBeat<t+.2){
  const i=beatIndex++%32;
  bell(329.63*2**(melody[i]/12),nextBeat,.063,1.26);
  if(i%4===0)bell(164.81*2**([0,-5,-3,-7,-8,-5,-10,-5][i/4]/12),nextBeat,.085,2);
  nextBeat+=mode==='ride'?.285:.38;
 }
}
$('sound').onclick=()=>{
 try{
  if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();master=audio.createGain();master.connect(audio.destination)}
  audio.resume();enabled=!enabled;
  master.gain.setTargetAtTime(enabled?1:0,audio.currentTime,.025);
  $('sound').setAttribute('aria-pressed',String(enabled));$('sound').setAttribute('aria-label',enabled?'关闭音乐':'开启音乐');
  music();
 }catch{$('sound').hidden=true}
};
function scene(name){
 mode=name;body.dataset.scene=name;then=sceneStart=performance.now();
}
function start(){
 if(pointer!==null)return;
 if(!line.length){line=defaultLine();custom=false}
 resetCamera();ride=makeRide(line,w,h);elapsed=0;scene('ride');
}
function edit(){
 scene('draw');$('tip').lastElementChild.textContent=custom?'再画一条线，换一条轨道':'在天空中画一条线，或直接出发';
}
$('start').onclick=$('replay').onclick=start;
$('pause').onclick=()=>scene('paused');$('resume').onclick=()=>scene('ride');
$('exit').onclick=$('back').onclick=edit;
// A tap straight after a drag can lose its synthesized click in mobile browsers.
for(const button of document.querySelectorAll('button')){
 button.addEventListener('touchend',e=>{
  if(e.changedTouches.length!==1||e.touches.length)return;
  const t=e.changedTouches[0],r=button.getBoundingClientRect();
  if(e.cancelable)e.preventDefault();
  if(t.clientX>=r.left&&t.clientX<=r.right&&t.clientY>=r.top&&t.clientY<=r.bottom)button.click();
 },{passive:false});
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden && mode==='ride')scene('paused');
 if(audio && enabled){if(document.hidden)audio.suspend();else audio.resume()}
});
function frame(now){
 requestAnimationFrame(frame);
 const dt=clamp((now-then)/1000,0,.1);then=now;
 music();
 c.clearRect(0,0,w,h);
 if(mode==='draw'){home(now/1000);return}
 if(mode==='ride'||mode==='paused'||mode==='arrive'){
  if(mode==='ride')elapsed+=dt;
  const pov=updateCamera(dt);
  const progress=renderRide(c,w,h,ride,elapsed,w>=h?wide:night,pov);
  $('journey').style.setProperty('--pct',(progress*100)+'%');
  if(mode==='ride'&&elapsed>=ride.time){
   scene('arrive');
   if(enabled)[523.25,659.25,783.99,1046.5].forEach((f,i)=>bell(f,audio.currentTime+i*.1,.09,1.6));
  }
  if(mode==='arrive'){
   const t=(now-sceneStart)/1000;
   for(let i=0;i<70;i++){
    const y=h*(1.2-(t*.52+i*.367%1)*(.68+i%5*.13));
    const x=w*(i*.427%1)+18*Math.sin(i+t*4);
    if(i%2)sparkle(c,x,y,8,'#fffbd8');else heartShape(c,x,y,4+i%10,['#fff3d1','#ff6487','#ffc3cd'][i%3]);
   }
   if(t>=3)scene('end');
  }
 }else decorate(now/1000);
}
requestAnimationFrame(frame);
