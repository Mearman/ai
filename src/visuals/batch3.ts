import { R, C, L, D, A, T, G, GRID, CURVE, AXES, TOKS, rnd, flat, type Visual, type Colour } from "./helpers";

export const batch3: Record<string, Visual> = {};


batch3.dotattn = {
  cap: "One query (pink) is dotted with each key (blue); scaled scores become softmax weights (green) that blend the values (amber). Here the first key wins with 67%.",
  draw: function(){
    const sc=[2.0,1.0,0.0], ex=sc.map(Math.exp), s=ex[0]!+ex[1]!+ex[2]!, w=ex.map(function(v){return v/s;}), o=[];
    o.push(R(12,52,26,36,{f:"d",rx:4}), T(25,46,"q",{fs:12,b:1}));
    o.push(T(80,24,"q·k/√d",{fs:10}), T(150,24,"softmax",{fs:10}), T(238,24,"values",{fs:10}));
    sc.forEach(function(v,i){
      const y=32+i*34;
      o.push(A(38,70,60,y+12,{s:"mut",sw:1.5,hs:5}));
      o.push(R(60,y,22,24,{f:"a",rx:3}), T(71,y+16,"k"+(i+1),{fs:9,f:"bg"}));
      o.push(R(92,y+4,Math.max(3,v*18+3),16,{f:"mut",rx:3}), T(96+v*18+4,y+16,v.toFixed(1),{a:"s",fs:9}));
      o.push(R(150,y+4,w[i]!*90,16,{f:"c",rx:3}), T(154+w[i]!*90,y+16,Math.round(w[i]!*100)+"%",{a:"s",fs:9}));
      o.push(R(236,y,22,24,{f:"b",rx:3,op:0.35+0.65*w[i]!}), T(247,y+16,"v"+(i+1),{fs:9}));
      o.push(A(260,y+12,282,70,{s:"mut",sw:1.5,hs:5,op:0.4+0.6*w[i]!}));
    });
    o.push(R(282,52,26,36,{f:"b",rx:4}), T(295,46,"out",{fs:10,b:1}));
    o.push(T(160,150,"weights sum to 1; out = Σ weight·value",{fs:10}));

    return o;
  }
};

batch3.selfattn = {
  cap: "Every token attends to every other token in the same sequence at once. The highlighted token (pink) reads all four others with no step-by-step recurrence.",
  draw: function(){
    let o=[], xs=[40,100,160,220,280], y=110, i, j;
    for(i=0;i<5;i++) for(j=i+1;j<5;j++){
      const hi=(i===2||j===2), mx=(xs[i]!+xs[j]!)/2, h=14+(xs[j]!-xs[i]!)*0.3;
      o.push(D("M"+xs[i]+","+(y-12)+" Q"+mx+","+(y-12-h*1.6)+" "+xs[j]+","+(y-12),{s:hi?"d":"mut",sw:hi?2.5:1.5,op:hi?1:0.55}));
    }
    xs.forEach(function(x,k){ o.push(R(x-18,y-12,36,24,{f:k===2?"d":"card",s:"ink",sw:1.5,rx:5})); o.push(T(x,y+4,"t"+(k+1),{fs:11})); });
    o.push(T(160,28,"all pairs, one parallel step",{fs:11,b:1}));
    o.push(T(160,152,"Q, K, V all come from the same sequence",{fs:10}));

    return o;
  }
};

batch3.causal = {
  cap: "Attention score matrix: row = the token asking, column = the token it looks at. Green cells are allowed; the grey upper triangle (the future) is masked out.",
  draw: function(){
    const o=[], n=5, w=20, x0=100, y0=30, lab=["The","cat","sat","on","mat"];
    o.push(GRID(x0,y0,n,n,w,w,function(r,c){ return c<=r?{f:"c",op:0.9}:{f:"mut",op:0.3}; },{gap:2,rx:3}));
    for(let r=0;r<n;r++) for(let c=r+1;c<n;c++) o.push(L(x0+c*22+6,y0+r*22+6,x0+c*22+14,y0+r*22+14,{s:"mut",sw:1.5}), L(x0+c*22+14,y0+r*22+6,x0+c*22+6,y0+r*22+14,{s:"mut",sw:1.5}));
    lab.forEach(function(t,i){ o.push(T(x0-6,y0+i*22+14,t,{a:"e",fs:10}), T(x0+i*22+10,y0-5,t,{fs:9})); });
    o.push(T(x0+55,148,"token t sees only tokens ≤ t",{fs:10}));
    o.push(R(220,60,12,12,{f:"c",rx:2}), T(238,70,"visible",{a:"s",fs:10}), R(220,82,12,12,{f:"mut",op:0.3,rx:2}), T(238,92,"masked",{a:"s",fs:10}));

    return o;
  }
};

batch3.mha = {
  cap: "The input feeds several heads in parallel, each with its own learned projections and so its own attention pattern (three different patterns here). Outputs are concatenated and mixed.",
  draw: function(){
    const o=[], cols=["a","b","c"] as const, pats=[function(r: number,c: number){return r===c;},function(r: number,c: number){return c===0||c===r-1;},function(r: number,c: number){return c>=r;}];
    o.push(R(10,48,26,48,{f:"card",s:"ink",rx:4}), T(23,76,"x",{fs:12,b:1}));
    cols.forEach(function(f,h){
      const y=14+h*40;
      o.push(A(36,72,86,y+16,{s:"mut",sw:1.5,hs:5}));
      o.push(R(80,y-2,76,36,{f:"card",s:f,sw:2,rx:5}));
      o.push(GRID(94,y+2,4,4,6,6,function(r,c){return pats[h]!(r,c)?{f:f}:{f:"mut",op:0.25};},{gap:1.2,rx:1}));
      o.push(T(142,y+19,"h"+(h+1),{fs:10,b:1}));
      o.push(A(158,y+16,200,72,{s:"mut",sw:1.5,hs:5}));
    });
    o.push(R(200,50,22,44,{f:"card",s:"ink",rx:3}), R(200,50,22,15,{f:"a",op:0.8}), R(200,65,22,15,{f:"b",op:0.8}), R(200,80,22,14,{f:"c",op:0.8}));
    o.push(T(211,44,"concat",{fs:9}));
    o.push(A(224,72,252,72,{s:"ink",hs:6}), R(254,52,34,40,{f:"e",rx:4,op:0.8}), T(271,76,"W_O",{fs:10}));
    o.push(T(160,152,"3 heads, 3 different patterns",{fs:10}));

    return o;
  }
};

batch3.posenc = {
  cap: "Each position gets a vector of sines and cosines at different frequencies (fast on top, slow below). The column of values at a position is its unique fingerprint added to the token.",
  draw: function(){
    let o=[], x0=30, w=250, h=20, fr=[8,4,2,1], k;
    fr.forEach(function(f,i){
      const y=22+i*30;
      o.push(L(x0,y+h/2,x0+w,y+h/2,{s:"mut",sw:1,op:0.5}));
      o.push(CURVE(x0,y,w,h,function(t){return 0.5+0.5*Math.sin(2*Math.PI*f*t*0.5);},{s:(["a","b","c","d"] as const)[i],sw:2.5,n:80}));
    });
    const px=x0+w*0.3;
    o.push(L(px,14,px,136,{s:"ink",sw:1.5,dash:"4 3"}));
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
      const x=cx[i]!, a1=ang(p[0]), a2=ang(p[1]);
      o.push(C(x,cy,r,{s:"mut",sw:1.5,op:0.6}), L(x-r-4,cy,x+r+4,cy,{s:"mut",sw:1,op:0.4}), L(x,cy-r-4,x,cy+r+4,{s:"mut",sw:1,op:0.4}));
      o.push(A(x,cy,x+r*Math.cos(a1),cy+r*Math.sin(a1),{s:"d",sw:3,hs:8}));
      o.push(A(x,cy,x+r*Math.cos(a2),cy+r*Math.sin(a2),{s:"a",sw:3,hs:8}));
      const rr=24; o.push(D("M"+(x+rr*Math.cos(a2))+","+(cy+rr*Math.sin(a2))+" A"+rr+","+rr+" 0 0 1 "+(x+rr*Math.cos(a1))+","+(cy+rr*Math.sin(a1)),{s:"c",sw:3}));
      o.push(T(x,cy+r+18,p[2],{fs:10}));
    });
    o.push(T(82+20,40,"q",{f:"d",fs:12,b:1}), T(82-22,36,"k",{f:"a",fs:12,b:1}), T(160,20,"angle = 60° both times",{fs:10,f:"c",b:1}));
    o.push(A(138,80,182,80,{s:"ink",sw:2,hs:6}), T(160,72,"shift",{fs:9}));

    return o;
  }
};

batch3.ffn = {
  cap: "Each token's vector is expanded to a much wider hidden layer (about 4x, or gated SwiGLU), passed through a nonlinearity, then projected back down. Most parameters live here.",
  draw: function(){
    let o=[], i, j;
    o.push(GRID(24,52,4,1,22,14,function(){return {f:"a"};},{gap:2}), T(35,46,"d",{fs:11,b:1}));
    o.push(GRID(126,20,4,4,16,16,function(r,c){return {f:"b",op:(r*4+c)%3===0?0.25:0.9};},{gap:2}), T(160,14,"4d",{fs:11,b:1}));
    o.push(GRID(262,52,4,1,22,14,function(){return {f:"c"};},{gap:2}), T(273,46,"d",{fs:11,b:1}));
    o.push(R(56,48,40,34,{f:"card",s:"mut",sw:1.5,rx:6,dash:"3 3"}));
    o.push(A(50,72,110,72,{s:"ink",sw:2.5,hs:8}), T(80,66,"up W₁",{fs:10}));
    o.push(A(214,72,258,72,{s:"ink",sw:2.5,hs:8}), T(236,66,"down W₂",{fs:10}));
    o.push(T(160,124,"nonlinearity (SwiGLU) between up and down",{fs:10}));
    o.push(T(160,152,"applied to each token independently",{fs:10}));

    return o;
  }
};

batch3.block = {
  cap: "One block: normalize, attention, add the input back (residual); normalize, FFN, add again. The residual stream (left) flows straight through. Stack N of these.",
  draw: function(){
    const o=[];
    o.push(A(160,142,160,112,{s:"mut",sw:2.5,hs:7}));
    o.push(L(160,112,160,12,{s:"mut",sw:2.5}));
    function box(y: number,t: string,f: Colour){ o.push(R(110,y,100,18,{f:f,rx:5}), T(160,y+13,t,{fs:10,f:f==="card"?"ink":"bg"})); }
    box(100,"Norm","card"); box(70,"Attention","a");
    o.push(C(160,50,8,{f:"card",s:"ink"}), T(160,54,"+",{fs:13,b:1}));
    box(34,"","card");

    return o;
  }
};
// rewrite block properly below
batch3.block.draw=function(){
  const o=[];
  o.push(A(60,142,60,16,{s:"mut",sw:3,hs:8}));
  function box(y: number,t: string,f: Colour){ o.push(R(110,y,100,17,{f:f,rx:5,s:f==="card"?"ink":null,sw:1.5}), T(160,y+12.5,t,{fs:10,f:f==="card"?"ink":"bg"})); }
  function add(y: number){ o.push(C(60,y,8,{f:"card",s:"ink",sw:1.5}), T(60,y+4,"+",{fs:12,b:1})); }
  function skip(y1: number,y2: number){ o.push(D("M60,"+y1+" L60,"+y1+" L82,"+y1,{s:"ink",sw:1.5,dash:"3 3"})); }
  o.push(L(60,122,160,122,{s:"ink",sw:1.5,dash:"3 3"}), L(160,122,160,118,{s:"ink",sw:1.5,dash:"3 3"}));
  box(102,"Norm","card"); box(80,"Attention","a"); add(70);
  o.push(L(160,102,160,97,{s:"ink"}), L(160,80,160,70,{s:"ink",sw:1.5}), A(160,70,69,70,{s:"ink",sw:1.5,hs:6}));
  o.push(L(60,70,60,70,{s:"ink"}));
  o.push(L(60,66,160,66,{s:"ink",sw:1.5,dash:"3 3"}));
  box(46,"Norm","card"); box(24,"FFN","b"); add(14);

  return o;
};
batch3.block.draw=function(){
  const o=[];
  o.push(A(50,146,50,10,{s:"mut",sw:3,hs:8}));
  function box(y: number,t: string,f: Colour){ o.push(R(120,y,90,16,{f:f,rx:5,s:f==="card"?"ink":null,sw:1.5}), T(165,y+12,t,{fs:10,f:f==="card"?"ink":"bg"})); }
  function add(y: number){ o.push(C(50,y,8,{f:"card",s:"ink",sw:1.5}), T(50,y+4,"+",{fs:12,b:1})); }
  // sublayer 1
  o.push(L(50,128,165,128,{s:"mut",sw:1.5}), A(165,128,165,116,{s:"ink",sw:1.5,hs:6}));
  box(100,"Norm","card"); o.push(L(165,100,165,94,{s:"ink",sw:1.5}));
  box(78,"Attention","a"); o.push(L(165,78,165,64,{s:"ink",sw:1.5}));
  o.push(A(165,64,59,64,{s:"ink",sw:1.5,hs:6}));
  // skip
  o.push(D("M50,128 L50,128",{s:"mut"}));
  add(64);
  // sublayer 2
  o.push(L(50,48,165,48,{s:"mut",sw:1.5,op:0}));

  return o;
};
batch3.block.draw=function(){
  // two sublayers; residual stream on the left, skip branch off it, add back on
  const o=[], sx=40;
  o.push(A(sx,146,sx,8,{s:"mut",sw:3,hs:8}));
  function box(y: number,t: string,f: Colour){ o.push(R(110,y,100,18,{f:f,rx:5,s:f==="card"?"ink":null,sw:1.5}), T(160,y+13,t,{fs:10,f:f==="card"?"ink":"bg"})); }
  function add(y: number){ o.push(C(sx,y,8,{f:"card",s:"ink",sw:1.5}), T(sx,y+4,"+",{fs:12,b:1})); }
  // FFN sublayer (lower in image? order bottom->top: attention first)
  o.push(L(sx,134,160,134,{s:"ink",sw:1.5}), A(160,134,160,120,{s:"ink",sw:1.5,hs:6}));
  box(102,"Norm","card"); o.push(A(160,102,160,98,{s:"ink",sw:1.5,hs:3}));
  box(80,"Attention","a"); o.push(L(160,80,160,76,{s:"ink",sw:1.5}));
  o.push(L(160,76,160,76,{s:"ink"}));
  o.push(L(160,80,160,72,{s:"ink",sw:1.5}), A(160,72,50,72,{s:"ink",sw:1.5,hs:6}));
  add(72);
  o.push(L(sx,56,160,56,{s:"ink",sw:1.5}), A(160,56,160,46,{s:"ink",sw:1.5,hs:6}));
  box(28,"Norm","card");
  o.push(T(250,60,"×N blocks",{fs:11,b:1}));

  return o;
};
batch3.block.draw=function(){
  const o=[], sx=40;
  o.push(A(sx,148,sx,6,{s:"mut",sw:3,hs:8}));
  function box(y: number,t: string,f: Colour){ o.push(R(110,y,100,16,{f:f,rx:5,s:f==="card"?"ink":null,sw:1.5}), T(160,y+12,t,{fs:10,f:f==="card"?"ink":"bg"})); }
  function add(y: number){ o.push(C(sx,y,8,{f:"card",s:"ink",sw:1.5}), T(sx,y+4,"+",{fs:12,b:1})); }
  // bottom sublayer: Norm -> Attention -> add
  o.push(L(sx,136,160,136,{s:"ink",sw:1.5}), A(160,136,160,122,{s:"ink",sw:1.5,hs:6}));
  box(106,"Norm","card"); box(84,"Attention","a");
  o.push(L(160,106,160,100,{s:"ink",sw:1.5}));
  o.push(L(160,84,160,76,{s:"ink",sw:1.5}), A(160,76,50,76,{s:"ink",sw:1.5,hs:6}));
  add(76);
  // top sublayer: Norm -> FFN -> add
  o.push(L(sx,62,160,62,{s:"ink",sw:1.5}), A(160,62,160,52,{s:"ink",sw:1.5,hs:6}));
  box(36,"Norm","card"); box(14,"FFN","b");
  o.push(L(160,36,160,32,{s:"ink",sw:1.5}));
  o.push(L(160,14,160,6,{s:"ink",sw:1.5}), A(160,6,52,6,{s:"ink",sw:1.5,hs:6}));
  add(6);
  o.push(T(250,60,"×N blocks",{fs:11,b:1}), T(22,112,"residual",{fs:8,f:"mut",a:"m"}));

  return G(o,{x:4,y:10,s:0.92});
};
batch3.block.cap="One block: normalize, attention, add the input back (residual); normalize, FFN, add again. The thick residual stream (left) flows straight up past each sublayer. Stack N of these.";

batch3.transformer = {
  cap: "Original encoder-decoder: the encoder reads the whole input (blue); the decoder (amber) writes the output one token at a time and consults the encoder through cross-attention.",
  draw: function(){
    let o=[], i;
    o.push(R(30,22,80,100,{f:"card",s:"a",sw:2.5,rx:8}), R(190,22,80,100,{f:"card",s:"b",sw:2.5,rx:8}));
    for(i=0;i<3;i++){ o.push(R(40,30+i*30,60,22,{f:"a",rx:4,op:0.8}), R(200,30+i*30,60,22,{f:"b",rx:4,op:0.8})); }
    o.push(A(110,62,190,62,{s:"e",sw:3,hs:9}), T(150,54,"cross-attn",{fs:9,f:"e",b:1}));
    o.push(T(70,18,"Encoder",{fs:11,b:1}), T(230,18,"Decoder",{fs:11,b:1}));
    o.push(TOKS(34,130,["Le","chat"],{w:34,h:16,f:"card",fs:9}), A(70,128,70,124,{s:"ink",hs:3}));
    o.push(TOKS(194,130,["The","cat"],{w:34,h:16,f:"card",fs:9}));

        return o;
  }
};

batch3.unembed = {
  cap: "The final hidden vector is normalized, multiplied by a (vocab x d) matrix, and each vocabulary word gets a logit. Often this matrix is the same table used to embed input tokens.",
  draw: function(){
    let o=[], words=["the","cat","sat","dog","on"], lg=[1.2,3.1,0.4,2.2,-0.5], i;
    o.push(GRID(14,40,5,1,20,14,function(){return {f:"a"};},{gap:2}), T(24,32,"h",{fs:11,b:1}));
    o.push(A(40,70,56,70,{s:"ink",hs:6}), R(58,52,32,36,{f:"card",s:"ink",sw:1.5,rx:5}), T(74,74,"norm",{fs:9}));
    o.push(A(92,70,106,70,{s:"ink",hs:6}));
    o.push(GRID(108,32,5,4,10,14,function(r,c){return {f:"e",op:0.25+0.7*rnd(r*4+c+9)};},{gap:1.5}), T(131,26,"W_U",{fs:10,b:1}));
    o.push(A(164,70,186,70,{s:"ink",hs:6}));
    const mx=3.1;
    words.forEach(function(w,k){ const y=30+k*20, bw=Math.max(3,(lg[k]!+1)*22/1); o.push(R(210,y,bw,14,{f:k===1?"c":"mut",rx:3}), T(206,y+11,w,{a:"e",fs:9}), T(214+bw,y+11,lg[k]!.toFixed(1),{a:"s",fs:9})); });
    o.push(T(240,24,"logits",{fs:10,b:1}));
    o.push(D("M122,112 Q122,128 80,128 L40,128",{s:"e",sw:1.5,dash:"3 3"}), T(160,138,"tied with embedding table",{fs:9,f:"e"}));

    return o;
  }
};

batch3.decoder = {
  cap: "Tokens are embedded, pass up through N causal blocks, and the last position's output predicts the next token. That token is appended and the loop repeats.",
  draw: function(){
    let o=[], i;
    o.push(TOKS(30,112,["The","cat","sat"],{w:40,h:20,f:"card",fs:10}));
    for(i=0;i<3;i++) o.push(A(50+i*44,110,50+i*44,100,{s:"mut",sw:1.5,hs:4}));
    o.push(R(24,56,140,44,{f:"card",s:"ink",sw:1.5,rx:6}));
    for(i=0;i<3;i++) o.push(R(32,62+i*0,0,0,{}));
    for(i=0;i<3;i++) o.push(R(32+i*44,62,36,30,{f:"a",rx:4,op:0.35+0.25*i}));
    o.push(T(94,52,"N causal blocks",{fs:10,b:1}));
    o.push(A(138,56,138,36,{s:"ink",sw:2,hs:6}));
    o.push(R(112,16,52,20,{f:"c",rx:5}), T(138,30,"on",{fs:11,b:1,f:"bg"}));
    o.push(D("M166,26 Q230,26 230,60 Q230,122 160,122 L172,122",{s:"c",sw:2.5,dash:"4 3"}), A(176,122,164,122,{s:"c",sw:2.5,hs:6}));
    o.push(R(176,112,0,0,{}), T(268,70,"feed back:",{fs:10}), T(268,84,"append token,",{fs:10}), T(268,98,"predict again",{fs:10}));

    return o;
  }
};

batch3.encoder = {
  cap: "A random token is hidden ([MASK]) and the model fills it in using context from both sides, since attention here is bidirectional. Good for understanding and embeddings, not for writing.",
  draw: function(){
    let o=[], xs=[20,76,132,188,244], t=["The","[MASK]","sat","on","mat"], i;
    for(i=0;i<5;i++){ o.push(R(xs[i]!,96,48,24,{f:i===1?"b":"card",s:"ink",sw:1.5,rx:5})); o.push(T(xs[i]!+24,112,t[i]!,{fs:10,b:i===1})); }
    o.push(D("M44,92 Q64,60 100,92",{s:"a",sw:0}), A(44,92,82,70,{s:"a",sw:2.5,hs:7}));
    [[44,92],[156,92],[212,92],[268,92]].forEach(function(p,k){ o.push(A(p[0]!,p[1]!,100,76,{s:"a",sw:2.5,hs:6})); });
    o.push(R(78,44,48,22,{f:"b",rx:5}), T(102,59,"cat",{fs:11,b:1,f:"ink"}));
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
      let x0=22+k*100, kvx: number[]=[], i;
      for(i=0;i<c[0];i++) kvx.push(x0+(c[0]===1?33:i*(66/(c[0]-1))));
      for(i=0;i<4;i++){ const qx=x0+i*22; o.push(L(qx,50,kvx[c[2][i]!]!,98,{s:"mut",sw:1.5})); }
      for(i=0;i<4;i++) o.push(C(x0+i*22,44,8,{f:"a",s:"ink",sw:1.5}));
      for(i=0;i<c[0];i++) o.push(R(kvx[i]!-8,98,16,16,{f:"b",s:"ink",sw:1.5,rx:3}));
      o.push(T(x0+33,32,c[1],{fs:11,b:1}), T(x0+33,132,c[0]+" KV",{fs:10}));
    });
    o.push(T(160,152,"cache size: 4 : 2 : 1",{fs:10}));

    return o;
  }
};

batch3.mla = {
  cap: "Instead of caching big K and V (top bars), cache one small latent vector c (green); keys and values are rebuilt from it by up-projections when needed.",
  draw: function(){
    const o=[];
    o.push(GRID(14,50,4,1,22,12,function(){return {f:"card",s:"ink"};},{gap:2}), T(25,44,"h",{fs:11,b:1}));
    o.push(A(40,72,70,72,{s:"ink",hs:6}), T(54,88,"down",{fs:9}));
    o.push(GRID(74,60,2,1,22,12,function(){return {f:"c"};},{gap:2}), T(85,48,"c",{fs:12,b:1,f:"c"}));
    o.push(R(68,54,34,38,{s:"c",sw:2,rx:5,dash:"3 3"}));
    o.push(A(104,66,148,43,{s:"ink",hs:6}), A(104,78,148,110,{s:"ink",hs:6}), T(112,50,"up",{fs:9,a:"m"}));
    o.push(GRID(152,16,4,1,22,12,function(){return {f:"a"};},{gap:2}), T(163,11,"K",{fs:11,b:1}));
    o.push(GRID(152,84,4,1,22,12,function(){return {f:"b"};},{gap:2}), T(163,80,"V",{fs:11,b:1}));
    o.push(T(240,40,"cache full",{fs:10}), R(214,48,64,14,{f:"mut",rx:3}), T(246,74,"K+V: 8 units",{fs:9}));
    o.push(T(240,100,"cache latent",{fs:10}), R(214,108,16,14,{f:"c",rx:3}), T(246,134,"c: 2 units",{fs:9}));

    return o;
  }
};

batch3.sparseattn = {
  cap: "Each row is a token. Instead of looking at everything (full triangle), it sees a sliding window of 3 neighbours (blue) plus a global token 0 (amber), so cost grows with n, not n².",
  draw: function(){
    const o=[], n=10, w=11;
    o.push(GRID(30,16,n,n,w,w,function(r,c){ if(c>r) return {f:"mut",op:0.1}; if(c===0) return {f:"b"}; if(r-c<3) return {f:"a"};

 return {f:"mut",op:0.3}; },{gap:1.5,rx:2}));
    o.push(T(220,50,"window",{fs:10,a:"s",f:"a",b:1}), R(204,42,10,10,{f:"a",rx:2}));
    o.push(T(220,72,"global",{fs:10,a:"s",f:"b",b:1}), R(204,64,10,10,{f:"b",rx:2}));
    o.push(R(204,86,10,10,{f:"mut",op:0.3,rx:2}), T(220,94,"skipped",{fs:10,a:"s"}));
    o.push(T(240,120,"~3n links, not n²",{fs:10}));

    return o;
  }
};

batch3.linattn = {
  cap: "Tokens stream into a fixed-size state matrix S (it only ever gets updated), so memory stays flat. Softmax attention's KV cache grows with every token (bars below).",
  draw: function(){
    let o=[], i;
    for(i=0;i<4;i++) o.push(R(14+i*30,26,24,20,{f:"card",s:"ink",sw:1.5,rx:4}), A(26+i*30,48,26+i*30,56+0,{s:"mut",sw:1.5,hs:4}));
    o.push(R(60,58,60,40,{f:"c",rx:6,op:0.35,s:"c",sw:2}), T(90,84,"S",{fs:16,b:1}));
    o.push(L(30,56,120,56,{s:"c",sw:2}));
    o.push(T(180,60,"S ← S + vᵀk",{fs:11,b:1,a:"s"}), T(180,76,"fixed size",{fs:10,a:"s"}));
    o.push(AXES(20,104,120,34));
    for(i=0;i<6;i++){ o.push(R(28+i*18,138-(i+1)*5,12,(i+1)*5,{f:"mut",rx:2}), R(28+i*18,138-12,12,12,{f:"c",rx:2,op:0.0})); }
    o.push(L(28,126,142,126,{s:"c",sw:3}));
    o.push(T(165,114,"memory vs tokens",{fs:10,a:"s"}), T(165,128,"cache grows (grey)",{fs:9,a:"s"}), T(165,140,"state flat (green)",{fs:9,a:"s",f:"c"}));

    return o;
  }
};

batch3.ssm = {
  cap: "A hidden state h is updated left to right: h_t = A·h_(t-1) + B·x_t. In Mamba the gate (pink dot) depends on the input, deciding how much to keep or overwrite.",
  draw: function(){
    let o=[], xs=[30,100,170,240], i, g=[0.9,0.3,0.8,0.5];
    for(i=0;i<4;i++){
      o.push(R(xs[i]!,62,44,30,{f:"a",rx:7,op:0.5+0.1*i}), T(xs[i]!+22,82,"h"+(i+1),{fs:11,b:1,f:"ink"}));
      if(i<3) o.push(A(xs[i]!+44,77,xs[i+1]!,77,{s:"ink",sw:1+g[i]!*3,hs:6}));
      o.push(A(xs[i]!+22,128,xs[i]!+22,96,{s:"b",sw:2.5,hs:6}), R(xs[i]!+7,128,30,16,{f:"card",s:"ink",sw:1.5,rx:4}), T(xs[i]!+22,140,"x"+(i+1),{fs:10}));
      o.push(A(xs[i]!+22,60,xs[i]!+22,32,{s:"c",sw:2.5,hs:6}), T(xs[i]!+22,26,"y"+(i+1),{fs:10,b:1}));
      if(i<3) o.push(C(xs[i]!+58,77-12,4+g[i]!*4,{f:"d"}));
    }
    o.push(T(160,160,"thicker arrow = keep more memory (input-dependent)",{fs:10}));

    return o;
  }
};

batch3.moe = {
  cap: "A router scores 4 expert FFNs for the token and sends it only to the top 2 (green, weights 0.6 and 0.4). The other experts do no work, so compute stays small while parameters are many.",
  draw: function(){
    let o=[], ex=[0.5,0.1,0.3,0.1], i;
    o.push(R(10,64,30,28,{f:"card",s:"ink",sw:1.5,rx:5}), T(25,82,"tok",{fs:10}));
    o.push(A(40,78,64,78,{s:"ink",hs:6}), R(66,62,44,32,{f:"d",rx:6}), T(88,82,"router",{fs:10,f:"bg"}));
    const sel=[0,2];
    for(i=0;i<4;i++){
      const y=14+i*32, on=sel.includes(i);
      o.push(A(110,78,150,y+12,{s:on?"c":"mut",sw:on?3:1.5,hs:6,op:on?1:0.5,dash:on?null:"3 3"}));
      o.push(R(152,y,56,24,{f:on?"c":"card",s:on?"ink":"mut",sw:1.5,rx:5,op:on?1:0.7}), T(180,y+16,"E"+(i+1),{fs:11,b:1,f:on?"bg":"mut"}));
      if(on) o.push(A(210,y+12,244,78,{s:"c",sw:3,hs:6}), T(232,y+(i===0?4:26),(i===0?"0.6":"0.4"),{fs:10,b:1,f:"c"}));
    }
    o.push(R(246,64,30,28,{f:"card",s:"ink",sw:1.5,rx:5}), T(261,82,"Σ",{fs:14,b:1}));

    return o;
  }
};

batch3.flash = {
  cap: "The huge n x n score matrix is never stored. Q, K, V are processed in tiles that fit in fast on-chip SRAM (amber tile), combining partial softmax results as it goes.",
  draw: function(){
    const o=[], n=6, w=17;
    o.push(GRID(20,20,n,n,w,w,function(r,c){ return (r>>1===1&&c>>1===1)?{f:"b"}:{f:"mut",op:0.28}; },{gap:2,rx:2}));
    o.push(T(20+57,14,"n×n scores",{fs:10}), T(20+57,148,"never fully written",{fs:9,f:"mut"}));
    o.push(R(170,24,74,50,{f:"card",s:"c",sw:2.5,rx:6}), T(207,20,"SRAM (fast)",{fs:10,b:1,f:"c"}));
    o.push(R(180,32,22,22,{f:"b",rx:3}), R(206,32,30,10,{f:"a",rx:2}), R(206,46,30,10,{f:"e",rx:2}));
    o.push(R(170,100,74,28,{f:"mut",op:0.3,rx:6}), T(207,118,"HBM (big, slow)",{fs:10}));
    o.push(A(207,76,207,98,{s:"ink",sw:2,hs:6}), A(214,98,214,78,{s:"ink",sw:2,hs:6}));
    o.push(A(104,50,168,50,{s:"b",sw:2.5,hs:7}));
    o.push(T(270,56,"exact",{fs:10,b:1}), T(270,70,"result",{fs:10}));

    return o;
  }
};

batch3.longctx = {
  cap: "Position interpolation squeezes the long range back into the trained one: with a 4x longer sequence, each position is divided by 4. Training then steps up in stages (4k, 32k, 128k).",
  draw: function(){
    let o=[], i;
    o.push(R(20,22,60,14,{f:"a",rx:3}), T(20,18,"trained: 0..4k",{a:"s",fs:10}));
    o.push(R(20,60,240,14,{f:"b",rx:3,op:0.5}), T(262,86,"target: 0..16k",{a:"e",fs:10}));
    for(i=0;i<=4;i++){ const tx=20+i*60; o.push(L(tx,74,20+i*15,36,{s:"e",sw:1.8,op:0.8}), L(tx,60,tx,74,{s:"ink",sw:1.5})); }
    o.push(T(150,98,"pos ÷ 4 lands inside trained range",{fs:10,f:"e",b:1}));
    ([[4,"4k"],[32,"32k"],[128,"128k"]] as const).forEach(function(s,k){ const bw=Math.max(6,Math.log(s[0])/Math.log(128)*100); o.push(R(60,108+k*10,bw*1.4,7,{f:"c",rx:2,op:0.5+0.25*k}), T(54,115+k*10,s[1],{a:"e",fs:9})); });
    o.push(T(240,128,"staged stages",{fs:9}));

    return o;
  }
};

batch3.vit = {
  cap: "The image is cut into a grid of patches; each patch is flattened into a vector and treated as a token (plus a class token), then fed to the same transformer used for text.",
  draw: function(){
    let o=[], i, cols=["a","b","c","d","e"] as const;
    o.push(R(14,18,70,70,{f:"card",s:"ink",sw:2,rx:3}));
    o.push(GRID(16,20,3,3,22,22,function(r,c){ return {f:cols[(r*3+c)%5],op:0.35+0.5*rnd(r*3+c+1)}; },{gap:2,rx:2}));
    o.push(A(90,53,110,53,{s:"ink",hs:6}), T(100,44,"flatten",{fs:8}));
    o.push(R(114,36,22,34,{f:"mut",op:0.5,rx:3}), T(125,32,"CLS",{fs:9,b:1}));
    for(i=0;i<9;i++) o.push(R(140+i*12,36,10,34,{f:cols[i%5],op:0.35+0.5*rnd(i+1),rx:2}));
    o.push(A(210,74,210,92,{s:"ink",hs:6}));
    o.push(R(120,94,180,26,{f:"card",s:"ink",sw:2,rx:6}), T(210,112,"transformer",{fs:11,b:1}));
    o.push(T(60,106,"9 patches = 9 tokens",{fs:10}));

    return o;
  }
};

batch3.pretrain = {
  cap: "At every position the model predicts a distribution over the next token. The loss is -log of the probability given to the true next word (green); training pushes that bar up.",
  draw: function(){
    let o=[], t=["The","cat","sat","on"], nx=["cat","sat","on","mat"], p=[0.5,0.3,0.6,0.2], i;
    for(i=0;i<4;i++){
      const x=20+i*72;
      o.push(R(x,14,56,20,{f:"card",s:"ink",sw:1.5,rx:4}), T(x+28,28,t[i]!,{fs:10}));
      o.push(A(x+28,36,x+28,50,{s:"mut",sw:1.5,hs:5}));
      o.push(R(x+4,52,48,28,{f:"card",s:"mut",rx:4}));
      const hs=[0.5,0.3,0.2];
      o.push(R(x+9,72-p[i]!*18,10,p[i]!*18,{f:"c",rx:1}), R(x+22,72-(1-p[i]!)*8,10,(1-p[i]!)*8,{f:"mut"}), R(x+35,72-(1-p[i]!)*5,10,(1-p[i]!)*5,{f:"mut"}));
      o.push(A(x+28,84,x+28,98,{s:"mut",sw:1.5,hs:5}));
      o.push(R(x,100,56,20,{f:"c",rx:4,op:0.25,s:"c"}), T(x+28,114,nx[i]!,{fs:10,b:1}));
      o.push(T(x+28,134,"p="+p[i],{fs:9}));
    }
    o.push(T(160,152,"loss = −log p(true next token), averaged",{fs:10}));

    return o;
  }
};

batch3.flops = {
  cap: "Training FLOPs are about 6·N·D: an N-parameter model over D tokens. The area of the rectangle is that cost; 2/6 is the forward pass, 4/6 the backward pass. Example: 7B x 1T tokens = 4.2e22.",
  draw: function(){
    const o=[], x=60, y=26, w=150, h=84;
    o.push(R(x,y,w,h,{f:"card",s:"ink",sw:2,rx:3}));
    o.push(R(x,y,w/3,h,{f:"a",op:0.8,rx:3}), R(x+w/3,y,2*w/3,h,{f:"b",op:0.8,rx:3}));
    o.push(L(x,y+h+10,x+w,y+h+10,{s:"ink",sw:1.5}), T(x+w/2,y+h+24,"D tokens (1T)",{fs:10}));
    o.push(L(x-10,y,x-10,y+h,{s:"ink",sw:1.5}), T(x-14,y+h/2+4,"N",{fs:12,b:1,a:"e"}), T(x-14,y+h/2+16,"7B",{fs:9,a:"e"}));
    o.push(T(x+w/6,y+h/2+4,"2ND",{fs:11,b:1}), T(x+w/3+w/3,y+h/2+4,"4ND",{fs:11,b:1}));
    o.push(T(x+w/6,y-4,"fwd",{fs:9,f:"a"}), T(x+w*2/3,y-4,"backward",{fs:9,f:"b"}));
    o.push(T(260,60,"6·N·D",{fs:14,b:1}), T(260,76,"= 4.2×10²²",{fs:10}));

    return o;
  }
};

batch3.scaling = {
  cap: "Left: on log-log axes loss falls along a straight line as compute grows (a power law). Right: compute-optimal training uses D ~ 20N (green line); small models are deliberately trained far above it (amber).",
  draw: function(){
    let o=[], i;
    o.push(AXES(20,18,130,100));
    o.push(L(26,30,146,100,{s:"mut",sw:2,dash:"5 4"}));
    for(i=0;i<6;i++){ const t=i/5.4; o.push(C(30+t*110,34+t*66+(rnd(i+5)-0.5)*4,4,{f:"a",s:"ink",sw:1})); }
    o.push(T(85,134,"compute (log)",{fs:10}), T(24,14,"loss (log)",{fs:9,a:"s"}));
    o.push(AXES(180,18,130,100));
    o.push(L(184,114,290,38,{s:"c",sw:3}));
    o.push(C(210,38,6,{f:"b",s:"ink",sw:1.5}), C(250,114-0,0,{}));
    o.push(T(222,34,"over-trained",{fs:9,a:"s",f:"b"}), T(246,92,"D = 20N",{fs:10,f:"c",b:1,a:"s"}));
    o.push(T(245,134,"params N (log) →",{fs:10}), T(184,14,"tokens D",{fs:9,a:"s"}));

    return o;
  }
};

batch3.mixedprec = {
  cap: "Fewer bits per number (top) means less memory and faster math. Training keeps an fp32 master copy of the weights, computes forward/backward in bf16, then applies the update to the fp32 copy.",
  draw: function(){
    let o=[], i;
    ([[32,"fp32","mut"],[16,"bf16","a"],[8,"fp8","c"]] as const).forEach(function(b,k){ o.push(R(40,18+k*18,b[0]*3.2,12,{f:b[2],rx:3}), T(36,28+k*18,b[1],{a:"e",fs:10}), T(46+b[0]*3.2,28+k*18,b[0]+" bit",{a:"s",fs:9})); });
    o.push(R(24,86,76,34,{f:"mut",op:0.5,rx:6,s:"ink"}), T(62,107,"fp32 master",{fs:10,b:1}));
    o.push(R(124,86,70,34,{f:"a",rx:6}), T(159,107,"bf16 copy",{fs:10,b:1,f:"bg"}));
    o.push(R(228,86,70,34,{f:"b",rx:6}), T(263,107,"fwd + bwd",{fs:10,b:1}));
    o.push(A(100,98,122,98,{s:"ink",hs:6}), T(111,92,"cast",{fs:8}));
    o.push(A(196,98,226,98,{s:"ink",hs:6}));
    o.push(D("M263,122 Q263,142 160,142 Q62,142 62,124",{s:"c",sw:2.5}), A(62,128,62,122,{s:"c",sw:2.5,hs:6}), T(160,138,"bf16 grads → update fp32",{fs:9,f:"c"}));

    return o;
  }
};

batch3.gradaccum = {
  cap: "Four small micro-batches each compute a gradient; the gradients are summed in a buffer, and the weights are updated only once, as if one batch 4x larger had been used.",
  draw: function(){
    let o=[], i, hs=[10,16,8,14];
    for(i=0;i<4;i++){
      const x=14+i*52;
      o.push(R(x,16,40,22,{f:"card",s:"ink",sw:1.5,rx:4}), T(x+20,31,"mb"+(i+1),{fs:10}));
      o.push(A(x+20,40,x+20,52,{s:"mut",sw:1.5,hs:5}));
      o.push(R(x+14,56,12,hs[i]!+8,{f:"a",rx:2}), T(x+20,100,"g"+(i+1),{fs:9}));
      o.push(A(x+20,102,170,112,{s:"mut",sw:1.5,hs:5,op:0.7}));
    }
    o.push(R(130,112,80,24,{f:"b",rx:6}), T(170,128,"Σ g buffer",{fs:11,b:1}));
    o.push(A(212,124,250,124,{s:"ink",sw:2.5,hs:7}), R(252,110,52,28,{f:"c",rx:6}), T(278,128,"1 step",{fs:11,b:1}));

    return o;
  }
};

batch3.icl = {
  cap: "The prompt holds two worked examples; the frozen model (padlock, no weight updates) sees the pattern English to French and completes the third. The learning happens inside the forward pass.",
  draw: function(){
    const o=[], rows=[["dog","chien"],["cheese","fromage"],["cat","?"]];
    o.push(R(14,20,118,92,{f:"card",s:"ink",sw:2,rx:6}), T(73,16,"prompt",{fs:10,b:1}));
    rows.forEach(function(r,i){ const y=34+i*26; o.push(R(24,y,98,20,{f:i<2?"a":"b",rx:4,op:0.25}), T(30,y+14,r[0]+" → "+r[1],{a:"s",fs:11})); });
    o.push(A(134,66,164,66,{s:"ink",sw:2.5,hs:8}));
    o.push(R(166,32,80,70,{f:"e",rx:8,op:0.8}), T(206,54,"LLM",{fs:14,b:1,f:"bg"}), T(206,72,"weights frozen",{fs:9,f:"bg"}));
    o.push(R(196,88,20,12,{f:"card",rx:3}), D("M200,88 L200,82 Q206,76 212,82 L212,88",{s:"ink",sw:2}));
    o.push(A(248,66,270,66,{s:"ink",sw:2.5,hs:8}), R(272,52,34,28,{f:"c",rx:5}), T(289,71,"chat",{fs:11,b:1}));
    o.push(T(160,140,"no gradient step",{fs:10}));

    return o;
  }
};

batch3.transfer = {
  cap: "Fine-tuning from pretrained weights (green) starts at a much lower loss and reaches a good result with far less data and time than training from random initialization (grey).",
  draw: function(){
    const o=[];
    o.push(AXES(30,16,170,110));
    o.push(CURVE(30,20,170,106,function(t){return 0.12+0.8*Math.exp(-2.2*t);},{s:"mut",sw:3,n:40}));
    o.push(CURVE(30,20,170,106,function(t){return 0.12+0.35*Math.exp(-5*t)-0.0;},{s:"c",sw:3,n:40}));
    o.push(T(120,48,"from scratch",{fs:10,a:"s"}), T(110,98,"pretrained init",{fs:10,a:"s",f:"c",b:1}));
    o.push(T(115,140,"training steps →",{fs:10}), T(34,14,"loss",{fs:10,a:"s"}));
    o.push(R(222,24,84,30,{f:"e",rx:6,op:0.8}), T(264,43,"pretrained",{fs:11,b:1,f:"bg"}));
    o.push(A(264,56,264,76,{s:"ink",sw:2.5,hs:7}), T(264,72,"",{}));
    o.push(R(230,78,68,20,{f:"card",s:"c",sw:2,rx:5}), T(264,92,"small data",{fs:10}));
    o.push(A(264,100,264,112,{s:"ink",sw:2.5,hs:6}), R(222,112,84,20,{f:"c",rx:5}), T(264,126,"task model",{fs:10,b:1}));

    return o;
  }
};
