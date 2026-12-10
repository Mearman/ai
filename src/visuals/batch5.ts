import { nth, lookup, R, C, L, P, D, A, T, GRID, BARS, AXES, rnd, type Visual, type Point, type Colour } from "./helpers";

export const batch5: Record<string, Visual> = {};


batch5.sampling = {
  cap: "Next-token probabilities, sorted. Greedy takes the tallest bar; top-p keeps the smallest set whose probabilities add to 0.8 (green: 0.40+0.25+0.15), then samples among them. Temperature would flatten or sharpen all the bars.",
  draw: function(){
    const p=[0.40,0.25,0.15,0.10,0.06,0.04], o=[], x0=30, bw=34, h=80, y0=118;
    p.forEach(function(v,i){
      o.push(R({ x: x0+i*(bw+6), y: y0-v*h/0.4, w: bw, h: v*h/0.4 },{f:i<3?"c":"mut",rx:3}));
      o.push(T(x0+i*(bw+6)+bw/2,y0+13,(v*100)+"%",{fs:10}));
    });
    o.push(L({ x1: 24, y1: y0, x2: 300, y2: y0 },{s:"mut",sw:1.5}));
    o.push(P([[28,32],[28,26],[x0+3*(bw+6)-8,26],[x0+3*(bw+6)-8,32]],{s:"c",sw:2}));
    o.push(T(100,20,"top-p 0.8 keeps these",{fs:10,f:"c"}));
    o.push(A({ x1: x0+bw/2, y1: 38, x2: x0+bw/2, y2: 50 },{s:"b",sw:2,hs:6}));
    o.push(T(x0+bw+14,46,"greedy",{fs:10,a:"s",f:"b"}));
    o.push(T(250,50,"cut tail",{fs:10,f:"mut"}));

    return o;
  }
};

batch5.beam = {
  cap: "Beam width k=2: at every step expand all kept sequences, score them by total log-probability, and keep only the best 2 (green). Pruned branches (dashed) are dropped.",
  draw: function(){
    const o=[], n=function(x: number,y: number,s: string,keep: number){ o.push(R({ x: x-20, y: y-10, w: 40, h: 20 },{f:keep?"c":"card",s:keep?"ink":"mut",sw:keep?1.5:1.5,rx:5,op:keep?0.9:1,dash:keep?null:"3 3"})); o.push(T(x,y+4,s,{fs:10,f:keep?"ink":"mut"})); };
    const e=function(x1: number,y1: number,x2: number,y2: number,k: number){ o.push(L({ x1, y1, x2: x2-20, y2 },{s:k?"ink":"mut",sw:k?2:1.5,dash:k?null:"3 3"})); };
    // root
    o.push(C(30,75,8,{f:"b",s:"ink",sw:1.5}));
    const l1=[[100,35,"-0.4",1],[100,75,"-0.9",1],[100,115,"-2.3",0]] as const;
    l1.forEach(function(q){ e(38,75,q[0],q[1],q[3]); });
    l1.forEach(function(q){ n(q[0],q[1],q[2],q[3]); });
    const l2=[[200,20,"-0.7",1],[200,50,"-1.6",0],[200,75,"-1.1",1],[200,105,"-2.5",0]] as const;
    const par=[0,0,1,1];
    l2.forEach(function(q,i){ const p=nth(l1, nth(par, i)); e(p[0]+20,p[1],q[0],q[1],q[3]); });
    l2.forEach(function(q){ n(q[0],q[1],q[2],q[3]); });
    o.push(T(100,138,"step 1",{fs:10,f:"mut"}), T(200,138,"step 2",{fs:10,f:"mut"}));
    o.push(T(275,45,"keep",{fs:11,f:"c",b:1}), T(275,60,"best 2",{fs:11,f:"c",b:1}));
    o.push(T(275,95,"total",{fs:10,f:"mut"}), T(275,108,"log-prob",{fs:10,f:"mut"}));

    return o;
  }
};

batch5.kvcache = {
  cap: "Keys (blue) and values (amber) of past tokens are stored once. The new token only computes its own query (green) and attends over the cache, instead of recomputing every earlier token.",
  draw: function(){
    const o=[], ts=["The","cat","sat","on"];
    ts.forEach(function(t,i){
      const x=26+i*44;
      o.push(R({ x, y: 30, w: 34, h: 16 },{f:"card",s:"ink",sw:1.5,rx:4}), T(x+17,42,t,{fs:10}));
      o.push(R({ x, y: 56, w: 34, h: 20 },{f:"a",rx:3}), R({ x, y: 80, w: 34, h: 20 },{f:"b",rx:3}));
    });
    o.push(T(14,70,"K",{fs:11,b:1,f:"a",a:"e"}), T(14,94,"V",{fs:11,b:1,f:"b",a:"e"}));
    o.push(R({ x: 20, y: 52, w: 172, h: 52 },{s:"mut",sw:1.5,rx:6,dash:"4 3"}));
    o.push(T(106,118,"cache: stored, never recomputed",{fs:10,f:"mut"}));
    o.push(R({ x: 236, y: 30, w: 50, h: 16 },{f:"card",s:"ink",sw:1.5,rx:4}), T(261,42,"the",{fs:10}));
    o.push(R({ x: 244, y: 60, w: 34, h: 20 },{f:"c",rx:3}), T(261,74,"Q",{fs:11,b:1}));
    o.push(A({ x1: 244, y1: 70, x2: 198, y2: 70 },{s:"c",sw:2.5}));
    o.push(R({ x: 236, y: 92, w: 50, h: 16 },{f:"a",rx:3,op:0.5}), R({ x: 236, y: 112, w: 50, h: 16 },{f:"b",rx:3,op:0.5}));
    o.push(L({ x1: 261, y1: 80, x2: 261, y2: 92 },{s:"mut",sw:1.5,dash:"2 2"}));
    o.push(T(261,141,"new K,V appended",{fs:9,f:"mut"}));

    return o;
  }
};

batch5.roofline = {
  cap: "Roofline: speed is capped by memory bandwidth (slope) at low FLOPs-per-byte, and by compute (flat roof) at high. Decode reads all weights for ~1 FLOP/byte, so it sits on the slope; prefill reuses weights across many tokens and hits the roof.",
  draw: function(){
    const o=[];
    o.push(AXES({ x: 34, y: 18, w: 262, h: 110 }));
    o.push(P([[34,128],[170,30],[290,30]],{s:"ink",sw:3}));
    o.push(C(76,98,6,{f:"d",s:"ink",sw:1.5}));
    o.push(C(240,30,6,{f:"c",s:"ink",sw:1.5}));
    o.push(L({ x1: 76, y1: 98, x2: 76, y2: 128 },{s:"d",sw:1.5,dash:"3 3"}));
    o.push(T(84,111,"decode",{fs:11,a:"s",f:"d",b:1}));
    o.push(T(240,52,"prefill",{fs:11,f:"c",b:1}));
    o.push(T(185,88,"memory-bound",{fs:10,f:"mut",a:"m"}));
    o.push(T(230,22,"compute-bound",{fs:10,f:"mut"}));
    o.push(T(165,141,"FLOPs per byte moved",{fs:10,f:"mut"}));
    o.push(T(24,74,"speed",{fs:10,f:"mut"}));

    return o;
  }
};

batch5.contbatch = {
  cap: "Rows are GPU batch slots, time runs right. Static batching (top) idles until the longest request ends; continuous batching (bottom) slots a new request in the moment one finishes, so every weight read serves a full batch.",
  draw: function(){
    const o=[], cs=["a","b","c","d","e"] as const;
    const st=[[[0,50,0],[0,90,1]],[[0,120,2]],[[0,70,3]]];
    o.push(T(14,17,"static",{fs:10,f:"mut",a:"s",b:1}));
    [[0,60,0],[0,120,1],[0,90,2]].forEach(function(q,i){
      const y=22+i*13; o.push(R({ x: 30, y, w: nth(q, 1)*1.7, h: 10 },{f:cs[nth(q, 2)],rx:2}));
      if(nth(q, 1)<120) o.push(R({ x: 30+nth(q, 1)*1.7, y, w: (120-nth(q, 1))*1.7, h: 10 },{s:"mut",sw:1,rx:2,dash:"2 2"}));
    });
    o.push(T(14,82,"continuous",{fs:10,f:"mut",a:"s",b:1}));
    const rows=[[[60,0],[40,3],[20,4]],[[120,1]],[[90,2],[30,4]]];
    const rows2=[[[60,0],[60,3]],[[120,1]],[[90,2],[30,4]]];
    rows2.forEach(function(r,i){ let x=30,y=88+i*13; r.forEach(function(s){ o.push(R({ x: x+0.5, y, w: nth(s, 0)*1.7-1, h: 10 },{f:cs[nth(s, 1)],rx:2})); x+=nth(s, 0)*1.7; }); });
    o.push(L({ x1: 30+120*1.7, y1: 20, x2: 30+120*1.7, y2: 126 },{s:"mut",sw:1.5,dash:"4 3"}));
    o.push(T(30+120*1.7,138,"same time",{fs:9,f:"mut"}));
    o.push(T(250,56,"idle",{fs:10,f:"mut"}));
    o.push(T(130,138,"no idle slots",{fs:10,f:"c",b:1}));

    return o;
  }
};

batch5.paged = {
  cap: "A sequence's KV cache is split into fixed-size blocks (left). A block table maps them to any free physical blocks (right), like OS virtual memory, so there is no fragmentation. Another request can share blocks.",
  draw: function(){
    const o=[], f=function(i: number){return (["a","b","a","mut","b","a","mut","b"] as const)[i];};
    o.push(T(44,20,"logical",{fs:10,f:"mut"}));
    [0,1,2].forEach(function(i){ o.push(R({ x: 22, y: 28+i*26, w: 44, h: 20 },{f:"a",rx:3}), T(44,42+i*26,"blk "+i,{fs:9})); });
    [0,1].forEach(function(i){ o.push(R({ x: 22, y: 28+(i+3)*26, w: 44, h: 20 },{f:"b",rx:3,op:0.0})); });
    o.push(T(130,20,"table",{fs:10,f:"mut"}));
    const map=[4,2,0];
    const gx=214, gy=28;
    map.forEach(function(m,i){
      const cx=gx+(m%2)*52+22, cy=gy+Math.floor(m/2)*26+10;
      o.push(R({ x: 100, y: 28+i*26, w: 32, h: 20 },{f:"card",s:"ink",sw:1.5,rx:3}), T(116,42+i*26,String(m),{fs:10}));
      o.push(L({ x1: 66, y1: 38+i*26, x2: 100, y2: 38+i*26 },{s:"mut",sw:1.5}));
      o.push(L({ x1: 132, y1: 38+i*26, x2: gx+(m%2)*52, y2: cy },{s:"a",sw:1.5}));
    });
    o.push(T(gx+50,20,"physical memory",{fs:10,f:"mut"}));
    const owner=[ "a","b","a","e","e","a","b","mut"] as const;
    for(let m=0;m<8;m++){
      const x=gx+(m%2)*52, y=gy+Math.floor(m/2)*26;
      const used=[0,1,2,4,5].includes(m);
      const colOf: Record<number,Colour>={0:"a",1:"b",2:"a",4:"a",5:"b"}, col=colOf[m];
      o.push(R({ x, y, w: 44, h: 20 },{f:used?col:"card",s:used?null:"mut",sw:1.5,rx:3,dash:used?null:"3 3"}));
    }
    o.push(T(gx+22,gy+3*26+34,"free",{fs:9,f:"mut"}));
    o.push(L({ x1: gx+52, y1: gy+26*1+10, x2: gx+52, y2: gy+26*1+10 },{s:"b"}));
    o.push(T(300,138,"",{}));

    return o;
  }
};

batch5.prefix = {
  cap: "Three requests share the same long system prompt (green). Its keys and values are computed once and cached; later requests reuse them and only compute their own new tokens (colored).",
  draw: function(){
    const o=[], cs=["a","b","d"] as const;
    o.push(R({ x: 24, y: 30, w: 150, h: 22 },{f:"c",rx:4}), T(99,45,"system prompt  (computed)",{fs:10}));
    o.push(R({ x: 176, y: 30, w: 30, h: 22 },{f:"a",rx:4}), R({ x: 208, y: 30, w: 22, h: 22 },{f:"a",rx:4,op:0.6}));
    o.push(R({ x: 24, y: 64, w: 150, h: 22 },{f:"card",s:"c",sw:2,rx:4,dash:"4 3"}), T(99,79,"reuse from cache",{fs:10,f:"c"}));
    o.push(R({ x: 176, y: 64, w: 48, h: 22 },{f:"b",rx:4}));
    o.push(R({ x: 24, y: 98, w: 150, h: 22 },{f:"card",s:"c",sw:2,rx:4,dash:"4 3"}), T(99,113,"reuse from cache",{fs:10,f:"c"}));
    o.push(R({ x: 176, y: 98, w: 34, h: 22 },{f:"d",rx:4}), R({ x: 212, y: 98, w: 22, h: 22 },{f:"d",rx:4,op:0.6}));
    o.push(T(266,45,"request 1",{fs:10,f:"mut"}), T(266,79,"request 2",{fs:10,f:"mut"}), T(266,113,"request 3",{fs:10,f:"mut"}));
    o.push(A({ x1: 60, y1: 57, x2: 60, y2: 63 },{s:"c",sw:2,hs:5}), A({ x1: 60, y1: 91, x2: 60, y2: 97 },{s:"c",sw:2,hs:5}));
    o.push(T(190,138,"new tokens only",{fs:10,f:"mut"}));

    return o;
  }
};

batch5.quant = {
  cap: "Each weight is snapped to the nearest of only 16 evenly spaced levels (4 bits) with one shared scale. Same weights, a quarter of the bytes to move (16-bit bar vs 4-bit bar).",
  draw: function(){
    const o=[], x0=30, w=260, n=16;
    for(let i=0;i<n;i++){ const x=x0+i*w/(n-1); o.push(L({ x1: x, y1: 40, x2: x, y2: 60 },{s:"mut",sw:1.5})); }
    o.push(L({ x1: x0, y1: 50, x2: x0+w, y2: 50 },{s:"mut",sw:1}));
    const vals=[0.07,0.21,0.34,0.52,0.66,0.79,0.93];
    vals.forEach(function(v,i){
      const x=x0+v*w, q=x0+Math.round(v*(n-1))/(n-1)*w;
      o.push(C(x,30,4,{f:"a"}), L({ x1: x, y1: 34, x2: q, y2: 48 },{s:"a",sw:1.5,dash:"2 2"}), C(q,50,3.5,{f:"b"}));
    });
    o.push(T(18,26,"",{}));
    o.push(T(160,22,"float weights snap to 16 levels",{fs:10,f:"mut"}));
    o.push(R({ x: 30, y: 84, w: 260, h: 18 },{f:"a",rx:3}), T(160,97,"16-bit: 2 bytes per weight",{fs:10}));
    o.push(R({ x: 30, y: 110, w: 65, h: 18 },{f:"b",rx:3}), T(102,123,"4-bit: 0.5 byte (4x less to read)",{fs:10,a:"s"}));

    return o;
  }
};

batch5.spec = {
  cap: "A cheap draft model guesses 4 tokens (amber). The big model scores all of them in one pass: the first 3 match what it would have produced (green), the 4th does not (pink) and is replaced. Output is identical to the big model alone.",
  draw: function(){
    const o=[], ws=["the","cat","sat","in"], fx=["the","cat","sat","on"];
    o.push(R({ x: 20, y: 24, w: 50, h: 26 },{f:"b",rx:5}), T(45,41,"draft",{fs:11,b:1}));
    ws.forEach(function(w,i){ const x=90+i*52; o.push(R({ x, y: 26, w: 44, h: 22 },{f:"b",s:"ink",sw:1.5,rx:4,op:0.6}), T(x+22,41,w,{fs:11})); if(i<3) o.push(A({ x1: x+44, y1: 37, x2: x+52, y2: 37 },{s:"mut",sw:1.5,hs:4})); });
    o.push(T(160,68,"proposes 4 tokens quickly",{fs:10,f:"mut"}));
    o.push(R({ x: 20, y: 86, w: 50, h: 40 },{f:"e",rx:5}), T(45,110,"large",{fs:11,b:1}));
    ws.forEach(function(w,i){ const x=90+i*52, ok=i<3;
      o.push(R({ x, y: 80, w: 44, h: 22 },{f:ok?"c":"d",s:"ink",sw:1.5,rx:4}), T(x+22,95,w,{fs:11}));
      o.push(T(x+22,115,ok?"ok":"reject",{fs:10,f:ok?"c":"d",b:1}));
    });
    
    o.push(R({ x: 246, y: 106, w: 44, h: 20 },{f:"c",s:"ink",sw:1.5,rx:4,dash:"3 2"}), T(268,120,"on",{fs:11}));
    o.push(T(160,141,"1 big pass = up to 4 tokens",{fs:10,f:"mut"}));

    return o;
  }
};

batch5.structured = {
  cap: "While writing JSON after \"age\": only digit tokens are legal. A mask sets every other token's probability to zero (grey, crossed out) before sampling, so invalid output is impossible.",
  draw: function(){
    const o=[], toks=["7","42","hi","}",'"'], p=[0.12,0.25,0.35,0.15,0.13], ok=[1,1,0,0,0];
    o.push(R({ x: 20, y: 16, w: 280, h: 22 },{f:"card",s:"ink",sw:1.5,rx:4}), T(30,31,'{ "age": ?',{fs:12,a:"s"}));
    const y0=118;
    toks.forEach(function(t,i){
      const x=30+i*54, h=nth(p, i)*200;
      o.push(R({ x, y: y0-h, w: 40, h },{f:ok[i]?"c":"mut",rx:3,op:ok[i]?1:0.5}));
      if(!ok[i]) o.push(L({ x1: x-2, y1: y0-h-2, x2: x+42, y2: y0+2 },{s:"d",sw:2.5}), L({ x1: x+42, y1: y0-h-2, x2: x-2, y2: y0+2 },{s:"d",sw:2.5}));
      o.push(T(x+20,y0+14,t,{fs:11}));
    });
    o.push(L({ x1: 24, y1: y0, x2: 300, y2: y0 },{s:"mut",sw:1.5}));
    o.push(T(262,80,"masked",{fs:10,f:"d"}));
    o.push(T(60,60,"allowed",{fs:10,f:"c",b:1}));

    return o;
  }
};

batch5.perplexity = {
  cap: "Perplexity = exp(average cross-entropy) = how many equally likely choices the model is torn between. Left: 4 equal options gives perplexity 4. Right: a confident, peaked distribution gives about 2.4.",
  draw: function(){
    const o=[], a=[0.25,0.25,0.25,0.25], b=[0.7,0.2,0.05,0.05];
    o.push(BARS({ x: 24, y: 40, w: 110, h: 70 },a,{f:"b",max:0.7,gap:8}));
    o.push(BARS({ x: 186, y: 40, w: 110, h: 70 },b,{f:"a",max:0.7,gap:8}));
    o.push(T(79,28,"uncertain",{fs:11,f:"mut"}), T(241,28,"confident",{fs:11,f:"mut"}));
    o.push(T(79,134,"PPL = 4",{fs:13,b:1,f:"b"}), T(241,134,"PPL ≈ 2.4",{fs:13,b:1,f:"a"}));
    o.push(T(160,80,"vs",{fs:10,f:"mut"}));

    return o;
  }
};

batch5.prompting = {
  cap: "The model's weights stay frozen (lock). Behaviour is steered only by what is in the input: an instruction, a few worked examples, and context, stacked into one prompt.",
  draw: function(){
    const o=[];
    o.push(R({ x: 20, y: 26, w: 100, h: 22 },{f:"a",rx:4}), T(70,41,"instruction",{fs:11}));
    o.push(R({ x: 20, y: 54, w: 100, h: 34 },{f:"b",rx:4}), T(70,69,"examples",{fs:11}), T(70,82,"in → out, in → out",{fs:9}));
    o.push(R({ x: 20, y: 94, w: 100, h: 22 },{f:"c",rx:4}), T(70,109,"context + question",{fs:10}));
    o.push(A({ x1: 124, y1: 71, x2: 164, y2: 71 },{s:"ink",sw:2.5}));
    o.push(R({ x: 168, y: 36, w: 86, h: 70 },{f:"card",s:"ink",sw:2,rx:8}));
    o.push(R({ x: 198, y: 56, w: 26, h: 20 },{f:"mut",rx:3}), D("M203 56 v-5 a8 8 0 0 1 16 0 v5",{s:"ink",sw:2.5}));
    o.push(T(211,92,"frozen LLM",{fs:10}));
    o.push(A({ x1: 258, y1: 71, x2: 298, y2: 71 },{s:"ink",sw:2.5}));
    o.push(R({ x: 262, y: 86, w: 34, h: 16 },{f:"c",rx:3,op:0.7}));
    o.push(T(279,60,"answer",{fs:10}));

    return o;
  }
};

batch5.cot = {
  cap: "Asked 17 x 24, answering immediately is a single leap. Writing out steps makes each generated token (arrow) available as working memory for the next, so the model computes 340, 68, then 408.",
  draw: function(){
    const o=[];
    o.push(R({ x: 16, y: 20, w: 52, h: 24 },{f:"card",s:"ink",sw:1.5,rx:5}), T(42,36,"17×24?",{fs:11}));
    o.push(A({ x1: 70, y1: 32, x2: 104, y2: 32 },{s:"d",sw:2.5,dash:"4 3"}), R({ x: 108, y: 20, w: 50, h: 24 },{f:"d",rx:5,op:0.7}), T(133,36,"398 ✗",{fs:11}));
    o.push(T(200,36,"direct guess",{fs:10,f:"mut"}));
    o.push(R({ x: 16, y: 66, w: 52, h: 24 },{f:"card",s:"ink",sw:1.5,rx:5}), T(42,82,"17×24?",{fs:11}));
    const st=["17×20=340","17×4=68","340+68"], xs=[80,150,220];
    o.push(A({ x1: 70, y1: 78, x2: 78, y2: 78 },{s:"c",sw:2,hs:5}));
    st.forEach(function(s,i){
      o.push(R({ x: nth(xs, i)-0+0, y: 66, w: 62, h: 24 },{f:"c",rx:5,op:0.75}), T(nth(xs, i)+31,82,s,{fs:10}));
      if(i<2) o.push(A({ x1: nth(xs, i)+62, y1: 78, x2: nth(xs, i+1), y2: 78 },{s:"ink",sw:2,hs:5}));
    });
    
    o.push(T(250,112,"= 408 ✓",{fs:13,b:1,f:"c"}));
    o.push(T(150,112,"each step written = memory",{fs:10,f:"mut"}));

    return o;
  }
};

batch5.selfcons = {
  cap: "Sample several independent reasoning paths for the same question. Their final answers are tallied; the majority answer (408, three votes) wins. Best-of-n instead picks the path a verifier scores highest.",
  draw: function(){
    const o=[], ans=["408","408","398","408","418"], col=["c","c","mut","c","mut"] as const;
    o.push(R({ x: 14, y: 60, w: 34, h: 26 },{f:"card",s:"ink",sw:1.5,rx:5}), T(31,77,"Q",{fs:12,b:1}));
    ans.forEach(function(a,i){
      const y=22+i*24;
      o.push(P([[48,73],[78,y+9],[100,y+9]],{s:"mut",sw:1.5}));
      o.push(D("M100 "+(y+9)+" q10 -9 20 0 t20 0 t20 0",{s:col[i]==="c"?"c":"mut",sw:2}));
      o.push(R({ x: 158, y, w: 34, h: 18 },{f:col[i],rx:4,op:col[i]==="c"?0.85:0.6}), T(175,y+13,a,{fs:11}));
    });
    o.push(T(120,145,"",{}));
    o.push(BARS({ x: 232, y: 50, w: 60, h: 70 },[3,1,1],{f:["c","mut","mut"] as const,max:3,gap:6}));
    o.push(T(240,134,"408",{fs:10}), T(262,134,"398",{fs:10,f:"mut"}), T(285,134,"418",{fs:10,f:"mut"}));
    o.push(T(262,38,"vote",{fs:11,b:1}));
    o.push(T(108,16,"sampled reasoning paths",{fs:10,f:"mut"}));

    return o;
  }
};

batch5.vecsearch = {
  cap: "Embeddings are points. A proximity graph links near neighbours; search hops greedily from an entry point to whichever neighbour is closer to the query (star), reaching the nearest point after a few hops instead of scanning all.",
  draw: function(){
    const o=[], pts: Point[]=[];
    for(let i=0;i<16;i++) pts.push([24+rnd(i+1)*270, 20+rnd(i+40)*112]);
    const path: Point[]=[[34,110],[90,86],[150,70],[200,52],[236,60]];
    pts.forEach(function(p,i){ pts.forEach(function(q,j){ if(j>i && Math.hypot(p[0]-q[0],p[1]-q[1])<50) o.push(L({ x1: p[0], y1: p[1], x2: q[0], y2: q[1] },{s:"mut",sw:1,op:0.5})); }); });
    pts.forEach(function(p){ o.push(C(p[0],p[1],3.5,{f:"mut"})); });
    o.push(P(path,{s:"a",sw:3}));
    path.forEach(function(p,i){ o.push(C(p[0],p[1],5,{f:i==0?"b":"a",s:"ink",sw:1.5})); });
    const q=[250,48];
    o.push(P([[nth(q, 0),nth(q, 1)-8],[nth(q, 0)+3,nth(q, 1)-3],[nth(q, 0)+8,nth(q, 1)-2],[nth(q, 0)+4,nth(q, 1)+3],[nth(q, 0)+5,nth(q, 1)+9],[nth(q, 0),nth(q, 1)+5],[nth(q, 0)-5,nth(q, 1)+9],[nth(q, 0)-4,nth(q, 1)+3],[nth(q, 0)-8,nth(q, 1)-2],[nth(q, 0)-3,nth(q, 1)-3]],{closed:true,f:"d",s:"ink",sw:1.5}));
    o.push(T(34,128,"entry",{fs:10,f:"b",a:"s"}), T(280,36,"query",{fs:10,f:"d"}), T(150,138,"greedy hops",{fs:10,f:"a"}));

    return o;
  }
};

batch5.rag = {
  cap: "The question is embedded and used to look up the closest documents in an index. The retrieved passages are pasted into the context window next to the question, so the model answers from fresh or private text without retraining.",
  draw: function(){
    const o=[];
    o.push(R({ x: 12, y: 28, w: 50, h: 24 },{f:"card",s:"ink",sw:1.5,rx:5}), T(37,44,"query",{fs:10}));
    o.push(A({ x1: 64, y1: 40, x2: 92, y2: 40 },{s:"ink",sw:2,hs:6}));
    [0,1,2,3].forEach(function(i){ o.push(R({ x: 96, y: 20+i*20, w: 50, h: 15 },{f:i==0||i==2?"c":"card",s:"ink",sw:1.5,rx:3,op:i==0||i==2?0.85:1}), T(121,31+i*20,"doc "+(i+1),{fs:9})); });
    o.push(T(121,108,"index",{fs:10,f:"mut"}));
    o.push(A({ x1: 150, y1: 35, x2: 176, y2: 50 },{s:"c",sw:2,hs:6}), A({ x1: 150, y1: 75, x2: 176, y2: 62 },{s:"c",sw:2,hs:6}));
    o.push(R({ x: 178, y: 20, w: 76, h: 92 },{f:"card",s:"ink",sw:2,rx:6}));
    o.push(R({ x: 184, y: 28, w: 64, h: 16 },{f:"c",rx:3,op:0.85}), R({ x: 184, y: 48, w: 64, h: 16 },{f:"c",rx:3,op:0.85}), R({ x: 184, y: 70, w: 64, h: 16 },{f:"card",s:"ink",sw:1.5,rx:3}), T(216,81,"query",{fs:9}));
    o.push(T(216,102,"",{}));
    o.push(T(216,126,"context window",{fs:10,f:"mut"}));
    o.push(A({ x1: 258, y1: 66, x2: 288, y2: 66 },{s:"ink",sw:2.5}));
    o.push(R({ x: 290, y: 52, w: 22, h: 28 },{f:"e",rx:5}));

    return o;
  }
};

batch5.tools = {
  cap: "Instead of an answer, the model emits a structured call (amber). The runtime, not the model, executes it and appends the result (green) to the context; the model then continues with that fact.",
  draw: function(){
    const o=[];
    o.push(R({ x: 20, y: 22, w: 70, h: 100 },{f:"card",s:"e",sw:2,rx:8}), T(55,40,"model",{fs:11,b:1,f:"e"}));
    o.push(R({ x: 210, y: 22, w: 86, h: 100 },{f:"card",s:"a",sw:2,rx:8}), T(253,40,"runtime",{fs:11,b:1,f:"a"}));
    o.push(R({ x: 100, y: 48, w: 100, h: 22 },{f:"b",rx:5}), T(150,63,'search("RAG")',{fs:10}));
    o.push(A({ x1: 92, y1: 59, x2: 98, y2: 59 },{s:"b",sw:2,hs:4}), A({ x1: 202, y1: 59, x2: 208, y2: 59 },{s:"b",sw:2,hs:4}));
    o.push(R({ x: 222, y: 52, w: 62, h: 16 },{f:"card",s:"a",sw:1.5,rx:3,dash:"3 2"}), T(253,64,"run tool",{fs:9}));
    o.push(R({ x: 100, y: 88, w: 100, h: 22 },{f:"c",rx:5}), T(150,103,"result: 3 pages",{fs:10}));
    o.push(A({ x1: 208, y1: 99, x2: 202, y2: 99 },{s:"c",sw:2,hs:4}), A({ x1: 98, y1: 99, x2: 92, y2: 99 },{s:"c",sw:2,hs:4}));
    o.push(T(55,75,"call",{fs:10,f:"b"}), T(55,100,"read",{fs:10,f:"c"}));

    return o;
  }
};

batch5.agents = {
  cap: "An agent repeats a loop: plan, act with a tool, observe the result, then revise the plan. A memory store sits in the middle, and the loop ends when the goal is met or it recovers from an error.",
  draw: function(){
    const o=[], cx=160, cy=76, r=48;
    const nodes=[["plan","e",0],["act","b",90],["observe","c",180],["revise","d",270]] as const;
    nodes.forEach(function(n,i){
      const a=(n[2]-90)*Math.PI/180, x=cx+r*1.6*Math.cos(a), y=cy+r*Math.sin(a)*1.0;
    });
    const ang=[-90,0,90,180];
    const pos=ang.map(function(d){ const a=d*Math.PI/180;

 return [cx+r*1.7*Math.cos(a), cy+r*0.95*Math.sin(a)]; });
    const names=["plan","act","observe","revise"], cols=["e","b","c","d"] as const;
    for(var i=0;i<4;i++){
      const p=pos[i], q=pos[(i+1)%4];
      const dx=nth(q!, 0)-nth(p!, 0), dy=nth(q!, 1)-nth(p!, 1), l=Math.hypot(dx,dy), ux=dx/l, uy=dy/l;
      o.push(A({ x1: nth(p!, 0)+ux*30, y1: nth(p!, 1)+uy*16, x2: nth(q!, 0)-ux*30, y2: nth(q!, 1)-uy*16 },{s:"mut",sw:2.5,hs:7}));
    }
    for(i=0;i<4;i++){ const p2=pos[i]; o.push(R({ x: nth(p2!, 0)-30, y: nth(p2!, 1)-12, w: 60, h: 24 },{f:cols[i],rx:6}), T(nth(p2!, 0),nth(p2!, 1)+4,nth(names, i),{fs:11})); }
    o.push(R({ x: cx-28, y: cy-12, w: 56, h: 24 },{f:"card",s:"ink",sw:1.5,rx:5,dash:"3 2"}), T(cx,cy+4,"memory",{fs:10}));

    return o;
  }
};

batch5.mcp = {
  cap: "Without a standard, each of 3 models needs custom glue for each of 3 tools: 9 connectors. With a shared protocol every side talks to one interface, so only 3 + 3 adapters are needed.",
  draw: function(){
    const o=[];
    [0,1,2].forEach(function(i){ [0,1,2].forEach(function(j){ o.push(L({ x1: 40, y1: 34+i*36, x2: 120, y2: 34+j*36 },{s:"d",sw:1.5,op:0.6})); }); });
    [0,1,2].forEach(function(i){ o.push(C(40,34+i*36,9,{f:"e",s:"ink",sw:1.5}), R({ x: 112, y: 25+i*36, w: 16, h: 18 },{f:"a",rx:3})); });
    o.push(T(80,126,"3 × 3 = 9 links",{fs:11,f:"d",b:1}));
    o.push(L({ x1: 160, y1: 20, x2: 160, y2: 128 },{s:"mut",sw:1.5,dash:"3 3"}));
    [0,1,2].forEach(function(i){ o.push(L({ x1: 200, y1: 34+i*36, x2: 254, y2: 76 },{s:"c",sw:2}), L({ x1: 254, y1: 76, x2: 300, y2: 34+i*36 },{s:"c",sw:2}), C(200,34+i*36,9,{f:"e",s:"ink",sw:1.5}), R({ x: 292, y: 25+i*36, w: 16, h: 18 },{f:"a",rx:3})); });
    o.push(R({ x: 238, y: 62, w: 32, h: 28 },{f:"c",s:"ink",sw:1.5,rx:6}), T(254,80,"MCP",{fs:10,b:1}));
    o.push(T(254,126,"3 + 3 = 6 links",{fs:11,f:"c",b:1}));
    o.push(T(200,16,"models",{fs:9,f:"mut"}), T(300,16,"tools",{fs:9,f:"mut"}));

    return o;
  }
};

batch5.ctxeng = {
  cap: "The window is a fixed budget (outer box). Something must be chosen for each slice: system rules, a memory summary, retrieved passages, tool outputs, recent chat. Items that do not fit (dashed, right) get summarised or dropped.",
  draw: function(){
    const o=[], parts=[["rules","e",34],["memory","a",44],["retrieved","c",74],["tool out","b",52],["recent chat","d",40]] as const;
    o.push(R({ x: 14, y: 34, w: 246, h: 44 },{f:"card",s:"ink",sw:2,rx:6}));
    let x=18; parts.forEach(function(p){ const w=p[2]*0.93; o.push(R({ x, y: 38, w: w-2, h: 36 },{f:p[1],rx:3,op:0.85})); x+=w; });
    parts.forEach(function(p,i){ });
    o.push(T(137,96,"fixed context window (budget)",{fs:10,f:"mut"}));
    o.push(T(34,58,"rules",{fs:9}), T(78,58,"memory",{fs:9}), T(150,58,"retrieved",{fs:9}), T(212,58,"tools",{fs:9}));
    o.push(R({ x: 264, y: 38, w: 0.1, h: 36 },{f:"c"}));
    o.push(R({ x: 270, y: 36, w: 34, h: 40 },{f:"card",s:"mut",sw:1.5,rx:4,dash:"3 3"}), T(287,60,"old",{fs:9,f:"mut"}));
    o.push(A({ x1: 262, y1: 56, x2: 268, y2: 56 },{s:"d",sw:2,hs:4}));
    o.push(R({ x: 18, y: 108, w: 60, h: 16 },{f:"b",rx:3}), A({ x1: 80, y1: 116, x2: 112, y2: 116 },{s:"ink",sw:2,hs:5}), R({ x: 116, y: 108, w: 30, h: 16 },{f:"b",rx:3}), T(214,120,"summarise to fit",{fs:10,f:"mut"}));

    return o;
  }
};

batch5.clip = {
  cap: "An image encoder and a text encoder embed a batch of 4 pairs. Training pushes the matching pairs (diagonal, green) to high similarity and the 12 mismatched pairs down, so both modalities share one space.",
  draw: function(){
    const o=[], n=4, s=24;
    o.push(R({ x: 14, y: 60, w: 40, h: 22 },{f:"a",rx:5}), T(34,75,"image",{fs:9}), T(34,96,"encoder",{fs:9,f:"a"}));
    
    
    o.push(GRID({ x: 112, y: 40, rows: n, cols: n, cw: s, ch: s },function(r,c){ return r===c?{f:"c",op:0.9}:{f:"mut",op:0.35}; },{gap:3}));
    [0,1,2,3].forEach(function(i){
      o.push(R({ x: 112+i*(s+3), y: 16, w: s, h: 16 },{f:"b",rx:3}), T(112+i*(s+3)+s/2,28,"t"+(i+1),{fs:9}));
      o.push(R({ x: 86, y: 40+i*(s+3), w: 20, h: s },{f:"a",rx:3}), T(96,40+i*(s+3)+s/2+3,"i"+(i+1),{fs:9}));
    });
    o.push(A({ x1: 56, y1: 71, x2: 82, y2: 71 },{s:"a",sw:2,hs:5}));
    o.push(R({ x: 236, y: 56, w: 52, h: 22 },{f:"b",rx:5}), T(262,71,"text enc.",{fs:9}));
    o.push(P([[262,56],[262,34],[210,34],[210,40]],{s:"b",sw:2}));
    o.push(T(262,100,"match ↑",{fs:10,f:"c",b:1}), T(262,114,"others ↓",{fs:10,f:"mut"}));

    return o;
  }
};

batch5.multimodal = {
  cap: "An image is cut into patches, encoded, and a small projector maps each into the same embedding size as word tokens. The transformer then reads one mixed sequence of image tokens (violet) and text tokens (blue).",
  draw: function(){
    const o=[];
    o.push(GRID({ x: 14, y: 24, rows: 3, cols: 3, cw: 16, ch: 16 },function(r,c){ return {f:"e",op:0.25+0.12*((r*3+c*2)%5)}; },{gap:2}));
    o.push(A({ x1: 70, y1: 50, x2: 92, y2: 50 },{s:"ink",sw:2,hs:5}));
    o.push(R({ x: 94, y: 34, w: 40, h: 32 },{f:"card",s:"a",sw:2,rx:5}), T(114,53,"encoder",{fs:9}));
    o.push(A({ x1: 136, y1: 50, x2: 154, y2: 50 },{s:"ink",sw:2,hs:5}));
    o.push(R({ x: 156, y: 40, w: 28, h: 20 },{f:"b",rx:4}), T(170,53,"proj",{fs:9}));
    o.push(A({ x1: 170, y1: 62, x2: 170, y2: 84 },{s:"ink",sw:2,hs:5}));
    const xs=[0,1,2,3,4,5,6];
    xs.forEach(function(i){ o.push(R({ x: 14+i*0, y: 0, w: 0, h: 0 },{f:"a"})); });
    for(var i=0;i<4;i++) o.push(R({ x: 100+i*30, y: 88, w: 26, h: 22 },{f:"e",rx:4,s:"ink",sw:1.5}));
    for(i=0;i<2;i++) o.push(R({ x: 220+i*30, y: 88, w: 26, h: 22 },{f:"a",rx:4,s:"ink",sw:1.5}));
    o.push(T(150,126,"image tokens",{fs:10,f:"e"}), T(250,126,"text tokens",{fs:10,f:"a"}));
    o.push(R({ x: 14, y: 88, w: 70, h: 22 },{f:"card",s:"ink",sw:2,rx:6}), T(49,103,"transformer",{fs:9}));
    o.push(A({ x1: 86, y1: 99, x2: 98, y2: 99 },{s:"ink",sw:2,hs:5}));

    return o;
  }
};

batch5.eval = {
  cap: "Scores only mean something on a held-out test set. If test questions leak into the web-scale training data (pink overlap), the model has seen the answers and the score overstates ability.",
  draw: function(){
    const o=[];
    o.push(C(100,70,52,{f:"a",s:"ink",sw:2,op:0.35}), C(176,70,40,{f:"b",s:"ink",sw:2,op:0.35}));
    
    o.push(D("M138 33 A52 52 0 0 1 138 107 A40 40 0 0 1 138 33",{f:"d",s:"ink",sw:1.5,op:0.9}));
    o.push(T(76,72,"training",{fs:11}), T(76,86,"data",{fs:11}), T(198,72,"test",{fs:11}), T(198,86,"set",{fs:11}));
    o.push(T(138,16,"contamination",{fs:10,f:"d",b:1}));
    o.push(L({ x1: 138, y1: 20, x2: 138, y2: 36 },{s:"d",sw:1.5}));
    o.push(R({ x: 244, y: 30, w: 50, h: 80 },{f:"card",s:"ink",sw:1.5,rx:4}));
    o.push(R({ x: 250, y: 56, w: 38, h: 50 },{f:"c",rx:2}), R({ x: 250, y: 36, w: 38, h: 20 },{f:"d",rx:2,op:0.6,dash:"3 2",s:"d",sw:1.5}));
    o.push(T(269,128,"score",{fs:10,f:"mut"}), T(298,50,"",{}));
    o.push(T(269,28,"",{}));

    return o;
  }
};

batch5.halluc = {
  cap: "The model picks tokens by plausibility. Asked for an obscure fact, several plausible names have near-equal probability; the true one (green outline) is not the top, and the fluent wrong pick (pink) reads just as confidently.",
  draw: function(){
    const o=[], nm=["Smith","Chen","Lee","Patel"], p=[0.34,0.28,0.24,0.14];
    o.push(R({ x: 14, y: 14, w: 292, h: 22 },{f:"card",s:"ink",sw:1.5,rx:5}), T(24,29,"Who wrote the 2019 paper on X?",{fs:11,a:"s"}));
    nm.forEach(function(n,i){
      const x=32+i*68, h=nth(p, i)*200, y0=122;
      o.push(R({ x, y: y0-h, w: 52, h },{f:i==0?"d":"mut",rx:4,op:i==0?0.9:0.55}));
      if(i==2) o.push(R({ x: x-3, y: y0-h-3, w: 58, h: h+6 },{s:"c",sw:3,rx:5}));
      o.push(T(x+26,y0+13,n,{fs:11}));
    });
    o.push(T(58,50,"sampled",{fs:10,f:"d",b:1}), T(194,124-0,"",{}));
    o.push(T(194,64,"true answer",{fs:10,f:"c",b:1}));

    return o;
  }
};

batch5.safety = {
  cap: "Red-teamers fire attacks (arrows) at the model's defences (shield). Most are blocked (green), but one finds a gap (pink arrow passes through); each success becomes training data to patch the hole.",
  draw: function(){
    const o=[], ys=[28,52,76,100];
    o.push(D("M180 20 L226 30 L226 78 Q226 108 180 126 Q134 108 134 78 L134 30 Z",{f:"c",s:"ink",sw:2,op:0.35}));
    o.push(R({ x: 168, y: 60, w: 24, h: 16 },{f:"bg"}));
    ys.forEach(function(y,i){
      const ok=i==2;
      if(!ok){ o.push(A({ x1: 24, y1: y+8, x2: 130, y2: y+8 },{s:"mut",sw:2.5,hs:6}), D("M138 "+(y+2)+" l8 12 m0 -12 l-8 12",{s:"c",sw:2})); }
      else o.push(A({ x1: 24, y1: y+8, x2: 126, y2: y+8 },{s:"d",sw:2.5,hs:6}), L({ x1: 194, y1: y+8, x2: 286, y2: y+8 },{s:"d",sw:2.5,dash:"4 3"}));
    });
    o.push(T(60,22,"attacks",{fs:10,f:"mut"}), T(180,138,"",{}));
    
    o.push(T(280,70,"jailbreak",{fs:10,f:"d",b:1}), T(280,100,"→ retrain",{fs:10,f:"d"}));
    o.push(T(180,141,"defences",{fs:10,f:"c"}));

    return o;
  }
};

batch5.interp = {
  cap: "Left: a layer with only 2 neurons stores 3 features as overlapping directions (superposition), so single neurons are hard to read. Right: a sparse autoencoder (SAE) re-expresses the activation in many more units, where one or two light up per feature.",
  draw: function(){
    const o=[], cx=70, cy=76, r=44;
    o.push(C(cx,cy,r,{s:"mut",sw:1.5,dash:"3 3"}), L({ x1: cx-r-6, y1: cy, x2: cx+r+6, y2: cy },{s:"mut",sw:1}), L({ x1: cx, y1: cy-r-6, x2: cx, y2: cy+r+6 },{s:"mut",sw:1}));
    const cols=["a","b","d"] as const, nm=["f1","f2","f3"];
    [90,210,330].forEach(function(d,i){ const a=d*Math.PI/180, x=cx+r*Math.cos(a), y=cy-r*Math.sin(a);
      o.push(A({ x1: cx, y1: cy, x2: x, y2: y },{s:cols[i],sw:3,hs:7}), T(cx+(r+14)*Math.cos(a),cy-(r+10)*Math.sin(a)+3,nth(nm, i),{fs:10,f:cols[i],b:1})); });
    o.push(T(cx,142,"3 features, 2 neurons",{fs:10,f:"mut"}));
    o.push(A({ x1: 130, y1: 76, x2: 168, y2: 76 },{s:"ink",sw:2,hs:6}));
    o.push(T(148,66,"SAE",{fs:10,b:1}));
    const ys=[28,48,68,88,108,128];
    o.push(C(176,60,0.1,{}));
    [0,1].forEach(function(i){ o.push(C(180,60+i*30,7,{f:"card",s:"ink",sw:1.5})); });
    ys.forEach(function(y,i){ const on=(i==1||i==4); [0,1].forEach(function(j){ o.push(L({ x1: 187, y1: 60+j*30, x2: 276, y2: y },{s:"mut",sw:1,op:0.4})); }); });
    ys.forEach(function(y,i){ const on=(i==1||i==4); o.push(C(282,y,7,{f:on?(i==1?"b":"a"):"card",s:"ink",sw:1.5})); });
    o.push(T(282,142,"sparse units",{fs:10,f:"mut"}));

    return o;
  }
};
