// Project a 3D track into the rider's camera. Forward distance always increases,
// even when the drawn line reverses or crosses itself.
const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x));
const mix=(a,b,t)=>a+(b-a)*t;
const total=272;
function sampleLine(line,n,w,h){
 const lens=[0];
 for(let i=1;i<line.length;i++)lens.push(lens[i-1]+Math.hypot((line[i].x-line[i-1].x)*w,(line[i].y-line[i-1].y)*h));
 const out=[];
 let j=1;
 for(let i=0;i<=n;i++){
  const d=lens[lens.length-1]*i/n;
  while(j<line.length-1 && lens[j]<d)j++;
  let a=line[j-1],b=line[j],u=(d-lens[j-1])/(lens[j]-lens[j-1]||1);
  out.push({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)});
 }
 return out;
}
function makeRide(line,w,h){
 const src=sampleLine(line,240,w,h);
 const track=[];
 for(let z=-15;z<=total+20;z++){
  let x=0,y=0,sum=0;
  for(let k=-15;k<=15;k++){
   const i=clamp(z-10+k,0,240), p=src[i],t=i/240;
   const weight=Math.exp(-k*k/56);
   x+=weight*(60*(p.x-mix(src[0].x,src[240].x,t))+12*Math.sin(t*Math.PI*3)*Math.sin(Math.PI*t));
   y+=weight*(.6-p.y)*122;
   sum+=weight;
  }
  track[z+15]={x:x/sum,y:y/sum,z};
 }
 function at(z){
  const i=Math.floor(z),p=track[i+15],q=track[i+16]||p;
  return {x:mix(p.x,q.x,z-i),y:mix(p.y,q.y,z-i),z};
 }
 // Build a time table using distance along the rail, with a powered climb and
 // acceleration from gravity on descents. Brake over the station approach.
 let v=6, time=0;
 track[15].time=0;
 for(let i=1;i<=total;i++){
  const p=at(i-1),q=at(i);
  const ds=Math.hypot(q.x-p.x,q.y-p.y,1);
  v=Math.min(39,Math.sqrt(Math.max(0,v*v+2*11*(p.y-q.y)+.045*(300-v*v))));
  v=Math.max(v,11);
  v=Math.min(v,Math.sqrt(32*(total-i)),Math.sqrt(25+i*24));
  const prev=track[i+14].speed||5;
  time+=2*ds/(prev+v);
  track[i+15].time=time; track[i+15].speed=v;
 }
 function locate(sec){
  let i=1;
  while(i<total && track[i+15].time<sec)i++;
  const a=track[i+14],b=track[i+15],u=clamp((sec-a.time)/(b.time-a.time));
  return [i-1+u,mix(a.speed||5,b.speed,u)];
 }
 return {track,at,locate,time};
}
function heartShape(c,x,y,r,fill,edge,width=1){
 c.beginPath();c.moveTo(x,y+.88*r);
 c.bezierCurveTo(x-2*r,y-.45*r,x-.65*r,y-1.54*r,x,y-.69*r);
 c.bezierCurveTo(x+.65*r,y-1.54*r,x+2*r,y-.45*r,x,y+.88*r);
 c.fillStyle=fill;c.fill();
 if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function sparkle(c,x,y,r,color){
 c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x+r*.06,y-r*.1,x+r*.7,y);
 c.quadraticCurveTo(x+r*.06,y+r*.1,x,y+r);c.quadraticCurveTo(x-r*.06,y+r*.1,x-r*.7,y);
 c.quadraticCurveTo(x-r*.06,y-r*.1,x,y-r);c.fillStyle=color;c.fill();
}
function balloon(c,x,y,r,angle){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
 c.beginPath();c.moveTo(0,.75);c.bezierCurveTo(-.3,1.3,.38,1.65,0,2.15);c.lineWidth=.035;c.strokeStyle='#fff1d9';c.stroke();
 const g=c.createRadialGradient(-.36,-.64,.08,0,-.2,1.12);
 g.addColorStop(0,'#ffe6d9');g.addColorStop(.32,'#ff9aa9');g.addColorStop(.76,'#fa5986');g.addColorStop(1,'#cb3b79');
 heartShape(c,0,0,1,g,'#ffe6ca',.04);
 c.fillStyle='white';c.beginPath();c.ellipse(-.51,-.59,.17,.08,-.75,0,7);c.fill();c.restore();
}
function renderRide(c,w,h,ride,seconds,image,pov){
 const [z,speed]=ride.locate(seconds), pos=ride.at(z), ahead=ride.at(z+5),past=ride.at(z-5);
 const ux=(ahead.x-past.x)/10,uy=(ahead.y-past.y)/10;
 const yaw=Math.atan(ux),pitch=Math.atan2(uy,Math.hypot(1,ux));
 const bend=(ahead.x+past.x-2*pos.x)/5;
 const reverse=pov.duo;
 const turn=pov.turn,ct=Math.cos(turn),st=Math.sin(turn);
 const bank=clamp(bend*1.65,-.52,.52)*(reverse?-.68:ct);
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const f=Math.min(w*.94,h*.83)*(1-speed*.004);
 const mid=h*(reverse?.39:.436);
 const follow=f/Math.min(.272*w,.24*h);
 function project(p,dx=0,dy=0){
  const x=p.x+dx-pos.x,y=p.y+dy-pos.y-1.28,dz=p.z-z;
  const side=x*cy-dz*sy,forward=x*sy+dz*cy;
  const along=forward*cp+y*sp;
  const d=reverse?follow-along:along*ct-side*st;
  const k=f/Math.max(.09,d);
  return {x:(reverse?-side:side*ct+along*st)*k,y:(forward*sp-y*cp+(reverse?.21:0))*k,k,d};
 }
 c.save();c.translate(w/2,mid);c.rotate(bank);
 // Pan the far skyline with camera heading and pitch.
 const bw=w*1.45+h*.63, bh=Math.max(h*1.44,w*.86);
 const bx=-bw*.5-clamp(yaw*.20*ct-turn*.22,-.28,.28)*w,by=-bh*.635+pitch*f*.88*(reverse?-1:ct);
 const bg=c.createLinearGradient(0,by,0,by+bh);
 bg.addColorStop(0,'#2a429a');bg.addColorStop(.64,'#ffbba2');bg.addColorStop(1,'#46447e');
 c.fillStyle=bg;c.fillRect(-w-h,-w-h,2*(w+h),2*(w+h));
 if(image.naturalWidth){
  c.drawImage(image,bx,by,bw,bh);
  // Continue the clouds below the horizon when the camera dives.
  c.save();c.translate(0,by+bh-1);c.scale(1,-1);
  c.drawImage(image,bx,-bh,bw,bh);
  const haze=c.createLinearGradient(0,0,0,-bh*.28);
  haze.addColorStop(0,'#64579900');haze.addColorStop(1,'#574c98');
  c.fillStyle=haze;c.fillRect(bx,-bh,bw,bh);c.restore();
 }
 // Receding light field below the track
 for(let i=0;i<200;i++){
  const dz=(i*27.4+360-z)%108;
  const pt=project({x:Math.sin(i*13)*55,y:-55+Math.cos(i*23)*6,z:dz+z});
  if(pt.d>2) sparkle(c,pt.x,pt.y,pt.k*.56,'#fff3beaa');
 }
 c.lineCap='round';c.lineJoin='round';
 function stroke(a,b,width,color){
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineWidth=Math.max(.38,width);c.strokeStyle=color;c.stroke();
 }
 function ribbon(a,b,lo,hi,color){
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
  const nx=-dy/d,ny=dx/d;
  c.beginPath();
  c.moveTo(a.x+lo*a.k*nx,a.y+lo*a.k*ny);
  c.lineTo(b.x+lo*b.k*nx,b.y+lo*b.k*ny);
  c.lineTo(b.x+hi*b.k*nx,b.y+hi*b.k*ny);
  c.lineTo(a.x+hi*a.k*nx,a.y+hi*a.k*ny);
  c.closePath();c.fillStyle=color;c.fill();
  c.lineWidth=.85;c.strokeStyle=color;c.stroke();
 }
 function arch(p,last){
  const m=project(p,0,1.7);
  if(m.d<1||m.d>100)return;
  c.save();c.translate(m.x,m.y);c.scale(m.k,m.k);
  if(last){
   c.fillStyle='#cb638b';c.fillRect(-2.45,-2,.16,4.1);c.fillRect(2.29,-2,.16,4.1);
   c.lineWidth=.09;c.strokeStyle='#fff3cb';c.fillStyle='#ed6687';
   c.beginPath();
   if(c.roundRect)c.roundRect(-2.66,-2.05,5.32,1.16,.47);
   else c.rect(-2.66,-2.05,5.32,1.16);
   c.fill();c.stroke();
   c.fillStyle='#fffcec';c.font='bold .65px sans-serif';c.textAlign='center';c.textBaseline='middle';
   c.scale(.01,.01);c.font='bold 65px sans-serif';c.fillText('见 面 站',0,-143);
   heartShape(c,-188,-143,26,'#ffe4b5');heartShape(c,188,-143,26,'#ffe4b5');
  }else{
   c.beginPath();c.moveTo(-1.9,2.4);c.bezierCurveTo(-5.7,-1.9,-2.5,-4.8,0,-2.6);
   c.bezierCurveTo(2.5,-4.8,5.7,-1.9,1.9,2.4);
   for(const [color,size] of [['#c94d83',.34],['#ffa2b5',.27],['#fff5c8',.11]]){
    c.strokeStyle=color;c.lineWidth=size;c.stroke();
   }
   c.setLineDash([.01,.46]);c.lineWidth=.19;c.stroke();c.setLineDash([]);
   heartShape(c,0,-2.6,.54,'#ff6288','#ffefd0',.06);
  }
  c.restore();
 }
 let last;
 const end=total+12;
 const first=reverse?-104:end,near=reverse?Math.ceil(z):Math.floor(z);
 for(let i=first;reverse?i<=near:i>=near;i+=reverse?1:-1){
  const p=i< -15?{...ride.track[0],z:i}:ride.track[15+i],m=project(p);
  if(m.d<(turn>.42?1.28:.14)||m.d>135){last=null;continue}
  c.globalAlpha=clamp((135-m.d)/83);
  if(turn>1)c.globalAlpha*=clamp((1.43-turn)/.43);
  const l=project(p,-.89),r=project(p,.89);
  if(i%9===0){
   const sign=i%2?1:-1;
   const b=project(p,sign*(5+2*Math.sin(i)),2+3*Math.sin(i*3.42+seconds*.48));
   if(b.d>1)balloon(c,b.x,b.y,b.k*(.65+.3*Math.sin(i)),sign*.16);
  }
  if(i%6===0){
   const support=project(p,0,-38);
   stroke(m,support,.21*m.k,'#98518b');
   stroke(m,support,.105*m.k,'#ffa3b0');
   const bottom=project(p,0,-1.4);
   stroke(l,bottom,.13*m.k,'#ff91a9');stroke(r,bottom,.13*m.k,'#ff91a9');
  }
  if(i%55===37&&i<total-20)arch(p,false);
  if(i===total+8&&!reverse)arch(p,true);
  if(i>=total-13 && last){
   for(const sign of [-1,1]){
    const a=project(p,1.22*sign),b=project(p,4*sign);
    const farA=project(last.p,1.22*sign),farB=project(last.p,4*sign);
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(farB.x,farB.y);c.lineTo(farA.x,farA.y);c.closePath();
    c.fillStyle=i%2?'#ee94a2':'#ffc1aa';c.fill();
    stroke(a,farA,.08*m.k,'#ffecd2');
    if(i%3===0)stroke(b,project(p,4*sign,1.6),.14*m.k,'#fff5dc');
   }
  }
  if(last){
   const k=(last.k+m.k)*.5;
   if(i%2===0 || m.d<33){
    const a=project(p,-1.1),b=project(p,1.1);
    stroke(a,b,.19*m.k,'#823f77');
    stroke({x:a.x,y:a.y-.04*m.k},{x:b.x,y:b.y-.04*m.k},.12*m.k,'#ffb390');
   }
   for(const [a,b] of [[l,last.l],[r,last.r]]){
    if(m.d<32){
     ribbon(a,b,-.085,.085,'#aa386e');
     ribbon(a,b,-.068,.068,'#ff6684');
     ribbon(a,b,-.026,.026,'#fff6ce');
    }else{
     stroke(a,b,k*.17,'#d44072');
     stroke(a,b,k*.07,'#fff6ce');
    }
    if(i%3===0&&m.d<55)sparkle(c,a.x,a.y-.076*m.k,.135*m.k,'#fffceb');
   }
  }
  last={l,r,k:m.k,p};
 }
 c.globalAlpha=1;
 if(speed>20){
  for(let j=0;j<38;j++){
   const t=(j*.37+seconds*1.8)%1,angle=j*4.423,dx=Math.cos(angle)*w*.63,dy=Math.sin(angle)*h*.65;
   c.globalAlpha=clamp((speed-20)/52)*Math.sin(t*Math.PI);
   const a=.46+t*.71;
   stroke({x:dx*a,y:dy*a},{x:dx*(a+.13),y:dy*(a+.13)},1.6,'#fffeed');
  }
 }
 c.restore();
 if(reverse){
  const base=project(pos);
  drawCouple(c,w*.5+base.x*Math.cos(bank)-base.y*Math.sin(bank),mid+base.y*Math.cos(bank)+base.x*Math.sin(bank),base.k,bank,seconds,speed);
 }else if(turn>.06){
  const distance=1.05*st+.11*ct;
  const scale=Math.min(f,.73*w,h*.73)/distance;
  const x=w*.5+(-1.05*ct+.11*st)*scale;
  drawPartner(c,x,mid+.12*scale,scale,seconds,turn,speed);
 }
 return z/total;
}
