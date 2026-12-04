const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const speedEl = document.getElementById('speed');
const overlay = document.getElementById('overlay');
const toast = document.getElementById('toast');
const W = 960, H = 540;
canvas.width = W; canvas.height = H;

const keys = {left:false,right:false,gas:false,brake:false};
let running=false, crashed=false, score=0, best=Number(localStorage.getItem('eliteAltoBest')||0);
let speed=0, angle=0, angularVelocity=0, wheelie=0, distance=0, combo=0, particles=[];
bestEl.textContent=String(best).padStart(6,'0');
const groundY=420;
const bike={x:260,y:groundY-15,rotation:0};

function reset(){
  score=0; speed=0; angle=0; angularVelocity=0; wheelie=0; distance=0; combo=0; particles=[];
  bike.x=260; bike.y=groundY-15; bike.rotation=0; crashed=false;
}
function start(){reset();running=true;overlay.classList.add('hidden');toast.classList.remove('show');}
document.getElementById('startBtn').addEventListener('click',start);
function keySet(key,on){if(key in keys) keys[key]=on;}
window.addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','a','d','A','D','w','W','s','S'].includes(e.key))e.preventDefault();
  if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a')keySet('left',true);
  if(e.key==='ArrowRight'||e.key.toLowerCase()==='d')keySet('right',true);
  if(e.key===' '||e.key==='ArrowUp'||e.key.toLowerCase()==='w')keySet('gas',true);
  if(e.key==='ArrowDown'||e.key.toLowerCase()==='s')keySet('brake',true);
  if(e.key==='Enter'&&!running)start();
});
window.addEventListener('keyup',e=>{
  if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a')keySet('left',false);
  if(e.key==='ArrowRight'||e.key.toLowerCase()==='d')keySet('right',false);
  if(e.key===' '||e.key==='ArrowUp'||e.key.toLowerCase()==='w')keySet('gas',false);
  if(e.key==='ArrowDown'||e.key.toLowerCase()==='s')keySet('brake',false);
});
document.querySelectorAll('.touch-btn').forEach(btn=>{
  const k=btn.dataset.key;
  const down=e=>{e.preventDefault();keySet(k,true);btn.classList.add('active');};
  const up=e=>{e.preventDefault();keySet(k,false);btn.classList.remove('active');};
  btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);
  btn.addEventListener('pointerleave',up);btn.addEventListener('pointercancel',up);
});
function drawBackground(){
  const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#263d49');sky.addColorStop(.65,'#8c9b8c');sky.addColorStop(1,'#d1b88c');
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  // distant hills
  ctx.fillStyle='#435c55';ctx.beginPath();ctx.moveTo(0,330);
  for(let x=0;x<=W;x+=80)ctx.lineTo(x,300+Math.sin((x+distance*.15)/95)*27);
  ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
  // Brazilian roadside silhouettes
  for(let i=0;i<7;i++){let x=((i*175-distance*.25)%(W+180)+W+180)%(W+180)-60;ctx.fillStyle='#263f36';ctx.fillRect(x,235,12,100);ctx.beginPath();ctx.arc(x+6,225,42,0,Math.PI*2);ctx.fill();}
  ctx.fillStyle='#4c5148';ctx.fillRect(0,groundY,W,H-groundY);
  ctx.fillStyle='#d8d0b5';ctx.fillRect(0,groundY,W,5);
  ctx.fillStyle='#e4c95c';for(let x=-((distance*.8)%120);x<W;x+=120)ctx.fillRect(x,groundY+52,60,5);
  // roadside sign
  ctx.fillStyle='#e8e3d1';ctx.fillRect(735,270,4,110);ctx.fillStyle='#176a43';ctx.fillRect(690,245,95,38);
  ctx.fillStyle='white';ctx.font='bold 13px Inter';ctx.fillText('BRASIL',706,269);
}
function wheel(x,y,r){ctx.fillStyle='#111';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#b9c4c5';ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,r-5,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#7c8a8c';ctx.lineWidth=2;for(let a=0;a<Math.PI*2;a+=Math.PI/4){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*(r-6),y+Math.sin(a)*(r-6));ctx.stroke();}}
function drawBike(){
  ctx.save();ctx.translate(bike.x,bike.y);ctx.rotate(bike.rotation);
  const rear={x:-58,y:0},front={x:62,y:0};
  wheel(rear.x,rear.y,25);wheel(front.x,front.y,25);
  // frame
  ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#c7f000';ctx.lineWidth=8;
  ctx.beginPath();ctx.moveTo(-58,0);ctx.lineTo(-18,-30);ctx.lineTo(15,0);ctx.lineTo(-58,0);ctx.moveTo(-18,-30);ctx.lineTo(42,-30);ctx.lineTo(62,0);ctx.stroke();
  ctx.strokeStyle='#d9e0dc';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(42,-30);ctx.lineTo(53,-52);ctx.lineTo(72,-52);ctx.moveTo(-18,-30);ctx.lineTo(-30,-54);ctx.lineTo(-4,-54);ctx.stroke();
  ctx.fillStyle='#202b31';ctx.fillRect(-35,-61,39,9);
  // rider
  ctx.strokeStyle='#101820';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(-10,-59);ctx.lineTo(7,-87);ctx.lineTo(35,-67);ctx.stroke();
  ctx.fillStyle='#c7f000';ctx.beginPath();ctx.arc(8,-101,13,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#18242a';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(6,-88);ctx.lineTo(-13,-65);ctx.lineTo(-34,-57);ctx.moveTo(7,-87);ctx.lineTo(34,-66);ctx.stroke();
  ctx.restore();
}
function draw(){
  drawBackground();
  // dust particles
  particles.forEach(p=>{ctx.globalAlpha=p.life;ctx.fillStyle='#d8c7a1';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();});ctx.globalAlpha=1;
  drawBike();
  if(!running&&!crashed){ctx.fillStyle='#fff';ctx.font='700 17px Inter';ctx.fillText('APERTE COMEÇAR PARA ACELERAR',W/2-170,490);}
}
function crash(){
  running=false;crashed=true;
  if(score>best){best=score;localStorage.setItem('eliteAltoBest',best);}
  bestEl.textContent=String(best).padStart(6,'0');
  overlay.classList.remove('hidden');
  overlay.querySelector('h1').innerHTML='VOCÊ<br><span>CAIU!</span>';
  overlay.querySelector('.intro').textContent=`Você fez ${score.toLocaleString('pt-BR')} pontos. Treine o equilíbrio e tente bater seu recorde!`;
  document.getElementById('startBtn').textContent='TENTAR NOVAMENTE';
  overlay.querySelector('.hint').textContent='Dica: acelere e corrija o ângulo aos poucos.';
}
function update(){
  if(running){
    if(keys.gas)speed=Math.min(13,speed+.12);else speed=Math.max(0,speed-.035);
    if(keys.brake)speed=Math.max(0,speed-.22);
    if(keys.left)angularVelocity-=.0035;
    if(keys.right)angularVelocity+=.0035;
    // gas naturally lifts the front; steering controls balance
    const target=speed>2?.32:0;
    angularVelocity+=(target-angle)*.0009;
    angularVelocity*=.985;angle+=angularVelocity;
    angle=Math.max(-.38,Math.min(1.15,angle));
    wheelie=Math.max(0,angle);
    bike.rotation=-angle*.7;
    bike.y=groundY-15-Math.sin(wheelie)*53;
    distance+=speed;
    if(speed>1&&wheelie>.12&&wheelie<.82){
      combo+=1;score+=Math.round(speed*(1+wheelie*2));
      if(combo%90===0){toast.textContent='GRAU INSANO! +'+Math.round(speed*20);toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),700);}
    }else combo=Math.max(0,combo-2);
    if(speed>4&&Math.random()<.35)particles.push({x:bike.x-65,y:groundY-3,r:2+Math.random()*3,life:.6});
    particles.forEach(p=>{p.x-=speed*.8;p.life-=.012;});particles=particles.filter(p=>p.life>0);
    if(angle>1.05||angle<-.32){crash();}
    scoreEl.textContent=String(score).padStart(6,'0');speedEl.textContent=Math.round(speed*8)+' km/h';
  }
  draw();requestAnimationFrame(update);
}
update();
