import { R, C, E, L, P, D, A, T, BARS, CURVE, AXES, TOKS, NET, type Visual, type Colour, type Markup, type Point } from "./helpers";

export const batch2: Record<string, Visual> = {};


function cross(x: number,y: number,r: number){ const k=r*0.6;

 return C(x,y,r,{f:"card",s:"ink",sw:1.5})+L(x-k,y-k,x+k,y+k,{s:"ink",sw:1.5})+L(x-k,y+k,x+k,y-k,{s:"ink",sw:1.5}); }
function plus(x: number,y: number,r: number){ const k=r*0.65;

 return C(x,y,r,{f:"card",s:"ink",sw:1.5})+L(x-k,y,x+k,y,{s:"ink",sw:1.5})+L(x,y-k,x,y+k,{s:"ink",sw:1.5}); }

batch2.mlp = {
  cap: "Layers of neurons: each layer multiplies by a weight matrix (W1, W2), and the amber hidden layer applies a nonlinearity f. Without f the two matrices would collapse into one.",
  draw: function(){
    const n=NET(40,28,240,84,[3,4,2],{f:["a","b","c"] as const,r:6});

    return [n.svg,
      T(40,128,"x",{fs:12,b:1}),T(160,128,"h = f(W1 x)",{fs:11}),T(280,128,"y = W2 h",{fs:11}),
      T(100,22,"W1",{fs:11,f:"mut",b:1}),T(220,22,"W2",{fs:11,f:"mut",b:1})];
  }
};

batch2.act = {
  cap: "Left: ReLU (amber) is a hard kink; GELU (blue) is a smooth version that dips slightly below zero. Right: SwiGLU multiplies a smooth Swish-gated branch by a plain linear branch.",
  draw: function(){
    const out=[], x0=20,y0=22,w=150,h=100;
    const gelu=function(x: number){ return 0.5*x*(1+Math.tanh(0.79788*(x+0.044715*x*x*x))); };
    function ny(v: number){ return (v+0.5)/3.5; }
    out.push(AXES(x0,y0,w,h));
    out.push(L(x0,y0+h-ny(0)*h,x0+w,y0+h-ny(0)*h,{s:"mut",sw:1,dash:"3 3"}));
    out.push(CURVE(x0,y0,w,h,function(t){ const x=-3+6*t;

 return ny(Math.max(0,x)); },{s:"b",sw:2.5}));
    out.push(CURVE(x0,y0,w,h,function(t){ return ny(gelu(-3+6*t)); },{s:"a",sw:2.5}));
    out.push(T(x0+50,y0+12,"GELU",{fs:11,f:"a",b:1,a:"e"}),T(x0+50,y0+26,"ReLU",{fs:11,f:"b",b:1,a:"e"}));
    // SwiGLU
    out.push(R(206,28,30,20,{f:"a",op:0.8,rx:4}),R(206,78,30,20,{f:"mut",rx:4}));
    out.push(T(221,42,"W1",{fs:10}),T(221,92,"W3",{fs:10}));
    out.push(R(246,28,24,20,{f:"card",s:"a",sw:2,rx:4}),T(258,42,"σ",{fs:11,f:"a",b:1}));
    out.push(A(236,38,246,38,{sw:1.5,hs:5}),A(270,38,284,58,{sw:1.5,hs:5}),A(236,88,284,68,{sw:1.5,hs:5}));
    out.push(cross(290,63,8),A(290,71,290,100,{sw:2,hs:6}));
    out.push(L(188,38,188,88,{s:"mut",sw:1.5}),A(188,38,206,38,{sw:1.5,hs:5}),A(188,88,206,88,{sw:1.5,hs:5}));
    out.push(T(250,18,"SwiGLU",{fs:11,b:1}),T(290,115,"out",{fs:10}));
    out.push(T(20,142,"x from -3 to 3",{fs:9,f:"mut",a:"s"}));

    return out;
  }
};

batch2.universal = {
  cap: "A target curve (dashed) approximated by a sum of simple steps, one per hidden unit. Few units give a coarse fit; many units hug the curve as tightly as you like.",
  draw: function(){
    const out: Markup[]=[], f=function(t: number){ return 0.5+0.38*Math.sin(t*6.2)*(1-0.3*t); };
    ([[12,4,"4 hidden units"],[168,14,"14 hidden units"]] as const).forEach(function(p){
      const x0=p[0], N=p[1], w=140, y0=26, h=90;
      out.push(AXES(x0,y0,w,h));
      const bw=w/N;
      for(let i=0;i<N;i++){ const v=f((i+0.5)/N); out.push(R(x0+i*bw+0.5,y0+h-v*h,bw-1,v*h,{f:"a",op:0.45,rx:0})); }
      out.push(CURVE(x0,y0,w,h,f,{s:"ink",sw:2,dash:"4 3"}));
      out.push(T(x0+w/2,134,p[2],{fs:11}));
    });

    return out;
  }
};

batch2.backprop = {
  cap: "Tiny network x=2, h=1.5x, y=2h, loss L=(y-5)^2. Blue: forward values. Pink: gradients flowing backward, each one the previous gradient times a local derivative (e.g. dL/dh = 2 x 2 = 4).",
  draw: function(){
    const out=[], xs=[34,114,194,274], vals=["2","3","6","1"], names=["x","h","y","L"], g=["6","4","2","1"];
    for(let i=0;i<3;i++){
      out.push(A(xs[i]!+17,50,xs[i+1]!-17,50,{s:"a",sw:2.5,hs:7}));
      out.push(A(xs[i+1]!-17,96,xs[i]!+17,96,{s:"d",sw:2.5,hs:7}));
    }
    xs.forEach(function(x,i){
      out.push(C(x,50,15,{f:"card",s:"a",sw:2.5}),T(x,54,vals[i]!,{fs:12,b:1}),T(x,26,names[i]!,{fs:11,f:"mut"}));
      out.push(C(x,96,13,{f:"card",s:"d",sw:2.5}),T(x,100,g[i]!,{fs:11,f:"d",b:1}));
    });
    out.push(R(64,36,18,14,{f:"b",rx:3,op:0}),T(74,38,"w1=1.5",{fs:10,f:"b",b:1}),T(154,38,"w2=2",{fs:10,f:"b",b:1}),T(234,38,"t=5",{fs:10,f:"mut"}));
    out.push(T(74,122,"dL/dw1 = 4 x 2 = 8",{fs:10,f:"d"}),T(190,122,"dL/dw2 = 2 x 3 = 6",{fs:10,f:"d"}));
    out.push(T(160,138,"one backward sweep gives every gradient",{fs:10,f:"mut"}));

    return out;
  }
};

batch2.autodiff = {
  cap: "f = a*b + sin(a) recorded as a graph while running forward (blue, a=2, b=3). Replaying it in reverse (pink) yields df/da = b + cos(a) = 2.58 and df/db = a = 2, with no hand-written derivative.",
  draw: function(){
    const out=[], N: Record<string,Point>={a:[30,48],b:[30,100],m:[110,100],s:[110,38],p:[196,68],f:[280,68]};
    function e(u: string,v: string,r1: number,r2: number){ const p=N[u]!,q=N[v]!,dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,nx=-uy*4,ny=ux*4;
      out.push(A(p[0]+ux*r1+nx,p[1]+uy*r1+ny,q[0]-ux*r2+nx,q[1]-uy*r2+ny,{s:"a",sw:1.8,hs:6}));
      out.push(A(q[0]-ux*r2-nx,q[1]-uy*r2-ny,p[0]+ux*r1-nx,p[1]+uy*r1-ny,{s:"d",sw:1.8,hs:6})); }
    e("a","m",15,15);e("b","m",15,15);e("a","s",15,15);e("m","p",15,15);e("s","p",15,15);e("p","f",15,15);
    const lab: Record<string,string[]>={a:["2","a"],b:["3","b"],m:["6","*"],s:["0.91","sin"],p:["6.91","+"],f:["6.91","f"]};
    Object.keys(N).forEach(function(k){ const c=N[k]!; out.push(C(c[0],c[1],15,{f:"card",s:"ink",sw:2}),T(c[0],c[1]+4,lab[k]![0]!,{fs:10,b:1}),T(c[0]-17,c[1]-18,lab[k]![1]!,{fs:10,f:"mut",a:"s"})); });
    out.push(T(160,128,"da = b + cos(a) = 2.58,  db = a = 2",{fs:10,f:"d"}));
    out.push(T(160,141,"blue: recorded forward   pink: replayed backward",{fs:9,f:"mut"}));

    return out;
  }
};

batch2.init = {
  cap: "Typical activation size layer by layer (bars). Weights too large blow up, too small die out, and variance-matched scaling (std ~ sqrt(2/fan_in)) keeps every layer at the same size.",
  draw: function(){
    const out=[], rows=[["too large",44,function(i: number){return 5*Math.pow(1.7,i);},"d"],["scaled (He)",74,function(i: number){return 16;},"c"],["too small",104,function(i: number){return 22*Math.pow(0.55,i);},"b"]] as const;
    rows.forEach(function(r){
      const base=r[1]+12;
      out.push(T(12,base-8,r[0],{fs:10,a:"s",f:"mut"}));
      for(let i=0;i<7;i++){ const h=Math.min(34,Math.max(2,r[2](i))); out.push(R(100+i*30,base-h,22,h,{f:r[3],rx:2})); }
      out.push(L(96,base,314,base,{s:"mut",sw:1}));
    });
    out.push(T(205,136,"layer 1  ->  layer 7",{fs:10,f:"mut"}));
    out.push(L(100,32,300,32,{s:"mut",sw:1,op:0}));

    return out;
  }
};

batch2.norm = {
  cap: "One token's 5 activations: wildly different scales on the left; dividing by their RMS (8.1) gives values around +-1 on the right. Pre-norm places this before each sublayer.",
  draw: function(){
    const out=[], v=[8,-4,12,2,-10], rms=Math.sqrt(v.reduce(function(s,a){return s+a*a;},0)/5);
    const zl=62, zr=62;
    function bars(x0: number,sc: number,vals: readonly number[],f: Colour){ vals.forEach(function(a: number,i: number){ const h=a*sc; out.push(R(x0+i*20,h>=0?zl-h:zl,14,Math.abs(h),{f:f,rx:2})); }); out.push(L(x0-4,zl,x0+98,zl,{s:"mut",sw:1.5})); }
    bars(20,1.8,v,"b");
    bars(196,13,v.map(function(a){return a/rms;}),"a");
    out.push(L(190,zl-18,310,zl-18,{s:"mut",sw:1,dash:"3 3"}),L(190,zl+18,310,zl+18,{s:"mut",sw:1,dash:"3 3"}));
    out.push(A(132,zl,184,zl,{sw:2.5,hs:8}));
    out.push(T(158,zl-8,"÷ RMS",{fs:11,b:1}));
    out.push(T(70,22,"before",{fs:11,f:"b",b:1}),T(246,22,"after",{fs:11,f:"a",b:1}));
    out.push(TOKS(34,108,["x","norm","sublayer"],{w:64,h:22,gap:18,f:["card","a","card"] as const,fs:10}));
    out.push(A(98,119,116,119,{sw:1.5,hs:5}),A(180,119,198,119,{sw:1.5,hs:5}));

    return out;
  }
};

batch2.residual = {
  cap: "The violet residual stream runs straight through the network. Each block reads from it and adds its result back (y = x + f(x)), so gradients (pink) have an unbroken highway backward.",
  draw: function(){
    const out=[], y=84;
    out.push(L(16,y,296,y,{s:"e",sw:6}),A(290,y,308,y,{s:"e",sw:3,hs:9}));
    ([[70,"f1"],[190,"f2"]] as const).forEach(function(b){
      const x=b[0];
      out.push(A(x,y-4,x,52,{sw:2,hs:6}),R(x-4,26,50,26,{f:"card",s:"ink",sw:2,rx:6}),T(x+21,44,b[1],{fs:12,b:1}));
      out.push(L(x+46,39,x+66,39,{s:"ink",sw:2}),A(x+66,39,x+66,y-10,{sw:2,hs:6}),plus(x+66,y,9));
    });
    out.push(T(16,y-12,"x",{fs:12,b:1,a:"s"}));
    out.push(A(300,112,24,112,{s:"d",sw:2.5,hs:8}));
    out.push(T(160,130,"gradient flows straight back",{fs:11,f:"d"}));

    return out;
  }
};

batch2.dropout = {
  cap: "Training (left): each hidden unit is randomly switched off, so none can rely on a particular partner. Inference (right): all units are used and nothing is dropped.",
  draw: function(){
    const out=[];
    function panel(x0: number,drop: readonly number[]){
      const ins: Point[]=[[x0+8,50],[x0+8,90]], hid: Point[]=[], o: Point=[x0+136,70];
      for(let i=0;i<5;i++) hid.push([x0+72,30+i*20]);
      hid.forEach(function(h,i){ if(drop.includes(i)) return;
        ins.forEach(function(p){ out.push(L(p[0],p[1],h[0],h[1],{s:"mut",sw:1.2})); });
        out.push(L(h[0],h[1],o[0],o[1],{s:"mut",sw:1.2})); });
      ins.forEach(function(p){ out.push(C(p[0],p[1],6,{f:"card",s:"ink",sw:1.8})); });
      hid.forEach(function(h,i){ if(drop.includes(i)){ out.push(C(h[0],h[1],7,{f:"none",s:"mut",sw:1.5,dash:"3 2"}),L(h[0]-4,h[1]-4,h[0]+4,h[1]+4,{s:"d",sw:2}),L(h[0]-4,h[1]+4,h[0]+4,h[1]-4,{s:"d",sw:2})); } else out.push(C(h[0],h[1],7,{f:"a",s:"ink",sw:1.8})); });
      out.push(C(o[0],o[1],6,{f:"c",s:"ink",sw:1.8}));
    }
    panel(8,[1,3]); panel(166,[]);
    out.push(T(80,128,"training: random mask",{fs:11}),T(240,128,"inference: all units",{fs:11}));
    out.push(L(160,22,160,118,{s:"mut",sw:1,dash:"3 3"}));

    return out;
  }
};

batch2.rnn = {
  cap: "The same cell (same weights) is applied at every token, passing a hidden state h along. Each step must wait for the previous one, and the first token's influence fades by the end. Pink: gradients travel back through time.",
  draw: function(){
    const out=[], xs=[50,128,206,284], toks=["the","cat","sat","on"], y=76;
    out.push(D("M284,58 Q167,6 50,58",{s:"d",sw:2.2,dash:"5 3"}),A(54,56,48,60,{s:"d",sw:2,hs:7}));
    xs.forEach(function(x,i){
      out.push(C(x,y,16,{f:"e",op:0.25+0.2*i,s:"e",sw:2.5}),T(x,y+4,"h"+(i+1),{fs:11,b:1}));
      out.push(A(x,108,x,y+17,{sw:2,hs:6}),R(x-20,108,40,20,{f:"card",s:"ink",sw:1.8,rx:4}),T(x,122,toks[i]!,{fs:10}));
      if(i<3) out.push(A(x+17,y,xs[i+1]!-17,y,{s:"e",sw:3,hs:8}));
    });
    out.push(T(167,12,"backprop through time",{fs:10,f:"d"}));
    out.push(T(167,143,"same weights each step",{fs:9,f:"mut"}));

    return out;
  }
};

batch2.vanish = {
  cap: "Gradient size as it is multiplied backward through 6 steps. If each step scales by 0.5 it shrinks to 3% (left); by 1.5 it grows 7.6x (right). Early steps get no signal, or a destructive one.",
  draw: function(){
    const out=[];
    const l=[1,0.5,0.25,0.125,0.0625,0.03125], r=[1,1.5,2.25,3.375,5.06,7.59];
    out.push(BARS(14,28,134,96,l.map(function(v){return v*7.59;}),{max:7.59,f:"b",gap:6}));
    out.push(BARS(176,28,134,96,r,{max:7.59,f:"d",gap:6}));
    out.push(T(80,20,"x0.5 per step: vanishes",{fs:11,f:"b",b:1}),T(243,20,"x1.5 per step: explodes",{fs:11,f:"d",b:1}));
    out.push(T(14,138,"last step",{fs:9,f:"mut",a:"s"}),T(148,138,"first",{fs:9,f:"mut",a:"e"}));
    out.push(A(24,134,138,134,{s:"mut",sw:1.2,hs:5,op:0}));

    return out;
  }
};

batch2.lstm = {
  cap: "The thick cell-state line is a conveyor: the forget gate f (pink) scales the old memory, and the input gate i (green) scales new candidate content g (violet) added to it. Output gate o (amber) decides what to expose as h.",
  draw: function(){
    const out=[];
    out.push(A(12,45,306,45,{s:"ink",sw:3.5,hs:9}),T(40,36,"cell state c",{fs:10,f:"mut"}));
    out.push(cross(90,45,8),plus(167,45,8));
    out.push(L(20,128,284,128,{s:"mut",sw:2}));
    ([[90,"f","d"],[144,"i","c"],[190,"g","e"],[250,"o","b"]] as const).forEach(function(g){
      const x=g[0]; out.push(L(x,115,x,128,{s:"mut",sw:1.5}),R(x-14,94,28,21,{f:g[2],op:0.85,rx:4}),T(x,109,g[1],{fs:12,b:1}));
    });
    out.push(A(90,94,90,54,{sw:2,hs:6}),A(144,94,163,78,{sw:2,hs:6}),A(190,94,171,78,{sw:2,hs:6}));
    out.push(cross(167,70,8),A(167,62,167,54,{sw:2,hs:6}));
    out.push(L(228,45,228,70,{s:"ink",sw:2}),A(228,70,242,70,{sw:2,hs:6}),cross(250,70,8),A(250,94,250,78,{sw:2,hs:6}),A(258,70,306,70,{sw:2.5,hs:7}));
    out.push(T(296,64,"h",{fs:12,b:1}),T(160,142,"inputs: h(t-1), x(t)",{fs:10,f:"mut"}));

    return out;
  }
};

batch2.seq2seq = {
  cap: "The encoder reads the whole source sentence into ONE small vector (violet); the decoder must generate every target word from it alone. Long sentences overflow this bottleneck.",
  draw: function(){
    const out=[], ex=[26,64,102], dx=[218,256,294];
    ex.forEach(function(x,i){ out.push(C(x,60,13,{f:"a",op:0.75,s:"ink",sw:2}),R(x-17,100,34,20,{f:"card",s:"ink",sw:1.5,rx:4}),T(x,114,["I","love","cats"][i]!,{fs:10}),A(x,100,x,74,{sw:1.8,hs:5}));
      if(i<2) out.push(A(x+14,60,ex[i+1]!-14,60,{sw:2,hs:6})); });
    dx.forEach(function(x,i){ out.push(C(x,60,13,{f:"c",op:0.75,s:"ink",sw:2}),R(x-17,100,34,20,{f:"card",s:"ink",sw:1.5,rx:4}),T(x,114,["Amo","i","gatti"][i]!,{fs:10}),A(x,74,x,100,{sw:1.8,hs:5}));
      if(i<2) out.push(A(x+14,60,dx[i+1]!-14,60,{sw:2,hs:6})); });
    out.push(A(116,60,142,60,{sw:2.5,hs:7}),R(146,44,10,32,{f:"e",rx:3}),R(160,44,10,32,{f:"e",rx:3}),R(174,44,10,32,{f:"e",rx:3}),A(188,60,203,60,{sw:2.5,hs:7}));
    out.push(T(165,34,"one fixed-size vector",{fs:10,f:"e",b:1}),T(64,142,"encoder",{fs:10,f:"mut"}),T(256,142,"decoder",{fs:10,f:"mut"}));

    return out;
  }
};

batch2.bahdanau = {
  cap: "Instead of one summary, the decoder scores every encoder state; the soft weights (line thickness: 0.1, 0.6, 0.2, 0.1) blend them into a fresh context vector for each output word.",
  draw: function(){
    const out=[], xs=[50,115,180,245], w=[0.1,0.6,0.2,0.1], tk=["the","black","cat","sat"], cx=148, cy=52;
    xs.forEach(function(x,i){
      out.push(L(x,98,cx,cy+8,{s:"b",sw:1+w[i]!*14,op:0.55+0.4*w[i]!}));
      out.push(C(x,106,13,{f:"a",op:0.75,s:"ink",sw:2}),R(x-24,122,48,18,{f:"card",s:"ink",sw:1.5,rx:4}),T(x,135,tk[i]!,{fs:10}),A(x,120,x,120,{hs:1,op:0}));
      out.push(T(x-12,86,w[i]!.toFixed(1),{fs:10,f:"b",b:1}));
      if(i<3) out.push(L(x+13,106,xs[i+1]!-13,106,{s:"mut",sw:1.5}));
    });
    out.push(C(cx,cy,10,{f:"b",s:"ink",sw:2}),T(cx-16,cy-14,"context",{fs:10,f:"b",b:1,a:"e"}));
    out.push(A(cx+11,cy,222,cy,{sw:2.5,hs:7}),C(238,cy,14,{f:"c",s:"ink",sw:2}),T(238,cy+4,"s",{fs:11,b:1}),A(238,cy-15,238,18,{sw:2,hs:6}));
    out.push(T(278,cy+4,"decoder",{fs:10,f:"mut"}));

    return out;
  }
};

batch2.momentum = {
  cap: "Loss contours of a narrow valley. Plain gradient steps (pink) bounce across the steep walls and crawl along it; momentum (blue) averages the bounces away and builds speed along the valley floor.",
  draw: function(){
    const out=[];
    [[84,52],[58,36],[32,19]].forEach(function(r,i){ out.push(E(224,84,r[0]!,r[1]!,{s:"mut",sw:1.5,op:0.6+0.15*i})); });
    const z: Point[]=[[40,40],[66,126],[90,58],[110,110],[130,68],[148,100],[165,74],[182,94],[196,80]];
    out.push(P(z,{s:"d",sw:2.5}));
    z.forEach(function(p){ out.push(C(p[0],p[1],3,{f:"d"})); });
    out.push(D("M40,40 C76,96 100,86 150,84 S220,84 252,84",{s:"a",sw:3}),A(244,84,262,84,{s:"a",sw:3,hs:8}));
    out.push(C(40,40,5,{f:"card",s:"ink",sw:2}));
    out.push(T(100,142,"plain SGD",{fs:11,f:"d",b:1}),T(220,142,"momentum / RMSProp",{fs:11,f:"a",b:1}));

    return out;
  }
};

batch2.adam = {
  cap: "For every weight AdamW stores the weight w, gradient g, momentum m and squared-gradient average v: four copies, so optimizer state dwarfs the model. The step is m / sqrt(v), plus weight decay applied separately.",
  draw: function(){
    const out=[], items=[["w","a","weight"],["g","d","grad"],["m","b","momentum"],["v","e","sq. avg"]] as const;
    items.forEach(function(it,i){ const x=22+i*72; out.push(R(x,24,58,44,{f:it[1],op:0.8,rx:6}),T(x+29,52,it[0],{fs:20,b:1}),T(x+29,82,it[2],{fs:10,f:"mut"})); });
    out.push(L(22,92,306,92,{s:"mut",sw:1.5}));
    out.push(R(30,102,40,26,{f:"b",op:0.8,rx:5}),T(50,120,"m",{fs:13,b:1}),T(84,120,"÷",{fs:16}),R(98,102,50,26,{f:"e",op:0.8,rx:5}),T(123,120,"√v",{fs:13,b:1}),A(152,115,176,115,{sw:2.5,hs:7}),T(200,120,"step",{fs:12,b:1}));
    out.push(A(240,115,266,115,{s:"d",sw:2,hs:6}),T(286,112,"- λw",{fs:11,f:"d",b:1}),T(286,126,"decay",{fs:9,f:"mut"}));
    out.push(T(164,142,"4 values per weight: 7B params -> ~112 GB in fp32",{fs:10,f:"mut"}));

    return out;
  }
};

batch2.lrsched = {
  cap: "Learning rate vs step: a short linear warmup to the peak, then cosine decay down to 10% of it. Dashed: a plain linear decay alternative.",
  draw: function(){
    const out=[], x0=28,y0=20,w=268,h=104, wu=0.1;
    out.push(R(x0,y0,w*wu,h,{f:"b",op:0.18,rx:0}));
    out.push(AXES(x0,y0,w,h));
    out.push(CURVE(x0,y0,w,h,function(t){ return t<wu?t/wu:1-(1-0.1)*0+0*0 - 0; },{s:"none",sw:0}));
    out.push(CURVE(x0,y0,w,h,function(t){ if(t<wu) return t/wu; const u=(t-wu)/(1-wu);

 return 0.1+0.9*0.5*(1+Math.cos(Math.PI*u)); },{s:"a",sw:3}));
    out.push(L(x0+w*wu,y0+h*0.0,x0+w,y0+h*0.9,{s:"mut",sw:1.5,dash:"4 3"}));
    out.push(C(x0+w*wu,y0,4.5,{f:"b",s:"ink",sw:1.5}));
    out.push(T(x0+w*wu+8,y0-3,"peak lr",{fs:10,a:"s",f:"b",b:1}),T(x0+34,y0+h-6,"warmup",{fs:10,f:"b",a:"s"}),T(x0+170,y0+30,"cosine decay",{fs:11,f:"a",b:1}));
    out.push(T(x0+w/2,142,"training step",{fs:10,f:"mut"}));

    return out;
  }
};

batch2.gclip = {
  cap: "Left: gradient norm per step with one rare spike (pink). Clipping caps it at the threshold (green line). Right: a too-long gradient vector is rescaled to the threshold radius, keeping its direction.",
  draw: function(){
    const out=[], x0=16,y0=26,w=150,h=96, mx=8;
    out.push(AXES(x0,y0,w,h));
    const vals=[1,0.8,1.1,0.9,8,1,0.9,1.2,0.8,1,1.1,0.9];
    const thr=1.5, bw=w/vals.length;
    vals.forEach(function(v,i){ const hh=h*Math.min(v,mx)/mx; out.push(R(x0+4+i*bw,y0+h-hh,bw-4,hh,{f:v>thr?"d":"a",op:v>thr?0.35:0.9,rx:1.5})); });
    out.push(R(x0+4+4*bw,y0+h-h*thr/mx,bw-4,h*thr/mx,{f:"d",rx:1.5}));
    out.push(L(x0,y0+h-h*thr/mx,x0+w,y0+h-h*thr/mx,{s:"c",sw:2,dash:"4 3"}));
    out.push(T(x0+w-2,y0+h-h*thr/mx-4,"max norm",{fs:10,f:"c",a:"e",b:1}),T(x0+4+4.5*bw,y0-4,"spike",{fs:10,f:"d",b:1}));
    const cx=246,cy=76,r=36, ang=-0.6, ux=Math.cos(ang), uy=Math.sin(ang);
    out.push(C(cx,cy,r,{s:"c",sw:2,dash:"4 3"}));
    out.push(A(cx,cy,cx+ux*80,cy+uy*80,{s:"d",sw:2,hs:8,op:0.5}),A(cx,cy,cx+ux*r,cy+uy*r,{s:"a",sw:3.5,hs:9}));
    out.push(T(cx,128,"rescale to radius",{fs:10,f:"mut"}),T(x0+w/2,138,"steps",{fs:10,f:"mut"}));

    return out;
  }
};

