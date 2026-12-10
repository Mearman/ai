import { R, C, L, P, D, A, T, GRID, CURVE, AXES, type Visual, type Markup } from "./helpers";

export const batch4: Record<string, Visual> = {};


batch4.sft = {
  cap: "Curated (prompt, response) demonstrations are fed to a base model. The loss is computed only on the green response tokens; the blue prompt tokens are context and are masked out.",
  draw: function(){
    const o=[];
    for(let i=0;i<3;i++){ const y=20+i*28;
      o.push(R(14,y,56,10,{f:"a",rx:3}), R(14,y+11,56,10,{f:"c",rx:3})); }
    o.push(A(76,60,108,60,{sw:2.5}));
    o.push(R(112,36,64,48,{f:"card",s:"ink",rx:6}), T(144,64,"base LM",{fs:11}));
    o.push(A(180,60,212,60,{sw:2.5}));
    o.push(R(216,36,84,48,{f:"c",op:0.25,s:"c",rx:6}), T(258,64,"chat model",{fs:11}));
    for(let j=0;j<8;j++) o.push(R(14+j*25,106,22,18,{f:j<4?"a":"c",rx:3,op:j<4?0.45:1}));
    o.push(T(64,142,"prompt: no loss",{fs:10,f:"mut"}), T(164,142,"response: loss here",{fs:10,f:"c",b:1}));

    return o;
  }
};

batch4.peft = {
  cap: "The big weight matrix W stays frozen. Only two skinny matrices B (d×r) and A (r×d) are trained, and their product is added to W's output. Each task gets its own tiny, swappable adapter.",
  draw: function(){
    const o=[];
    o.push(R(14,22,80,80,{f:"mut",op:0.35,s:"ink",rx:4}), T(54,66,"W",{fs:16,b:1}), T(54,116,"frozen",{fs:10}));
    o.push(T(108,66,"+",{fs:20}));
    o.push(R(122,22,14,80,{f:"e",rx:3}), R(140,22,80,14,{f:"b",rx:3}));
    o.push(T(129,116,"B",{fs:12,b:1}), T(180,52,"A",{fs:12,b:1}), T(160,116,"trained",{fs:10}));
    for(let i=0;i<3;i++){ const y=22+i*30, f=(["a","c","d"] as const)[i];
      o.push(R(246,y,62,24,{f:"card",s:f,rx:4}), R(256,y+4,7,16,{f:f,rx:1.5}), R(268,y+4,30,7,{f:f,op:0.6,rx:1.5}));
    }
    o.push(T(277,18,"adapters",{fs:10}));
    o.push(T(160,138,"16.8M frozen  vs  65K trained (d=4096, r=8)",{fs:10}));

    return o;
  }
};

batch4.rl = {
  cap: "The agent picks actions; the environment returns a new state and a reward. The goal is the discounted return, so later rewards (shorter bars, gamma = 0.8) count less. Exploring tries new actions; exploiting uses the best known.",
  draw: function(){
    const o=[];
    o.push(R(16,24,84,36,{f:"a",op:0.3,s:"a",rx:6}), T(58,47,"agent (policy)",{fs:10}));
    o.push(R(220,24,84,36,{f:"c",op:0.3,s:"c",rx:6}), T(262,47,"environment",{fs:10}));
    o.push(A(100,34,220,34,{s:"ink"}), T(160,29,"action a",{fs:10}));
    o.push(A(220,52,100,52,{s:"ink"}), T(160,66,"state s, reward r",{fs:10}));
    let g=1;
    for(let i=0;i<6;i++){ o.push(R(24+i*22,128-36*g,16,36*g,{f:"b",rx:2})); g*=0.8; }
    o.push(L(18,128,152,128,{s:"mut",sw:1.5}));
    o.push(T(88,90,"G = Σ γᵗ rₜ",{fs:11,b:1}));
    o.push(T(176,104,"explore: try new actions",{fs:10,a:"s",f:"d"}), T(176,122,"exploit: best known one",{fs:10,a:"s",f:"c"}));

    return o;
  }
};

batch4.pg = {
  cap: "Policy probabilities before and after one update. The action with positive advantage (green, A=+2) gains probability; the one with negative advantage (pink) loses it. Dashed outlines show the old values.",
  draw: function(){
    const o=[], b=[50,30,20], a=[40,28,32], col=["d","mut","c"] as const, adv=["A=−1","A=0","A=+2"];
    o.push(T(60,18,"π before",{fs:11,b:1}), T(236,18,"π after",{fs:11,b:1}));
    for(let i=0;i<3;i++){
      o.push(R(26+i*30,124-b[i]!,24,b[i]!,{f:col[i],rx:2}), T(38+i*30,138,adv[i]!,{fs:9}));
      o.push(R(190+i*30,124-a[i]!,24,a[i]!,{f:col[i],rx:2}), R(190+i*30,124-b[i]!,24,b[i]!,{s:"ink",sw:1,dash:"3 3",rx:2}));
    }
    o.push(L(20,124,120,124,{s:"mut",sw:1.5}), L(184,124,284,124,{s:"mut",sw:1.5}));
    o.push(A(126,84,178,84,{sw:2.5}), T(152,76,"∇ log π · A",{fs:10}));

    return o;
  }
};

batch4.ppo = {
  cap: "Objective vs. the probability ratio r = π_new / π_old for a good action (A>0). The dashed line would keep rewarding bigger changes; clipping at 1.2 flattens it, so there is no incentive to move far from the old policy.",
  draw: function(){
    const px=function(r: number){return 30+(r-0.5)*250;}, py=function(v: number){return 130-(v-0.5)*100;}, o=[];
    o.push(R(px(0.8),26,px(1.2)-px(0.8),104,{f:"a",op:0.13}));
    o.push(AXES(30,26,260,104));
    o.push(P([[px(0.5),py(0.5)],[px(1.5),py(1.5)]],{s:"mut",sw:2,dash:"5 4"}));
    o.push(P([[px(0.5),py(0.5)],[px(1.2),py(1.2)],[px(1.5),py(1.2)]],{s:"a",sw:3}));
    o.push(C(px(1),py(1),4.5,{f:"b",s:"ink",sw:1.5}));
    o.push(T(36,22,"objective (A>0)",{fs:10,a:"s"}));
    o.push(T(px(1.35),py(1.2)-8,"clipped: flat",{fs:10}));
    o.push(T(px(0.8),142,"0.8",{fs:10}), T(px(1.2),142,"1.2",{fs:10}), T(px(1),142,"1",{fs:10}));
    o.push(T(160,157,"ratio r = π_new / π_old",{fs:10}));

    return o;
  }
};

batch4.rm = {
  cap: "A reward model reads a chosen and a rejected response and gives each a scalar score. Training pushes the chosen score above the rejected one: loss = −log σ(r_chosen − r_rejected).",
  draw: function(){
    const o=[];
    function txt(y: number){ return [R(20,y+8,70,3,{f:"mut",op:0.7,rx:1}), R(20,y+15,50,3,{f:"mut",op:0.7,rx:1})]; }
    o.push(R(14,22,92,30,{f:"card",s:"c",rx:5}), txt(22), T(60,19,"chosen",{fs:10,f:"c",b:1}));
    o.push(R(14,80,92,30,{f:"card",s:"d",rx:5}), txt(80), T(60,77,"rejected",{fs:10,f:"d",b:1}));
    o.push(A(106,42,138,56,{sw:2}), A(106,92,138,76,{sw:2}));
    o.push(R(140,46,50,40,{f:"e",op:0.3,s:"e",rx:6}), T(165,70,"RM",{fs:13,b:1}));
    o.push(A(190,58,224,38,{sw:2}), A(190,76,224,96,{sw:2}));
    o.push(R(228,30,2.1*30,14,{f:"c",rx:3}), T(228+63+4,41,"2.1",{fs:10,a:"s"}));
    o.push(R(228,90,0.4*30,14,{f:"d",rx:3}), T(228+12+4,101,"0.4",{fs:10,a:"s"}));
    o.push(T(160,132,"loss = −log σ(2.1 − 0.4) = −log 0.85",{fs:10}));

    return o;
  }
};

batch4.rlhf = {
  cap: "The policy writes a response, the reward model scores it (r), and the update uses r minus a KL penalty that measures drift from the frozen SFT reference. The penalty keeps the policy from wandering off to exploit the reward model.",
  draw: function(){
    const o=[];
    o.push(D("M250,126 L250,136 L10,136 L10,43",{s:"mut",sw:2}), A(10,43,22,43,{s:"mut",hs:6}));
    o.push(R(22,26,80,34,{f:"a",op:0.3,s:"a",rx:6}), T(62,48,"policy π",{fs:11}));
    o.push(R(22,94,80,30,{f:"mut",op:0.4,s:"ink",rx:6}), T(62,113,"SFT ref (frozen)",{fs:9}));
    o.push(A(62,78,62,62,{sw:2}), A(62,78,62,92,{sw:2}), T(72,80,"KL",{fs:10,a:"s",b:1}));
    o.push(R(214,26,86,34,{f:"e",op:0.3,s:"e",rx:6}), T(257,48,"reward model",{fs:11}));
    o.push(A(102,43,212,43,{sw:2}), T(157,37,"response y",{fs:10}));
    o.push(R(184,94,116,30,{f:"card",s:"ink",rx:6}), T(242,113,"r − β·KL",{fs:12,b:1}));
    o.push(A(257,60,257,92,{sw:2}), T(266,80,"r",{fs:11,a:"s"}));
    o.push(A(102,109,182,109,{sw:2}), T(142,103,"KL",{fs:10}));
    o.push(T(150,152,"gradient update on policy",{fs:10}));

    return o;
  }
};

batch4.dpo = {
  cap: "DPO skips the reward model and the RL loop. For each preference pair it raises the chosen answer's log-probability ratio versus the reference and lowers the rejected one's; the gap (margin) goes into a logistic loss.",
  draw: function(){
    const o=[];
    o.push(R(12,18,46,30,{f:"none",s:"mut",sw:1.5,dash:"4 3",rx:5}), T(35,38,"RM",{fs:11,f:"mut"}), L(14,20,56,46,{s:"d",sw:2}), L(56,20,14,46,{s:"d",sw:2}));
    o.push(R(64,18,46,30,{f:"none",s:"mut",sw:1.5,dash:"4 3",rx:5}), T(87,38,"RL",{fs:11,f:"mut"}), L(66,20,108,46,{s:"d",sw:2}), L(108,20,66,46,{s:"d",sw:2}));
    o.push(R(14,76,40,10,{f:"c",rx:3}), R(14,90,40,10,{f:"d",rx:3}), A(60,88,128,88,{sw:2}));
    o.push(L(132,88,304,88,{s:"mut",sw:1.5}));
    o.push(R(158,50,36,38,{f:"c",rx:3}), T(176,44,"+1.2",{fs:10,f:"c",b:1}));
    o.push(R(246,88,36,26,{f:"d",rx:3}), T(264,126,"−0.8",{fs:10,f:"d",b:1}));
    o.push(A(218,70,218,52,{sw:1.5,hs:5}), A(218,106,218,124,{sw:1.5,hs:5}), L(218,70,218,106,{s:"ink",sw:1.5,dash:"3 3"}));
    o.push(T(226,80,"margin",{fs:10,a:"s"}));
    o.push(T(210,142,"loss = −log σ(β · margin);  log π/π_ref",{fs:10}));

    return o;
  }
};

batch4.rlvr = {
  cap: "Several answers are sampled for one question and a program checks each (green tick = correct). Rewards become group-relative advantages: correct answers are pushed up (+1), wrong ones down (−1). No learned reward model needed.",
  draw: function(){
    const o=[], ok=[1,0,1,0];
    o.push(R(10,40,36,52,{f:"card",s:"ink",rx:5}), T(28,70,"Q",{fs:14,b:1}));
    o.push(L(46,66,56,66,{s:"mut"}), L(56,34,56,118,{s:"mut"}));
    o.push(T(112,17,"samples",{fs:10}), T(186,17,"check",{fs:10}), T(262,17,"advantage",{fs:10}));
    o.push(L(250,22,250,126,{s:"mut",sw:1}));
    for(let i=0;i<4;i++){ const y=26+i*27;
      o.push(R(62,y,100,18,{f:"card",s:"mut",rx:4}), L(70,y+9,150,y+9,{s:"mut",sw:2,dash:"6 4"}));
      if(ok[i]){ o.push(C(186,y+9,9,{f:"c",op:0.25,s:"c"}), P([[181,y+9],[185,y+13],[192,y+5]],{s:"c",sw:2.5}));
        o.push(R(250,y+3,34,12,{f:"c",rx:3}), T(288,y+13,"+1",{fs:10,a:"s"})); }
      else { o.push(C(186,y+9,9,{f:"d",op:0.25,s:"d"}), L(181,y+4,191,y+14,{s:"d",sw:2.5}), L(191,y+4,181,y+14,{s:"d",sw:2.5}));
        o.push(R(216,y+3,34,12,{f:"d",rx:3}), T(212,y+13,"−1",{fs:10,a:"e"})); }
    }
    o.push(T(160,142,"A = (r − mean) / std over the group",{fs:10}));

    return o;
  }
};

batch4.cai = {
  cap: "A written constitution (violet) guides an AI judge that compares two model responses and labels which is better. These AI-made preference pairs stand in for many human labels and feed reward-model or preference training.",
  draw: function(){
    const o=[];
    o.push(R(12,24,64,86,{f:"card",s:"e",rx:4}), R(20,32,48,6,{f:"e",rx:2}));
    for(let i=0;i<4;i++) o.push(L(20,50+i*14,68,50+i*14,{s:"e",sw:2,op:0.6}));
    o.push(T(44,122,"principles",{fs:10}));
    o.push(R(104,14,36,16,{f:"card",s:"ink",rx:3}), R(150,14,36,16,{f:"card",s:"ink",rx:3}), T(122,25,"y₁",{fs:10}), T(168,25,"y₂",{fs:10}));
    o.push(A(122,31,132,52,{sw:1.5,hs:5}), A(168,31,158,52,{sw:1.5,hs:5}));
    o.push(R(104,54,82,44,{f:"e",op:0.25,s:"e",rx:8}), T(145,72,"AI judge",{fs:11,b:1}), T(145,88,"which is better?",{fs:9}));
    o.push(A(76,76,102,76,{sw:2.5,s:"e"}));
    o.push(A(188,76,226,76,{sw:2.5}));
    o.push(R(230,52,76,20,{f:"c",op:0.8,rx:4}), T(268,66,"chosen",{fs:10}));
    o.push(R(230,80,76,20,{f:"d",op:0.8,rx:4}), T(268,94,"rejected",{fs:10}));
    o.push(T(268,118,"AI preference pair",{fs:10}));

    return o;
  }
};

batch4.distill = {
  cap: "The student is trained to match the teacher's full output distribution (dashed outlines), not just the top answer. The KL objective shrinks the gap between solid and dashed bars, passing on how likely each alternative is.",
  draw: function(){
    const o=[], tp=[0.55,0.25,0.12,0.08], sp=[0.40,0.30,0.17,0.13];
    o.push(R(12,18,118,104,{f:"card",s:"ink",rx:8}));
    tp.forEach(function(p,i){ o.push(R(26+i*26,112-p*130,20,p*130,{f:"a",rx:2})); });
    o.push(R(206,50,92,72,{f:"card",s:"ink",rx:8}));
    sp.forEach(function(p,i){ o.push(R(216+i*20,112-p*100,14,p*100,{f:"c",rx:2}), R(216+i*20,112-tp[i]!*100,14,tp[i]!*100,{s:"ink",sw:1.2,dash:"3 2",rx:2})); });
    o.push(A(134,72,202,72,{sw:2.5}), T(168,64,"KL",{fs:11,b:1}));
    o.push(T(71,136,"large teacher",{fs:10}), T(252,136,"small student",{fs:10}));

    return o;
  }
};

batch4.synth = {
  cap: "A model generates many candidate examples. A verifier (checker or filter) keeps only the good ones (green) and discards the rest (faint); the kept examples form a new training set.",
  draw: function(){
    const o=[];
    o.push(R(10,46,50,44,{f:"a",op:0.3,s:"a",rx:6}), T(35,72,"LLM",{fs:12,b:1}));
    o.push(A(62,68,80,68,{sw:2.5}));
    o.push(GRID(84,24,4,4,16,16,function(r,c){ const k=(r*4+c);

 return k%3===0?{f:"c"}:{f:"mut",op:0.4}; },{gap:3}));
    o.push(R(172,20,10,90,{f:"e",rx:3}), T(177,126,"verifier",{fs:10}));
    o.push(A(184,66,214,66,{sw:2.5}));
    for(let i=0;i<3;i++) o.push(R(220+i*3,34+i*20,66,18,{f:"c",s:"card",sw:1.5,rx:4}));
    o.push(T(255,104,"new dataset",{fs:10}), T(120,120,"candidates",{fs:10}));

    return o;
  }
};

batch4.reasoning = {
  cap: "A plain model answers directly (top). A reasoning model first writes a long chain of thought, including checking and backtracking, before answering (bottom). More generated thinking tokens buy higher accuracy (illustrative bars).",
  draw: function(){
    const o=[];
    o.push(R(12,22,30,18,{f:"card",s:"ink",rx:4}), T(27,35,"Q",{fs:11}));
    o.push(A(44,31,264,31,{sw:2}), T(150,24,"direct answer",{fs:10}));
    o.push(R(268,22,38,18,{f:"d",op:0.5,s:"d",rx:4}));
    o.push(R(12,64,30,18,{f:"card",s:"ink",rx:4}), T(27,77,"Q",{fs:11}));
    o.push(L(44,73,268,73,{s:"mut",sw:2}));
    for(let i=0;i<7;i++) o.push(R(52+i*30,64,24,18,{f:"b",op:0.55,s:"b",rx:3}));
    o.push(D("M184,64 Q154,40 124,64",{s:"d",sw:2}), A(128,58,124,64,{s:"d",hs:6}), T(154,46,"wait, recheck",{fs:10,f:"d"}));
    o.push(R(268,64,38,18,{f:"c",rx:4}));
    o.push(T(160,98,"long chain of thought",{fs:10}));
    o.push(R(110,118,34,14,{f:"d",rx:2}), R(176,102,34,30,{f:"c",rx:2}), L(100,132,220,132,{s:"mut",sw:1.5}));
    o.push(T(127,146,"no CoT",{fs:10}), T(193,146,"long CoT",{fs:10}), T(60,126,"accuracy",{fs:10}));

    return o;
  }
};

batch4.tts = {
  cap: "Accuracy rises as you spend more compute at inference (more samples or longer thinking, log scale). With a verifier choosing the best answer the curve climbs further than simple majority voting, which flattens out.",
  draw: function(){
    const o=[];
    o.push(AXES(34,24,260,100));
    o.push(CURVE(34,24,260,100,function(t){return 0.3+0.25*(1-Math.exp(-4*t));},{s:"b",sw:2.5}));
    o.push(CURVE(34,24,260,100,function(t){return 0.3+0.62*Math.pow(t,0.55);},{s:"a",sw:3}));
    [0,1/3,2/3,1].forEach(function(t,i){ const x=34+260*t, y=124-100*(0.3+0.62*Math.pow(t,0.55));
      o.push(C(x,y,4,{f:"a",s:"card",sw:1}), T(x,138,["1","4","16","64"][i]!,{fs:10})); });
    o.push(T(40,20,"accuracy",{fs:10,a:"s"}));
    o.push(T(100,34,"verifier-guided search",{fs:10,f:"a",b:1,a:"s"}));
    o.push(T(180,96,"majority vote",{fs:10,f:"b",b:1,a:"s"}));
    o.push(T(164,153,"samples / thinking per question (log)",{fs:10}));

    return o;
  }
};

batch4.gpu = {
  cap: "Tensor cores (blue) do the matrix math, fed from tiny, very fast on-chip SRAM, which is fed from big but slower HBM. Thicker arrows mean more bandwidth; speed comes from moving less data between levels.",
  draw: function(){
    const o=[];
    o.push(R(90,12,140,36,{f:"a",op:0.2,s:"a",rx:5}));
    o.push(GRID(98,18,2,8,12,10,function(){return {f:"a"};},{gap:3,rx:2}));
    o.push(A(160,50,160,70,{sw:5,hs:8}), A(160,70,160,50,{sw:5,hs:8}));
    o.push(R(110,72,100,18,{f:"b",rx:4}), T(160,85,"SRAM  ~20 MB",{fs:10}));
    o.push(A(160,92,160,108,{sw:2,hs:6}), A(160,108,160,92,{sw:2,hs:6}));
    o.push(R(30,110,260,24,{f:"e",op:0.3,s:"e",rx:5}), T(160,126,"HBM  80 GB",{fs:11,b:1}));
    o.push(T(236,32,"tensor cores",{fs:10,a:"s"}), T(176,61,"fastest",{fs:10,a:"s"}), T(220,84,"tiny",{fs:10,a:"s"}), T(176,103,"~3 TB/s",{fs:10,a:"s"}));

    return o;
  }
};

batch4.dp = {
  cap: "Every device holds a full copy of the model and works on a different slice of the batch. Their gradients (coloured) are averaged with an all-reduce so every copy takes the identical step.",
  draw: function(){
    const o=[], cols=["a","b","c"] as const;
    for(let i=0;i<3;i++){ const x=18+i*100, cx=x+43;
      o.push(R(x,12,86,92,{f:"none",s:"mut",sw:1.5,dash:"4 3",rx:6}));
      o.push(R(x+8,20,70,14,{f:cols[i],rx:3}), T(cx,31,"batch slice",{fs:9}));
      o.push(R(x+8,42,70,24,{f:"card",s:"ink",rx:4}), T(cx,58,"full model",{fs:10}));
      o.push(R(x+8,74,70,14,{f:cols[i],op:0.5,rx:3}), T(cx,85,"gradient",{fs:9}));
      o.push(L(cx,104,cx,116,{s:"ink",sw:2}));
    }
    o.push(R(18,116,286,18,{f:"card",s:"ink",rx:5}), T(161,129,"all-reduce → mean gradient",{fs:11,b:1}));

    return o;
  }
};

batch4.tp = {
  cap: "One weight matrix W is split by columns across two GPUs. Both get the same input x, each computes half of the output, and the halves are gathered (concatenated) over a fast link, which is needed in every layer.",
  draw: function(){
    const o=[];
    o.push(R(12,40,16,44,{f:"b",rx:3}), T(20,98,"x",{fs:11,b:1,a:"m"}));
    o.push(A(30,62,66,62,{sw:2}));
    o.push(D("M20,40 L20,22 L148,22",{s:"ink",sw:2}), A(148,22,148,34,{hs:6}));
    o.push(R(68,36,52,58,{f:"a",op:0.45,s:"a",rx:4}), R(124,36,52,58,{f:"e",op:0.45,s:"e",rx:4}));
    o.push(T(94,62,"W₀",{fs:12,b:1}), T(150,62,"W₁",{fs:12,b:1}), T(94,80,"GPU 0",{fs:9}), T(150,80,"GPU 1",{fs:9}));
    o.push(A(94,96,94,106,{hs:5}), A(150,96,150,106,{hs:5}));
    o.push(R(68,108,52,12,{f:"a",rx:2}), R(124,108,52,12,{f:"e",rx:2}));
    o.push(L(68,126,176,126,{s:"ink",sw:2}), T(122,139,"y = [y₀ y₁]",{fs:10}));
    o.push(T(186,60,"half the columns each",{fs:10,a:"s"}), T(186,78,"all-gather per layer",{fs:10,a:"s"}), T(186,96,"(fast NVLink)",{fs:10,a:"s"}));

    return o;
  }
};

batch4.pp = {
  cap: "Rows are GPUs holding consecutive layers; columns are time. Micro-batches 1 to 4 (colours) flow down the pipeline. Faint cells are idle bubbles at the start and end; more micro-batches shrink them.",
  draw: function(){
    const o=[], cols=["a","b","c","e"] as const;
    o.push(GRID(60,20,4,7,30,18,function(s,t){ const m=t-s; if(m>=0&&m<4) return {f:cols[m],t:String(m+1),tf:"bg"};

 return {f:"mut",op:0.15}; },{gap:1.5,rx:3,fs:11}));
    for(let s=0;s<4;s++) o.push(T(54,34+s*19.5,"GPU "+s,{fs:10,a:"e"}));
    o.push(A(60,112,279,112,{s:"mut",sw:2}), T(279,126,"time",{fs:10,a:"e"}));
    o.push(R(60,120,14,10,{f:"mut",op:0.3,rx:2}), T(80,129,"idle bubble",{fs:10,a:"s"}));

    return o;
  }
};

batch4.fsdp = {
  cap: "Left: ordinary data parallelism keeps a full copy of parameters (blue), gradients (amber) and optimizer state (violet, the biggest) on every GPU. Right: each GPU stores only its third; full layers are all-gathered just in time.",
  draw: function(){
    const o=[];
    o.push(T(60,16,"every GPU full",{fs:10}), T(212,16,"sharded 1/3",{fs:10}));
    [22,52,82].forEach(function(x){ o.push(R(x,24,22,16,{f:"a"}), R(x,40,22,16,{f:"b"}), R(x,56,22,64,{f:"e"})); });
    [182,212,242].forEach(function(x){ o.push(R(x,24,22,96,{s:"mut",sw:1,dash:"3 3"}), R(x,24+16-5.3,22,5.3,{f:"a"}), R(x,56-5.3,22,5.3,{f:"b"}), R(x,120-21.3,22,21.3,{f:"e"})); });
    o.push(A(112,72,174,72,{sw:2.5}), T(143,64,"shard",{fs:10}));
    o.push(R(276,32,8,8,{f:"a"}), R(276,50,8,8,{f:"b"}), R(276,68,8,8,{f:"e"}));
    o.push(T(288,40,"param",{fs:9,a:"s"}), T(288,58,"grad",{fs:9,a:"s"}), T(288,76,"opt",{fs:9,a:"s"}));
    o.push(T(212,136,"all-gather per layer, then free",{fs:10}));

    return o;
  }
};

batch4.ckpt = {
  cap: "Normally every layer's activation is kept for the backward pass. With checkpointing only a few (green) are stored; the dashed ones are dropped and recomputed from the nearest checkpoint when needed, trading extra compute for memory.",
  draw: function(){
    const o=[];
    o.push(T(160,16,"forward",{fs:10}));
    for(let i=0;i<8;i++){ const x=16+i*37, st=(i%3===0);
      o.push(st?R(x,22,30,24,{f:"c",s:"ink",sw:1.5,rx:4}):R(x,22,30,24,{f:"none",s:"mut",sw:1.5,dash:"4 3",rx:4})); }
    o.push(A(300,62,16,62,{s:"d",sw:2}), T(160,76,"backward",{fs:10,f:"d"}));
    o.push(R(16+4*37,82,30,12,{f:"b",rx:3}), R(16+5*37,82,30,12,{f:"b",rx:3}), T(16,92,"recomputed:",{fs:10,a:"s"}));
    o.push(R(16,106,8*22,10,{f:"mut",op:0.6,rx:2}), T(16+8*22+6,115,"store all: 8",{fs:10,a:"s"}));
    o.push(R(16,122,3*22,10,{f:"c",rx:2}), T(16+3*22+6,131,"checkpoints: 3",{fs:10,a:"s"}));

    return o;
  }
};

batch4.epar = {
  cap: "Each GPU holds one expert (bottom). Tokens (coloured by the expert the router chose) sit on whatever GPU they started on, so they are shipped across devices to their expert in an all-to-all exchange.",
  draw: function(){
    const o=[], cols=["a","b","c","e"] as const, tok=[[0,2],[1,0],[3,2],[1,3]], lines: Markup[]=[], toks: Markup[]=[];
    for(var d=0;d<4;d++){
      o.push(R(12+d*78,12,64,46,{f:"card",s:"mut",rx:5}), T(44+d*78,23,"GPU "+d,{fs:9}));
      o.push(R(12+d*78,100,64,32,{f:cols[d],op:0.35,s:cols[d],rx:5}), T(44+d*78,120,"expert "+d,{fs:10}));
      tok[d]!.forEach(function(e,k){ const x=12+d*78+14+k*22+7;
        lines.push(L(x,40,12+e*78+32,100,{s:cols[e],sw:2,op:0.85}));
        toks.push(R(x-7,28,14,14,{f:cols[e],rx:3,s:"card",sw:1})); });
    }
    o.push(lines,toks);
    o.push(T(160,150,"all-to-all: tokens go to their expert's device",{fs:10}));

    return o;
  }
};
