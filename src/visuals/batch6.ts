import { nth, lookup, R, C, L, P, A, T, GRID, AXES, rnd, type Visual, type Point, type Colour } from "./helpers";

type Labelled = [number, number, Colour];
type Measured = [number, number, Colour, number];

export const batch6: Record<string, Visual> = {};


batch6.linreg = {
  cap: "Fit the straight line y = w x + b that minimises the sum of squared residuals (the pink vertical gaps between each point and the line). Least squares gives the slope and intercept in closed form.",
  draw: function(){
    let out=[], pts: Point[]=[], N=12, i;
    for(i=0;i<N;i++){ const t=(i+0.5)/N; pts.push([t, 0.12+0.72*t+(rnd(i+11)-0.5)*0.34]); }
    let mx=0,my=0; pts.forEach(function(p){mx+=p[0]/N;my+=p[1]/N;});
    let sxy=0,sxx=0; pts.forEach(function(p){sxy+=(p[0]-mx)*(p[1]-my);sxx+=(p[0]-mx)*(p[0]-mx);});
    const w=sxy/sxx, b=my-w*mx;
    const X=function(t: number){return 30+t*260;}, Y=function(v: number){return 130-v*110;};
    out.push(AXES({ x: 24, y: 14, w: 272, h: 116 }));
    pts.forEach(function(p){ const yh=w*p[0]+b; out.push(L({ x1: X(p[0]), y1: Y(p[1]), x2: X(p[0]), y2: Y(yh) },{s:"d",sw:1.5})); });
    out.push(L({ x1: X(0), y1: Y(b), x2: X(1), y2: Y(w+b) },{s:"a",sw:3}));
    pts.forEach(function(p){ out.push(C(X(p[0]),Y(p[1]),4.5,{f:"b",s:"ink",sw:1.2})); });
    out.push(T(40,28,"y = w x + b",{fs:12,b:1,a:"s",f:"a"}), T(40,44,"residuals",{fs:10,a:"s",f:"d"}));
    out.push(T(160,152,"minimise sum of squared residuals",{fs:10}));

    return out;
  }
};

batch6.knn = {
  cap: "To classify the new point (star), find its k nearest labelled neighbours and take a majority vote. Here k = 3 and the circle just reaches the third closest point.",
  draw: function(){
    let out=[], pts: Measured[]=[], i, q: Point=[160,80];
    for(i=0;i<9;i++) pts.push([70+(rnd(i+1)-0.5)*110+ (i%3)*10, 75+(rnd(i+30)-0.5)*100, "a", 0]);
    for(i=0;i<9;i++) pts.push([245+(rnd(i+60)-0.5)*110-(i%3)*10, 80+(rnd(i+90)-0.5)*100, "b", 0]);
    pts.forEach(function(p){ p[3]=Math.hypot(p[0]-q[0],p[1]-q[1]); });
    const s=pts.slice().sort(function(u,v){return u[3]-v[3];}), nn=s.slice(0,3), r=nth(nn, 2)[3]+4;
    const na=nn.filter(function(p){return p[2]==="a";}).length, nb=3-na;
    out.push(C(q[0],q[1],r,{f:"mut",op:0.18,s:"ink",sw:1.5,dash:"4 3"}));
    nn.forEach(function(p){ out.push(L({ x1: q[0], y1: q[1], x2: p[0], y2: p[1] },{s:"ink",sw:1.5})); });
    pts.forEach(function(p){ out.push(C(p[0],p[1],5,{f:p[2],s:nn.includes(p)?"ink":"card",sw:nn.includes(p)?2:1})); });
    out.push(P([[q[0],q[1]-9],[q[0]+3,q[1]-3],[q[0]+9,q[1]-2],[q[0]+4,q[1]+3],[q[0]+6,q[1]+9],[q[0],q[1]+5],[q[0]-6,q[1]+9],[q[0]-4,q[1]+3],[q[0]-9,q[1]-2],[q[0]-3,q[1]-3]],{closed:true,f:"card",s:"ink",sw:2}));
    out.push(T(160,152,"k = 3 vote: "+na+" blue, "+nb+" amber -> "+(na>nb?"blue":"amber"),{fs:11}));

    return out;
  }
};

batch6.bayes = {
  cap: "100 people, 10 have a condition. A test catches 8 of the 10 (80%) but also flags 18 of the 90 healthy (20%). Of the 26 positives only 8 are truly ill, so P(ill | positive) = 8/26, about 31%: the prior matters.",
  draw: function(){
    const out=[], x0=24, y0=14, cw=10, g=2;
    // rows 0 = sick (10), rows 1..9 healthy (90). within each: first cells are test-positive
    out.push(GRID({ x: x0, y: y0, rows: 10, cols: 10, cw, ch: cw },function(r,c){
      const k=r*10+c; // sick = first 10 cells
      if(k<10) return k<8 ? {f:"b"} : {f:"b",op:0.25};
      const h=k-10;

 return h<18 ? {f:"a"} : {f:"mut",op:0.3};
    },{gap:g,rx:2}));
    const bx=200, by=24, bh=110, tot=26, h1=bh*8/tot, h2=bh*18/tot;
    out.push(R({ x: bx, y: by, w: 34, h: h2 },{f:"a",rx:3}), R({ x: bx, y: by+h2, w: 34, h: h1 },{f:"b",rx:3}));
    out.push(T(bx+17,by+h2/2+4,"18",{fs:12,b:1,f:"card"}), T(bx+17,by+h2+h1/2+4,"8",{fs:12,b:1}));
    out.push(T(bx+44,by+h2+h1/2+4,"8/26 = 31%",{fs:11,a:"s",f:"b",b:1}));
    out.push(L({ x1: bx-4, y1: by, x2: bx-4, y2: by+bh },{s:"mut",sw:1.5}));
    out.push(T(bx+17,by-8,"positives",{fs:10}));
    out.push(T(x0,150,"amber = ill, blue = healthy; bright = test positive",{fs:10,a:"s"}));

    return out;
  }
};

batch6.tree = {
  cap: "A decision tree repeatedly splits the data with an axis-aligned threshold. Split 1 (x < 0.5) cuts the plane in two; split 2 (y < 0.5, left side only) isolates a pure region. Each leaf predicts its majority class.",
  draw: function(){
    let out=[], x0=14, y0=14, w=150, h=118, i;
    const X=function(t: number){return x0+t*w;}, Y=function(t: number){return y0+h-t*h;};
    out.push(R({ x: x0, y: y0, w, h },{f:"card",s:"mut",sw:1.5}));
    out.push(R({ x: x0, y: y0, w: 0.5*w, h: 0.5*h },{f:"b",op:0.15}), R({ x: x0, y: y0+0.5*h, w: 0.5*w, h: 0.5*h },{f:"a",op:0.15}), R({ x: X(0.5), y: y0, w: 0.5*w, h },{f:"c",op:0.15}));
    const pts: Labelled[]=[];
    for(i=0;i<5;i++) pts.push([0.04+0.42*rnd(i+3), 0.54+0.4*rnd(i+8), "b"]);
    for(i=0;i<5;i++) pts.push([0.04+0.42*rnd(i+20), 0.06+0.38*rnd(i+25), "a"]);
    for(i=0;i<6;i++) pts.push([0.54+0.4*rnd(i+40), 0.06+0.88*rnd(i+45), "c"]);
    pts.forEach(function(p){ out.push(C(X(p[0]),Y(p[1]),4,{f:p[2],s:"ink",sw:1})); });
    out.push(L({ x1: X(0.5), y1: y0, x2: X(0.5), y2: y0+h },{s:"ink",sw:2.5}), L({ x1: x0, y1: Y(0.5), x2: X(0.5), y2: Y(0.5) },{s:"ink",sw:2.5}));
    out.push(T(X(0.5),y0+h+12,"x",{fs:10,f:"mut"}),T(x0-4,y0+6,"y",{fs:10,f:"mut",a:"e"}));
    // tree
    const rx=240, ry=26;
    out.push(L({ x1: rx, y1: ry, x2: 208, y2: 66 },{s:"ink",sw:1.5}),L({ x1: rx, y1: ry, x2: 272, y2: 66 },{s:"ink",sw:1.5}),L({ x1: 208, y1: 66, x2: 188, y2: 106 },{s:"ink",sw:1.5}),L({ x1: 208, y1: 66, x2: 228, y2: 106 },{s:"ink",sw:1.5}));
    out.push(R({ x: rx-24, y: ry-11, w: 48, h: 22 },{f:"card",s:"ink",sw:2,rx:5}), T(rx,ry+4,"x < .5",{fs:10}));
    out.push(R({ x: 208-24, y: 66-11, w: 48, h: 22 },{f:"card",s:"ink",sw:2,rx:5}), T(208,70,"y < .5",{fs:10}));
    out.push(R({ x: 272-9, y: 66-9, w: 18, h: 18 },{f:"c",rx:3}),R({ x: 188-9, y: 106-9, w: 18, h: 18 },{f:"a",rx:3}),R({ x: 228-9, y: 106-9, w: 18, h: 18 },{f:"b",rx:3}));
    out.push(T(212,42,"yes",{fs:9,f:"mut",a:"e"}),T(268,42,"no",{fs:9,f:"mut",a:"s"}));

    return out;
  }
};

batch6.ensemble = {
  cap: "Many weak trees, each fit on a different random sample, vote on the answer. Here 5 trees vote 3 to 2, so the forest predicts blue. Averaging their independent errors gives a steadier prediction than any single tree; boosting instead trains trees in sequence, each correcting the last.",
  draw: function(){
    let out=[], votes=["a","b","a","a","b"] as const, i, ca=0;
    votes.forEach(function(v,k){ if(v==="a") ca++; });
    for(i=0;i<5;i++){
      const x=18+i*38, y=22, v=votes[i];
      out.push(L({ x1: x+14, y1: y, x2: x+4, y2: y+16 },{s:"mut",sw:1.5}),L({ x1: x+14, y1: y, x2: x+24, y2: y+16 },{s:"mut",sw:1.5}),L({ x1: x+4, y1: y+16, x2: x-2, y2: y+32 },{s:"mut",sw:1.5}),L({ x1: x+4, y1: y+16, x2: x+10, y2: y+32 },{s:"mut",sw:1.5}));
      out.push(C(x+14,y,5,{f:"card",s:"ink",sw:1.5}),C(x+4,y+16,4,{f:"card",s:"ink",sw:1.5}));
      out.push(C(x+24,y+16,4,{f:rnd(i+2)>0.5?"a":"b"}),C(x-2,y+32,4,{f:"a"}),C(x+10,y+32,4,{f:"b"}));
      out.push(A({ x1: x+14, y1: y+42, x2: x+14, y2: y+62 },{s:"mut",sw:1.5,hs:5}));
      out.push(R({ x: x+4, y: y+64, w: 20, h: 20 },{f:v,rx:4,s:"ink",sw:1.5}));
    }
    out.push(L({ x1: 28, y1: 112, x2: 28+4*38+20, y2: 112 },{s:"mut",sw:1.5}));
    const bw=(5-0)*0+160, ax=80;
    out.push(R({ x: ax, y: 120, w: bw*ca/5, h: 14 },{f:"a",rx:3}), R({ x: ax+bw*ca/5, y: 120, w: bw*(5-ca)/5, h: 14 },{f:"b",rx:3}));
    out.push(T(ax+bw*ca/10,131,String(ca),{fs:10,b:1,f:"card"}), T(ax+bw*ca/5+bw*(5-ca)/10,131,String(5-ca),{fs:10,b:1}));
    out.push(T(ax-6,131,"vote",{fs:10,a:"e"}), T(ax+bw+8,131,"-> blue",{fs:11,a:"s",f:"a",b:1}));

    return out;
  }
};

batch6.svm = {
  cap: "A linear SVM picks the separating line with the widest margin (dashed lines). Only the ringed support vectors, the points touching the margin, determine the line; moving any other point changes nothing.",
  draw: function(){
    const out=[], ang=-0.35, nx=-Math.sin(ang), ny=Math.cos(ang), tx=Math.cos(ang), ty=Math.sin(ang);
    let cx=160, cy=72, m=20, i;
    const pt=function(d: number,s: number): Point{ return [cx+nx*d+tx*s, cy+ny*d+ty*s]; };
    const ext=130;
    // margin band
    const c1=pt(m,-ext),c2=pt(m,ext),c3=pt(-m,ext),c4=pt(-m,-ext);
    out.push(P([c1,c2,c3,c4],{closed:true,f:"mut",op:0.15}));
    out.push(L({ x1: pt(0,-ext)[0], y1: pt(0,-ext)[1], x2: pt(0,ext)[0], y2: pt(0,ext)[1] },{s:"ink",sw:3}));
    out.push(L({ x1: c1[0], y1: c1[1], x2: c2[0], y2: c2[1] },{s:"ink",sw:1.5,dash:"5 4"}), L({ x1: c4[0], y1: c4[1], x2: c3[0], y2: c3[1] },{s:"ink",sw:1.5,dash:"5 4"}));
    const A_: Point[]=[[m,-70],[m+30,-30],[m+14,-110],[m+45,40],[m+22,60],[m,30],[m+55,100],[m+60,-70]];
    const B_: Point[]=[[-m,-30],[-m-30,-70],[-m-12,20],[-m-40,60],[-m-20,90],[-m,-95],[-m-55,0]];
    A_.forEach(function(p){ const q=pt(p[0],p[1]); if(q[1]>12&&q[1]<134&&q[0]>10&&q[0]<310){ out.push(C(q[0],q[1],5,{f:"a",s:"ink",sw:1})); if(p[0]===m) out.push(C(q[0],q[1],9,{s:"ink",sw:2})); }});
    B_.forEach(function(p){ const q=pt(p[0],p[1]); if(q[1]>12&&q[1]<134&&q[0]>10&&q[0]<310){ out.push(C(q[0],q[1],5,{f:"b",s:"ink",sw:1})); if(p[0]===-m) out.push(C(q[0],q[1],9,{s:"ink",sw:2})); }});
    // margin width arrow
    const s0=pt(m,0), s1=pt(-m,0);
    out.push(A({ x1: pt(-m,-5)[0], y1: pt(-m,-5)[1], x2: pt(m,-5)[0], y2: pt(m,-5)[1] },{s:"d",sw:2,hs:6}), A({ x1: pt(m,-5)[0], y1: pt(m,-5)[1], x2: pt(-m,-5)[0], y2: pt(-m,-5)[1] },{s:"d",sw:2,hs:6}));
    out.push(T(160,152,"ringed = support vectors; pink arrow = margin width",{fs:10}));

    return out;
  }
};

batch6.kmeans = {
  cap: "k-means alternates two steps: assign every point to its nearest centroid, then move each centroid (X) to the mean of its points. Left: points coloured by the nearest of 3 initial centroids. Right: centroids moved to the cluster means, with the move shown by arrows.",
  draw: function(){
    let out=[], i, k, cen0=[[40,50],[78,112],[120,66]], cl=["a","b","c"] as const;
    const cts=[[44,40],[48,98],[108,68]];
    const pts: Point[]=[];
    cts.forEach(function(c,ki){ for(i=0;i<7;i++) pts.push([nth(c, 0)+(rnd(ki*20+i+1)-0.5)*54, nth(c, 1)+(rnd(ki*20+i+9)-0.5)*54]); });
    const panels=[[0,0],[166,0]];
    function draw(off: number,cen: readonly number[][],assign: readonly number[]){
      const o=[]; o.push(R({ x: off+4, y: 14, w: 146, h: 120 },{f:"card",s:"mut",sw:1.5,rx:6}));
      pts.forEach(function(p,j){ o.push(C(off+p[0]+4,p[1]+14*0+0,4.5,{f:cl[nth(assign, j)],s:"ink",sw:1})); });

      return o.join("");
    }
    function nearest(cen: readonly number[][]){ return pts.map(function(p){ let best=0,bd=1e9; cen.forEach(function(c,ci){ const d=Math.hypot(p[0]-nth(c, 0),p[1]-nth(c, 1)); if(d<bd){bd=d;best=ci;} });

 return best; }); }
    const as0=nearest(cen0);
    const cen1=cen0.map(function(c,ci){ let sx=0,sy=0,n=0; pts.forEach(function(p,j){ if(as0[j]===ci){sx+=p[0];sy+=p[1];n++;} });

 return n?[sx/n,sy/n]:c; });
    function X(x: number,y: number,c: Colour){ return L({ x1: x-6, y1: y-6, x2: x+6, y2: y+6 },{s:c,sw:3.5})+L({ x1: x-6, y1: y+6, x2: x+6, y2: y-6 },{s:c,sw:3.5}); }
    // panel 1 (assign), panel 2 (update)
    out.push(R({ x: 6, y: 16, w: 150, h: 118 },{f:"card",s:"mut",sw:1.5,rx:6}), R({ x: 164, y: 16, w: 150, h: 118 },{f:"card",s:"mut",sw:1.5,rx:6}));
    pts.forEach(function(p,j){
      out.push(C(6+p[0],16+p[1],4.5,{f:cl[nth(as0, j)],s:"ink",sw:1}));
      out.push(C(164+p[0],16+p[1],4.5,{f:cl[nth(as0, j)],s:"ink",sw:1}));
    });
    cen0.forEach(function(c,ci){ out.push(C(6+nth(c, 0),16+nth(c, 1),8,{f:"card",s:cl[ci],sw:2.5}), X(6+nth(c, 0),16+nth(c, 1),"ink")); });
    cen1.forEach(function(c,ci){
      out.push(A({ x1: 164+nth(nth(cen0, ci), 0), y1: 16+nth(nth(cen0, ci), 1), x2: 164+nth(c, 0), y2: 16+nth(c, 1) },{s:"mut",sw:1.5,hs:5,dash:"3 2"}));
      out.push(C(164+nth(c, 0),16+nth(c, 1),8,{f:cl[ci],s:"ink",sw:2}), X(164+nth(c, 0),16+nth(c, 1),"ink"));
    });
    out.push(A({ x1: 150, y1: 75, x2: 168, y2: 75 },{s:"ink",sw:2,hs:6}));
    out.push(T(81,148,"1. assign to nearest",{fs:10}), T(239,148,"2. move to the mean",{fs:10}));

    return out;
  }
};
