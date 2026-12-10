import { nth, R, C, L, D, A, T, G, GRID, CURVE, AXES, TOKS, rnd, type Visual, type Colour } from "./helpers";

export const batch3: Record<string, Visual> = {};


batch3.dotattn = {
  cap: "One query (pink) is dotted with each key (blue); scaled scores become softmax weights (green) that blend the values (amber). Here the first key wins with 67%.",
  draw: function(){
    const sc=[2.0,1.0,0.0], ex=sc.map(Math.exp), s=nth(ex, 0)+nth(ex, 1)+nth(ex, 2), w=ex.map(function(v){return v/s;}), o=[];
    o.push(R({ x: 12, y: 52, w: 26, h: 36 },{f:"d",rx:4}), T(25,46,"q",{fs:12,b:1}));
    o.push(T(80,24,"q·k/√d",{fs:10}), T(150,24,"softmax",{fs:10}), T(238,24,"values",{fs:10}));
    sc.forEach(function(v,i){
      const y=32+i*34;
      o.push(A({ x1: 38, y1: 70, x2: 60, y2: y+12 },{s:"mut",sw:1.5,hs:5}));
      o.push(R({ x: 60, y, w: 22, h: 24 },{f:"a",rx:3}), T(71,y+16,"k"+String(i+1),{fs:9,f:"bg"}));
      o.push(R({ x: 92, y: y+4, w: Math.max(3,v*18+3), h: 16 },{f:"mut",rx:3}), T(96+v*18+4,y+16,v.toFixed(1),{a:"s",fs:9}));
      o.push(R({ x: 150, y: y+4, w: nth(w, i)*90, h: 16 },{f:"c",rx:3}), T(154+nth(w, i)*90,y+16,String(Math.round(nth(w, i)*100))+"%",{a:"s",fs:9}));
      o.push(R({ x: 236, y, w: 22, h: 24 },{f:"b",rx:3,op:0.35+0.65*nth(w, i)}), T(247,y+16,"v"+String(i+1),{fs:9}));
      o.push(A({ x1: 260, y1: y+12, x2: 282, y2: 70 },{s:"mut",sw:1.5,hs:5,op:0.4+0.6*nth(w, i)}));
    });
    o.push(R({ x: 282, y: 52, w: 26, h: 36 },{f:"b",rx:4}), T(295,46,"out",{fs:10,b:1}));
    o.push(T(160,150,"weights sum to 1; out = Σ weight·value",{fs:10}));

    return o;
  }
};

batch3.selfattn = {
  cap: "Every token attends to every other token in the same sequence at once. The highlighted token (pink) reads all four others with no step-by-step recurrence.",
  draw: function(){
    const o=[], xs=[40,100,160,220,280], y=110; let i, j;
    for(i=0;i<5;i++) for(j=i+1;j<5;j++){
      const hi=(i===2||j===2), mx=(nth(xs, i)+nth(xs, j))/2, h=14+(nth(xs, j)-nth(xs, i))*0.3;
      o.push(D("M"+String(nth(xs, i))+","+String(y-12)+" Q"+String(mx)+","+String(y-12-h*1.6)+" "+String(nth(xs, j))+","+String(y-12),{s:hi?"d":"mut",sw:hi?2.5:1.5,op:hi?1:0.55}));
    }
    xs.forEach(function(x,k){ o.push(R({ x: x-18, y: y-12, w: 36, h: 24 },{f:k===2?"d":"card",s:"ink",sw:1.5,rx:5})); o.push(T(x,y+4,"t"+String(k+1),{fs:11})); });
    o.push(T(160,28,"all pairs, one parallel step",{fs:11,b:1}));
    o.push(T(160,152,"Q, K, V all come from the same sequence",{fs:10}));

    return o;
  }
};

batch3.causal = {
  cap: "Attention score matrix: row = the token asking, column = the token it looks at. Green cells are allowed; the grey upper triangle (the future) is masked out.",
  draw: function(){
    const o=[], n=5, w=20, x0=100, y0=30, lab=["The","cat","sat","on","mat"];
    o.push(GRID({ x: x0, y: y0, rows: n, cols: n, cw: w, ch: w },function(r,c){ return c<=r?{f:"c",op:0.9}:{f:"mut",op:0.3}; },{gap:2,rx:3}));
    for(let r=0;r<n;r++) for(let c=r+1;c<n;c++) o.push(L({ x1: x0+c*22+6, y1: y0+r*22+6, x2: x0+c*22+14, y2: y0+r*22+14 },{s:"mut",sw:1.5}), L({ x1: x0+c*22+14, y1: y0+r*22+6, x2: x0+c*22+6, y2: y0+r*22+14 },{s:"mut",sw:1.5}));
    lab.forEach(function(t,i){ o.push(T(x0-6,y0+i*22+14,t,{a:"e",fs:10}), T(x0+i*22+10,y0-5,t,{fs:9})); });
    o.push(T(x0+55,148,"token t sees only tokens ≤ t",{fs:10}));
    o.push(R({ x: 220, y: 60, w: 12, h: 12 },{f:"c",rx:2}), T(238,70,"visible",{a:"s",fs:10}), R({ x: 220, y: 82, w: 12, h: 12 },{f:"mut",op:0.3,rx:2}), T(238,92,"masked",{a:"s",fs:10}));

    return o;
  }
};

batch3.mha = {
  cap: "The input feeds several heads in parallel, each with its own learned projections and so its own attention pattern (three different patterns here). Outputs are concatenated and mixed.",
  draw: function(){
    const o=[], cols=["a","b","c"] as const, pats=[function(r: number,c: number){return r===c;},function(r: number,c: number){return c===0||c===r-1;},function(r: number,c: number){return c>=r;}];
    o.push(R({ x: 10, y: 48, w: 26, h: 48 },{f:"card",s:"ink",rx:4}), T(23,76,"x",{fs:12,b:1}));
    cols.forEach(function(f,h){
      const y=14+h*40;
      o.push(A({ x1: 36, y1: 72, x2: 86, y2: y+16 },{s:"mut",sw:1.5,hs:5}));
      o.push(R({ x: 80, y: y-2, w: 76, h: 36 },{f:"card",s:f,sw:2,rx:5}));
      o.push(GRID({ x: 94, y: y+2, rows: 4, cols: 4, cw: 6, ch: 6 },function(r,c){return nth(pats, h)(r,c)?{f:f}:{f:"mut",op:0.25};},{gap:1.2,rx:1}));
      o.push(T(142,y+19,"h"+String(h+1),{fs:10,b:1}));
      o.push(A({ x1: 158, y1: y+16, x2: 200, y2: 72 },{s:"mut",sw:1.5,hs:5}));
    });
    o.push(R({ x: 200, y: 50, w: 22, h: 44 },{f:"card",s:"ink",rx:3}), R({ x: 200, y: 50, w: 22, h: 15 },{f:"a",op:0.8}), R({ x: 200, y: 65, w: 22, h: 15 },{f:"b",op:0.8}), R({ x: 200, y: 80, w: 22, h: 14 },{f:"c",op:0.8}));
    o.push(T(211,44,"concat",{fs:9}));
    o.push(A({ x1: 224, y1: 72, x2: 252, y2: 72 },{s:"ink",hs:6}), R({ x: 254, y: 52, w: 34, h: 40 },{f:"e",rx:4,op:0.8}), T(271,76,"W_O",{fs:10}));
    o.push(T(160,152,"3 heads, 3 different patterns",{fs:10}));

    return o;
  }
};

batch3.posenc = {
  cap: "Each position gets a vector of sines and cosines at different frequencies (fast on top, slow below). The column of values at a position is its unique fingerprint added to the token.",
  draw: function(){
    const o=[], x0=30, w=250, h=20, fr=[8,4,2,1];
    fr.forEach(function(f,i){
      const y=22+i*30;
      o.push(L({ x1: x0, y1: y+h/2, x2: x0+w, y2: y+h/2 },{s:"mut",sw:1,op:0.5}));
      o.push(CURVE({ x: x0, y, w, h },function(t){return 0.5+0.5*Math.sin(2*Math.PI*f*t*0.5);},{s:(["a","b","c","d"] as const)[i],sw:2.5,n:80}));
    });
    const px=x0+w*0.3;
    o.push(L({ x1: px, y1: 14, x2: px, y2: 136 },{s:"ink",sw:1.5,dash:"4 3"}));
    fr.forEach(function(f,i){ const t=0.3, v=0.5+0.5*Math.sin(2*Math.PI*f*t*0.5); o.push(C(px,22+i*30+20-v*20,4.5,{f:(["a","b","c","d"] as const)[i],s:"ink",sw:1.5})); });
    o.push(T(x0+w/2,152,"position →",{fs:10}), T(px+4,12,"pos p",{a:"s",fs:10}), T(x0-4,40,"fast",{a:"e",fs:9}), T(x0-4,130,"slow",{a:"e",fs:9}));

    return o;
  }
};

batch3.rope = {
  cap: "Position rotates a vector by an angle proportional to its index. Moving both q and k by the same offset (left to right) leaves the angle between them, and so their dot product, unchanged.",
  draw: function(){
    const o=[], cx=[82,238], cy=80, r=46;
    function ang(d: number){return d*Math.PI/180;}
    ([[-20,-80,"m=3, n=1"],[-60,-120,"m=5, n=3"]] as const).forEach(function(p,i){
      const x=nth(cx, i), a1=ang(p[0]), a2=ang(p[1]);
      o.push(C(x,cy,r,{s:"mut",sw:1.5,op:0.6}), L({ x1: x-r-4, y1: cy, x2: x+r+4, y2: cy },{s:"mut",sw:1,op:0.4}), L({ x1: x, y1: cy-r-4, x2: x, y2: cy+r+4 },{s:"mut",sw:1,op:0.4}));
      o.push(A({ x1: x, y1: cy, x2: x+r*Math.cos(a1), y2: cy+r*Math.sin(a1) },{s:"d",sw:3,hs:8}));
      o.push(A({ x1: x, y1: cy, x2: x+r*Math.cos(a2), y2: cy+r*Math.sin(a2) },{s:"a",sw:3,hs:8}));
      const rr=24; o.push(D("M"+String(x+rr*Math.cos(a2))+","+String(cy+rr*Math.sin(a2))+" A"+String(rr)+","+String(rr)+" 0 0 1 "+String(x+rr*Math.cos(a1))+","+String(cy+rr*Math.sin(a1)),{s:"c",sw:3}));
      o.push(T(x,cy+r+18,p[2],{fs:10}));
    });
    o.push(T(82+20,40,"q",{f:"d",fs:12,b:1}), T(82-22,36,"k",{f:"a",fs:12,b:1}), T(160,20,"angle = 60° both times",{fs:10,f:"c",b:1}));
    o.push(A({ x1: 138, y1: 80, x2: 182, y2: 80 },{s:"ink",sw:2,hs:6}), T(160,72,"shift",{fs:9}));

    return o;
  }
};

batch3.ffn = {
  cap: "Each token's vector is expanded to a much wider hidden layer (about 4x, or gated SwiGLU), passed through a nonlinearity, then projected back down. Most parameters live here.",
  draw: function(){
    const o=[];
    o.push(GRID({ x: 24, y: 52, rows: 4, cols: 1, cw: 22, ch: 14 },function(){return {f:"a"};},{gap:2}), T(35,46,"d",{fs:11,b:1}));
    o.push(GRID({ x: 126, y: 20, rows: 4, cols: 4, cw: 16, ch: 16 },function(r,c){return {f:"b",op:(r*4+c)%3===0?0.25:0.9};},{gap:2}), T(160,14,"4d",{fs:11,b:1}));
    o.push(GRID({ x: 262, y: 52, rows: 4, cols: 1, cw: 22, ch: 14 },function(){return {f:"c"};},{gap:2}), T(273,46,"d",{fs:11,b:1}));
    o.push(R({ x: 56, y: 48, w: 40, h: 34 },{f:"card",s:"mut",sw:1.5,rx:6,dash:"3 3"}));
    o.push(A({ x1: 50, y1: 72, x2: 110, y2: 72 },{s:"ink",sw:2.5,hs:8}), T(80,66,"up W₁",{fs:10}));
    o.push(A({ x1: 214, y1: 72, x2: 258, y2: 72 },{s:"ink",sw:2.5,hs:8}), T(236,66,"down W₂",{fs:10}));
    o.push(T(160,124,"nonlinearity (SwiGLU) between up and down",{fs:10}));
    o.push(T(160,152,"applied to each token independently",{fs:10}));

    return o;
  }
};

batch3.block = {
  cap: "One block: normalize, attention, add the input back (residual); normalize, FFN, add again. The residual stream (left) flows straight through. Stack N of these.",
  draw: function(){
    const o=[];
    o.push(A({ x1: 160, y1: 142, x2: 160, y2: 112 },{s:"mut",sw:2.5,hs:7}));
    o.push(L({ x1: 160, y1: 112, x2: 160, y2: 12 },{s:"mut",sw:2.5}));
    function box(y: number,t: string,f: Colour){ o.push(R({ x: 110, y, w: 100, h: 18 },{f:f,rx:5}), T(160,y+13,t,{fs:10,f:f==="card"?"ink":"bg"})); }
    box(100,"Norm","card"); box(70,"Attention","a");
    o.push(C(160,50,8,{f:"card",s:"ink"}), T(160,54,"+",{fs:13,b:1}));
    box(34,"","card");

    return o;
  }
};
// rewrite block properly below
batch3.block.draw=function(){
  const o=[];
  o.push(A({ x1: 60, y1: 142, x2: 60, y2: 16 },{s:"mut",sw:3,hs:8}));
  function box(y: number,t: string,f: Colour){ o.push(R({ x: 110, y, w: 100, h: 17 },{f:f,rx:5,s:f==="card"?"ink":null,sw:1.5}), T(160,y+12.5,t,{fs:10,f:f==="card"?"ink":"bg"})); }
  function add(y: number){ o.push(C(60,y,8,{f:"card",s:"ink",sw:1.5}), T(60,y+4,"+",{fs:12,b:1})); }
  o.push(L({ x1: 60, y1: 122, x2: 160, y2: 122 },{s:"ink",sw:1.5,dash:"3 3"}), L({ x1: 160, y1: 122, x2: 160, y2: 118 },{s:"ink",sw:1.5,dash:"3 3"}));
  box(102,"Norm","card"); box(80,"Attention","a"); add(70);
  o.push(L({ x1: 160, y1: 102, x2: 160, y2: 97 },{s:"ink"}), L({ x1: 160, y1: 80, x2: 160, y2: 70 },{s:"ink",sw:1.5}), A({ x1: 160, y1: 70, x2: 69, y2: 70 },{s:"ink",sw:1.5,hs:6}));
  o.push(L({ x1: 60, y1: 70, x2: 60, y2: 70 },{s:"ink"}));
  o.push(L({ x1: 60, y1: 66, x2: 160, y2: 66 },{s:"ink",sw:1.5,dash:"3 3"}));
  box(46,"Norm","card"); box(24,"FFN","b"); add(14);

  return o;
};
batch3.block.draw=function(){
  const o=[];
  o.push(A({ x1: 50, y1: 146, x2: 50, y2: 10 },{s:"mut",sw:3,hs:8}));
  function box(y: number,t: string,f: Colour){ o.push(R({ x: 120, y, w: 90, h: 16 },{f:f,rx:5,s:f==="card"?"ink":null,sw:1.5}), T(165,y+12,t,{fs:10,f:f==="card"?"ink":"bg"})); }
  function add(y: number){ o.push(C(50,y,8,{f:"card",s:"ink",sw:1.5}), T(50,y+4,"+",{fs:12,b:1})); }
  // sublayer 1
  o.push(L({ x1: 50, y1: 128, x2: 165, y2: 128 },{s:"mut",sw:1.5}), A({ x1: 165, y1: 128, x2: 165, y2: 116 },{s:"ink",sw:1.5,hs:6}));
  box(100,"Norm","card"); o.push(L({ x1: 165, y1: 100, x2: 165, y2: 94 },{s:"ink",sw:1.5}));
  box(78,"Attention","a"); o.push(L({ x1: 165, y1: 78, x2: 165, y2: 64 },{s:"ink",sw:1.5}));
  o.push(A({ x1: 165, y1: 64, x2: 59, y2: 64 },{s:"ink",sw:1.5,hs:6}));
  // skip
  o.push(D("M50,128 L50,128",{s:"mut"}));
  add(64);
  // sublayer 2
  o.push(L({ x1: 50, y1: 48, x2: 165, y2: 48 },{s:"mut",sw:1.5,op:0}));

  return o;
};
batch3.block.draw=function(){
  // two sublayers; residual stream on the left, skip branch off it, add back on
  const o=[], sx=40;
  o.push(A({ x1: sx, y1: 146, x2: sx, y2: 8 },{s:"mut",sw:3,hs:8}));
  function box(y: number,t: string,f: Colour){ o.push(R({ x: 110, y, w: 100, h: 18 },{f:f,rx:5,s:f==="card"?"ink":null,sw:1.5}), T(160,y+13,t,{fs:10,f:f==="card"?"ink":"bg"})); }
  function add(y: number){ o.push(C(sx,y,8,{f:"card",s:"ink",sw:1.5}), T(sx,y+4,"+",{fs:12,b:1})); }
  // FFN sublayer (lower in image? order bottom->top: attention first)
  o.push(L({ x1: sx, y1: 134, x2: 160, y2: 134 },{s:"ink",sw:1.5}), A({ x1: 160, y1: 134, x2: 160, y2: 120 },{s:"ink",sw:1.5,hs:6}));
  box(102,"Norm","card"); o.push(A({ x1: 160, y1: 102, x2: 160, y2: 98 },{s:"ink",sw:1.5,hs:3}));
  box(80,"Attention","a"); o.push(L({ x1: 160, y1: 80, x2: 160, y2: 76 },{s:"ink",sw:1.5}));
  o.push(L({ x1: 160, y1: 76, x2: 160, y2: 76 },{s:"ink"}));
  o.push(L({ x1: 160, y1: 80, x2: 160, y2: 72 },{s:"ink",sw:1.5}), A({ x1: 160, y1: 72, x2: 50, y2: 72 },{s:"ink",sw:1.5,hs:6}));
  add(72);
  o.push(L({ x1: sx, y1: 56, x2: 160, y2: 56 },{s:"ink",sw:1.5}), A({ x1: 160, y1: 56, x2: 160, y2: 46 },{s:"ink",sw:1.5,hs:6}));
  box(28,"Norm","card");
  o.push(T(250,60,"×N blocks",{fs:11,b:1}));

  return o;
};
batch3.block.draw=function(){
  const o=[], sx=40;
  o.push(A({ x1: sx, y1: 148, x2: sx, y2: 6 },{s:"mut",sw:3,hs:8}));
  function box(y: number,t: string,f: Colour){ o.push(R({ x: 110, y, w: 100, h: 16 },{f:f,rx:5,s:f==="card"?"ink":null,sw:1.5}), T(160,y+12,t,{fs:10,f:f==="card"?"ink":"bg"})); }
  function add(y: number){ o.push(C(sx,y,8,{f:"card",s:"ink",sw:1.5}), T(sx,y+4,"+",{fs:12,b:1})); }
  // bottom sublayer: Norm -> Attention -> add
  o.push(L({ x1: sx, y1: 136, x2: 160, y2: 136 },{s:"ink",sw:1.5}), A({ x1: 160, y1: 136, x2: 160, y2: 122 },{s:"ink",sw:1.5,hs:6}));
  box(106,"Norm","card"); box(84,"Attention","a");
  o.push(L({ x1: 160, y1: 106, x2: 160, y2: 100 },{s:"ink",sw:1.5}));
  o.push(L({ x1: 160, y1: 84, x2: 160, y2: 76 },{s:"ink",sw:1.5}), A({ x1: 160, y1: 76, x2: 50, y2: 76 },{s:"ink",sw:1.5,hs:6}));
  add(76);
  // top sublayer: Norm -> FFN -> add
  o.push(L({ x1: sx, y1: 62, x2: 160, y2: 62 },{s:"ink",sw:1.5}), A({ x1: 160, y1: 62, x2: 160, y2: 52 },{s:"ink",sw:1.5,hs:6}));
  box(36,"Norm","card"); box(14,"FFN","b");
  o.push(L({ x1: 160, y1: 36, x2: 160, y2: 32 },{s:"ink",sw:1.5}));
  o.push(L({ x1: 160, y1: 14, x2: 160, y2: 6 },{s:"ink",sw:1.5}), A({ x1: 160, y1: 6, x2: 52, y2: 6 },{s:"ink",sw:1.5,hs:6}));
  add(6);
  o.push(T(250,60,"×N blocks",{fs:11,b:1}), T(22,112,"residual",{fs:8,f:"mut",a:"m"}));

  return G(o,{x:4,y:10,s:0.92});
};
batch3.block.cap="One block: normalize, attention, add the input back (residual); normalize, FFN, add again. The thick residual stream (left) flows straight up past each sublayer. Stack N of these.";

batch3.transformer = {
  cap: "Original encoder-decoder: the encoder reads the whole input (blue); the decoder (amber) writes the output one token at a time and consults the encoder through cross-attention.",
  draw: function(){
    const o=[]; let i;
    o.push(R({ x: 30, y: 22, w: 80, h: 100 },{f:"card",s:"a",sw:2.5,rx:8}), R({ x: 190, y: 22, w: 80, h: 100 },{f:"card",s:"b",sw:2.5,rx:8}));
    for(i=0;i<3;i++){ o.push(R({ x: 40, y: 30+i*30, w: 60, h: 22 },{f:"a",rx:4,op:0.8}), R({ x: 200, y: 30+i*30, w: 60, h: 22 },{f:"b",rx:4,op:0.8})); }
    o.push(A({ x1: 110, y1: 62, x2: 190, y2: 62 },{s:"e",sw:3,hs:9}), T(150,54,"cross-attn",{fs:9,f:"e",b:1}));
    o.push(T(70,18,"Encoder",{fs:11,b:1}), T(230,18,"Decoder",{fs:11,b:1}));
    o.push(TOKS(34,130,["Le","chat"],{w:34,h:16,f:"card",fs:9}), A({ x1: 70, y1: 128, x2: 70, y2: 124 },{s:"ink",hs:3}));
    o.push(TOKS(194,130,["The","cat"],{w:34,h:16,f:"card",fs:9}));

        return o;
  }
};

batch3.unembed = {
  cap: "The final hidden vector is normalized, multiplied by a (vocab x d) matrix, and each vocabulary word gets a logit. Often this matrix is the same table used to embed input tokens.",
  draw: function(){
    const o=[], words=["the","cat","sat","dog","on"], lg=[1.2,3.1,0.4,2.2,-0.5];
    o.push(GRID({ x: 14, y: 40, rows: 5, cols: 1, cw: 20, ch: 14 },function(){return {f:"a"};},{gap:2}), T(24,32,"h",{fs:11,b:1}));
    o.push(A({ x1: 40, y1: 70, x2: 56, y2: 70 },{s:"ink",hs:6}), R({ x: 58, y: 52, w: 32, h: 36 },{f:"card",s:"ink",sw:1.5,rx:5}), T(74,74,"norm",{fs:9}));
    o.push(A({ x1: 92, y1: 70, x2: 106, y2: 70 },{s:"ink",hs:6}));
    o.push(GRID({ x: 108, y: 32, rows: 5, cols: 4, cw: 10, ch: 14 },function(r,c){return {f:"e",op:0.25+0.7*rnd(r*4+c+9)};},{gap:1.5}), T(131,26,"W_U",{fs:10,b:1}));
    o.push(A({ x1: 164, y1: 70, x2: 186, y2: 70 },{s:"ink",hs:6}));
    words.forEach(function(w,k){ const y=30+k*20, bw=Math.max(3,(nth(lg, k)+1)*22/1); o.push(R({ x: 210, y, w: bw, h: 14 },{f:k===1?"c":"mut",rx:3}), T(206,y+11,w,{a:"e",fs:9}), T(214+bw,y+11,nth(lg, k).toFixed(1),{a:"s",fs:9})); });
    o.push(T(240,24,"logits",{fs:10,b:1}));
    o.push(D("M122,112 Q122,128 80,128 L40,128",{s:"e",sw:1.5,dash:"3 3"}), T(160,138,"tied with embedding table",{fs:9,f:"e"}));

    return o;
  }
};

batch3.decoder = {
  cap: "Tokens are embedded, pass up through N causal blocks, and the last position's output predicts the next token. That token is appended and the loop repeats.",
  draw: function(){
    const o=[]; let i;
    o.push(TOKS(30,112,["The","cat","sat"],{w:40,h:20,f:"card",fs:10}));
    for(i=0;i<3;i++) o.push(A({ x1: 50+i*44, y1: 110, x2: 50+i*44, y2: 100 },{s:"mut",sw:1.5,hs:4}));
    o.push(R({ x: 24, y: 56, w: 140, h: 44 },{f:"card",s:"ink",sw:1.5,rx:6}));
    for(i=0;i<3;i++) o.push(R({ x: 32, y: 62+i*0, w: 0, h: 0 },{}));
    for(i=0;i<3;i++) o.push(R({ x: 32+i*44, y: 62, w: 36, h: 30 },{f:"a",rx:4,op:0.35+0.25*i}));
    o.push(T(94,52,"N causal blocks",{fs:10,b:1}));
    o.push(A({ x1: 138, y1: 56, x2: 138, y2: 36 },{s:"ink",sw:2,hs:6}));
    o.push(R({ x: 112, y: 16, w: 52, h: 20 },{f:"c",rx:5}), T(138,30,"on",{fs:11,b:1,f:"bg"}));
    o.push(D("M166,26 Q230,26 230,60 Q230,122 160,122 L172,122",{s:"c",sw:2.5,dash:"4 3"}), A({ x1: 176, y1: 122, x2: 164, y2: 122 },{s:"c",sw:2.5,hs:6}));
    o.push(R({ x: 176, y: 112, w: 0, h: 0 },{}), T(268,70,"feed back:",{fs:10}), T(268,84,"append token,",{fs:10}), T(268,98,"predict again",{fs:10}));

    return o;
  }
};

batch3.encoder = {
  cap: "A random token is hidden ([MASK]) and the model fills it in using context from both sides, since attention here is bidirectional. Good for understanding and embeddings, not for writing.",
  draw: function(){
    const o=[], xs=[20,76,132,188,244], t=["The","[MASK]","sat","on","mat"]; let i;
    for(i=0;i<5;i++){ o.push(R({ x: nth(xs, i), y: 96, w: 48, h: 24 },{f:i===1?"b":"card",s:"ink",sw:1.5,rx:5})); o.push(T(nth(xs, i)+24,112,nth(t, i),{fs:10,b:i===1})); }
    o.push(D("M44,92 Q64,60 100,92",{s:"a",sw:0}), A({ x1: 44, y1: 92, x2: 82, y2: 70 },{s:"a",sw:2.5,hs:7}));
    [[44,92],[156,92],[212,92],[268,92]].forEach(function(p){ o.push(A({ x1: nth(p, 0), y1: nth(p, 1), x2: 100, y2: 76 },{s:"a",sw:2.5,hs:6})); });
    o.push(R({ x: 78, y: 44, w: 48, h: 22 },{f:"b",rx:5}), T(102,59,"cat",{fs:11,b:1,f:"ink"}));
    o.push(T(240,40,"sees left and",{fs:10}), T(240,54,"right context",{fs:10}));
    o.push(T(160,152,"bidirectional: no causal mask",{fs:10}));

    return o;
  }
};

batch3.gqa = {
  cap: "Same 4 query heads (blue), different numbers of key/value heads (amber) to cache: MHA has 4, GQA shares 2 (one per pair), MQA shares 1. Fewer KV heads means a smaller KV cache.",
  draw: function(){
    const o=[], cfg=[[4,"MHA",[0,1,2,3]],[2,"GQA",[0,0,1,1]],[1,"MQA",[0,0,0,0]]] as const;
    cfg.forEach(function(c,k){
      const x0=22+k*100, kvx: number[]=[]; let i;
      for(i=0;i<c[0];i++) kvx.push(x0+(c[0]===1?33:i*(66/(c[0]-1))));
      for(i=0;i<4;i++){ const qx=x0+i*22; o.push(L({ x1: qx, y1: 50, x2: nth(kvx, nth(c[2], i)), y2: 98 },{s:"mut",sw:1.5})); }
      for(i=0;i<4;i++) o.push(C(x0+i*22,44,8,{f:"a",s:"ink",sw:1.5}));
      for(i=0;i<c[0];i++) o.push(R({ x: nth(kvx, i)-8, y: 98, w: 16, h: 16 },{f:"b",s:"ink",sw:1.5,rx:3}));
      o.push(T(x0+33,32,c[1],{fs:11,b:1}), T(x0+33,132,String(c[0])+" KV",{fs:10}));
    });
    o.push(T(160,152,"cache size: 4 : 2 : 1",{fs:10}));

    return o;
  }
};

batch3.mla = {
  cap: "Instead of caching big K and V (top bars), cache one small latent vector c (green); keys and values are rebuilt from it by up-projections when needed.",
  draw: function(){
    const o=[];
    o.push(GRID({ x: 14, y: 50, rows: 4, cols: 1, cw: 22, ch: 12 },function(){return {f:"card",s:"ink"};},{gap:2}), T(25,44,"h",{fs:11,b:1}));
    o.push(A({ x1: 40, y1: 72, x2: 70, y2: 72 },{s:"ink",hs:6}), T(54,88,"down",{fs:9}));
    o.push(GRID({ x: 74, y: 60, rows: 2, cols: 1, cw: 22, ch: 12 },function(){return {f:"c"};},{gap:2}), T(85,48,"c",{fs:12,b:1,f:"c"}));
    o.push(R({ x: 68, y: 54, w: 34, h: 38 },{s:"c",sw:2,rx:5,dash:"3 3"}));
    o.push(A({ x1: 104, y1: 66, x2: 148, y2: 43 },{s:"ink",hs:6}), A({ x1: 104, y1: 78, x2: 148, y2: 110 },{s:"ink",hs:6}), T(112,50,"up",{fs:9,a:"m"}));
    o.push(GRID({ x: 152, y: 16, rows: 4, cols: 1, cw: 22, ch: 12 },function(){return {f:"a"};},{gap:2}), T(163,11,"K",{fs:11,b:1}));
    o.push(GRID({ x: 152, y: 84, rows: 4, cols: 1, cw: 22, ch: 12 },function(){return {f:"b"};},{gap:2}), T(163,80,"V",{fs:11,b:1}));
    o.push(T(240,40,"cache full",{fs:10}), R({ x: 214, y: 48, w: 64, h: 14 },{f:"mut",rx:3}), T(246,74,"K+V: 8 units",{fs:9}));
    o.push(T(240,100,"cache latent",{fs:10}), R({ x: 214, y: 108, w: 16, h: 14 },{f:"c",rx:3}), T(246,134,"c: 2 units",{fs:9}));

    return o;
  }
};

batch3.sparseattn = {
  cap: "Each row is a token. Instead of looking at everything (full triangle), it sees a sliding window of 3 neighbours (blue) plus a global token 0 (amber), so cost grows with n, not n².",
  draw: function(){
    const o=[], n=10, w=11;
    o.push(GRID({ x: 30, y: 16, rows: n, cols: n, cw: w, ch: w },function(r,c){ if(c>r) return {f:"mut",op:0.1}; if(c===0) return {f:"b"}; if(r-c<3) return {f:"a"};

 return {f:"mut",op:0.3}; },{gap:1.5,rx:2}));
    o.push(T(220,50,"window",{fs:10,a:"s",f:"a",b:1}), R({ x: 204, y: 42, w: 10, h: 10 },{f:"a",rx:2}));
    o.push(T(220,72,"global",{fs:10,a:"s",f:"b",b:1}), R({ x: 204, y: 64, w: 10, h: 10 },{f:"b",rx:2}));
    o.push(R({ x: 204, y: 86, w: 10, h: 10 },{f:"mut",op:0.3,rx:2}), T(220,94,"skipped",{fs:10,a:"s"}));
    o.push(T(240,120,"~3n links, not n²",{fs:10}));

    return o;
  }
};

batch3.linattn = {
  cap: "Tokens stream into a fixed-size state matrix S (it only ever gets updated), so memory stays flat. Softmax attention's KV cache grows with every token (bars below).",
  draw: function(){
    const o=[]; let i;
    for(i=0;i<4;i++) o.push(R({ x: 14+i*30, y: 26, w: 24, h: 20 },{f:"card",s:"ink",sw:1.5,rx:4}), A({ x1: 26+i*30, y1: 48, x2: 26+i*30, y2: 56+0 },{s:"mut",sw:1.5,hs:4}));
    o.push(R({ x: 60, y: 58, w: 60, h: 40 },{f:"c",rx:6,op:0.35,s:"c",sw:2}), T(90,84,"S",{fs:16,b:1}));
    o.push(L({ x1: 30, y1: 56, x2: 120, y2: 56 },{s:"c",sw:2}));
    o.push(T(180,60,"S ← S + vᵀk",{fs:11,b:1,a:"s"}), T(180,76,"fixed size",{fs:10,a:"s"}));
    o.push(AXES({ x: 20, y: 104, w: 120, h: 34 }));
    for(i=0;i<6;i++){ o.push(R({ x: 28+i*18, y: 138-(i+1)*5, w: 12, h: (i+1)*5 },{f:"mut",rx:2}), R({ x: 28+i*18, y: 138-12, w: 12, h: 12 },{f:"c",rx:2,op:0.0})); }
    o.push(L({ x1: 28, y1: 126, x2: 142, y2: 126 },{s:"c",sw:3}));
    o.push(T(165,114,"memory vs tokens",{fs:10,a:"s"}), T(165,128,"cache grows (grey)",{fs:9,a:"s"}), T(165,140,"state flat (green)",{fs:9,a:"s",f:"c"}));

    return o;
  }
};

batch3.ssm = {
  cap: "A hidden state h is updated left to right: h_t = A·h_(t-1) + B·x_t. In Mamba the gate (pink dot) depends on the input, deciding how much to keep or overwrite.",
  draw: function(){
    const o=[], xs=[30,100,170,240]; let i; const g=[0.9,0.3,0.8,0.5];
    for(i=0;i<4;i++){
      o.push(R({ x: nth(xs, i), y: 62, w: 44, h: 30 },{f:"a",rx:7,op:0.5+0.1*i}), T(nth(xs, i)+22,82,"h"+String(i+1),{fs:11,b:1,f:"ink"}));
      if(i<3) o.push(A({ x1: nth(xs, i)+44, y1: 77, x2: nth(xs, i+1), y2: 77 },{s:"ink",sw:1+nth(g, i)*3,hs:6}));
      o.push(A({ x1: nth(xs, i)+22, y1: 128, x2: nth(xs, i)+22, y2: 96 },{s:"b",sw:2.5,hs:6}), R({ x: nth(xs, i)+7, y: 128, w: 30, h: 16 },{f:"card",s:"ink",sw:1.5,rx:4}), T(nth(xs, i)+22,140,"x"+String(i+1),{fs:10}));
      o.push(A({ x1: nth(xs, i)+22, y1: 60, x2: nth(xs, i)+22, y2: 32 },{s:"c",sw:2.5,hs:6}), T(nth(xs, i)+22,26,"y"+String(i+1),{fs:10,b:1}));
      if(i<3) o.push(C(nth(xs, i)+58,77-12,4+nth(g, i)*4,{f:"d"}));
    }
    o.push(T(160,160,"thicker arrow = keep more memory (input-dependent)",{fs:10}));

    return o;
  }
};

batch3.moe = {
  cap: "A router scores 4 expert FFNs for the token and sends it only to the top 2 (green, weights 0.6 and 0.4). The other experts do no work, so compute stays small while parameters are many.",
  draw: function(){
    const o=[]; let i;
    o.push(R({ x: 10, y: 64, w: 30, h: 28 },{f:"card",s:"ink",sw:1.5,rx:5}), T(25,82,"tok",{fs:10}));
    o.push(A({ x1: 40, y1: 78, x2: 64, y2: 78 },{s:"ink",hs:6}), R({ x: 66, y: 62, w: 44, h: 32 },{f:"d",rx:6}), T(88,82,"router",{fs:10,f:"bg"}));
    const sel=[0,2];
    for(i=0;i<4;i++){
      const y=14+i*32, on=sel.includes(i);
      o.push(A({ x1: 110, y1: 78, x2: 150, y2: y+12 },{s:on?"c":"mut",sw:on?3:1.5,hs:6,op:on?1:0.5,dash:on?null:"3 3"}));
      o.push(R({ x: 152, y, w: 56, h: 24 },{f:on?"c":"card",s:on?"ink":"mut",sw:1.5,rx:5,op:on?1:0.7}), T(180,y+16,"E"+String(i+1),{fs:11,b:1,f:on?"bg":"mut"}));
      if(on) o.push(A({ x1: 210, y1: y+12, x2: 244, y2: 78 },{s:"c",sw:3,hs:6}), T(232,y+(i===0?4:26),(i===0?"0.6":"0.4"),{fs:10,b:1,f:"c"}));
    }
    o.push(R({ x: 246, y: 64, w: 30, h: 28 },{f:"card",s:"ink",sw:1.5,rx:5}), T(261,82,"Σ",{fs:14,b:1}));

    return o;
  }
};

batch3.flash = {
  cap: "The huge n x n score matrix is never stored. Q, K, V are processed in tiles that fit in fast on-chip SRAM (amber tile), combining partial softmax results as it goes.",
  draw: function(){
    const o=[], n=6, w=17;
    o.push(GRID({ x: 20, y: 20, rows: n, cols: n, cw: w, ch: w },function(r,c){ return (r>>1===1&&c>>1===1)?{f:"b"}:{f:"mut",op:0.28}; },{gap:2,rx:2}));
    o.push(T(20+57,14,"n×n scores",{fs:10}), T(20+57,148,"never fully written",{fs:9,f:"mut"}));
    o.push(R({ x: 170, y: 24, w: 74, h: 50 },{f:"card",s:"c",sw:2.5,rx:6}), T(207,20,"SRAM (fast)",{fs:10,b:1,f:"c"}));
    o.push(R({ x: 180, y: 32, w: 22, h: 22 },{f:"b",rx:3}), R({ x: 206, y: 32, w: 30, h: 10 },{f:"a",rx:2}), R({ x: 206, y: 46, w: 30, h: 10 },{f:"e",rx:2}));
    o.push(R({ x: 170, y: 100, w: 74, h: 28 },{f:"mut",op:0.3,rx:6}), T(207,118,"HBM (big, slow)",{fs:10}));
    o.push(A({ x1: 207, y1: 76, x2: 207, y2: 98 },{s:"ink",sw:2,hs:6}), A({ x1: 214, y1: 98, x2: 214, y2: 78 },{s:"ink",sw:2,hs:6}));
    o.push(A({ x1: 104, y1: 50, x2: 168, y2: 50 },{s:"b",sw:2.5,hs:7}));
    o.push(T(270,56,"exact",{fs:10,b:1}), T(270,70,"result",{fs:10}));

    return o;
  }
};

batch3.longctx = {
  cap: "Position interpolation squeezes the long range back into the trained one: with a 4x longer sequence, each position is divided by 4. Training then steps up in stages (4k, 32k, 128k).",
  draw: function(){
    const o=[]; let i;
    o.push(R({ x: 20, y: 22, w: 60, h: 14 },{f:"a",rx:3}), T(20,18,"trained: 0..4k",{a:"s",fs:10}));
    o.push(R({ x: 20, y: 60, w: 240, h: 14 },{f:"b",rx:3,op:0.5}), T(262,86,"target: 0..16k",{a:"e",fs:10}));
    for(i=0;i<=4;i++){ const tx=20+i*60; o.push(L({ x1: tx, y1: 74, x2: 20+i*15, y2: 36 },{s:"e",sw:1.8,op:0.8}), L({ x1: tx, y1: 60, x2: tx, y2: 74 },{s:"ink",sw:1.5})); }
    o.push(T(150,98,"pos ÷ 4 lands inside trained range",{fs:10,f:"e",b:1}));
    ([[4,"4k"],[32,"32k"],[128,"128k"]] as const).forEach(function(s,k){ const bw=Math.max(6,Math.log(s[0])/Math.log(128)*100); o.push(R({ x: 60, y: 108+k*10, w: bw*1.4, h: 7 },{f:"c",rx:2,op:0.5+0.25*k}), T(54,115+k*10,s[1],{a:"e",fs:9})); });
    o.push(T(240,128,"staged stages",{fs:9}));

    return o;
  }
};

batch3.vit = {
  cap: "The image is cut into a grid of patches; each patch is flattened into a vector and treated as a token (plus a class token), then fed to the same transformer used for text.",
  draw: function(){
    const o=[]; let i; const cols=["a","b","c","d","e"] as const;
    o.push(R({ x: 14, y: 18, w: 70, h: 70 },{f:"card",s:"ink",sw:2,rx:3}));
    o.push(GRID({ x: 16, y: 20, rows: 3, cols: 3, cw: 22, ch: 22 },function(r,c){ return {f:cols[(r*3+c)%5],op:0.35+0.5*rnd(r*3+c+1)}; },{gap:2,rx:2}));
    o.push(A({ x1: 90, y1: 53, x2: 110, y2: 53 },{s:"ink",hs:6}), T(100,44,"flatten",{fs:8}));
    o.push(R({ x: 114, y: 36, w: 22, h: 34 },{f:"mut",op:0.5,rx:3}), T(125,32,"CLS",{fs:9,b:1}));
    for(i=0;i<9;i++) o.push(R({ x: 140+i*12, y: 36, w: 10, h: 34 },{f:cols[i%5],op:0.35+0.5*rnd(i+1),rx:2}));
    o.push(A({ x1: 210, y1: 74, x2: 210, y2: 92 },{s:"ink",hs:6}));
    o.push(R({ x: 120, y: 94, w: 180, h: 26 },{f:"card",s:"ink",sw:2,rx:6}), T(210,112,"transformer",{fs:11,b:1}));
    o.push(T(60,106,"9 patches = 9 tokens",{fs:10}));

    return o;
  }
};

batch3.pretrain = {
  cap: "At every position the model predicts a distribution over the next token. The loss is -log of the probability given to the true next word (green); training pushes that bar up.",
  draw: function(){
    const o=[], t=["The","cat","sat","on"], nx=["cat","sat","on","mat"], p=[0.5,0.3,0.6,0.2]; let i;
    for(i=0;i<4;i++){
      const x=20+i*72;
      o.push(R({ x, y: 14, w: 56, h: 20 },{f:"card",s:"ink",sw:1.5,rx:4}), T(x+28,28,nth(t, i),{fs:10}));
      o.push(A({ x1: x+28, y1: 36, x2: x+28, y2: 50 },{s:"mut",sw:1.5,hs:5}));
      o.push(R({ x: x+4, y: 52, w: 48, h: 28 },{f:"card",s:"mut",rx:4}));
      o.push(R({ x: x+9, y: 72-nth(p, i)*18, w: 10, h: nth(p, i)*18 },{f:"c",rx:1}), R({ x: x+22, y: 72-(1-nth(p, i))*8, w: 10, h: (1-nth(p, i))*8 },{f:"mut"}), R({ x: x+35, y: 72-(1-nth(p, i))*5, w: 10, h: (1-nth(p, i))*5 },{f:"mut"}));
      o.push(A({ x1: x+28, y1: 84, x2: x+28, y2: 98 },{s:"mut",sw:1.5,hs:5}));
      o.push(R({ x, y: 100, w: 56, h: 20 },{f:"c",rx:4,op:0.25,s:"c"}), T(x+28,114,nth(nx, i),{fs:10,b:1}));
      o.push(T(x+28,134,"p="+String(nth(p, i)),{fs:9}));
    }
    o.push(T(160,152,"loss = −log p(true next token), averaged",{fs:10}));

    return o;
  }
};

batch3.flops = {
  cap: "Training FLOPs are about 6·N·D: an N-parameter model over D tokens. The area of the rectangle is that cost; 2/6 is the forward pass, 4/6 the backward pass. Example: 7B x 1T tokens = 4.2e22.",
  draw: function(){
    const o=[], x=60, y=26, w=150, h=84;
    o.push(R({ x, y, w, h },{f:"card",s:"ink",sw:2,rx:3}));
    o.push(R({ x, y, w: w/3, h },{f:"a",op:0.8,rx:3}), R({ x: x+w/3, y, w: 2*w/3, h },{f:"b",op:0.8,rx:3}));
    o.push(L({ x1: x, y1: y+h+10, x2: x+w, y2: y+h+10 },{s:"ink",sw:1.5}), T(x+w/2,y+h+24,"D tokens (1T)",{fs:10}));
    o.push(L({ x1: x-10, y1: y, x2: x-10, y2: y+h },{s:"ink",sw:1.5}), T(x-14,y+h/2+4,"N",{fs:12,b:1,a:"e"}), T(x-14,y+h/2+16,"7B",{fs:9,a:"e"}));
    o.push(T(x+w/6,y+h/2+4,"2ND",{fs:11,b:1}), T(x+w/3+w/3,y+h/2+4,"4ND",{fs:11,b:1}));
    o.push(T(x+w/6,y-4,"fwd",{fs:9,f:"a"}), T(x+w*2/3,y-4,"backward",{fs:9,f:"b"}));
    o.push(T(260,60,"6·N·D",{fs:14,b:1}), T(260,76,"= 4.2×10²²",{fs:10}));

    return o;
  }
};

batch3.scaling = {
  cap: "Left: on log-log axes loss falls along a straight line as compute grows (a power law). Right: compute-optimal training uses D ~ 20N (green line); small models are deliberately trained far above it (amber).",
  draw: function(){
    const o=[]; let i;
    o.push(AXES({ x: 20, y: 18, w: 130, h: 100 }));
    o.push(L({ x1: 26, y1: 30, x2: 146, y2: 100 },{s:"mut",sw:2,dash:"5 4"}));
    for(i=0;i<6;i++){ const t=i/5.4; o.push(C(30+t*110,34+t*66+(rnd(i+5)-0.5)*4,4,{f:"a",s:"ink",sw:1})); }
    o.push(T(85,134,"compute (log)",{fs:10}), T(24,14,"loss (log)",{fs:9,a:"s"}));
    o.push(AXES({ x: 180, y: 18, w: 130, h: 100 }));
    o.push(L({ x1: 184, y1: 114, x2: 290, y2: 38 },{s:"c",sw:3}));
    o.push(C(210,38,6,{f:"b",s:"ink",sw:1.5}), C(250,114-0,0,{}));
    o.push(T(222,34,"over-trained",{fs:9,a:"s",f:"b"}), T(246,92,"D = 20N",{fs:10,f:"c",b:1,a:"s"}));
    o.push(T(245,134,"params N (log) →",{fs:10}), T(184,14,"tokens D",{fs:9,a:"s"}));

    return o;
  }
};

batch3.mixedprec = {
  cap: "Fewer bits per number (top) means less memory and faster math. Training keeps an fp32 master copy of the weights, computes forward/backward in bf16, then applies the update to the fp32 copy.",
  draw: function(){
    const o=[];
    ([[32,"fp32","mut"],[16,"bf16","a"],[8,"fp8","c"]] as const).forEach(function(b,k){ o.push(R({ x: 40, y: 18+k*18, w: b[0]*3.2, h: 12 },{f:b[2],rx:3}), T(36,28+k*18,b[1],{a:"e",fs:10}), T(46+b[0]*3.2,28+k*18,String(b[0])+" bit",{a:"s",fs:9})); });
    o.push(R({ x: 24, y: 86, w: 76, h: 34 },{f:"mut",op:0.5,rx:6,s:"ink"}), T(62,107,"fp32 master",{fs:10,b:1}));
    o.push(R({ x: 124, y: 86, w: 70, h: 34 },{f:"a",rx:6}), T(159,107,"bf16 copy",{fs:10,b:1,f:"bg"}));
    o.push(R({ x: 228, y: 86, w: 70, h: 34 },{f:"b",rx:6}), T(263,107,"fwd + bwd",{fs:10,b:1}));
    o.push(A({ x1: 100, y1: 98, x2: 122, y2: 98 },{s:"ink",hs:6}), T(111,92,"cast",{fs:8}));
    o.push(A({ x1: 196, y1: 98, x2: 226, y2: 98 },{s:"ink",hs:6}));
    o.push(D("M263,122 Q263,142 160,142 Q62,142 62,124",{s:"c",sw:2.5}), A({ x1: 62, y1: 128, x2: 62, y2: 122 },{s:"c",sw:2.5,hs:6}), T(160,138,"bf16 grads → update fp32",{fs:9,f:"c"}));

    return o;
  }
};

batch3.gradaccum = {
  cap: "Four small micro-batches each compute a gradient; the gradients are summed in a buffer, and the weights are updated only once, as if one batch 4x larger had been used.",
  draw: function(){
    const o=[]; let i; const hs=[10,16,8,14];
    for(i=0;i<4;i++){
      const x=14+i*52;
      o.push(R({ x, y: 16, w: 40, h: 22 },{f:"card",s:"ink",sw:1.5,rx:4}), T(x+20,31,"mb"+String(i+1),{fs:10}));
      o.push(A({ x1: x+20, y1: 40, x2: x+20, y2: 52 },{s:"mut",sw:1.5,hs:5}));
      o.push(R({ x: x+14, y: 56, w: 12, h: nth(hs, i)+8 },{f:"a",rx:2}), T(x+20,100,"g"+String(i+1),{fs:9}));
      o.push(A({ x1: x+20, y1: 102, x2: 170, y2: 112 },{s:"mut",sw:1.5,hs:5,op:0.7}));
    }
    o.push(R({ x: 130, y: 112, w: 80, h: 24 },{f:"b",rx:6}), T(170,128,"Σ g buffer",{fs:11,b:1}));
    o.push(A({ x1: 212, y1: 124, x2: 250, y2: 124 },{s:"ink",sw:2.5,hs:7}), R({ x: 252, y: 110, w: 52, h: 28 },{f:"c",rx:6}), T(278,128,"1 step",{fs:11,b:1}));

    return o;
  }
};

batch3.icl = {
  cap: "The prompt holds two worked examples; the frozen model (padlock, no weight updates) sees the pattern English to French and completes the third. The learning happens inside the forward pass.",
  draw: function(){
    const o=[], rows=[["dog","chien"],["cheese","fromage"],["cat","?"]] as const;
    o.push(R({ x: 14, y: 20, w: 118, h: 92 },{f:"card",s:"ink",sw:2,rx:6}), T(73,16,"prompt",{fs:10,b:1}));
    rows.forEach(function(r,i){ const y=34+i*26; o.push(R({ x: 24, y, w: 98, h: 20 },{f:i<2?"a":"b",rx:4,op:0.25}), T(30,y+14,r[0]+" → "+r[1],{a:"s",fs:11})); });
    o.push(A({ x1: 134, y1: 66, x2: 164, y2: 66 },{s:"ink",sw:2.5,hs:8}));
    o.push(R({ x: 166, y: 32, w: 80, h: 70 },{f:"e",rx:8,op:0.8}), T(206,54,"LLM",{fs:14,b:1,f:"bg"}), T(206,72,"weights frozen",{fs:9,f:"bg"}));
    o.push(R({ x: 196, y: 88, w: 20, h: 12 },{f:"card",rx:3}), D("M200,88 L200,82 Q206,76 212,82 L212,88",{s:"ink",sw:2}));
    o.push(A({ x1: 248, y1: 66, x2: 270, y2: 66 },{s:"ink",sw:2.5,hs:8}), R({ x: 272, y: 52, w: 34, h: 28 },{f:"c",rx:5}), T(289,71,"chat",{fs:11,b:1}));
    o.push(T(160,140,"no gradient step",{fs:10}));

    return o;
  }
};

batch3.transfer = {
  cap: "Fine-tuning from pretrained weights (green) starts at a much lower loss and reaches a good result with far less data and time than training from random initialization (grey).",
  draw: function(){
    const o=[];
    o.push(AXES({ x: 30, y: 16, w: 170, h: 110 }));
    o.push(CURVE({ x: 30, y: 20, w: 170, h: 106 },function(t){return 0.12+0.8*Math.exp(-2.2*t);},{s:"mut",sw:3,n:40}));
    o.push(CURVE({ x: 30, y: 20, w: 170, h: 106 },function(t){return 0.12+0.35*Math.exp(-5*t);},{s:"c",sw:3,n:40}));
    o.push(T(120,48,"from scratch",{fs:10,a:"s"}), T(110,98,"pretrained init",{fs:10,a:"s",f:"c",b:1}));
    o.push(T(115,140,"training steps →",{fs:10}), T(34,14,"loss",{fs:10,a:"s"}));
    o.push(R({ x: 222, y: 24, w: 84, h: 30 },{f:"e",rx:6,op:0.8}), T(264,43,"pretrained",{fs:11,b:1,f:"bg"}));
    o.push(A({ x1: 264, y1: 56, x2: 264, y2: 76 },{s:"ink",sw:2.5,hs:7}), T(264,72,"",{}));
    o.push(R({ x: 230, y: 78, w: 68, h: 20 },{f:"card",s:"c",sw:2,rx:5}), T(264,92,"small data",{fs:10}));
    o.push(A({ x1: 264, y1: 100, x2: 264, y2: 112 },{s:"ink",sw:2.5,hs:6}), R({ x: 222, y: 112, w: 84, h: 20 },{f:"c",rx:5}), T(264,126,"task model",{fs:10,b:1}));

    return o;
  }
};
