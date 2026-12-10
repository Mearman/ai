import { nth, lengthOrOne, DET, R, C, E, L, P, D, A, T, GRID, BARS, CURVE, AXES, rnd, type Visual, type Point, type Colour } from "./helpers";

export const batch1: Record<string, Visual> = {};

function head([x,y]: Point,[dx,dy]: Point,col?: Colour){ const l=lengthOrOne(dx,dy), ux=dx/l, uy=dy/l; const bx=x-ux*8,by=y-uy*8,px=-uy*4.5,py=ux*4.5;

  return P([[x,y],[bx+px,by+py],[bx-px,by-py]],{closed:true,f:col??"ink"}); }
function clamp(v: number,a: number,b: number){ return Math.max(a,Math.min(b,v)); }

batch1.linalg = {
  cap: "A matrix times a vector: each output entry is the dot product of one matrix row with the vector (here 2*1 + 1*2 + 0*3 = 4). Stacked dot products are what every neural-network layer computes.",
  draw: function(){
    const W=[[1,0,2],[2,1,0],[0,1,1]], x=[1,2,3], y=[7,4,5], out=[];
    out.push(GRID({ x: 30, y: 36, rows: 3, cols: 3, cw: 26, ch: 26 },function(r,c){ return {f:"a",op:0.2+0.2*nth(nth(W, r), c),t:nth(W, r)[c],fs:11}; }));
    out.push(GRID({ x: 146, y: 36, rows: 3, cols: 1, cw: 26, ch: 26 },function(r){ return {f:"b",op:0.35+0.15*r,t:x[r],fs:11}; }));
    out.push(GRID({ x: 214, y: 36, rows: 3, cols: 1, cw: 26, ch: 26 },function(r){ return {f:"c",op:0.3+0.1*r,t:y[r],fs:11}; }));
    out.push(T(70,28,"W",{fs:13,b:1}), T(159,28,"x",{fs:13,b:1}), T(227,28,"Wx",{fs:13,b:1}));
    out.push(T(128,62,"×",{fs:20}), T(194,62,"=",{fs:20}));
    out.push(R({ x: 27, y: 61.5, w: 87, h: 31 },{s:"ink",sw:2,rx:4,dash:"4 3"}));
    out.push(R({ x: 143, y: 33, w: 32, h: 87 },{s:"ink",sw:2,rx:4,dash:"4 3"}));
    out.push(R({ x: 211, y: 61.5, w: 32, h: 31 },{s:"ink",sw:2,rx:4,dash:"4 3"}));
    out.push(T(160,134,"row · x  =  2·1 + 1·2 + 0·3  =  4",{fs:11}));
    out.push(T(160,152,"dot product = multiply pairs, then add",{fs:10,f:"mut"}));

    return out;
  }
};

batch1.calc = {
  cap: "The derivative is the slope of the tangent: a tiny step dx (amber) changes the output by dy (green) = slope * dx. The chain rule multiplies such slopes along a chain of functions.",
  draw: function(){
    const out=[], ax=30, ay=20, w=260, h=105;
    out.push(AXES({ x: ax, y: ay, w, h }));
    out.push(CURVE({ x: ax, y: ay, w, h },function(t){return t*t;},{s:"a",sw:3}));
    const px=186, py=87.2, m=-0.4846;
    out.push(L({ x1: 120, y1: py+m*(120-px), x2: 270, y2: py+m*(270-px) },{s:"d",sw:2}));
    out.push(L({ x1: px, y1: py, x2: 226, y2: py },{s:"b",sw:3}), L({ x1: 226, y1: py, x2: 226, y2: py+m*40 },{s:"c",sw:3}));
    out.push(C(px,py,4.5,{f:"ink"}));
    out.push(T(206,104,"dx",{fs:11,f:"b",b:1}), T(236,80,"dy",{fs:11,f:"c",b:1}));
    out.push(T(52,40,"loss(w)",{fs:11,a:"s"}), T(104,136,"tangent slope = dy/dx",{fs:10,f:"d",a:"s"}));
    out.push(T(160,156,"chain rule: dL/dx = dL/dg · dg/dx",{fs:10,f:"mut"}));

    return out;
  }
};

batch1.prob = {
  cap: "Areas are probabilities: P(rain)=0.3 sets the column width, P(umbrella | rain)=0.8 sets the height inside it, and their product is the joint area. All four areas sum to 1.",
  draw: function(){
    const out=[], x0=24,y0=26,W=150,H=100, wr=0.3*W, ws=0.7*W;
    out.push(R({ x: x0, y: y0, w: wr, h: 0.8*H },{f:"b",s:"bg",sw:1.5}), R({ x: x0, y: y0+0.8*H, w: wr, h: 0.2*H },{f:"mut",op:0.5,s:"bg",sw:1.5}));
    out.push(R({ x: x0+wr, y: y0, w: ws, h: 0.1*H },{f:"b",s:"bg",sw:1.5}), R({ x: x0+wr, y: y0+0.1*H, w: ws, h: 0.9*H },{f:"mut",op:0.5,s:"bg",sw:1.5}));
    out.push(R({ x: x0, y: y0, w: W, h: H },{s:"ink",sw:2}));
    out.push(T(x0+wr/2,y0-5,"rain .3",{fs:10}), T(x0+wr+ws/2,y0-5,"sun .7",{fs:10}));
    out.push(T(x0+wr/2,y0+0.4*H+4,".24",{fs:11}), T(x0+wr/2,y0+0.9*H+4,".06",{fs:10}), T(x0+wr+ws/2,y0+0.55*H+4,".63",{fs:12}), T(x0+wr+ws/2,y0+0.1*H-1.5,".07",{fs:9}));
    out.push(R({ x: 196, y: 38, w: 10, h: 10 },{f:"b"}), T(212,47,"umbrella",{a:"s",fs:10}), R({ x: 196, y: 56, w: 10, h: 10 },{f:"mut",op:0.5}), T(212,65,"no umbrella",{a:"s",fs:10}));
    out.push(T(196,92,"P(rain, umb.)",{a:"s",fs:10}), T(196,106,"= P(rain)·P(umb | rain)",{a:"s",fs:10}), T(196,120,"= 0.3 × 0.8 = 0.24",{a:"s",fs:10,b:1}));
    out.push(T(160,152,"joint = marginal × conditional;  areas sum to 1",{fs:10,f:"mut"}));

    return out;
  }
};

batch1.stats = {
  cap: "Single samples (blue) scatter widely around the true mean; the average of n=5 samples (green) is much tighter, by a factor of sqrt(5). Averaging more data shrinks sampling noise.",
  draw: function(){
    const out=[], x=20,w=280,y=20,h=105, s=0.17, g=function(t: number,sg: number){return Math.exp(-Math.pow((t-0.5)/sg,2)/2);};
    out.push(L({ x1: x, y1: y+h, x2: x+w, y2: y+h },{s:"mut",sw:1.5}));
    out.push(CURVE({ x, y, w, h },function(t){return 0.45*g(t,s);},{s:"a",sw:2.5}));
    out.push(CURVE({ x, y, w, h },function(t){return g(t,s/Math.sqrt(5));},{s:"c",sw:2.5}));
    out.push(L({ x1: 160, y1: y+4, x2: 160, y2: y+h+8 },{s:"ink",sw:1.5,dash:"4 3"}));
    for(let i=0;i<6;i++){ const t=0.5+(rnd(i+11)-0.5)*0.62; out.push(C(x+t*w,y+h+9,4,{f:"a"})); }
    out.push(C(x+0.5*w+6,y+h+9,4,{f:"c",s:"ink",sw:1}));
    out.push(T(8,34,"samples",{a:"s",f:"a",fs:10,b:1}), T(8,48,"spread σ",{a:"s",f:"a",fs:10}));
    out.push(T(204,34,"mean of 5",{a:"s",f:"c",fs:10,b:1}), T(204,48,"spread σ/√5",{a:"s",f:"c",fs:10}));
    out.push(T(166,16,"true mean",{a:"s",fs:9,f:"mut"}));
    out.push(T(160,160,"more samples, narrower estimate",{fs:10,f:"mut"}));

    return out;
  }
};

batch1.info = {
  cap: "Entropy is the average surprise (-log2 p) in bits. A uniform 4-way choice needs 2 bits; a peaked distribution is more predictable and needs only about 1.36 bits.",
  draw: function(){
    const out=[], u=[.25,.25,.25,.25], k=[.7,.1,.1,.1];
    function H(p: readonly number[]){return -p.reduce(function(a: number,v: number){return a+v*Math.log(v)/Math.LN2;},0);}
    out.push(BARS({ x: 24, y: 25, w: 124, h: 90 },u,{f:"a",max:0.7,gap:8}), BARS({ x: 172, y: 25, w: 124, h: 90 },k,{f:"e",max:0.7,gap:8}));
    out.push(T(86,134,"uniform: H = "+H(u).toFixed(2)+" bits",{fs:11,b:1}), T(234,134,"peaked: H = "+H(k).toFixed(2)+" bits",{fs:11,b:1}));
    out.push(T(160,154,"H = −Σ p · log₂ p   (average surprise)",{fs:10,f:"mut"}));

    return out;
  }
};

batch1.optim = {
  cap: "Contours are equal-loss rings. The gradient (pink) points uphill, so we step the opposite way (green), toward the minimum. Too large a step overshoots and zig-zags across the narrow valley.",
  draw: function(){
    const out=[], cx=160, cy=80;
    [20,45,70,95].forEach(function(r){ out.push(E({ x: cx, y: cy, rx: r, ry: r/2 },{s:"mut",sw:1.5,op:0.9})); });
    let dx=-65, dy=-28; const pts: Point[]=[[cx+dx,cy+dy]];
    for(let i=0;i<4;i++){ dx=dx-0.6*dx/2; dy=dy-0.6*2*dy; pts.push([cx+dx,cy+dy]); }
    out.push(P(pts,{s:"mut",sw:1.5,dash:"3 3"}));
    pts.forEach(function(p,i){ out.push(C(p[0],p[1],i?3:4.5,{f:i?"mut":"ink"})); });
    out.push(A({ x1: 95, y1: 52, x2: 81, y2: 28 },{s:"d",sw:3}), A({ x1: 95, y1: 52, x2: 109, y2: 76 },{s:"c",sw:3}));
    out.push(C(cx,cy,4.5,{f:"c",s:"ink",sw:1.5}), T(cx+12,cy+4,"min",{a:"s",fs:10}));
    out.push(T(8,150,"gradient: steepest uphill",{a:"s",f:"d",fs:10,b:1}), T(8,165,"step = − η · gradient (downhill)",{a:"s",f:"c",fs:10,b:1}));

    return out;
  }
};

batch1.numerics = {
  cap: "Each format splits its bits into sign, exponent (range) and mantissa (precision). bf16 keeps fp32's range with far fewer bits; fp8 has very little of both, so careful scaling is needed.",
  draw: function(){
    const out=[], u=5.2, x0=58, rows=[["fp32",1,8,23,"±3e38 · 7 digits"],["bf16",1,8,7,"±3e38 · 2 digits"],["fp16",1,5,10,"±65504 · 3 digits"],["fp8",1,4,3,"±448 · 1 digit"]] as const;
    rows.forEach(function(r,i){
      const y=22+i*27; let x=x0;
      out.push(T(x0-6,y+14,r[0],{a:"e",fs:11,b:1}));
      out.push(R({ x, y, w: r[1]*u, h: 18 },{f:"d",s:"ink",sw:1.2})); x+=r[1]*u;
      out.push(R({ x, y, w: r[2]*u, h: 18 },{f:"b",s:"ink",sw:1.2})); x+=r[2]*u;
      out.push(R({ x, y, w: r[3]*u, h: 18 },{f:"a",s:"ink",sw:1.2})); x+=r[3]*u;
      out.push(T(x+6,y+13,r[4],{a:"s",fs:9}));
    });
    out.push(DET([R({ x: 58, y: 134, w: 10, h: 10 },{f:"d"}), T(72,143,"sign",{a:"s",fs:9}), R({ x: 110, y: 134, w: 10, h: 10 },{f:"b"}), T(124,143,"exponent = range",{a:"s",fs:9}), R({ x: 210, y: 134, w: 10, h: 10 },{f:"a"}), T(224,143,"mantissa = precision",{a:"s",fs:9})]));

    return out;
  }
};

batch1.lowrank = {
  cap: "A big 8x8 matrix (64 numbers) is approximated by a tall 8x2 times a wide 2x8 matrix (32 numbers). The singular values on the right drop fast, so keeping the first two captures most of the matrix.",
  draw: function(){
    const out=[];
    const u1=function(r: number){return .5+.45*Math.sin(r*1.3);}, v1=function(c: number){return .5+.45*Math.cos(c*1.1);}, u2=function(r: number){return .5+.45*Math.cos(r*.8+1);}, v2=function(c: number){return .5+.45*Math.sin(c*.9+2);};
    out.push(GRID({ x: 14, y: 38, rows: 8, cols: 8, cw: 8, ch: 8 },function(r,c){ return {f:"a",op:0.1+0.85*clamp((u1(r)*v1(c)+.5*u2(r)*v2(c))/1.0,0,1)}; },{gap:1,rx:1}));
    out.push(T(50,30,"W  8×8",{fs:10,b:1}), T(100,76,"≈",{fs:22}));
    out.push(GRID({ x: 116, y: 38, rows: 8, cols: 2, cw: 10, ch: 8 },function(r,c){ return {f:"b",op:0.15+0.8*(c?u2(r):u1(r))*0.9}; },{gap:1,rx:1}), T(126,30,"U 8×2",{fs:10,b:1}));
    out.push(T(150,76,"×",{fs:20}));
    out.push(GRID({ x: 162, y: 38, rows: 2, cols: 8, cw: 8, ch: 10 },function(r,c){ return {f:"c",op:0.15+0.8*(r?v2(c):v1(c))*0.9}; },{gap:1,rx:1}), T(198,30,"V 2×8",{fs:10,b:1}));
    out.push(BARS({ x: 246, y: 38, w: 56, h: 72 },[1,.55,.2,.1,.05],{f:["b","b","mut","mut","mut"] as const,gap:4,max:1}));
    out.push(T(274,30,"singular values",{fs:9}), T(262,124,"keep",{fs:9,f:"b"}));
    out.push(T(100,128,"64 numbers  →  2 × (8+8) = 32",{fs:11}));

    return out;
  }
};

batch1.symbols = {
  cap: "The same word cut at three levels: one word-token, three subwords, or eleven characters. Smaller units mean a tiny vocabulary but long sequences; bigger units mean short sequences but a huge vocabulary.",
  draw: function(){
    const out=[], x0=56, cw=20, word="unhappiness";
    out.push(R({ x: x0, y: 24, w: 220, h: 24 },{f:"a",op:0.35,s:"a",sw:1.5,rx:4}), T(x0+110,41,word,{fs:12}));
    ([["un",2],["happi",5],["ness",4]] as const).reduce(function(x,p){ out.push(R({ x: x+1, y: 60, w: p[1]*cw-2, h: 24 },{f:"e",op:0.35,s:"e",sw:1.5,rx:4}), T(x+p[1]*cw/2,77,p[0],{fs:12}));

 return x+p[1]*cw; },x0);
    word.split("").forEach(function(ch,i){ out.push(R({ x: x0+i*cw+1, y: 96, w: cw-2, h: 24 },{f:"b",op:0.4,s:"b",sw:1.5,rx:3}), T(x0+i*cw+cw/2,113,ch,{fs:11})); });
    out.push(T(50,41,"word",{a:"e",fs:10,b:1}), T(50,77,"subword",{a:"e",fs:10,b:1}), T(50,113,"char",{a:"e",fs:10,b:1}));
    out.push(T(284,41,"1",{a:"s",fs:12,b:1}), T(284,77,"3",{a:"s",fs:12,b:1}), T(284,113,"11",{a:"s",fs:12,b:1}));
    out.push(T(160,140,"vocabulary:  huge   ·   ~50k   ·   ~100",{fs:10,f:"mut"}), T(160,156,"tokens per word:  1  ·  3  ·  11",{fs:10,f:"mut"}));

    return out;
  }
};

batch1.autoreg = {
  cap: "Each row predicts the next token (green, dashed) from all tokens before it (blue). Multiplying these step-by-step conditional probabilities gives the probability of the whole sentence.",
  draw: function(){
    const out=[], toks=["The","cat","sat","on","mat"], w=34, g=4;
    for(let i=0;i<4;i++){
      const y=18+i*29;
      for(let j=0;j<=i;j++) out.push(R({ x: 12+j*(w+g), y, w, h: 20 },{f:"a",op:0.3,s:"a",sw:1.5,rx:4}), T(12+j*(w+g)+w/2,y+14,nth(toks, j),{fs:10}));
      out.push(R({ x: 12+(i+1)*(w+g), y, w, h: 20 },{f:"c",op:0.45,s:"c",sw:2,rx:4,dash:"4 2"}), T(12+(i+1)*(w+g)+w/2,y+14,nth(toks, i+1),{fs:10,b:1}));
      out.push(T(206,y+14,"P("+nth(toks, i+1)+" | "+toks.slice(0,i+1).join(" ")+")",{a:"s",fs:9}));
    }
    out.push(T(160,146,"P(sentence) = product of the P(…) above",{fs:10,f:"mut"}));

    return out;
  }
};

batch1.ngram = {
  cap: "A trigram model looks only at the last two tokens (blue) and reads next-token probabilities from raw counts. A continuation never seen in training gets probability exactly 0: the sparsity problem.",
  draw: function(){
    const out=[], t=["the","cat","sat","on","the"], w=38, g=5, x0=20;
    t.forEach(function(s,i){ const hi=i>=3; out.push(R({ x: x0+i*(w+g), y: 20, w, h: 22 },{f:hi?"a":"card",op:hi?0.45:1,s:hi?"a":"ink",sw:1.5,rx:4}), T(x0+i*(w+g)+w/2,35,s,{fs:10})); });
    out.push(R({ x: x0+5*(w+g), y: 20, w, h: 22 },{f:"c",op:0.4,s:"c",sw:2,rx:4,dash:"4 2"}), T(x0+5*(w+g)+w/2,36,"?",{fs:13,b:1}));
    out.push(L({ x1: 149, y1: 48, x2: 230, y2: 48 },{s:"a",sw:2}), A({ x1: 189, y1: 48, x2: 189, y2: 64 },{s:"a",sw:2}));
    const cnt=[5,3,1,0], nm=["mat","floor","hat","sky"], bw=27, gp=14, bx=60;
    out.push(BARS({ x: bx, y: 68, w: 150, h: 56 },cnt,{f:["c","c","c","d"] as const,gap:gp,max:5}));
    cnt.forEach(function(c,i){ const x=bx+i*(bw+gp)+bw/2; out.push(T(x,121-(c/5*56),String(c),{fs:10,b:1}), T(x,136,nth(nm, i),{fs:10}), T(x,149,(c/9).toFixed(2),{fs:9,f:"mut"})); });
    out.push(T(216,102,"never seen:",{a:"s",fs:10,f:"d"}), T(216,115,"P = 0",{a:"s",fs:11,f:"d",b:1}));

    return out;
  }
};

batch1.bpe = {
  cap: "Start from characters and repeatedly merge the most frequent adjacent pair into a new vocabulary symbol: l+o becomes lo, then lo+w becomes low. Amber marks the pair about to merge, green the new token.",
  draw: function(){
    const out=[], w=34, g=4, x0=50;
    function bx(i: number){return x0+i*(w+g);}
    ["l","o","w","e","r"].forEach(function(s,i){ out.push(R({ x: bx(i), y: 22, w, h: 24 },{f:i<2?"b":"card",op:i<2?0.5:1,s:"ink",sw:1.5,rx:4}), T(bx(i)+w/2,39,s,{fs:12})); });
    out.push(R({ x: bx(0), y: 60, w: 2*w+g, h: 24 },{f:"c",op:0.5,s:"ink",sw:1.5,rx:4}), T(bx(0)+w+g/2,77,"lo",{fs:12}));
    ["w","e","r"].forEach(function(s,i){ out.push(R({ x: bx(i+2), y: 60, w, h: 24 },{f:i===0?"b":"card",op:i===0?0.5:1,s:"ink",sw:1.5,rx:4}), T(bx(i+2)+w/2,77,s,{fs:12})); });
    out.push(R({ x: bx(0), y: 98, w: 3*w+2*g, h: 24 },{f:"c",op:0.5,s:"ink",sw:1.5,rx:4}), T(bx(0)+(3*w+2*g)/2,115,"low",{fs:12}));
    ["e","r"].forEach(function(s,i){ out.push(R({ x: bx(i+3), y: 98, w, h: 24 },{f:"card",s:"ink",sw:1.5,rx:4}), T(bx(i+3)+w/2,115,s,{fs:12})); });
    out.push(A({ x1: 100, y1: 48, x2: 100, y2: 58 },{s:"mut",sw:2,hs:6}), A({ x1: 100, y1: 86, x2: 100, y2: 96 },{s:"mut",sw:2,hs:6}));
    out.push(T(110,56,"merge most frequent pair",{a:"s",fs:9,f:"mut"}));
    out.push(T(8,39,"chars",{a:"s",fs:9}), T(8,77,"merge 1",{a:"s",fs:9}), T(8,115,"merge 2",{a:"s",fs:9}));
    out.push(T(246,39,"5 tokens",{a:"s",fs:10}), T(246,77,"4 tokens",{a:"s",fs:10}), T(246,115,"3 tokens",{a:"s",fs:10}));
    out.push(T(160,140,"new vocabulary entries:  lo,  low",{fs:10,f:"mut"}));

    return out;
  }
};

batch1.embed = {
  cap: "A token ID selects one row of a learned table: that row is the token's vector. Training places similar tokens (cat, dog) close together and unrelated ones (car, bus) far away.",
  draw: function(){
    const out=[], row=3;
    out.push(R({ x: 6, y: 64, w: 40, h: 24 },{f:"card",s:"ink",sw:1.5,rx:4}), T(26,80,"cat",{fs:11}), T(26,58,"id 3",{fs:9,f:"mut"}));
    out.push(A({ x1: 47, y1: 76, x2: 66, y2: 76 },{s:"ink",sw:2,hs:6}));
    out.push(GRID({ x: 70, y: 28, rows: 6, cols: 3, cw: 16, ch: 14 },function(r,c){ return {f:r===row?"b":"a",op:r===row?0.8:0.15+0.5*rnd(r*3+c+1)}; },{gap:1.5}));
    out.push(R({ x: 67.5, y: 27.5+row*15.5-1.5, w: 56, h: 17 },{s:"ink",sw:2,rx:3}));
    out.push(T(98,20,"table",{fs:10}));
    out.push(A({ x1: 128, y1: 81, x2: 168, y2: 81 },{s:"ink",sw:2,hs:6}));
    out.push(R({ x: 172, y: 24, w: 132, h: 104 },{f:"card",s:"mut",sw:1.5,rx:6}));
    ([[216,52,"cat","a"],[236,42,"kitten","a"],[200,72,"dog","a"],[270,100,"car","b"],[288,85,"truck","b"],[262,116,"bus","b"]] as const).forEach(function(p){
      out.push(C(p[0],p[1],5,{f:p[3],s:"ink",sw:1})); out.push(T(p[0]+(p[0]>280?-8:8),p[1]+(p[0]>280?-8:4),p[2],{a:p[0]>280?"e":"s",fs:9}));
    });
    out.push(T(238,141,"vector space (2-D view)",{fs:9,f:"mut"}));

    return out;
  }
};

batch1.w2v = {
  cap: "Skip-gram: the centre word (amber) is trained to predict the words in a window around it (green). Words that appear in similar contexts end up with similar vectors.",
  draw: function(){
    const out=[], t=["the","quick","brown","fox","jumps","over"], w=42, g=3, x0=26, y=108, c=3;
    function cxs(i: number){return x0+i*(w+g)+w/2;}
    t.forEach(function(s,i){ const ctx=i!==c&&Math.abs(i-c)<=2; out.push(R({ x: x0+i*(w+g), y, w, h: 22 },{f:i===c?"b":(ctx?"c":"card"),op:i===c?0.8:(ctx?0.5:1),s:ctx||i===c?"ink":"mut",sw:1.5,rx:4}), T(cxs(i),y+15,s,{fs:10})); });
    [1,2,4,5].forEach(function(i){ const dx=Math.abs(cxs(i)-cxs(c)), mx=(cxs(i)+cxs(c))/2;
      out.push(D("M"+String(cxs(c))+","+String(y-2)+" Q"+String(mx)+","+String(y-2-dx*1.05)+" "+String(cxs(i))+","+String(y-2),{s:"c",sw:2.5}));
      out.push(head([cxs(i),y-2],[cxs(i)-mx,dx*1.05],"c")); });
    out.push(T(160,30,"centre word predicts its neighbours",{fs:10,b:1}));
    out.push(T(160,150,"window = ±2 words",{fs:10,f:"mut"}));

    return out;
  }
};

batch1.corpus = {
  cap: "A pretraining corpus is a mixture of sources; web crawl dominates by volume while code, books, reference and papers are smaller slices. Total size is on the order of trillions of tokens (mix shown is illustrative).",
  draw: function(){
    const out=[], segs=[["web",70,"a"],["code",12,"c"],["books",8,"b"],["wiki",5,"e"],["papers",5,"d"]] as const; let x=20;
    for(let i=0;i<14;i++) out.push(R({ x: 20+i*20.6, y: 22, w: 14, h: 18 },{f:"card",s:"mut",sw:1.2,rx:2,op:1-i*0.04}), L({ x1: 23+i*20.6, y1: 28, x2: 31+i*20.6, y2: 28 },{s:"mut",sw:1.5}), L({ x1: 23+i*20.6, y1: 34, x2: 31+i*20.6, y2: 34 },{s:"mut",sw:1.5}));
    out.push(T(160,58,"≈ 10¹³ tokens of text",{fs:11,b:1}));
    segs.forEach(function(s){ const w=2.8*s[1]; out.push(R({ x, y: 68, w, h: 32 },{f:s[2],s:"bg",sw:1.5})); x+=w; });
    segs.forEach(function(s,i){ const px=20+(i%3)*100, py=i<3?118:134; out.push(DET([R({ x: px, y: py-9, w: 10, h: 10 },{f:s[2]}), T(px+14,py,s[0]+" "+String(s[1])+"%",{a:"s",fs:10})])); });

    return out;
  }
};

batch1.curation = {
  cap: "Raw documents pass through filters: remove exact or near duplicates (pink), then drop low-quality text (amber). What remains is mixed in chosen proportions (right bars). 20 documents become 10.",
  draw: function(){
    const out=[], dup: Record<number,number>={2:1,7:1,11:1,17:1}, low: Record<number,number>={0:1,5:1,9:1,13:1,15:1,19:1}, xs=[12,86,160];
    xs.forEach(function(x0,s){
      out.push(GRID({ x: x0, y: 40, rows: 4, cols: 5, cw: 9, ch: 9 },function(r,c){ const i=r*5+c, isd=dup[i]!==undefined, isl=low[i]!==undefined;
        if(s>=1&&isd) return {f:"none",s:"mut",sw:1,op:0.7};
        if(s>=2&&isl) return {f:"none",s:"mut",sw:1,op:0.7};

        return {f:isd?"d":(isl?"b":"a")}; },{gap:2,rx:1.5}));
      if(s<2) out.push(A({ x1: x0+57, y1: 60, x2: x0+72, y2: 60 },{s:"mut",sw:2,hs:6}));
    });
    out.push(A({ x1: 222, y1: 60, x2: 240, y2: 60 },{s:"mut",sw:2,hs:6}));
    out.push(BARS({ x: 246, y: 38, w: 56, h: 48 },[5,3,2],{f:["a","c","e"] as const,gap:5,max:5}));
    out.push(T(40,28,"raw 20",{fs:10}), T(114,28,"dedup: 16",{fs:10}), T(188,28,"quality: 10",{fs:10}), T(274,28,"mix",{fs:10}));
    out.push(T(40,106,"duplicates",{fs:9,f:"d"}), T(114,106,"low quality",{fs:9,f:"b"}), T(274,106,"web·code·books",{fs:9}));
    out.push(DET([R({ x: 14, y: 120, w: 10, h: 10 },{f:"d"}), T(28,129,"duplicate",{a:"s",fs:9}), R({ x: 94, y: 120, w: 10, h: 10 },{f:"b"}), T(108,129,"low quality",{a:"s",fs:9}), R({ x: 188, y: 120, w: 10, h: 10 },{f:"a"}), T(202,129,"kept",{a:"s",fs:9})]));

    return out;
  }
};

batch1.template = {
  cap: "Each message in the conversation (left) is wrapped in reserved role tokens (pink) and flattened into one token sequence (right). The model only ever sees this stream of IDs.",
  draw: function(){
    const out=[], cards=[["system","e"],["user","a"],["assistant","c"]] as const, ch=[["<sys>"],["<user>"],["<asst>"]];
    cards.forEach(function(c,i){
      const y=24+i*38;
      out.push(R({ x: 8, y, w: 80, h: 26 },{f:c[1],op:0.3,s:c[1],sw:2,rx:6}), T(48,y+17,c[0],{fs:11}));
      out.push(R({ x: 130, y, w: 38, h: 26 },{f:"d",op:0.55,s:"d",sw:1.5,rx:4}), T(149,y+17,nth(nth(ch, i), 0),{fs:9}));
      out.push(R({ x: 172, y, w: 30, h: 26 },{f:c[1],op:0.4,s:c[1],sw:1.5,rx:4}), R({ x: 206, y, w: 30, h: 26 },{f:c[1],op:0.4,s:c[1],sw:1.5,rx:4}), R({ x: 240, y, w: 30, h: 26 },{f:c[1],op:0.2,s:c[1],sw:1.5,rx:4,dash:"3 2"}));
      out.push(R({ x: 274, y, w: 34, h: 26 },{f:"d",op:0.55,s:"d",sw:1.5,rx:4}), T(291,y+17,"<end>",{fs:9}));
    });
    out.push(A({ x1: 92, y1: 76, x2: 126, y2: 76 },{s:"ink",sw:2.5,hs:7}));
    out.push(T(110,66,"flatten",{fs:9,f:"mut"}));
    out.push(T(220,18,"token stream",{fs:10,b:1}));
    out.push(T(160,150,"special tokens mark who is speaking; read top to bottom",{fs:10,f:"mut"}));

    return out;
  }
};

batch1.mle = {
  cap: "For 7 heads in 10 coin flips, the likelihood of the data as a function of the coin bias θ peaks at θ = 0.7: the parameter that makes the observed data most probable.",
  draw: function(){
    const out=[], mx=Math.pow(.7,7)*Math.pow(.3,3), ax=30, ay=20, w=260, h=105;
    out.push(AXES({ x: ax, y: ay, w, h }));
    out.push(CURVE({ x: ax, y: ay, w, h },function(t){return Math.pow(t,7)*Math.pow(1-t,3)/mx;},{s:"a",sw:3}));
    out.push(L({ x1: ax+0.7*w, y1: ay+2, x2: ax+0.7*w, y2: ay+h },{s:"c",sw:2,dash:"4 3"}), C(ax+0.7*w,ay,5,{f:"c",s:"ink",sw:1.5}));
    for(let i=0;i<10;i++) out.push(C(48+i*13,48,4.5,i<7?{f:"b",s:"ink",sw:1.2}:{f:"card",s:"ink",sw:1.2}));
    out.push(T(48,32,"7 heads, 3 tails",{a:"s",fs:10}), T(296,40,"best",{a:"e",fs:10,f:"c",b:1}), T(296,53,"θ = 0.7",{a:"e",fs:10,f:"c",b:1}));
    out.push(T(160,140,"θ = P(heads)",{fs:10}), T(36,18,"likelihood",{a:"s",fs:9,f:"mut"}));

    return out;
  }
};

batch1.softmax = {
  cap: "Raw scores (logits) on the left become probabilities on the right: exponentiate, then divide by the total, so every value is positive and they sum to 1. The biggest logit takes most of the mass.",
  draw: function(){
    const logits=[2.0,1.0,0.1,-1.0], ex=logits.map(Math.exp), sum=ex.reduce(function(a,b){return a+b;},0), p=ex.map(function(v){return v/sum;}), out=[];
    out.push(T(76,20,"logits",{fs:12,b:1}), T(244,20,"softmax(logits)",{fs:12,b:1}));
    logits.forEach(function(v,i){
      const y=32+i*25;
      out.push(R({ x: 40, y, w: Math.max(4,(v+1.5)*22), h: 16 },{f:"mut",rx:3}), T(34,y+12,v.toFixed(1),{a:"e",fs:10}));
      out.push(R({ x: 200, y, w: nth(p, i)*100, h: 16 },{f:"a",rx:3}), T(204+nth(p, i)*100,y+12,nth(p, i).toFixed(2),{a:"s",fs:10}));
    });
    out.push(A({ x1: 140, y1: 78, x2: 190, y2: 78 },{s:"ink",sw:2.5}), T(165,70,"exp, ÷ sum",{fs:9,f:"mut"}));
    out.push(T(244,142,"Σ = 1.00",{fs:11,b:1}));

    return out;
  }
};

batch1.xent = {
  cap: "Loss = -ln p of the correct token. If the model gives it p=0.8 the loss is small (0.22); if only p=0.1 the loss is large (2.30). Confident wrong answers are punished steeply.",
  draw: function(){
    const out=[], ax=34, ay=20, w=250, h=105;
    function f(t: number){ return -Math.log(0.05+0.95*t)/3; }
    out.push(AXES({ x: ax, y: ay, w, h }));
    out.push(CURVE({ x: ax, y: ay, w, h },f,{s:"d",sw:3}));
    ([[0.8,"p = 0.8  →  loss 0.22",92],[0.1,"p = 0.1  →  loss 2.30",0]] as const).forEach(function(q){
      const t=(q[0]-0.05)/0.95, x=ax+t*w, y=ay+h-f(t)*h;
      out.push(L({ x1: x, y1: ay+h, x2: x, y2: y },{s:"b",sw:4}), C(x,y,5,{f:"ink"}));
      if(q[2]) out.push(T(x,q[2],q[1],{fs:10})); else out.push(T(x+12,y-2,q[1],{a:"s",fs:10}));
    });
    out.push(T(150,34,"loss = −ln p",{a:"s",fs:11,f:"d",b:1}), T(160,140,"probability of the correct token",{fs:10}));

    return out;
  }
};

batch1.gd = {
  cap: "Each step moves the parameter opposite the slope: w <- w - η·slope. The steps shrink on their own as the slope flattens near the minimum.",
  draw: function(){
    const out=[], ax=30, ay=20, w=260, h=105, f=function(t: number){return .05+.9*Math.pow(2*t-1,2);};
    out.push(AXES({ x: ax, y: ay, w, h }));
    out.push(CURVE({ x: ax, y: ay, w, h },f,{s:"mut",sw:3}));
    let t=0.95; const pts: Point[]=[];
    for(let i=0;i<6;i++){ pts.push([ax+t*w, ay+h-f(t)*h]); t=t-0.05*3.6*(2*t-1); }
    for(let i=0;i<pts.length-1;i++) out.push(A({ x1: nth(pts, i)[0]-1, y1: nth(pts, i)[1]-6, x2: nth(pts, i+1)[0]+2, y2: nth(pts, i+1)[1]-6 },{s:"d",sw:2,hs:6}));
    pts.forEach(function(p,k){ out.push(C(p[0],p[1],k!==0?4:5,{f:k!==0?"b":"d",s:"ink",sw:1.2})); });
    out.push(T(nth(pts, 0)[0],nth(pts, 0)[1]-18,"start",{fs:10,b:1}), T(ax+0.5*w,ay+h+14,"minimum",{fs:10,f:"c",b:1}));
    out.push(T(160,34,"slope shrinks → steps shrink",{fs:10,f:"mut"}), T(160,154,"w ← w − η · slope",{fs:11}));

    return out;
  }
};

batch1.sgd = {
  cap: "Each step uses only a small random minibatch (blue cells) of the dataset. The loss path is noisy, but on average (dashed) it still heads downhill, and each step is cheap.",
  draw: function(){
    const out=[], picked: Record<number,number>={};
    [3,9,14,20,27,33].forEach(function(i){picked[i]=1;});
    out.push(GRID({ x: 14, y: 32, rows: 6, cols: 6, cw: 9, ch: 9 },function(r,c){ const i=r*6+c;

 return picked[i]!==undefined?{f:"a"}:{f:"mut",op:0.4}; },{gap:3,rx:2}));
    out.push(T(48,26,"dataset",{fs:10,b:1}), T(48,112,"6 random rows",{fs:9,f:"a"}), T(48,124,"= minibatch",{fs:9,f:"a"}));
    out.push(A({ x1: 86, y1: 70, x2: 116, y2: 70 },{s:"ink",sw:2.5,hs:7}));
    const ax=124, ay=22, w=178, h=100, fn=function(t: number){return 0.15+0.8*Math.pow(1-t,2);}, pts: Point[]=[];
    out.push(AXES({ x: ax, y: ay, w, h }));
    out.push(CURVE({ x: ax, y: ay, w, h },fn,{s:"mut",sw:2,dash:"5 4"}));
    for(let i=0;i<=16;i++){ const t=i/16; pts.push([ax+4+t*(w-8), ay+h-fn(t)*h+(rnd(i+3)-0.5)*20*(i?1:0)]); }
    out.push(P(pts,{s:"a",sw:2.5}));
    pts.forEach(function(p){ out.push(C(p[0],p[1],2.8,{f:"a"})); });
    out.push(T(ax+w/2,138,"step →",{fs:10}), T(ax+w-4,34,"loss",{a:"e",fs:10}));

    return out;
  }
};

batch1.logreg = {
  cap: "A linear score w·x+b splits the plane with a straight boundary (line); the weight vector w (arrow) is perpendicular to it. A sigmoid or softmax turns the score into a class probability.",
  draw: function(){
    const out=[];
    out.push(R({ x: 14, y: 22, w: 168, h: 110 },{f:"card",s:"mut",sw:1.5,rx:6}));
    for(let i=0;i<8;i++){
      out.push(C(55+(rnd(i+1)-0.5)*36,95+(rnd(i+20)-0.5)*28,4.5,{f:"a",s:"ink",sw:1}));
      out.push(C(135+(rnd(i+40)-0.5)*36,50+(rnd(i+60)-0.5)*28,4.5,{f:"b",s:"ink",sw:1}));
    }
    out.push(L({ x1: 73, y1: 33, x2: 117, y2: 112 },{s:"ink",sw:2.5}));
    out.push(A({ x1: 95, y1: 72, x2: 118, y2: 60 },{s:"c",sw:3,hs:8}), T(124,68,"w",{a:"s",fs:12,f:"c",b:1}));
    out.push(AXES({ x: 204, y: 38, w: 98, h: 74 }));
    out.push(CURVE({ x: 204, y: 38, w: 98, h: 74 },function(t){return 1/(1+Math.exp(-(t-0.5)*12));},{s:"e",sw:3}));
    out.push(L({ x1: 204, y1: 75, x2: 302, y2: 75 },{s:"mut",sw:1,dash:"3 3"}));
    out.push(T(253,30,"σ(w·x + b)",{fs:11,b:1}), T(253,126,"score",{fs:10}), T(198,44,"1",{a:"e",fs:9}), T(198,112,"0",{a:"e",fs:9}));
    out.push(T(98,142,"decision boundary",{fs:10}));

    return out;
  }
};

batch1.generalize = {
  cap: "Training loss keeps falling, but held-out (validation) loss turns upward once the model starts memorising: the pink gap is overfitting. Stop near the validation minimum.",
  draw: function(){
    const out=[], ax=30, ay=20, w=260, h=105;
    const tr=function(t: number){return .05+.8*Math.exp(-4.5*t);}, va=function(t: number){return .15+.7*Math.exp(-4*t)+.9*Math.pow(Math.max(0,t-.4),1.5);};
    let best=0,bv=9; for(let i=0;i<=100;i++){ if(va(i/100)<bv){bv=va(i/100);best=i/100;} }
    const up: Point[]=[],dn: Point[]=[]; for(let i=Math.round(best*40);i<=40;i++){ const t=i/40; up.push([ax+t*w,ay+h-va(t)*h]); dn.unshift([ax+t*w,ay+h-tr(t)*h]); }
    out.push(P(up.concat(dn),{closed:true,f:"d",op:0.25}));
    out.push(AXES({ x: ax, y: ay, w, h }));
    out.push(CURVE({ x: ax, y: ay, w, h },tr,{s:"a",sw:3}), CURVE({ x: ax, y: ay, w, h },va,{s:"b",sw:3}));
    out.push(L({ x1: ax+best*w, y1: ay+4, x2: ax+best*w, y2: ay+h },{s:"ink",sw:1.5,dash:"4 3"}));
    out.push(DET([L({ x1: 190, y1: 28, x2: 206, y2: 28 },{s:"a",sw:3}), T(210,32,"train",{a:"s",fs:10}), L({ x1: 190, y1: 44, x2: 206, y2: 44 },{s:"b",sw:3}), T(210,48,"validation",{a:"s",fs:10})]));
    out.push(T(ax+best*w,138,"stop here",{fs:10,b:1}), T(266,100,"gap",{fs:10,f:"d",b:1}), T(160,154,"training steps →",{fs:10,f:"mut"}));

    return out;
  }
};

batch1.regularize = {
  cap: "Same noisy data: an unconstrained model snakes through every point (pink, overfit) while a constrained one stays smooth (green). Weight decay shrinks the weights (right: amber to green).",
  draw: function(){
    const out=[], x0=16, w=190, s=function(t: number){return 82-34*Math.sin(Math.PI*t);}, pts: Point[]=[];
    out.push(R({ x: x0, y: 22, w, h: 106 },{f:"card",s:"mut",sw:1.5,rx:6}));
    for(let i=0;i<8;i++){ const t=(i+0.5)/8; pts.push([x0+t*w, s(t)+(rnd(i+7)-0.5)*34]); }
    out.push(P([[x0+4,nth(pts, 0)[1]],...pts,[x0+w-4,nth(pts, 7)[1]]],{s:"d",sw:2.5}));
    out.push(CURVE({ x: x0+4, y: 22, w: w-8, h: 106 },function(t){return (128-s(t))/106+0.0;},{s:"c",sw:3}));
    pts.forEach(function(p){ out.push(C(p[0],p[1],4,{f:"a",s:"ink",sw:1})); });
    out.push(T(24,38,"overfit",{a:"s",fs:10,f:"d",b:1}), T(24,52,"regularized",{a:"s",fs:10,f:"c",b:1}));
    out.push(BARS({ x: 224, y: 34, w: 36, h: 76 },[1,.75,.45,.3],{f:"b",max:1,gap:4}), BARS({ x: 270, y: 34, w: 36, h: 76 },[.5,.37,.22,.15],{f:"c",max:1,gap:4}));
    out.push(T(242,126,"weights",{fs:9}), T(288,126,"w/ decay",{fs:9}));
    out.push(T(160,148,"constrain the model → fits noise less",{fs:10,f:"mut"}));

    return out;
  }
};
