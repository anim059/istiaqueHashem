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

  /* ================= LAYOUT: tweak these numbers ================= */
  var names="Angular,TypeScript,JavaScript,RxJS,NgRx,HTML,CSS,Node.js,Express,MongoDB,SQL,Java,C#,Spring Boot,Git,Docker".split(",");
  var TREE_GAP=4.2;    // distance along the road between one skill tree and the next (bigger = more space)
  var TREE_SIDE=4.4;   // how far each tree stands from the centre of the road
  var G0=88;                              // where the garden starts
  var G1=G0+(names.length-1)*TREE_GAP;    // where the garden ends
  var EDU_GAP=17, E0=G1+30, E1=E0+EDU_GAP*2;   // three education buildings
  var CAR_GAP=28, C0=E1+36, C1=C0+CAR_GAP;     // two career buildings
  var POST=C1+36, END=POST+40;                 // contact post, end of the road
  var ORBIT=9.5, PITCH=.3, TAU=Math.PI*2;
  /* ================================================================ */

  var anim=[],solids=[],colliders=[],things=[],TWO=Math.PI/2;
  function block(x,z,r){colliders.push([x,z,r])}
  function blockAt(g,lx,lz,r){scene.updateMatrixWorld(true);var w=g.localToWorld(new T.Vector3(lx,0,lz));block(w.x,w.z,r)}
  function wrap(a){return a-TAU*Math.floor((a+Math.PI)/TAU)}
  /* things you can walk up to and open */
  var indGeo=new T.OctahedronGeometry(.35,0),indNew=new T.MeshBasicMaterial({color:"#ffc247"}),indSeen=new T.MeshBasicMaterial({color:"#35c2a8"});
  function thing(g,o){
   var wp=g.getWorldPosition(new T.Vector3());o.g=g;o.x=wp.x;o.z=wp.z;o.ph=Math.random()*6;o.s=0;o.seen=false;o.hs=o.hs||1.05;
   o.ind=new T.Mesh(indGeo,indNew);o.ind.scale.setScalar(.001);o.ind.position.set(o.x,o.iy,o.z);scene.add(o.ind);
   things.push(o);return o;
  }
  function person(shirt,pants,pack){
   var g=new T.Group(),legs=[-.22,.22].map(function(x){var l=new T.Group();l.position.set(x,.9,0);g.add(l);box(.3,.9,.3,pants,0,-.45,0,l);return l});
   box(.9,1,.5,shirt,0,1.4,0,g);ball(.42,"#c98e68",0,2.35,0,g);   var arms=[-1,1].map(function(s){var a=new T.Group();a.position.set(s*.6,1.85,0);g.add(a);box(.2,.85,.2,shirt,0,-.4,0,a);return a});
   if(pack)box(.6,.8,.25,"#e5a85f",0,1.45,-.38,g);
   return{g:g,legs:legs,arms:arms};
  }
  function clamp(v,a,b){return Math.min(Math.max(v,a),b)}
  function X(d){return 5*Math.sin(d/28)}
  function yawAt(d){return -Math.atan(5/28*Math.cos(d/28))}
  var mats={};
  function mat(c){return mats[c]||(mats[c]=new T.MeshLambertMaterial({color:c,flatShading:true}))}
  function add(geo,c,x,y,z,parent){var m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);(parent||scene).add(m);return m}
  function box(w,h,d,c,x,y,z,p){return add(new T.BoxGeometry(w,h,d),c,x,y,z,p)}
  function cyl(a,b,h,c,x,y,z,p,n){return add(new T.CylinderGeometry(a,b,h,n||7),c,x,y,z,p)}
  function ball(r,c,x,y,z,p){return add(new T.IcosahedronGeometry(r,0),c,x,y,z,p)}
  function group(d,off){var g=new T.Group();g.position.set(X(d)+off,0,-d);scene.add(g);return g}
  function solid(d,off,r){solids.push([X(d)+off,-d,r])}
  /* a building lot: faces the road, and keeps random roadside trees away */
  function lot(d,off,r){var g=group(d,off);g.rotation.y=yawAt(d)+(off<0?1:-1)*.5;solid(d,off,r);cyl(r*.62,r*.62,.1,"#cdb48c",0,.02,1,g,16);return g}
  function label(text,x,y,z,parent){
   var c=document.createElement("canvas");c.width=512;c.height=96;
   var k=c.getContext("2d");k.fillStyle="#fffaf4";k.fillRect(0,0,512,96);
   k.fillStyle="#1b1f27";k.font="600 44px system-ui";k.textAlign="center";k.textBaseline="middle";k.fillText(text,256,50,490);
   var s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));
   s.scale.set(2.4,.45,1);s.position.set(x,y,z);parent.add(s);return s;
  }
  /* signboard with an accent bar, a title and an optional second line */
  function board(title,sub,col,parent,x,y,z,w){
   var c=document.createElement("canvas"),H=sub?210:130;c.width=640;c.height=H;
   var k=c.getContext("2d");
   k.fillStyle="#fffaf4";k.fillRect(0,0,640,H);
   k.fillStyle=col;k.fillRect(0,0,26,H);k.fillRect(26,H-12,614,12);
   k.fillStyle="#1b1f27";k.textBaseline="middle";k.textAlign="left";k.font="700 52px system-ui";
   k.fillText(title,52,sub?72:(H-12)/2,560);
   if(sub){k.fillStyle="#5b6070";k.font="500 36px system-ui";k.fillText(sub,52,146,560)}
   var s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));
   s.scale.set(w,w*H/640,1);s.position.set(x,y,z);parent.add(s);return s;
  }
  function roof(p,w,d,x,y,z,hh,c){
   var g=new T.Group();g.position.set(x,y,z);g.scale.set(1,1,d/w);p.add(g);
   add(new T.ConeGeometry(w*.5*1.414*1.08,hh,4),c,0,hh/2,0,g).rotation.y=Math.PI/4;return g;
  }
  function windows(p,cols,rows,x0,dx,y0,dy,z,w,h,lit){
   for(var r=0;r<rows;r++)for(var c=0;c<cols;c++)box(w,h,.06,Math.random()<lit?"#fff2c4":"#8fa7a1",x0+c*dx,y0+r*dy,z,p);
  }
  function flag(p,x,y,z,c){
   cyl(.05,.05,3.6,"#2b2e38",x,y+1.8,z,p,5);
   var f=box(.9,.55,.05,c,x+.45,y+3.2,z,p);
   anim.push(function(t){f.rotation.y=Math.sin(t*2.2)*.25});
  }
  function gear(p,x,y,z,r,c,n,speed){
   var g=new T.Group();g.position.set(x,y,z);p.add(g);
   cyl(r,r,.4,c,0,0,0,g,n*2).rotation.x=TWO;
   for(var i=0;i<n;i++){var a=i/n*TAU;box(r*.5,r*.4,.4,c,Math.cos(a)*r*1.05,Math.sin(a)*r*1.05,0,g).rotation.z=a}
   cyl(r*.35,r*.35,.5,"#2b2e38",0,0,0,g,8).rotation.x=TWO;
   anim.push(function(t){g.rotation.z=speed*t});
  }
  /* rising steps with a floating chip on each: one chip per thing done at that job */
  function milestones(g,col,items){
   items.forEach(function(txt,k){
    var h=.5*(k+1),z=7.6-k*1.9,y0=h+.8;
    box(3.4,h,1.5,col,0,h/2,z,g);box(3.4,.08,1.5,"#fffaf4",0,h+.04,z,g);blockAt(g,0,z,1.9);
    var chip=board(txt,"",col,g,0,y0,z,2.9);
    anim.push(function(t){chip.position.y=y0+Math.sin(t*1.5+k)*.1});
   });
  }

  /* ---------- ground and road ---------- */
  add(new T.PlaneGeometry(200,END+120),"#8fae78",0,-.06,-END/2).rotation.x=-TWO;
  var rv=[],ri=[],RS=END+20;
  for(var k=0;k<=RS;k++){var rz=k-20;rv.push(X(rz)-2.2,0,-rz,X(rz)+2.2,0,-rz);if(k<RS){var a=k*2;ri.push(a,a+1,a+2,a+1,a+3,a+2)}}
  var rg=new T.BufferGeometry();rg.setAttribute("position",new T.Float32BufferAttribute(rv,3));rg.setIndex(ri);rg.computeVertexNormals();add(rg,"#3b3d48",0,0,0);
  var dashes=[],dummy=new T.Object3D();
  for(var d=0;d<END;d+=3)dashes.push(d);
  var dm=new T.InstancedMesh(new T.BoxGeometry(.14,.02,.8),mat("#fff2d8"),dashes.length);dm.frustumCulled=false;
  dashes.forEach(function(d,i){dummy.position.set(X(d),.04,-d);dummy.rotation.set(0,yawAt(d),0);dummy.scale.set(1,1,1);dummy.updateMatrix();dm.setMatrixAt(i,dummy.matrix)});
  scene.add(dm);

  /* ---------- 0: gate ---------- */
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
  [3,4.5,6,7.5,9].forEach(function(x){blockAt(gate,x,0,1);blockAt(gate,-x,0,1)});
  thing(gate,{name:"The Gate",verb:"Press to explore",card:0,r:7,nm:1.8,iy:7,ringR:5,fy:3,fh:6,fd:15,hs:1.012});

  /* ---------- 1: me (waving, turns to face you) ---------- */
  var npcG=group(52,2.4),npc=person("#d64526","#2f3b52",false);npcG.add(npc.g);
  block(npcG.position.x,npcG.position.z,.8);
  thing(npcG,{name:"Istiaque",verb:"Press to say hi",card:1,r:5,nm:2,iy:3.9,ringR:2,fy:2,fh:3.2,fd:7,hs:1.08});

  /* ---------- 2: skills garden: one tree at a time, alternating sides ---------- */
  var trees=[];
  names.forEach(function(n,i){
   var side=i%2?1:-1,wob=((i*37)%10)/10;
   var g=group(G0+i*TREE_GAP,side*(TREE_SIDE+wob*1.2));
   cyl(1.35,1.5,.12,"#6f9a5e",0,.02,0,g,12);
   cyl(.14,.24,1.3,"#7a5540",0,.65,0,g);
   var crown=ball(1,["#d64526","#1f7a6c","#e5a85f","#5f9a62"][i%4],0,2.1,0,g);
   label(n,0,3.6,0,g).scale.set(2,.38,1);
   crown.userData={g:g};trees.push(crown);
   block(g.position.x,g.position.z,.9);
   thing(g,{name:n,verb:"View details",card:2,skill:i,r:TREE_SIDE+2.6,nm:1.6,iy:4.7,ringR:1.9,fy:2.2,fh:3.8,fd:8,hs:1.15});
  });

  /* ---------- 3: education: a campus avenue, school to university ---------- */
  var sch=lot(E0,-8.5,6);
  box(4.4,2.4,3.4,"#e5a85f",0,1.2,0,sch);roof(sch,4.4,3.4,0,2.4,0,1.6,"#a5472f");
  box(.9,1.5,.08,"#5b3a2a",0,.75,1.72,sch);
  box(.7,.7,.06,"#fff2c4",-1.4,1.5,1.72,sch);box(.7,.7,.06,"#fff2c4",1.4,1.5,1.72,sch);
  box(.5,1.3,.5,"#7a5540",1.4,3.5,-.5,sch);
  flag(sch,3.3,0,1.8,"#d64526");
  for(var f=-3;f<=3;f++)box(.12,.6,.12,"#fff2d8",f*.7,.3,3.6,sch);
  box(4.4,.08,.08,"#fff2d8",0,.45,3.6,sch);
  blockAt(sch,0,0,2.8);
  thing(sch,{name:"Secondary School",verb:"Press to explore",card:3,hl:0,r:11,nm:1.7,iy:7.4,ringR:4.3,fy:2.5,fh:5,fd:15,hs:1.04});
  board("Secondary School","2002–2014 · GPA 5.00","#e5a85f",sch,0,5.8,0,4.4);

  var col=lot(E0+EDU_GAP,9.5,7.5);
  box(6,3.6,3.8,"#1f7a6c",0,1.8,0,col);box(6.3,.3,4.1,"#16584e",0,3.75,0,col);
  box(1.5,5.4,1.5,"#1f7a6c",-2.4,2.7,-.3,col);box(1.7,.25,1.7,"#16584e",-2.4,5.5,-.3,col);
  roof(col,1.7,1.7,-2.4,5.6,-.3,1.5,"#a5472f");
  cyl(.5,.5,.1,"#fffaf4",-2.4,4.3,.5,col,18).rotation.x=TWO;
  var hand=new T.Group();hand.position.set(-2.4,4.3,.58);col.add(hand);box(.06,.38,.04,"#1b1f27",0,.17,0,hand);
  anim.push(function(t){hand.rotation.z=-t*.9});
  [-.9,-.3,.3,.9].forEach(function(x){cyl(.14,.14,2.8,"#fffaf4",x+.7,1.5,2.1,col,10)});
  box(2.4,.28,1.3,"#fffaf4",.7,3,1.9,col);roof(col,2.5,1.3,.7,3.14,1.9,.8,"#fffaf4");
  box(.9,1.4,.08,"#2b2e38",.7,.7,1.92,col);
  [-.95,2.4].forEach(function(x){[1.2,2.5].forEach(function(y){box(.6,.8,.06,"#fff2c4",x,y,1.92,col)})});
  flag(col,3.6,0,1.2,"#1f7a6c");
  blockAt(col,0,0,3.3);blockAt(col,-2.4,-.3,1.4);blockAt(col,.7,2.1,1.2);
  thing(col,{name:"Higher Secondary",verb:"Press to explore",card:3,hl:1,r:12.5,nm:1.7,iy:9.6,ringR:5,fy:3,fh:6,fd:17,hs:1.035});
  board("Higher Secondary","2014–2016 · GPA 4.83","#1f7a6c",col,0,8,0,4.4);

  var uni=lot(E1,-11.5,9);
  box(6,4.4,4.2,"#d64526",0,2.2,0,uni);
  [-1,1].forEach(function(s){
   box(3.2,3.2,3.6,"#b8391f",s*4.6,1.6,0,uni);box(3.4,.25,3.8,"#8f2c18",s*4.6,3.3,0,uni);
   windows(uni,2,2,s*4.6-.7,1.4,1,1.3,1.82,.6,.8,.8);
  });
  [0,1,2].forEach(function(i){box(5.4-i*.5,.2,1.2,"#d9cdb8",0,.1+i*.2,3.5-i*.4,uni)});
  for(var c=0;c<6;c++)cyl(.17,.17,3.6,"#fffaf4",-2+c*.8,2.1,2.6,uni,10);
  box(5,.5,1.2,"#fffaf4",0,4.15,2.5,uni);roof(uni,5,1.4,0,4.4,2.5,.9,"#fffaf4");
  cyl(1.7,1.7,.9,"#fffaf4",0,4.85,0,uni,14);
  add(new T.SphereGeometry(1.6,14,8,0,TAU,0,TWO),"#e5a85f",0,5.3,0,uni);
  cyl(.3,.3,.9,"#fffaf4",0,7.35,0,uni,8);ball(.28,"#e5a85f",0,8,0,uni);
  flag(uni,-6.4,0,1.2,"#d64526");
  var cap=new T.Group();cap.position.set(0,9.6,0);uni.add(cap);
  box(1.5,.1,1.5,"#1b1f27",0,.3,0,cap);cyl(.5,.6,.4,"#1b1f27",0,0,0,cap,8);
  box(.05,.5,.05,"#e5a85f",.7,.05,.7,cap);ball(.1,"#e5a85f",.7,-.25,.7,cap);
  anim.push(function(t){cap.rotation.y=t*.9;cap.position.y=9.6+Math.sin(t*1.6)*.25});
  var conf=[],cc=["#d64526","#1f7a6c","#e5a85f","#fffaf4"];
  for(var q=0;q<18;q++)conf.push({m:box(.22,.04,.14,cc[q%4],(Math.random()-.5)*9,0,(Math.random()-.5)*7+1,uni),ph:Math.random()*9,sp:.5+Math.random()*.5});
  anim.push(function(t){conf.forEach(function(p){p.m.position.y=10.5-((t*p.sp+p.ph)%9);p.m.rotation.x=t*2+p.ph;p.m.rotation.z=t*1.3})});
  blockAt(uni,0,0,3.4);blockAt(uni,0,2.6,2.4);blockAt(uni,4.6,0,2.3);blockAt(uni,-4.6,0,2.3);
  thing(uni,{name:"BSc in Computer Science",verb:"Press to explore",card:3,hl:2,r:14.5,nm:1.7,iy:13.8,ringR:7,fy:5,fh:9,fd:24,hs:1.03});
  board("BSc in Computer Science","2017–2022 · CGPA 3.25","#d64526",uni,0,12,0,5.6);

  /* ---------- 4: career: an arch over the road, then two offices ---------- */
  var arch=group(C0-16,0);arch.rotation.y=yawAt(C0-16);
  [-1,1].forEach(function(s){box(.7,6,.7,"#2b2e38",s*3.5,3,0,arch);ball(.5,"#e5a85f",s*3.5,6.3,0,arch)});
  box(8.2,.9,.9,"#1f7a6c",0,6.2,0,arch);
  blockAt(arch,3.5,0,.5);blockAt(arch,-3.5,0,.5);
  board("Career journey","2022 → today","#d64526",arch,0,8.1,0,4.6);

  var aw=lot(C0,-10,9);
  box(6,5,4.4,"#1f7a6c",0,2.5,0,aw);box(6.3,.4,4.7,"#16584e",0,5.2,0,aw);
  windows(aw,4,2,-2.25,1.5,2.5,1.5,2.23,.8,.8,.75);
  box(1.1,1.6,.08,"#2b2e38",0,.8,2.24,aw);
  [-2.1,2.1].forEach(function(x){box(.9,.8,.06,"#fff2c4",x,1.1,2.23,aw)});
  gear(aw,-1.2,6.6,0,1.05,"#e5a85f",9,.8);gear(aw,.8,6.2,0,.65,"#fff2d8",6,-1.3);
  milestones(aw,"#1f7a6c",["ERP software","No-code application","REST API integration"]);
  blockAt(aw,0,0,3.4);
  thing(aw,{name:"Software Developer",verb:"Press to explore",card:4,hl:0,r:13,nm:1.7,iy:11.4,ringR:5,fy:3.5,fh:7,fd:20,hs:1.035});
  board("Software Developer","Anwar Enterprise · 2022–2024","#1f7a6c",aw,0,9.6,0,5.6);

  var ns=lot(C1,10.5,9);
  box(5,9,4,"#d64526",0,4.5,0,ns);box(5.3,.4,4.3,"#8f2c18",0,9.2,0,ns);box(2.2,.6,2.2,"#2b2e38",0,9.7,0,ns);
  windows(ns,3,5,-1.5,1.5,2.4,1.3,2.03,.8,.8,.8);
  box(1.1,1.4,.08,"#2b2e38",0,.7,2.04,ns);
  cyl(.07,.07,3.2,"#2b2e38",0,11.4,0,ns,5);
  var beacon=ball(.3,"#ff5a36",0,13,0,ns);
  anim.push(function(t){beacon.scale.setScalar(1+.35*Math.sin(t*3))});
  milestones(ns,"#d64526",["Angular 18+","E-commerce platform","JWT + refresh tokens"]);
  blockAt(ns,0,0,3.2);
  thing(ns,{name:"Frontend Engineer",verb:"Press to explore",card:4,hl:1,r:13.5,nm:1.7,iy:16.8,ringR:4.6,fy:7,fh:12,fd:28,hs:1.03});
  board("Frontend Engineer","Nasir Syntax · 2024–Present","#d64526",ns,0,15,0,5.8);

  /* ---------- 5: contact plaza: mailbox, phone booth, social banners, campfire ---------- */
  var pz=group(POST,0);pz.rotation.y=yawAt(POST);
  function sub(x,z){var g=new T.Group();g.position.set(x,0,z);pz.add(g);return g}
  function glowMesh(geo,c,x,y,z,p){var m=new T.Mesh(geo,new T.MeshBasicMaterial({color:c}));m.position.set(x,y,z);p.add(m);return m}
  cyl(9.5,9.5,.12,"#d9cdb8",0,.03,-1,pz,28);cyl(7.2,7.2,.14,"#efe6d3",0,.04,-1,pz,28);
  for(var fl=0;fl<28;fl++){var fa=fl/28*TAU;if(Math.abs(Math.sin(fa))<.18)continue;ball(.3,["#d64526","#e5a85f","#fffaf4","#1f7a6c"][fl%4],Math.sin(fa)*9.9,.3,-1+Math.cos(fa)*9.9,pz)}
  /* bunting across the entrance */
  [-1,1].forEach(function(sd){box(.3,6,.3,"#6b4f3f",sd*6.5,3,9,pz);ball(.35,"#e5a85f",sd*6.5,6.2,9,pz);blockAt(pz,sd*6.5,9,.4)});
  var flags=[],bp=[];
  for(var bi=0;bi<=12;bi++){var bt=bi/12;bp.push([-6.5+13*bt,5.7-Math.sin(bt*Math.PI)*1.1])}
  for(var bj=0;bj<12;bj++){var p0=bp[bj],p1=bp[bj+1];box(Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),.05,.05,"#2b2e38",(p0[0]+p1[0])/2,(p0[1]+p1[1])/2,9,pz).rotation.z=Math.atan2(p1[1]-p0[1],p1[0]-p0[0])}
  for(var bk=1;bk<12;bk++){var fgp=new T.Group();fgp.position.set(bp[bk][0],bp[bk][1],9);pz.add(fgp);box(.5,.5,.05,["#d64526","#e5a85f","#1f7a6c","#fffaf4"][bk%4],0,-.35,0,fgp).rotation.z=Math.PI/4;flags.push(fgp)}
  anim.push(function(t){flags.forEach(function(f,i){f.rotation.x=Math.sin(t*2+i)*.3})});
  board("Let's build something","Pick a way to say hello","#d64526",pz,0,7.6,9,5.4);

  /* mailbox: the flag pops up and letters float out when you stand near */
  var mb=sub(-4.6,1);
  cyl(.12,.12,1.3,"#6b4f3f",0,.65,0,mb);box(1.5,.9,1.1,"#d64526",0,1.75,0,mb);cyl(.55,.55,1.5,"#d64526",0,2.2,0,mb,12).rotation.z=TWO;
  box(.9,.08,.05,"#1b1f27",0,1.9,.56,mb);
  var mflag=new T.Group();mflag.position.set(.8,1.9,0);mb.add(mflag);box(.08,.8,.08,"#2b2e38",0,.4,0,mflag);box(.5,.28,.06,"#e5a85f",.25,.7,0,mflag);mflag.rotation.z=-1.35;
  var env=[0,1,2,3].map(function(){var e=box(.55,.36,.05,"#fffaf4",0,2,.6,mb);e.visible=false;return e});
  anim.push(function(t){
   var on=!!target&&target.id==="mail";mflag.rotation.z+=((on?0:-1.35)-mflag.rotation.z)*.1;
   env.forEach(function(e,k){e.visible=on;if(on){var u=(t*.5+k/4)%1;e.position.set(Math.sin(u*6+k)*.5,2.4+u*3,.6+Math.cos(u*5+k)*.4);e.rotation.set(u*3,u*4,Math.sin(u*8)*.6)}});
  });
  board("Email me","Istiaqeanim@gmail.com","#d64526",mb,0,4.2,0,3.8);
  blockAt(mb,0,0,.9);
  thing(mb,{id:"mail",name:"Email",verb:"Press to write",card:5,hl:0,r:6.5,nm:2,iy:5.6,ringR:2.4,fy:2,fh:4,fd:9,hs:1.06});

  /* phone booth: rattles when you are close */
  var pb=sub(4.6,1);
  box(1.8,.25,1.8,"#16584e",0,.12,0,pb);
  [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]].forEach(function(c){box(.14,2.9,.14,"#1f7a6c",c[0],1.6,c[1],pb)});
  box(1.9,.3,1.9,"#1f7a6c",0,3.15,0,pb);box(1.5,.12,1.5,"#16584e",0,3.4,0,pb);
  box(1.5,2.4,.04,"#bfe4dc",0,1.6,.82,pb);box(1.5,2.4,.04,"#9fd1c6",0,1.6,-.82,pb);
  box(.04,2.4,1.5,"#bfe4dc",.82,1.6,0,pb);box(.04,2.4,1.5,"#bfe4dc",-.82,1.6,0,pb);
  box(.14,.5,.1,"#2b2e38",.5,1.7,-.7,pb);
  anim.push(function(t){pb.rotation.z=target&&target.id==="phone"?Math.sin(t*35)*.025:0});
  board("Call me","+880 1775-661330","#1f7a6c",pb,0,4.9,0,3.6);
  blockAt(pb,0,0,1.2);
  thing(pb,{id:"phone",name:"Phone",verb:"Press to call",card:5,hl:1,r:6.5,nm:2,iy:6.3,ringR:2.2,fy:1.8,fh:4,fd:9,hs:1.05});

  /* social banners, waving */
  [["GitHub","github.com/anim059","#2b2e38",-6,-6.5,2],["LinkedIn","in/istiaque-hashem","#2a64a8",0,-8.5,3],["Instagram","@anim_hashem","#c2417a",6,-6.5,4]].forEach(function(sc,i){
   var sg=sub(sc[3],sc[4]);
   box(.22,5,.22,"#6b4f3f",0,2.5,0,sg);ball(.25,"#e5a85f",0,5.1,0,sg);
   var ban=new T.Group();ban.position.set(.11,4.7,0);sg.add(ban);
   box(1.7,2.2,.08,sc[2],.85,-1.1,0,ban);cyl(.42,.42,.06,"#fffaf4",.85,-1,.06,ban,16).rotation.x=TWO;
   anim.push(function(t){ban.rotation.y=Math.sin(t*1.6+i)*.25});
   board(sc[0],sc[1],sc[2],sg,0,6.6,0,3.4);
   blockAt(sg,0,0,.5);
   thing(sg,{id:"soc"+i,name:sc[0],verb:"Press to open",card:5,hl:sc[5],r:6.5,nm:2,iy:8.3,ringR:2,fy:3,fh:6,fd:10,hs:1.05});
  });

  /* campfire */
  var cf=sub(0,-2.5);
  for(var cs=0;cs<8;cs++){var ca=cs/8*TAU;ball(.3,"#8f8a82",Math.cos(ca),.2,Math.sin(ca),cf)}
  box(1.4,.2,.25,"#6b4f3f",0,.3,0,cf).rotation.y=.6;box(1.4,.2,.25,"#6b4f3f",0,.3,0,cf).rotation.y=-.6;
  var fl1=glowMesh(new T.ConeGeometry(.5,1.4,6),"#ff7a1a",0,.95,0,cf),fl2=glowMesh(new T.ConeGeometry(.32,1,6),"#ffd24a",0,.8,0,cf);
  var fire=new T.PointLight("#ffb347",.9,16);fire.position.set(0,1.4,0);cf.add(fire);
  anim.push(function(t){fl1.scale.set(1,1+Math.sin(t*9)*.12+Math.sin(t*13)*.08,1);fl2.scale.set(1,1+Math.sin(t*11+1)*.2,1);fl1.rotation.y=t*2;fire.intensity=.8+Math.sin(t*10)*.15});
  blockAt(cf,0,0,1.3);

  /* ---------- roadside trees (instanced, kept clear of buildings) ---------- */
  var spots=[],tries=0,want=Math.round((END+20)*1.25);
  while(spots.length<want&&tries<want*6){
   tries++;
   var rd=Math.random()*(END+20)-20,off=(tries%2?1:-1)*(11+Math.random()*22),tx=X(rd)+off,tz=-rd,ok=true;
   for(var s=0;s<solids.length;s++){var q2=solids[s];if(Math.hypot(tx-q2[0],tz-q2[1])<q2[2]+1.6){ok=false;break}}
   if(ok)spots.push([tx,tz,1+Math.random()*1.6,tries%3?0:1]);
  }
  var trunks=new T.InstancedMesh(new T.CylinderGeometry(.12,.18,1,7),mat("#7a5540"),spots.length);trunks.frustumCulled=false;
  spots.forEach(function(p,i){dummy.position.set(p[0],.5,p[1]);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix)});
  scene.add(trunks);
  var coneGeo=new T.ConeGeometry(.9,1.6,6);
  ["#4f7d5c","#3f6b55"].forEach(function(c,ci){
   var list=spots.filter(function(p){return p[3]===ci});if(!list.length)return;
   var m=new T.InstancedMesh(coneGeo,mat(c),list.length);m.frustumCulled=false;
   list.forEach(function(p,i){dummy.position.set(p[0],1+p[2]*.8,p[1]);dummy.rotation.set(0,i,0);dummy.scale.set(1,p[2],1);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)});
   scene.add(m);
  });

  /* ---------- fireflies drifting through the garden ---------- */
  var FF=60,ffBase=[],ffPos=new Float32Array(FF*3);
  for(var fi=0;fi<FF;fi++){var fd=G0-10+Math.random()*(G1-G0+20);ffBase.push([X(fd)+(Math.random()-.5)*16,.7+Math.random()*3,-fd,Math.random()*6])}
  var ffGeo=new T.BufferGeometry();ffGeo.setAttribute("position",new T.BufferAttribute(ffPos,3));
  var ff=new T.Points(ffGeo,new T.PointsMaterial({color:"#ffcf4d",size:.26,transparent:true,opacity:.95,depthWrite:false}));ff.frustumCulled=false;scene.add(ff);

  /* ---------- fireworks over the contact plaza ---------- */
  var FWN=36,FWB=3,fwPos=new Float32Array(FWN*FWB*3),fwCol=new Float32Array(FWN*FWB*3),fwDir=[],fwBase=["#d64526","#e5a85f","#1f7a6c"].map(function(c){return new T.Color(c)}),fwBg=new T.Color("#f3c9a8"),fwTmp=new T.Color();
  for(var fb2=0;fb2<FWN*FWB;fb2++){var u1=Math.random()*2-1,u2=Math.random()*TAU,rr2=Math.sqrt(1-u1*u1);fwDir.push([rr2*Math.cos(u2),u1,rr2*Math.sin(u2)])}
  var fwGeo=new T.BufferGeometry();fwGeo.setAttribute("position",new T.BufferAttribute(fwPos,3));fwGeo.setAttribute("color",new T.BufferAttribute(fwCol,3));
  var fwPts=new T.Points(fwGeo,new T.PointsMaterial({size:.55,vertexColors:true,transparent:true,depthWrite:false}));fwPts.frustumCulled=false;scene.add(fwPts);
  function rnd(n){var q=Math.sin(n*127.1+311.7)*43758.5453;return q-Math.floor(q)}
  function fireworks(t){
   var cx=pz.position.x,cz=pz.position.z;
   for(var b=0;b<FWB;b++){
    var tt=t+b*1.1,n=Math.floor(tt/3.3),tau=tt-n*3.3,ox=cx+(rnd(n*3+b)-.5)*16,oy=13+rnd(n*5+b)*5,oz=cz+(rnd(n*7+b)-.5)*10;
    for(var i=0;i<FWN;i++){
     var k=(b*FWN+i)*3,d=fwDir[b*FWN+i];
     if(tau<2.2){
      var r=5.5*(1-Math.exp(-tau*2)),f=tau/2.2;
      fwPos[k]=ox+d[0]*r;fwPos[k+1]=oy+d[1]*r-tau*tau*1.1;fwPos[k+2]=oz+d[2]*r;
      fwTmp.copy(fwBase[(n+b)%3]).lerp(fwBg,f*f);fwCol[k]=fwTmp.r;fwCol[k+1]=fwTmp.g;fwCol[k+2]=fwTmp.b;
     }else fwPos[k+1]=-100;
    }
   }
   fwGeo.attributes.position.needsUpdate=true;fwGeo.attributes.color.needsUpdate=true;
  }

  /* ---------- highlight effects shared by whatever you stand near ---------- */
  var ringGeo=new T.RingGeometry(.92,1,56);
  function mkRing(){var m=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:"#ffc247",transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));m.rotation.x=-TWO;m.position.y=.13;scene.add(m);return m}
  var ringA=mkRing(),ringB=mkRing();
  var SP=32,spPos=new Float32Array(SP*3),spGeo=new T.BufferGeometry();
  spGeo.setAttribute("position",new T.BufferAttribute(spPos,3));
  var sparks=new T.Points(spGeo,new T.PointsMaterial({color:"#ffb62e",size:.32,transparent:true,opacity:0,depthWrite:false}));sparks.frustumCulled=false;scene.add(sparks);

  /* ---------- the player ---------- */
  var hero=new T.Group(),pl=person("#1f7a6c","#2f3b52",true);hero.add(pl.g);scene.add(hero);
  var sh=new T.Mesh(new T.CircleGeometry(.7,16),new T.MeshBasicMaterial({color:"#000",transparent:true,opacity:.22,depthWrite:false}));sh.rotation.x=-TWO;sh.position.y=.1;hero.add(sh);
  var P={x:X(2),z:-2,vx:0,vz:0,face:Math.PI,phase:0,cheer:0};

  /* ---------- page elements ---------- */
  var STOPS=["Gate","Intro","Skills","Education","Career","Contact"],cards=[].slice.call(document.querySelectorAll(".stop")),nav=document.querySelector("nav");
  var HOME=[4,44,G0-8,E0-12,C0-22,POST-8],ZONE=[12,52,(G0+G1)/2,E0+EDU_GAP,(C0+C1)/2,POST];
  var actEl=document.getElementById("act"),actV=actEl.querySelector(".v"),actN=actEl.querySelector(".n"),hud=document.getElementById("cnt"),toast=document.getElementById("toast"),skillEl=document.getElementById("skill"),noteEl=document.getElementById("skillNote");
  document.getElementById("spacer").style.display="none";
  document.getElementById("tot").textContent=things.length;
  cards.forEach(function(c){var x=document.createElement("button");x.className="x";x.setAttribute("aria-label","Close");x.textContent="✕";x.onclick=closeThing;c.appendChild(x)});
  document.querySelectorAll("[data-copy]").forEach(function(b){b.onclick=function(){
   var txt=b.dataset.copy,done=function(m){b.textContent=m;setTimeout(function(){b.textContent="Copy"},1600)};
   try{navigator.clipboard.writeText(txt).then(function(){done("Copied")},function(){done("Select it")})}catch(_){done("Select it")}
  }});
  var tabs=STOPS.map(function(n,i){var b=document.createElement("button");b.textContent=n;b.onclick=function(){go(i)};nav.appendChild(b);return b});
  document.querySelectorAll("[data-go]").forEach(function(b){b.onclick=function(){go(+b.dataset.go)}});
  var lines=["I'm Istiaque, a frontend engineer from Dhaka.","I build with Angular, TypeScript and clean architecture.","I've spent 4+ years turning complex requirements into fast web apps.","Walk on. My garden is just ahead!"],line=0;
  document.getElementById("more").onclick=function(){line=(line+1)%lines.length;document.getElementById("say").textContent=lines[line]};

  /* ---------- state ---------- */
  var yaw=0,yawT=0,pitch=PITCH,pitchT=PITCH,spin=0,drag=null,cv=R.domElement;
  var keys={},pad={f:0,b:0,l:0,r:0},v=new T.Vector3(),v2=new T.Vector3();
  var reading=null,target=null,lastT=null,glow=0,burst=0,fb=0,fyaw0=0,yaw0=0,seenN=0,shownT=undefined,zone=-1,moved=false;
  var fx=P.x,fz=P.z,gateOpen=0,W=innerWidth,H=innerHeight;
  var gateX=gate.position.x,gateZ=gate.position.z;

  function resetView(){yawT=Math.round(yawT/TAU)*TAU;pitchT=PITCH}
  function go(i){
   closeThing();var d=HOME[i];P.x=X(d);P.z=-d;P.vx=P.vz=0;P.face=Math.PI;resetView();
   if(calm){fx=P.x;fz=P.z}
  }
  function openThing(o){
   if(reading||!o)return;
   reading=o;document.body.classList.add("reading");
   var c=cards[o.card];c.classList.add("on");
   if(o.card===2){skillEl.textContent=o.name;noteEl.textContent="Skill "+(o.skill+1)+" of "+names.length+". Walk on to meet the next tree."}
   if(o.card>=3)[].forEach.call(c.querySelectorAll(".tl li,.ct li"),function(li,i){li.classList.toggle("hl",i===o.hl);li.classList.toggle("dim",o.card<5&&i!==o.hl)});
   fyaw0=Math.atan2(P.x-o.x,P.z-o.z)+.55;yaw0=yaw;burst=1;
   P.face=Math.atan2(o.x-P.x,o.z-P.z);
   var x=c.querySelector(".x");if(x)x.focus({preventScroll:true});
   if(!o.seen){
    o.seen=true;o.ind.material=indSeen;seenN++;hud.textContent=seenN;
    if(seenN===things.length){toast.textContent="You've explored everything. Thanks for visiting!";toast.classList.add("on");setTimeout(function(){toast.classList.remove("on")},5000)}
   }
  }
  function closeThing(){
   if(!reading)return;
   cards[reading.card].classList.remove("on");reading=null;document.body.classList.remove("reading");
   if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  }
  function act(){if(reading)closeThing();else if(target)openThing(target)}
  actEl.onclick=act;

  /* ---------- input: keys, on-screen pad, drag to look ---------- */
  function noteMove(){if(!moved){moved=true;document.documentElement.classList.add("moved")}}
  addEventListener("keydown",function(e){
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   var onBtn=e.target&&(e.target.tagName==="BUTTON"||e.target.tagName==="A");
   if(/^(Arrow|Key[WASDQE]|Shift)/.test(e.code)){keys[e.code]=1;if(e.code.indexOf("Arrow")===0)e.preventDefault();noteMove()}
   else if(e.code==="KeyF"||((e.code==="Enter"||e.code==="Space")&&!onBtn)){e.preventDefault();if(!e.repeat)act()}
   else if(e.code==="Escape")closeThing();
   else if(e.code==="KeyR")resetView();
  });
  addEventListener("keyup",function(e){keys[e.code]=0});
  addEventListener("blur",function(){keys={};pad.f=pad.b=pad.l=pad.r=0;spin=0});
  document.querySelectorAll("[data-mv]").forEach(function(b){
   var k=b.dataset.mv;
   b.onpointerdown=function(e){pad[k]=1;noteMove();try{b.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()};
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=function(){pad[k]=0};
   b.oncontextmenu=function(){return false};
  });
  document.querySelectorAll("[data-look]").forEach(function(b){
   var s=+b.dataset.look;
   if(!s){b.onclick=resetView;return}
   b.onpointerdown=function(e){spin=s;e.preventDefault()};
   b.onpointerup=b.onpointerleave=b.onpointercancel=function(){spin=0};
   b.onclick=function(e){if(e.detail===0)yawT+=s*.4};
  });
  cv.addEventListener("pointerdown",function(e){
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};
   try{cv.setPointerCapture(e.pointerId)}catch(_){}
   cv.style.cursor="grabbing";
  });
  function endDrag(e){
   if(drag&&e.pointerId===drag.id){
    if(reading&&e.type==="pointerup"&&drag.d<6)closeThing();   // tap the scene to go back
    drag=null;cv.style.cursor="";
   }
  }
  cv.addEventListener("pointerup",endDrag);cv.addEventListener("pointercancel",endDrag);
  addEventListener("pointermove",function(e){
   if(drag&&e.pointerId===drag.id){
    var dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.d+=Math.abs(dx)+Math.abs(dy);
    yawT-=dx*.006;pitchT=clamp(pitchT+dy*.004,.02,1.25);
    drag.x=e.clientX;drag.y=e.clientY;
   }
  });
  function resize(){W=innerWidth;H=innerHeight;R.setSize(W,H);cam.aspect=W/H;cam.fov=W>760?55:72;cam.updateProjectionMatrix()}
  addEventListener("resize",resize);resize();

  /* ---------- main loop ---------- */
  var last=0;
  function frame(ms){
   var t=ms/1000,dt=Math.min(Math.max(t-last,0),.05);last=t;
   var sm=function(rate){return calm?1:1-Math.exp(-dt*rate)};

   /* look */
   yawT+=((spin||0)*2+(keys.KeyQ?1:0)*2-(keys.KeyE?1:0)*2)*dt;
   yaw+=(yawT-yaw)*sm(14);pitch+=(pitchT-pitch)*sm(14);

   /* walk (relative to the camera, so "up" is always away from you) */
   var ix=((keys.KeyD||keys.ArrowRight||pad.r)?1:0)-((keys.KeyA||keys.ArrowLeft||pad.l)?1:0);
   var iz=((keys.KeyW||keys.ArrowUp||pad.f)?1:0)-((keys.KeyS||keys.ArrowDown||pad.b)?1:0);
   var tvx=0,tvz=0,sp=(keys.ShiftLeft||keys.ShiftRight)?13:8;
   if((ix||iz)&&!reading){
    var l=Math.hypot(ix,iz),sy=Math.sin(yaw),cy=Math.cos(yaw);ix/=l;iz/=l;
    tvx=(-sy*iz+cy*ix)*sp;tvz=(-cy*iz-sy*ix)*sp;
   }
   P.vx+=(tvx-P.vx)*sm(12);P.vz+=(tvz-P.vz)*sm(12);
   P.x+=P.vx*dt;P.z+=P.vz*dt;
   for(var ci=0;ci<colliders.length;ci++)push(colliders[ci][0],colliders[ci][1],colliders[ci][2]);
   for(var si=0;si<spots.length;si++){var sp2=spots[si];if(Math.abs(P.x-sp2[0])<2&&Math.abs(P.z-sp2[1])<2)push(sp2[0],sp2[1],.35)}
   P.z=clamp(P.z,-(END-8),8);var rx=X(-P.z);P.x=rx+clamp(P.x-rx,-45,45);
   var spd=Math.hypot(P.vx,P.vz);
   if(spd>.6)P.face+=wrap(Math.atan2(P.vx,P.vz)-P.face)*sm(12);
   else if(reading)P.face+=wrap(Math.atan2(reading.x-P.x,reading.z-P.z)-P.face)*sm(8);
   P.phase+=spd*dt*1.5;P.cheer+=((reading&&fb>.4?1:0)-P.cheer)*sm(10);
   var mg=Math.min(spd/8,1.6),sw=Math.sin(P.phase);
   hero.position.set(P.x,0,P.z);hero.rotation.y=P.face;
   pl.g.position.y=Math.abs(sw)*.1*mg;
   pl.legs[0].rotation.x=sw*.8*mg;pl.legs[1].rotation.x=-sw*.8*mg;
   var wv=Math.sin(t*8)*.25;
   pl.arms[0].rotation.x=-sw*.7*mg*(1-P.cheer);pl.arms[1].rotation.x=sw*.7*mg*(1-P.cheer);
   pl.arms[0].rotation.z=-P.cheer*(2.5+wv);pl.arms[1].rotation.z=P.cheer*(2.5-wv);

   /* what is in reach? the nearest one (by how deep inside its range you are) wins */
   var best=null,bs=9;
   things.forEach(function(o){
    o.d=Math.hypot(P.x-o.x,P.z-o.z);var sc=o.d/o.r*(o===target?.85:1);
    if(o.d<o.r&&sc<bs){bs=sc;best=o}
   });
   target=reading||best;
   if(target)lastT=target;
   if(target!==shownT){shownT=target;if(target){actV.textContent=target.verb;actN.textContent=target.name}}
   actEl.hidden=!target||!!reading;

   /* indicators bob above anything interactive that is close */
   things.forEach(function(o){
    var goal=o.d<o.r*o.nm?(o===target?1.3:.75):0;
    o.s+=(goal-o.s)*sm(8);
    o.ind.visible=o.s>.02;
    if(o.ind.visible){
     var k=o.s*(calm?1:1+.08*Math.sin(t*5+o.ph));
     o.ind.scale.set(k,k*1.5,k);o.ind.rotation.y=calm?0:t*2+o.ph;
     o.ind.position.y=o.iy+(calm?0:Math.sin(t*3+o.ph)*.22);
    }
    var hk=o===target?o.hs+(calm?0:.02*Math.sin(t*5)):1;
    o.g.scale.lerp(v.set(hk,hk,hk),sm(10));
   });

   /* ground rings, sparkles */
   glow+=((target?1:0)-glow)*sm(9);burst=Math.max(0,burst-dt*1.1);
   var vt=lastT;
   ringA.visible=ringB.visible=sparks.visible=!!vt&&glow>.01;
   if(vt&&glow>.01){
    var rr=vt.ringR,pu=calm?0:Math.sin(t*4)*.04,ex=calm?0:(t*.8)%1;
    ringA.position.set(vt.x,.13,vt.z);ringA.scale.setScalar(rr*(1+pu));ringA.material.opacity=.85*glow;
    ringB.position.set(vt.x,.14,vt.z);ringB.scale.setScalar(rr*(1+ex*.55));ringB.material.opacity=.5*glow*(1-ex);
    for(var pi=0;pi<SP;pi++){
     var ph=pi*.37,life=((t*.5+ph)%1),an=ph*6.283+t*.9,rad=rr*(.55+.45*Math.sin(ph*10))*(1+burst*1.6);
     spPos[pi*3]=vt.x+Math.cos(an)*rad;spPos[pi*3+1]=.3+life*vt.fh*(1+burst);spPos[pi*3+2]=vt.z+Math.sin(an)*rad;
    }
    spGeo.attributes.position.needsUpdate=true;sparks.material.opacity=.95*glow;sparks.material.size=.32+burst*.3;
   }

   /* world life */
   var nearPlaza=Math.abs(-P.z-POST)<45&&!calm;fwPts.visible=nearPlaza;if(nearPlaza)fireworks(t);
   if(!calm){
    anim.forEach(function(fn){fn(t)});
    trees.forEach(function(c){c.rotation.y=Math.sin(t+c.id)*.15});
    npc.arms[1].rotation.z=2.5+Math.sin(t*5)*.3;
    for(var q=0;q<FF;q++){var b=ffBase[q],w=b[3];ffPos[q*3]=b[0]+Math.sin(t*.6+w)*.9;ffPos[q*3+1]=b[1]+Math.sin(t*1.1+w)*.4;ffPos[q*3+2]=b[2]+Math.cos(t*.5+w)*.9}
    ffGeo.attributes.position.needsUpdate=true;
   }else{for(var q2=0;q2<FF;q2++){ffPos[q2*3]=ffBase[q2][0];ffPos[q2*3+1]=ffBase[q2][1];ffPos[q2*3+2]=ffBase[q2][2]}ffGeo.attributes.position.needsUpdate=true;npc.arms[1].rotation.z=2.5}
   var nd=Math.hypot(P.x-npcG.position.x,P.z-npcG.position.z);
   if(nd<12)npc.g.rotation.y+=wrap(Math.atan2(P.x-npcG.position.x,P.z-npcG.position.z)-npc.g.rotation.y)*sm(5);
   var gd=Math.hypot(P.x-gateX,P.z-gateZ);
   gateOpen+=((gd<16?1:0)-gateOpen)*sm(3);
   doors.forEach(function(d){d.h.rotation.y=d.s*gateOpen*1.8});

   /* nav tab follows where you are */
   var dd=-P.z,zn=0;ZONE.forEach(function(z,i){if(Math.abs(dd-z)<Math.abs(dd-ZONE[zn]))zn=i});
   if(zn!==zone){zone=zn;tabs.forEach(function(b,i){b.setAttribute("aria-current",i===zn)})}

   /* camera: follow, or glide in close on the thing you opened */
   fx+=(P.x-fx)*sm(7);fz+=(P.z-fz)*sm(7);
   fb+=clamp((reading?1:0)-fb,-dt*1.4,dt*1.4);if(calm)fb=reading?1:0;
   var e=fb*fb*(3-2*fb),rc=ORBIT*Math.cos(pitch);
   v.set(fx+Math.sin(yaw)*rc,Math.max(.8,1.6+ORBIT*Math.sin(pitch)),fz+Math.cos(yaw)*rc);
   v2.set(fx,1.6,fz);
   if(e>0&&lastT){
    var o=lastT,fy=fyaw0+(yaw-yaw0),fp=clamp(.2+(pitch-PITCH)*.8,.05,.9),fr=o.fd*Math.cos(fp);
    var cx=o.x+Math.sin(fy)*fr,cyy=Math.max(.8,o.fy+o.fd*Math.sin(fp)),cz=o.z+Math.cos(fy)*fr;
    v.set(v.x+(cx-v.x)*e,v.y+(cyy-v.y)*e,v.z+(cz-v.z)*e);
    v2.set(v2.x+(o.x-v2.x)*e,v2.y+(o.fy-v2.y)*e,v2.z+(o.z-v2.z)*e);
   }
   cam.position.copy(v);cam.lookAt(v2);
   cam.setViewOffset(W,H,W>760?-W*.14*e:0,W>760?0:H*.16*e,W,H);   // slide the scene clear of the detail card
   R.render(scene,cam);
   requestAnimationFrame(frame);
  }
  function push(cx,cz,r){
   var dx=P.x-cx,dz=P.z-cz,m=r+.45;
   if(dx>m||dx<-m||dz>m||dz<-m)return;
   var d=Math.hypot(dx,dz);if(d<m&&d>1e-4){P.x=cx+dx/d*m;P.z=cz+dz/d*m}
  }
  requestAnimationFrame(frame);
  })();