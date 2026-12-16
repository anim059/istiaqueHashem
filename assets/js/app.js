(function(){
"use strict";
if(!window.THREE)return;
var T=THREE,R;
try{R=new T.WebGLRenderer({antialias:true})}catch(e){return}
document.documentElement.className="three";
document.body.prepend(R.domElement);
R.setPixelRatio(Math.min(devicePixelRatio,1.75));
var calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
var scene=new T.Scene();
scene.background=new T.Color("#f3c9a8");
scene.fog=new T.Fog("#f3c9a8",28,75);
var cam=new T.PerspectiveCamera(55,1,.1,200);
scene.add(new T.HemisphereLight("#fff2e0","#4d6b50",.9));
var sun=new T.DirectionalLight("#ffd2a0",.7);sun.position.set(-8,12,6);scene.add(sun);

function X(d){return 5*Math.sin(d/28)}
var mats={};
function mat(c){return mats[c]||(mats[c]=new T.MeshLambertMaterial({color:c,flatShading:true}))}
function add(geo,c,x,y,z,parent){var m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);(parent||scene).add(m);return m}
function box(w,h,d,c,x,y,z,p){return add(new T.BoxGeometry(w,h,d),c,x,y,z,p)}
function cyl(a,b,h,c,x,y,z,p,n){return add(new T.CylinderGeometry(a,b,h,n||7),c,x,y,z,p)}
function ball(r,c,x,y,z,p){return add(new T.IcosahedronGeometry(r,0),c,x,y,z,p)}
function group(d,off){var g=new T.Group();g.position.set(X(d)+off,0,-d);scene.add(g);return g}
function label(text,x,y,z,parent){
 var c=document.createElement("canvas");c.width=512;c.height=96;
 var k=c.getContext("2d");k.fillStyle="#fffaf4";k.fillRect(0,0,512,96);
 k.fillStyle="#1b1f27";k.font="600 44px system-ui";k.textAlign="center";k.textBaseline="middle";k.fillText(text,256,50,490);
 var s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));
 s.scale.set(2.4,.45,1);s.position.set(x,y,z);parent.add(s);return s;
}

/* ground, road, roadside */
add(new T.PlaneGeometry(200,340),"#8fae78",0,-.06,-110).rotation.x=-Math.PI/2;
var rv=[],ri=[];
for(var k=0;k<=260;k++){var rz=k-20;rv.push(X(rz)-2.2,0,-rz,X(rz)+2.2,0,-rz);if(k<260){var a=k*2;ri.push(a,a+1,a+2,a+1,a+3,a+2)}}
var rg=new T.BufferGeometry();rg.setAttribute("position",new T.Float32BufferAttribute(rv,3));rg.setIndex(ri);rg.computeVertexNormals();add(rg,"#3b3d48",0,0,0);
for(var d=-20;d<240;d+=1.5){
 var yaw=Math.atan(5/28*Math.cos(d/28));
 if(d%3===0)box(.14,.02,.8,"#fff2d8",X(d),.04,-d).rotation.y=yaw;
}
for(var i=0;i<230;i++){
 var rd=Math.random()*260-20,side=i%2?1:-1,ox=side*(11+Math.random()*22),g=group(rd,ox),h=1+Math.random()*1.6;
 cyl(.12,.18,1,"#7a5540",0,.5,0,g);add(new T.ConeGeometry(.9,h*1.6,6),i%3?"#4f7d5c":"#3f6b55",0,1+h*.8,0,g);
}

/* 0: gate */
var gate=group(12,0),doors=[];
[-1,1].forEach(function(s){
 box(1,5,1,"#b9a48c",s*3,2.5,0,gate);ball(.45,"#d64526",s*3,5.4,0,gate);
 box(6,1.6,.5,"#a8937d",s*6.4,.8,0,gate);
 var hinge=new T.Group();hinge.position.x=s*2.5;gate.add(hinge);
 for(var b=0;b<6;b++)box(.14,3.4,.14,"#2b2e38",-s*(b*.45+.15),1.7,0,hinge);
 box(2.5,.18,.18,"#2b2e38",-s*1.25,2.8,0,hinge);box(2.5,.18,.18,"#2b2e38",-s*1.25,.6,0,hinge);
 doors.push({h:hinge,s:s});
});
box(7,.7,.7,"#1f7a6c",0,5,0,gate);label("Istiaque Hashem",0,5,.5,gate);

/* 1: me */
var me=group(52,2.4);
[-.22,.22].forEach(function(x){box(.3,.9,.3,"#2f3b52",x,.45,0,me)});
box(.9,1,.5,"#d64526",0,1.4,0,me);ball(.42,"#c98e68",0,2.35,0,me);
ball(.38,"#221a18",0,2.62,-.08,me);
box(.2,.85,.2,"#d64526",-.6,1.45,0,me);
var arm=new T.Group();arm.position.set(.55,1.8,0);me.add(arm);box(.2,.85,.2,"#d64526",0,.35,0,arm);

/* 2: skills garden */
var trees=[],names="Angular,TypeScript,JavaScript,RxJS,NgRx,HTML,CSS,Node.js,Express,MongoDB,SQL,Java,C#,Spring Boot,Git,Docker".split(",");
names.forEach(function(n,i){
 var col=i%4,row=Math.floor(i/4),g=group(90+row*4.2+(col%2),-4.8+col*3.2+(col>1?3.2:0));
 cyl(.14,.22,1.2,"#7a5540",0,.6,0,g);
 var crown=ball(.85,["#d64526","#1f7a6c","#e5a85f","#5f9a62"][(i+row)%4],0,1.8,0,g);
 label(n,0,3,0,g).scale.set(1.8,.34,1);
 crown.userData={name:n,g:g};trees.push(crown);
});

/* 3: education */
[["School 2002–14","#e5a85f",3,-3.9,137],["College 2014–16","#1f7a6c",4.2,5,133],["University 2017–22","#d64526",5.8,-6,150]].forEach(function(b){
 var g=group(b[4],b[3]),h=b[2];
 box(3.6,h,3,b[1],0,h/2,0,g);add(new T.ConeGeometry(2.8,1.3,4),"#4a3b3b",0,h+.65,0,g).rotation.y=Math.PI/4;
 for(var y=1.4;y<h;y+=1.2)[-1,0,1].forEach(function(x){box(.5,.6,.05,"#fff2c4",x,y,1.52,g)});
 box(.8,1,.08,"#2b2e38",0,.5,1.54,g);label(b[0],0,h+1.9,0,g);
});

/* 4: career milestones */
[["Anwar Enterprise · 2022","#1f7a6c",-3.2,175],["Nasir Syntax · 2024","#d64526",3.8,182]].forEach(function(c,i){
 var g=group(c[3],c[2]);
 cyl(.1,.1,3,"#6b4f3f",0,1.5,0,g);box(2.7,.8,.15,c[1],0,3,0,g);label(c[0],0,3,.15,g);
 for(var s=0;s<=i+1;s++)box(.7,.5*(s+1),.7,c[1],s*.75-.7,.25*(s+1),-1.5,g);
});

/* 5: contact */
var post=group(213,2.6);
cyl(.14,.14,1.4,"#6b4f3f",0,.7,0,post);box(1.5,.9,1,"#d64526",0,1.8,0,post);box(.1,.7,.1,"#1b1f27",.85,2.3,0,post);box(.45,.3,.08,"#e5a85f",1.05,2.55,0,post);
label("Say hello",0,3.3,0,post);

/* travel and interaction */
var STOPS=["Gate","Intro","Skills","Education","Career","Contact"],cards=[].slice.call(document.querySelectorAll(".stop")),nav=document.querySelector("nav");
function max(){return document.documentElement.scrollHeight-innerHeight}
function go(i){scrollTo({top:max()*i/5,behavior:calm?"auto":"smooth"})}
var tabs=STOPS.map(function(n,i){var b=document.createElement("button");b.textContent=n;b.onclick=function(){go(i)};nav.appendChild(b);return b});
document.querySelectorAll("[data-go]").forEach(function(b){b.onclick=function(){go(+b.dataset.go)}});
var lines=["I'm Istiaque, a frontend engineer from Dhaka.","I build with Angular, TypeScript and clean architecture.","I've spent 4+ years turning complex requirements into fast web apps.","Walk on. My garden is just ahead!"],line=0;
document.getElementById("more").onclick=function(){line=(line+1)%lines.length;document.getElementById("say").textContent=lines[line]};

var mx=0,my=0,sx=0,sy=0,hover=null,ray=new T.Raycaster(),p=new T.Vector2(),v=new T.Vector3();
function point(e){mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1;pick()}
function pick(){
 p.set(mx,-my);ray.setFromCamera(p,cam);var hit=ray.intersectObjects(trees)[0];
 hover=hit?hit.object:null;R.domElement.style.cursor=hover?"pointer":"";
 if(hover)document.getElementById("skill").textContent=hover.userData.name;
}
addEventListener("pointermove",point);addEventListener("pointerdown",point);
function resize(){
 var w=innerWidth,h=innerHeight,wide=w>760;
 R.setSize(w,h);cam.aspect=w/h;cam.fov=wide?55:72;
 cam.setViewOffset(w,h,wide?-w*.14:0,wide?0:h*.16,w,h);
}
addEventListener("resize",resize);resize();

var pos=0,active=-1;
function frame(ms){
 var t=ms/1000,s=(max()>0?scrollY/max():0)*5,i=Math.floor(s),f=Math.min(Math.max((s-i-.15)/.7,0),1);
 var goal=(i+f*f*(3-2*f))*40;
 pos+=(goal-pos)*(calm?1:.07);
 sx+=((calm?0:mx)-sx)*.06;sy+=((calm?0:my)-sy)*.06;
 cam.position.set(X(pos)+sx*1.6,4-sy*.9,-pos+1);
 cam.lookAt(X(pos+13)+sx*3,1.7-sy*1.2,-pos-13);
 var open=Math.min(Math.max((pos-1)/8,0),1);
 doors.forEach(function(d){d.h.rotation.y=d.s*open*1.8});
 if(!calm)arm.rotation.z=-.5+Math.sin(t*4)*.3;
 trees.forEach(function(c){var k=c===hover?1.25:1;c.userData.g.scale.lerp(v.set(k,k,k),.15);if(!calm)c.rotation.y=Math.sin(t+c.id)*.15});
 var near=Math.round(pos/40),here=Math.abs(pos-near*40)<9?near:-1;
 if(here!==active){
  active=here;
  cards.forEach(function(c,n){c.classList.toggle("on",n===here)});
  tabs.forEach(function(b,n){b.setAttribute("aria-current",n===near)});
 }
 cam.updateMatrixWorld();
 var bubble=cards[1];
 if(innerWidth>760){
  v.set(me.position.x,2.6,me.position.z).project(cam);
  var view=(v.x+1)/2*innerWidth;
  bubble.style.left=Math.max(12,view-bubble.offsetWidth-60)+"px";
  bubble.style.top=Math.max(180,(1-v.y)/2*innerHeight)+"px";
 }else{bubble.style.left=bubble.style.top=""}
 R.render(scene,cam);
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();