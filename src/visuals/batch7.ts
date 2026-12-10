import { R, C, E, L, P, D, A, T, G, GRID, BARS, AXES, NET, rnd, type Visual, type Point, type Colour, type Markup } from "./helpers";

export const batch7: Record<string, Visual> = {};


function trap(x: number,y: number,w1: number,w2: number,h: number,f: Colour,s?: Colour){ // trapezoid, left edge width w1 (vertical extent), right edge w2, centred on y
  return P([[x,y-w1/2],[x+h,y-w2/2],[x+h,y+w2/2],[x,y+w1/2]],{closed:1,f:f,s:s||"ink",sw:1.8});
}

batch7.pca = {
  cap: "Correlated 2-D points projected onto their principal axes. PC1 (blue) is the direction of greatest variance; PC2 (amber) is perpendicular and captures the rest. Keeping only PC1 reduces 2 dimensions to 1 while keeping most of the variance.",
  draw: function(){
    let out=[], th=-0.5, ux=Math.cos(th), uy=Math.sin(th), vx=-uy, vy=ux, cx=110, cy=80, pts: Point[]=[], s1=0, s2=0;
    for(let i=0;i<28;i++){
      const a=(rnd(i+1)+rnd(i+50)+rnd(i+90)-1.5)*2*58, b=(rnd(i+200)-0.5)*2*13;
      pts.push([a,b]); s1+=a*a; s2+=b*b;
    }
    const pct=Math.round(100*s1/(s1+s2));
    out.push(AXES(10,18,200,118));
    out.push(L(cx-ux*85,cy-uy*85,cx+ux*85,cy+uy*85,{s:"mut",sw:1,dash:"3 3"}));
    pts.forEach(function(p){
      const x=cx+p[0]*ux+p[1]*vx, y=cy+p[0]*uy+p[1]*vy, px=cx+p[0]*ux, py=cy+p[0]*uy;
      out.push(L(x,y,px,py,{s:"mut",sw:0.8,op:0.7}));
    });
    pts.forEach(function(p){ const x=cx+p[0]*ux+p[1]*vx, y=cy+p[0]*uy+p[1]*vy; out.push(C(x,y,3,{f:"c"})); });
    out.push(A(cx,cy,cx+ux*80,cy+uy*80,{s:"a",sw:3,hs:8}), A(cx,cy,cx+vx*34,cy+vy*34,{s:"b",sw:3,hs:8}));
    out.push(T(cx+ux*82+2,cy+uy*82-4,"PC1",{fs:11,f:"a",b:1,a:"s"}), T(cx+vx*36+4,cy+vy*36+10,"PC2",{fs:11,f:"b",b:1,a:"s"}));
    // 1-D result
    out.push(T(268,26,"keep PC1 only",{fs:11,b:1}));
    out.push(L(236,80,300,80,{s:"mut",sw:1.5}));
    pts.forEach(function(p){ out.push(C(268+p[0]*0.55,80,2.6,{f:"c",op:0.8})); });
    out.push(A(222,80,232,80,{s:"ink",sw:1.5,hs:5}));
    out.push(T(268,110,pct+"% of variance",{fs:11,f:"a",b:1}), T(268,124,"kept (1 of 2 dims)",{fs:10,f:"mut"}));

    return out;
  }
};

batch7.conv = {
  cap: "A 3x3 kernel slides over the pixel grid. At each position it multiplies elementwise and sums (here [1,0,-1] columns detect a vertical edge). The highlighted window straddles the dark-to-bright edge, so it gives the largest magnitude, -3.",
  draw: function(){
    const out=[], img=[[0,0,1,1,1],[0,0,1,1,1],[0,0,1,1,1],[0,0,1,1,1],[0,0,1,1,1]], k=[[1,0,-1],[1,0,-1],[1,0,-1]];
    function conv(r: number,c: number){ let s=0; for(let i=0;i<3;i++)for(let j=0;j<3;j++) s+=img[r+i]![c+j]!*k[i]![j]!;

 return s; }
    const wr=0, wc=1, cs=17, gap=1.5, step=cs+gap;
    out.push(GRID(14,26,5,5,cs,cs,function(r,c){ return {f:img[r]![c]?"a":"card",s:"mut",sw:1,op:img[r]![c]?0.75:1,t:img[r]![c],tf:img[r]![c]?"card":"mut"}; },{fs:9}));
    out.push(R(14+wc*step-1.5,26+wr*step-1.5,3*step+1.5,3*step+1.5,{s:"b",sw:3,rx:3}));
    out.push(T(14+2.5*step,18,"image",{fs:11,b:1}));
    out.push(GRID(138,44,3,3,17,17,function(r,c){ return {f:"b",op:0.35,t:k[r]![c],tf:"ink"}; },{fs:10}));
    out.push(T(138+27,36,"kernel",{fs:11,b:1,f:"b"}));
    out.push(A(112,62,134,62,{s:"mut",sw:1.5,hs:5}));
    out.push(A(198,62,222,62,{s:"mut",sw:1.5,hs:5}));
    const o: number[][]=[]; for(let r=0;r<3;r++){o.push([]);for(let c=0;c<3;c++)o[r]!.push(conv(r,c));}
    out.push(GRID(230,26,3,3,20,20,function(r,c){ const v=o[r]![c]!;

 return {f:"c",op:v<0?0.12:0.15+0.2*Math.abs(v)/3,t:v,tf:"ink"}; },{fs:10}));
    out.push(R(230+wc*21.5-1.5,26-1.5,23,23,{s:"b",sw:3,rx:3}));
    out.push(T(230+31,18,"output",{fs:11,b:1,f:"c"}));
    out.push(T(160,136,"multiply + sum at every position",{fs:10,f:"mut"}));

    return out;
  }
};

batch7.cnn = {
  cap: "A convolutional network: stacks of feature maps shrink spatially through convolution and pooling while the channel count grows, then a dense layer maps the final features to class scores.",
  draw: function(){
    const out=[];
    function stack(x: number,y: number,s: number,n: number,f: Colour,op: number){ for(let i=n-1;i>=0;i--) out.push(R(x+i*5,y-i*5,s,s,{f:f,s:"ink",sw:1.5,op:op,rx:2})); }
    // image: 3 channels
    stack(12,76,50,3,"card",1); out.push(T(30,136,"image",{fs:10}));
    stack(100,76,36,4,"a",0.7); out.push(T(112,136,"conv",{fs:10}));
    stack(166,76,22,6,"a",0.7); out.push(T(172,136,"pool + conv",{fs:10}));
    const nn=NET(232,40,40,64,[5,3],{f:["b","b"] as const,r:4,eop:0.5});
    out.push(nn.svg);
    out.push(T(252,136,"dense",{fs:10}));
    out.push(R(288,48,16,14,{f:"c",rx:2,op:0.9}),R(288,70,16,14,{f:"mut",rx:2}),R(288,92,16,14,{f:"mut",rx:2}));
    out.push(L(272,72,288,55,{s:"mut",sw:1.5}),L(272,72,288,77,{s:"mut",sw:1.5}),L(272,72,288,99,{s:"mut",sw:1.5}));
    out.push(A(66,72,96,72,{sw:1.5,hs:5}),A(142,72,162,72,{sw:1.5,hs:5}),A(200,72,226,72,{sw:1.5,hs:5}));

    return out;
  }
};

function glyph(f: Colour,op: number){ // asymmetric "F" in a 20x26 box centred on origin
  return R(-8,-13,5,26,{f:f,op:op})+R(-3,-13,11,5,{f:f,op:op})+R(-3,-3,8,5,{f:f,op:op});
}
batch7.augment = {
  cap: "One labelled image is turned into many by label-preserving transforms: flip, rotate, crop and zoom, brightness change, noise. The model sees more variety than the dataset really holds, which reduces overfitting.",
  draw: function(){
    const out=[], tiles=[], tx=[132,190,248], ty=[26,82];
    out.push(R(18,42,56,56,{f:"card",s:"a",sw:2.5,rx:6}), G(glyph("a",1),{x:46,y:70}), T(46,34,"original",{fs:11,b:1}));
    out.push(A(80,70,124,70,{s:"mut",sw:2,hs:6}));
    function tile(i: number,child: Markup,name: string){
      const x=tx[i%3]!, y=ty[Math.floor(i/3)]!;
      out.push(R(x,y,50,50,{f:"card",s:"mut",sw:1.5,rx:5}));
      out.push(G(child,{x:x+25,y:y+25}));
      out.push(T(x+25,y+62,name,{fs:9,f:"mut"}));
    }
    tile(0,G(glyph("a",1),{s:"-1,1"}) ,"flip");
    tile(1,G(glyph("a",1),{r:22}),"rotate");
    tile(2,G(glyph("a",1),{s:1.6,x:-8,y:-6}),"crop + zoom");
    tile(3,G(glyph("b",0.55),{}),"brightness");
    const nz=[]; for(let i=0;i<26;i++) nz.push(C((rnd(i+5)-0.5)*42,(rnd(i+60)-0.5)*42,1.3,{f:"ink",op:0.55}));
    tile(4,[glyph("a",0.9),nz.join("")],"noise");
    tile(5,G(glyph("a",1),{x:9,y:7}),"shift");

    return out;
  }
};

batch7.ae = {
  cap: "An autoencoder squeezes its input through a narrow code z and tries to rebuild it. The encoder compresses, the decoder expands, and the loss is the reconstruction error between x and its output.",
  draw: function(){
    const out=[], cy=70;
    function bars(x: number,vals: readonly number[],f: Colour,op: number){ out.push(BARS(x,cy-28,28,56,vals,{f:f,gap:2,max:1,op:op,rx:1})); }
    const v=[0.9,0.4,0.7,0.2,0.6,0.35], w=[0.82,0.45,0.66,0.28,0.58,0.4];
    bars(10,v,"a",1);
    out.push(trap(48,cy,56,14,70,"a"), trap(172,cy,14,56,70,"c"));
    out.push(R(118,cy-9,18,18,{f:"b",s:"ink",sw:2,rx:4}));
        bars(250,w,"c",1);
    out.push(A(38,cy,46,cy,{sw:1.5,hs:5}), A(240,cy,248,cy,{sw:1.5,hs:5}));
    out.push(T(24,cy+44,"x",{fs:12,b:1}), T(264,cy+44,"x̂ ≈ x",{fs:12,b:1}), T(127,cy+44,"z",{fs:12,b:1,f:"b"}));
    out.push(T(83,22,"encoder",{fs:11,f:"a",b:1}), T(207,22,"decoder",{fs:11,f:"c",b:1}));
    out.push(T(127,cy-18,"6 → 2 → 6",{fs:9,f:"mut"}));
        out.push(T(150,136,"loss = |x - x̂|²",{fs:10,f:"d"}));

    return out;
  }
};

batch7.vae = {
  cap: "The encoder outputs a distribution (mean mu, spread sigma) rather than a single code. A sample z from it goes to the decoder. A KL term pulls each blob towards the dashed unit Gaussian so the latent space stays smooth and can be sampled from.",
  draw: function(){
    const out=[], cy=70;
    out.push(R(10,cy-18,26,36,{f:"a",op:0.8,rx:3}), T(23,cy+36,"x",{fs:12,b:1}));
    out.push(trap(44,cy,36,12,44,"a"));
    // latent plane
    const px=128,py=24,pw=84,ph=84, mx=px+pw/2, my=py+ph/2;
    out.push(R(px,py,pw,ph,{f:"card",s:"mut",sw:1.5,rx:4}));
    out.push(C(mx,my,26,{s:"mut",sw:1.5,dash:"4 3"}));
    out.push(E(mx+10,my-9,17,10,{f:"b",op:0.35,s:"b",sw:2}));
    out.push(C(mx+10,my-9,2.5,{f:"ink"}));
    out.push(C(mx+19,my-13,4,{f:"d",s:"ink",sw:1.5}));
    out.push(T(mx+8,py+ph+14,"mean μ, spread σ",{fs:10,f:"b",b:1}), T(mx,py-5,"latent space",{fs:10}));
    out.push(T(px+pw-2,py+ph-6,"N(0,1)",{fs:9,f:"mut",a:"e"}));
    out.push(A(92,cy,124,cy,{sw:1.5,hs:5}));
    out.push(A(216,cy,230,cy,{sw:1.5,hs:5}));
    out.push(trap(232,cy,12,36,40,"c"));
    out.push(R(280,cy-18,26,36,{f:"c",op:0.8,rx:3}), T(293,cy+36,"x̂",{fs:12,b:1}));
    out.push(A(274,cy,278,cy,{sw:1.5,hs:4}));
    out.push(T(238,cy+36,"z",{fs:11,f:"d",b:1}));

    return out;
  }
};

batch7.gan = {
  cap: "Two networks play a game. The generator G turns random noise into fake samples; the discriminator D sees real and fake samples and tries to tell them apart. D's verdict is the training signal for G, and each improves the other.",
  draw: function(){
    const out=[], gy=44, ry=100;
    // noise
    const nz=[]; for(let i=0;i<12;i++) nz.push(C(14+rnd(i+3)*30,gy-14+rnd(i+30)*28,2.2,{f:"mut"}));
    out.push(nz.join(""), T(29,gy+30,"noise z",{fs:10,f:"mut"}));
    out.push(A(50,gy,66,gy,{sw:1.5,hs:5}));
    out.push(trap(68,gy,16,40,44,"a"), T(90,gy+4,"G",{fs:13,b:1,f:"card"}));
    out.push(A(114,gy,140,gy,{sw:1.5,hs:5}));
    // fake samples
    const fk=[[150,gy-8],[160,gy+6],[170,gy-4],[156,gy+12],[168,gy-14]];
    fk.forEach(function(p){ out.push(C(p[0]!,gy-0+(p[1]!-gy),4,{f:"a",s:"ink",sw:1})); });
    out.push(T(160,gy+30,"fake",{fs:10,f:"a",b:1}));
    // real samples
    const rl=[[150,ry-8],[160,ry+6],[170,ry-4],[156,ry+12],[168,ry-14]];
    rl.forEach(function(p){ out.push(R(p[0]!-4,p[1]!-4,8,8,{f:"c",s:"ink",sw:1,rx:1})); });
    out.push(T(160,ry+30,"real data",{fs:10,f:"c",b:1}));
    // D
    out.push(A(182,gy+6,206,ry-36,{sw:1.5,hs:5}), A(182,ry-6,206,ry-26,{sw:1.5,hs:5}));
    out.push(trap(208,72,56,16,44,"b"), T(228,76,"D",{fs:13,b:1}));
    out.push(A(254,72,270,72,{sw:1.5,hs:5}));
    out.push(R(272,60,34,24,{f:"card",s:"ink",sw:1.5,rx:4}), T(289,76,"real?",{fs:10,f:"c",b:1}));
    // feedback to G
    out.push(D("M289 60 Q289 14 130 14 Q90 14 90 28",{s:"d",sw:2,dash:"5 3"}), A(90,22,90,24,{s:"d",sw:2,hs:6}));
    out.push(T(190,10,"gradient from D improves G",{fs:10,f:"d"}));

    return out;
  }
};
