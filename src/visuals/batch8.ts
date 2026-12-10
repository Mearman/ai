import { nth, R, C, L, A, T, GRID, BARS, NET, rnd, type Visual } from "./helpers";

export const batch8: Record<string, Visual> = {};


batch8.unet = {
  cap: "The encoder halves resolution while adding channels (shorter blocks are smaller maps), the decoder upsamples back, and dashed skip connections copy fine detail across at each level so the output keeps sharp spatial structure.",
  draw: function(){
    const out=[], hs=[96,64,40,24], cy=74, lx=[24,58,92], rx=[280,246,212], w=16, skipY=[36,52,60];
    let i;
    for(i=0;i<3;i++){
      out.push(R({ x: nth(lx, i), y: cy-nth(hs, i)/2, w, h: nth(hs, i) },{f:"a",op:0.8,rx:3}));
      out.push(R({ x: nth(rx, i), y: cy-nth(hs, i)/2, w, h: nth(hs, i) },{f:"c",op:0.8,rx:3}));
    }
    out.push(R({ x: 152, y: cy-nth(hs, 3)/2, w, h: nth(hs, 3) },{f:"e",op:0.8,rx:3}));
    // down / up arrows
    out.push(A({ x1: nth(lx, 0)+w+1, y1: cy, x2: nth(lx, 1)-2, y2: cy },{sw:1.5,hs:5}),A({ x1: nth(lx, 1)+w+1, y1: cy, x2: nth(lx, 2)-2, y2: cy },{sw:1.5,hs:5}),A({ x1: nth(lx, 2)+w+1, y1: cy, x2: 150, y2: cy },{sw:1.5,hs:5}));
    out.push(A({ x1: 170, y1: cy, x2: nth(rx, 2)-2, y2: cy },{sw:1.5,hs:5}),A({ x1: nth(rx, 2)+w+1, y1: cy, x2: nth(rx, 1)-2, y2: cy },{sw:1.5,hs:5}),A({ x1: nth(rx, 1)+w+1, y1: cy, x2: nth(rx, 0)-2, y2: cy },{sw:1.5,hs:5}));
    // skips
    for(i=0;i<3;i++) out.push(A({ x1: nth(lx, i)+w, y1: nth(skipY, i), x2: nth(rx, i)-1, y2: nth(skipY, i) },{s:"b",sw:2,hs:6,dash:"5 3"}));
    out.push(T(52,134,"encoder",{fs:11,f:"a",b:1}),T(268,134,"decoder",{fs:11,f:"c",b:1}),T(160,122,"bottleneck",{fs:10,f:"e",b:1}),T(160,24,"skip connections",{fs:10,f:"b",b:1}));

    return out;
  }
};

batch8.diffusion = {
  cap: "Forward: an X-shaped image is progressively buried in Gaussian noise (t=0 clean, t=T pure noise). A learned network (a U-Net) is trained to undo one noise step, so running it backward from pure noise generates a new image.",
  draw: function(){
    const out=[], X=function(r: number,c: number){ return r===c||r+c===3; }; let i: number; const x0=32, tw=40.5, gap=14;
    for(i=0;i<5;i++){
      const t=i/4, x=x0+i*(tw+gap);
      out.push(GRID({ x, y: 20, rows: 4, cols: 4, cw: 9, ch: 9 },function(r,c){ const v=(1-t)*(X(r,c)?1:0)+t*rnd(r*4+c+i*16+1);

 return {f:"a",op:0.1+0.9*v}; },{rx:1.5}));
    }
    out.push(T(x0+tw/2,75,"x0",{fs:10,b:1}),T(x0+4*(tw+gap)+tw/2,75,"xT",{fs:10,b:1}),T(160,75,"t",{fs:10,f:"mut"}));
    out.push(A({ x1: 32, y1: 84, x2: 288, y2: 84 },{sw:2.5,hs:8}));
    out.push(T(160,96,"forward: add noise",{fs:10}));
    out.push(A({ x1: 288, y1: 115, x2: 192, y2: 115 },{s:"b",sw:2.5,hs:8}),A({ x1: 128, y1: 115, x2: 32, y2: 115 },{s:"b",sw:2.5,hs:8}));
    out.push(R({ x: 130, y: 103, w: 60, h: 24 },{f:"card",s:"b",sw:2,rx:5}),T(160,119,"U-Net",{fs:11,f:"b",b:1}));
    out.push(T(160,138,"reverse: denoise step by step",{fs:10,f:"b"}));

    return out;
  }
};

batch8.gnn = {
  cap: "One message-passing round: node v (feature 4) collects its neighbours' features (1, 2, 3) along the edges and updates itself. With a mean aggregator, v becomes (4+1+2+3)/4 = 2.5. The node with 7 is not adjacent to v, so it must wait for another round.",
  draw: function(){
    const out=[], v=[90,70], u=[[36,36,1],[34,106,2],[146,100,3]], z=[158,40,7];
    out.push(L({ x1: nth(nth(u, 0), 0), y1: nth(nth(u, 0), 1), x2: nth(nth(u, 1), 0), y2: nth(nth(u, 1), 1) },{s:"mut",sw:2}));
    out.push(L({ x1: nth(nth(u, 2), 0), y1: nth(nth(u, 2), 1), x2: nth(z, 0), y2: nth(z, 1) },{s:"mut",sw:2}));
    u.forEach(function(p){ out.push(L({ x1: nth(p, 0), y1: nth(p, 1), x2: nth(v, 0), y2: nth(v, 1) },{s:"mut",sw:2})); });
    u.forEach(function(p){
      const dx=nth(v, 0)-nth(p, 0), dy=nth(v, 1)-nth(p, 1), l=Math.hypot(dx,dy), ux=dx/l, uy=dy/l;
      out.push(A({ x1: nth(p, 0)+ux*16, y1: nth(p, 1)+uy*16, x2: nth(v, 0)-ux*18, y2: nth(v, 1)-uy*18 },{s:"b",sw:2.5,hs:7}));
    });
    out.push(C(nth(v, 0),nth(v, 1),14,{f:"a",s:"ink",sw:2}),T(nth(v, 0),nth(v, 1)+4,"4",{fs:12,b:1,f:"card"}));
    u.forEach(function(p){ out.push(C(nth(p, 0),nth(p, 1),11,{f:"card",s:"ink",sw:2}),T(nth(p, 0),nth(p, 1)+4,String(p[2]),{fs:11})); });
    out.push(C(nth(z, 0),nth(z, 1),11,{f:"card",s:"mut",sw:2}),T(nth(z, 0),nth(z, 1)+4,"7",{fs:11,f:"mut"}));
    out.push(T(nth(v, 0)+2,50,"v",{fs:11,f:"a",b:1,a:"s"}));
    out.push(A({ x1: 190, y1: 70, x2: 222, y2: 70 },{sw:2.5,hs:8}),T(206,60,"mean",{fs:10}));
    out.push(C(268,70,16,{f:"c",s:"ink",sw:2}),T(268,75,"2.5",{fs:13,b:1,f:"card"}));
    out.push(T(268,104,"v' = mean(4,1,2,3)",{fs:10}));

    return out;
  }
};

batch8.selfsup = {
  cap: "No human labels: hide 12 of 16 patches (75%) and train the network to reconstruct them from the 4 visible ones. The data itself is the supervision, and the features learned along the way transfer to other tasks.",
  draw: function(){
    const out=[], vis: Record<string,number>={"0,1":1,"1,3":1,"2,0":1,"3,2":1};
    out.push(GRID({ x: 24, y: 28, rows: 4, cols: 4, cw: 14, ch: 14 },function(r,c){ return vis[String(r)+","+String(c)]!==undefined?{f:"a"}:{f:"card",s:"mut",sw:1.2}; },{rx:2}));
    out.push(T(54,106,"input: 25% visible",{fs:10}));
    out.push(A({ x1: 94, y1: 58, x2: 118, y2: 58 },{sw:2,hs:6}));
    const n=NET({ x: 130, y: 34, w: 60, h: 50 },[3,2,3],{f:["a","e","c"] as const,r:5});
    out.push(n.svg);
    out.push(A({ x1: 200, y1: 58, x2: 224, y2: 58 },{sw:2,hs:6}));
    out.push(GRID({ x: 236, y: 28, rows: 4, cols: 4, cw: 14, ch: 14 },function(r,c){ return vis[String(r)+","+String(c)]!==undefined?{f:"a"}:{f:"c",op:0.75}; },{rx:2}));
    out.push(T(266,106,"predict hidden 75%",{fs:10}));
    out.push(T(160,98,"encoder",{fs:10,f:"e",b:1}));
    out.push(L({ x1: 60, y1: 122, x2: 260, y2: 122 },{s:"mut",sw:1.5,dash:"4 3"}),T(160,136,"target = the original data",{fs:10,f:"c",b:1}));

    return out;
  }
};

batch8.dqn = {
  cap: "A network reads the state and outputs one Q-value per action; the agent takes the largest (here 2.8). It trains toward the target r + gamma * max Q(next state) = 1 + 0.9 x 2.8 = 3.52.",
  draw: function(){
    const out=[];
    out.push(GRID({ x: 14, y: 28, rows: 4, cols: 4, cw: 13, ch: 13 },function(r,c){ if(r===1&&c===1) return {f:"b"}; if(r===3&&c===3) return {f:"c"};

 return {f:"card",s:"mut",sw:1}; },{gap:1.5,rx:2}));
    out.push(C(14+1*14.5+6.5,28+1*14.5+6.5,4,{f:"ink"}));
    out.push(T(44,106,"state",{fs:10}));
    out.push(A({ x1: 76, y1: 56, x2: 98, y2: 56 },{sw:2,hs:6}));
    const n=NET({ x: 106, y: 30, w: 56, h: 52 },[3,5],{f:["card","b"] as const,r:5,eop:0.5});
    out.push(n.svg);
    out.push(A({ x1: 174, y1: 56, x2: 196, y2: 56 },{sw:2,hs:6}));
    const q=[1.2,2.8,0.6,0.3];
    out.push(BARS({ x: 204, y: 30, w: 100, h: 76 },q,{max:3,f:["mut","c","mut","mut"] as const,gap:6}));
    ["up","down","left","right"].forEach(function(s,i){ out.push(T(204+11.5+i*29.5,120,nth(["↑","↓","←","→"], i),{fs:12,f:i===1?"c":"ink",b:i===1})); });
    out.push(T(250,24,"Q(s,a) per action",{fs:10}));
    out.push(T(160,138,"target = 1 + 0.9 × 2.8 = 3.52",{fs:10,f:"b",b:1}));

    return out;
  }
};

batch8.metrics = {
  cap: "Confusion matrix of 200 cases (TP 40, FN 10, FP 20, TN 130) and the scores it yields: accuracy 170/200 = 0.85, precision 40/60 = 0.67, recall 40/50 = 0.80, F1 = 0.73. Accuracy looks good here partly because negatives dominate.",
  draw: function(){
    const out=[], cells=[["TP 40","c"],["FN 10","b"],["FP 20","b"],["TN 130","c"]] as const;
    out.push(T(78,24,"pred +",{fs:10}),T(136,24,"pred −",{fs:10}));
    out.push(T(44,54,"actual +",{fs:10,a:"e"}),T(44,96,"actual −",{fs:10,a:"e"}));
    cells.forEach(function(c,k){ const x=50+(k%2)*58, y=30+Math.floor(k/2)*42; out.push(R({ x, y, w: 56, h: 40 },{f:c[1],op:k===0||k===3?0.75:0.55,rx:4}),T(x+28,y+25,c[0],{fs:12,b:1})); });
    const vals=[0.85,40/60,0.8,2*(40/60)*0.8/((40/60)+0.8)], names=["acc","prec","rec","F1"], f=["a","a","a","e"] as const, bw=(100-9)/4;
    out.push(BARS({ x: 200, y: 30, w: 100, h: 84 },vals,{max:1,f:f,gap:3}));
    vals.forEach(function(v,k){ const x=200+k*(bw+3)+bw/2; out.push(T(x,126,nth(names, k),{fs:9}),T(x,30+84*(1-v)-3,v.toFixed(2),{fs:9,b:1})); });
    out.push(L({ x1: 198, y1: 30, x2: 302, y2: 30 },{s:"mut",sw:1,dash:"3 3"}),T(196,33,"1",{fs:8,f:"mut",a:"e"}));

    return out;
  }
};

batch8.sae = {
  cap: "A sparse autoencoder (SAE) takes a model's activation (left), expands it into many more units (middle) while a penalty keeps almost all of them off, and rebuilds the activation from the few that fire (right). Each lit unit tends to stand for one feature.",
  draw: function(){
    const o=[], hs=[34,52,24,44], base=112;
    hs.forEach(function(h,i){ o.push(R({ x: 22+i*13, y: base-h, w: 9, h },{f:"a",rx:2})); });
    o.push(L({ x1: 18, y1: base+2, x2: 76, y2: base+2 },{s:"mut",sw:1}), T(47,126,"activation",{fs:10,f:"mut"}));
    o.push(A({ x1: 84, y1: 78, x2: 118, y2: 78 },{s:"ink",sw:2,hs:6}), T(101,70,"encode",{fs:9,f:"mut"}));
    const n=9, y0=22, st=13;
    for(let i=0;i<n;i++){ const on=(i===2||i===6); o.push(C(150,y0+i*st,5,{f:on?(i===2?"b":"d"):"card",s:"ink",sw:1.3})); }
    o.push(T(150,142,"sparse code",{fs:10,f:"mut"}), T(150,13,"few units on",{fs:9,f:"mut"}));
    o.push(A({ x1: 176, y1: 78, x2: 210, y2: 78 },{s:"ink",sw:2,hs:6}), T(193,70,"decode",{fs:9,f:"mut"}));
    hs.forEach(function(h,i){ o.push(R({ x: 224+i*13, y: base-h, w: 9, h },{f:"c",rx:2})); });
    o.push(L({ x1: 220, y1: base+2, x2: 278, y2: base+2 },{s:"mut",sw:1}), T(249,126,"rebuilt",{fs:10,f:"mut"}));
    o.push(T(160,166,"loss = reconstruction error + sparsity penalty",{fs:9,f:"mut"}));

    return o;
  }
};
