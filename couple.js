// The turn is measured around the train's up axis; both seats share its pose.
const camera={turn:0,target:0,duo:false,drag:null};
const sideAngle=1.465;
function setCamera(name){
 camera.duo=name==='duo';
 camera.target=name==='side'?sideAngle:0;
 camera.drag=null;
 if(camera.duo)camera.turn=0;
 for(const key of ['front','side','duo'])$(key).setAttribute('aria-pressed',String(name===key));
 $('lookTip').hidden=true;
}
function resetCamera(){
 setCamera('front');camera.turn=0;
 $('lookTip').hidden=false;
}
for(const name of ['front','side','duo'])$(name).onclick=()=>setCamera(name);
canvas.addEventListener('pointerdown',e=>{
 if(mode!=='ride'||camera.drag||e.button!==0)return;
 canvas.setPointerCapture(e.pointerId);
 camera.drag={id:e.pointerId,x:e.clientX,from:camera.turn};
});
canvas.addEventListener('pointermove',e=>{
 const d=camera.drag;
 if(!d||d.id!==e.pointerId||mode!=='ride')return;
 const dx=e.clientX-d.x;
 if(Math.abs(dx)<4)return;
 if(camera.duo){setCamera('front');return}
 const delta=(d.from<.07?Math.abs(dx):-Math.abs(dx))/Math.min(w*.58,h*.55);
 camera.turn=clamp(d.from+delta*sideAngle,0,sideAngle);
 $('lookTip').hidden=true;
});
function endLook(e){
 if(camera.drag?.id!==e.pointerId)return;
 setCamera(camera.duo?'duo':camera.turn>.52?'side':'front');
}
for(const t of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(t,endLook);
function updateCamera(dt){
 if(mode==='arrive'){camera.duo=false;camera.turn=camera.target=0;camera.drag=null}
 if(!camera.drag)camera.turn=mix(camera.turn,camera.target,1-Math.exp(-dt*10));
 $('car').style.opacity=camera.duo?0:1-clamp(camera.turn*1.45);
 return camera;
}
function oval(c,x,y,rx,ry,fill,edge='#733e4d',lw=2.2,angle=0){
 c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
 if(fill){c.fillStyle=fill;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke()}
}
function strokePath(c,path,color,lw){
 c.lineCap='round';c.lineJoin='round';c.lineWidth=lw;c.strokeStyle=color;c.stroke(new Path2D(path));
}
function gloss(c,y,h,a,b,d){
 const g=c.createLinearGradient(0,y,0,y+h);
 g.addColorStop(0,a);g.addColorStop(.55,b);g.addColorStop(1,d);return g;
}
function friend(c,bunny,time,tilt,look,smile){
 c.save();
 const dark='#673746',fur=bunny?'#fff6e7':'#ffca90';
 const light=gloss(c,-37,73,bunny?'#fffef7':'#ffe2a6',fur,bunny?'#f5ccc4':'#ed9966');
 // A knitted scarf, a round coat, and ears that sway on the way down.
 oval(c,0,50,32,31,bunny?'#ff9db4':'#95bcdf');
 oval(c,0,30,33,13,bunny?'#fb6f99':'#739cda');
 strokePath(c,'M-24 30 Q0 42 22 29','#fff3cf',2.6);
 c.rotate(tilt);
 for(const sign of [-1,1]){
  if(bunny){
   const ang=sign*.19+Math.sin(time*5)*.07;
   oval(c,sign*17,-42,10,28,fur,dark,2.3,ang);
   oval(c,sign*17,-45,4.5,17,'#ffb3b5',null,0,ang);
  }else{
   oval(c,sign*26,-24,14,14,fur);
   oval(c,sign*26,-24,8,8,'#eb9370',null);
  }
 }
 oval(c,0,0,39,33,light,dark,2.3);
 strokePath(c,'M-32 -14 Q-23 -29 -5 -29','#fff5d9',2.7);
 c.translate(look*9,1);
 const blink=(time+(bunny?1.4:0))%3.36<.13;
 for(const sign of [-1,1]){
  const x=sign*14;
  oval(c,sign*22,9,7,4.4,'#ff9598',null);
  if(blink||smile){
   c.save();c.translate(x,0);strokePath(c,'M-4 1 Q0 -6 4 1',dark,2.6);c.restore();
  }else{
   oval(c,x,-.8,3.6,5,dark,null);
   oval(c,x-.9,-2.6,1.22,1.45,'white',null);
  }
 }
 if(!bunny)oval(c,0,7,11.7,8.8,'#ffe9c6',null);
 oval(c,0,4,bunny?2.4:3.2,2,bunny?'#f27791':dark,null);
 strokePath(c,'M-6 9 Q-3 13 0 8 Q3 13 6 9',dark,1.7);
 c.restore();
}
function drawPartner(c,x,y,k,time,angle,speed){
 if(x+k*.79<0)return;
 c.save();c.translate(x,y);c.scale(k/100,k/100);
 const bob=1.2*Math.sin(5*time)+speed*.035*Math.sin(12*time);
 // Pink door behind the lap bar connects the seat to the near edge of the car.
 c.fillStyle=gloss(c,56,109,'#ffcfba','#ff8da3','#953967');
 c.fill(new Path2D('M-93 62 Q-7 71 121 138 L130 260 L-82 260Z'));
 oval(c,-6,32,53,68,'#ab5279','#724065',3);
 oval(c,-3,30,49,66,'#ec86a0','#ffdabd',3);
 c.save();c.translate(0,bob);
 friend(c,false,time,-.10+.044*Math.sin(2*time),.6*(1-angle/sideAngle),time%4.7>3.6);
 c.restore();
 // The bear waves at the passenger when they look over.
 c.save();c.translate(24,44);c.rotate(.46+.2*Math.sin(6*time));
 oval(c,0,-12,10.5,23,'#97bce1');
 oval(c,0,-32,11,12,'#ffcc90');
 oval(c,0,-29,5.4,4.8,'#f19085',null);
 for(let j=-1;j<=1;j++)oval(c,j*5,-36+Math.abs(j)*1.5,1.8,2.3,'#ed8f80',null);
 c.restore();
 const door='M-97 64 Q-12 72 119 135 L137 260 L-82 260Z';
 c.fillStyle=gloss(c,64,100,'#ffe1c3','#f57b97','#b04775');
 c.fill(new Path2D(door));strokePath(c,door,'#ffdebc',4);
 strokePath(c,'M-89 76 Q-19 82 90 133','#fff1d8',2);
 const bar='M-77 73 Q-79 50 -66 50 Q-40 51 1 61 Q42 70 60 114';
 strokePath(c,bar,'#734057',13);strokePath(c,bar,'#ec7993',10);strokePath(c,bar,'#ffdab9',4);
 oval(c,60,114,10,7,'#d36282','#803950',2);
 oval(c,60,114,4,3,'#fff0cf',null);
 oval(c,-23,53,10,8,'#ffcc90');
 heartShape(c,-32,-41+3*Math.sin(time*3),8,'#ff648b','#fff1cb',1.3);
 sparkle(c,30,-37+Math.cos(time*2)*4,5,'#fff5bd');
 c.restore();
}
function drawCouple(c,x,y,k,bank,time,speed){
 c.save();c.translate(x,y);c.rotate(bank);c.scale(k/100,k/100);
 c.lineJoin='round';
 const bob=1.5*Math.sin(5*time)+speed*.03*Math.cos(12*time);
 for(const s of [-1,1]){
  oval(c,s*82,-6,14,14,'#774767');oval(c,s*82,-6,6,6,'#ffce94',null);
  oval(c,s*44,-86,54,67,'#af5272','#ffdebc',4);
  c.save();c.translate(s*43,-128+bob*s);
  friend(c,s>0,time,-s*.115+Math.sin(3*time)*.04,-s*.27,speed>23||time%6>4.6);
  c.restore();
 }
 const shell=new Path2D('M-110 -78 Q-108 -9 -76 -8 Q0 -1 76 -8 Q108 -9 110 -78 Q0 -61 -110 -78Z');
 c.fillStyle=gloss(c,-78,76,'#ffc6c3','#fa7390','#be426f');c.fill(shell);
 c.lineWidth=3;c.strokeStyle='#793956';c.stroke(shell);
 const bar='M-107 -78 Q0 -61 107 -78';
 strokePath(c,bar,'#803d58',16);strokePath(c,bar,'#ffd797',11);strokePath(c,bar,'#fff4d5',5);
 for(const s of [-1,1]){
  const fur=s>0?'#fff7e6':'#ffcd94';
  oval(c,s*66,-76,10,8,fur);
  oval(c,s*10,-73,11,8,fur);
  strokePath(c,'M'+s*37+' -37 l'+s*37+' -4','#ffddb6',4);
 }
 heartShape(c,0,-39,19,'#fff3de','#f9517e',2);
 heartShape(c,0,-182+Math.sin(time*3)*4,11,'#ff6488','#fff7de',2);
 c.restore();
}
