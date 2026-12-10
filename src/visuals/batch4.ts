import { nth, R, C, L, P, D, A, T, GRID, CURVE, AXES, type Visual, type Markup } from "./helpers";

export const batch4: Record<string, Visual> = {};


batch4.sft = {
  cap: "Curated (prompt, response) demonstrations are fed to a base model. The loss is computed only on the green response tokens; the blue prompt tokens are context and are masked out.",
  draw: function(){
    const o=[];
    for(let i=0;i<3;i++){ const y=20+i*28;
      o.push(R({ x: 14, y, w: 56, h: 10 },{f:"a",rx:3}), R({ x: 14, y: y+11, w: 56, h: 10 },{f:"c",rx:3})); }
    o.push(A({ x1: 76, y1: 60, x2: 108, y2: 60 },{sw:2.5}));
    o.push(R({ x: 112, y: 36, w: 64, h: 48 },{f:"card",s:"ink",rx:6}), T(144,64,"base LM",{fs:11}));
    o.push(A({ x1: 180, y1: 60, x2: 212, y2: 60 },{sw:2.5}));
    o.push(R({ x: 216, y: 36, w: 84, h: 48 },{f:"c",op:0.25,s:"c",rx:6}), T(258,64,"chat model",{fs:11}));
    for(let j=0;j<8;j++) o.push(R({ x: 14+j*25, y: 106, w: 22, h: 18 },{f:j<4?"a":"c",rx:3,op:j<4?0.45:1}));
    o.push(T(64,142,"prompt: no loss",{fs:10,f:"mut"}), T(164,142,"response: loss here",{fs:10,f:"c",b:1}));

    return o;
  }
};

batch4.peft = {
  cap: "The big weight matrix W stays frozen. Only two skinny matrices B (d×r) and A (r×d) are trained, and their product is added to W's output. Each task gets its own tiny, swappable adapter.",
  draw: function(){
    const o=[];
    o.push(R({ x: 14, y: 22, w: 80, h: 80 },{f:"mut",op:0.35,s:"ink",rx:4}), T(54,66,"W",{fs:16,b:1}), T(54,116,"frozen",{fs:10}));
    o.push(T(108,66,"+",{fs:20}));
    o.push(R({ x: 122, y: 22, w: 14, h: 80 },{f:"e",rx:3}), R({ x: 140, y: 22, w: 80, h: 14 },{f:"b",rx:3}));
    o.push(T(129,116,"B",{fs:12,b:1}), T(180,52,"A",{fs:12,b:1}), T(160,116,"trained",{fs:10}));
    for(let i=0;i<3;i++){ const y=22+i*30, f=(["a","c","d"] as const)[i];
      o.push(R({ x: 246, y, w: 62, h: 24 },{f:"card",s:f,rx:4}), R({ x: 256, y: y+4, w: 7, h: 16 },{f:f,rx:1.5}), R({ x: 268, y: y+4, w: 30, h: 7 },{f:f,op:0.6,rx:1.5}));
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
    o.push(R({ x: 16, y: 24, w: 84, h: 36 },{f:"a",op:0.3,s:"a",rx:6}), T(58,47,"agent (policy)",{fs:10}));
    o.push(R({ x: 220, y: 24, w: 84, h: 36 },{f:"c",op:0.3,s:"c",rx:6}), T(262,47,"environment",{fs:10}));
    o.push(A({ x1: 100, y1: 34, x2: 220, y2: 34 },{s:"ink"}), T(160,29,"action a",{fs:10}));
    o.push(A({ x1: 220, y1: 52, x2: 100, y2: 52 },{s:"ink"}), T(160,66,"state s, reward r",{fs:10}));
    let g=1;
    for(let i=0;i<6;i++){ o.push(R({ x: 24+i*22, y: 128-36*g, w: 16, h: 36*g },{f:"b",rx:2})); g*=0.8; }
    o.push(L({ x1: 18, y1: 128, x2: 152, y2: 128 },{s:"mut",sw:1.5}));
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
      o.push(R({ x: 26+i*30, y: 124-nth(b, i), w: 24, h: nth(b, i) },{f:col[i],rx:2}), T(38+i*30,138,nth(adv, i),{fs:9}));
      o.push(R({ x: 190+i*30, y: 124-nth(a, i), w: 24, h: nth(a, i) },{f:col[i],rx:2}), R({ x: 190+i*30, y: 124-nth(b, i), w: 24, h: nth(b, i) },{s:"ink",sw:1,dash:"3 3",rx:2}));
    }
    o.push(L({ x1: 20, y1: 124, x2: 120, y2: 124 },{s:"mut",sw:1.5}), L({ x1: 184, y1: 124, x2: 284, y2: 124 },{s:"mut",sw:1.5}));
    o.push(A({ x1: 126, y1: 84, x2: 178, y2: 84 },{sw:2.5}), T(152,76,"∇ log π · A",{fs:10}));

    return o;
  }
};

batch4.ppo = {
  cap: "Objective vs. the probability ratio r = π_new / π_old for a good action (A>0). The dashed line would keep rewarding bigger changes; clipping at 1.2 flattens it, so there is no incentive to move far from the old policy.",
  draw: function(){
    const px=function(r: number){return 30+(r-0.5)*250;}, py=function(v: number){return 130-(v-0.5)*100;}, o=[];
    o.push(R({ x: px(0.8), y: 26, w: px(1.2)-px(0.8), h: 104 },{f:"a",op:0.13}));
    o.push(AXES({ x: 30, y: 26, w: 260, h: 104 }));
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
    function txt(y: number){ return [R({ x: 20, y: y+8, w: 70, h: 3 },{f:"mut",op:0.7,rx:1}), R({ x: 20, y: y+15, w: 50, h: 3 },{f:"mut",op:0.7,rx:1})]; }
    o.push(R({ x: 14, y: 22, w: 92, h: 30 },{f:"card",s:"c",rx:5}), txt(22), T(60,19,"chosen",{fs:10,f:"c",b:1}));
    o.push(R({ x: 14, y: 80, w: 92, h: 30 },{f:"card",s:"d",rx:5}), txt(80), T(60,77,"rejected",{fs:10,f:"d",b:1}));
    o.push(A({ x1: 106, y1: 42, x2: 138, y2: 56 },{sw:2}), A({ x1: 106, y1: 92, x2: 138, y2: 76 },{sw:2}));
    o.push(R({ x: 140, y: 46, w: 50, h: 40 },{f:"e",op:0.3,s:"e",rx:6}), T(165,70,"RM",{fs:13,b:1}));
    o.push(A({ x1: 190, y1: 58, x2: 224, y2: 38 },{sw:2}), A({ x1: 190, y1: 76, x2: 224, y2: 96 },{sw:2}));
    o.push(R({ x: 228, y: 30, w: 2.1*30, h: 14 },{f:"c",rx:3}), T(228+63+4,41,"2.1",{fs:10,a:"s"}));
    o.push(R({ x: 228, y: 90, w: 0.4*30, h: 14 },{f:"d",rx:3}), T(228+12+4,101,"0.4",{fs:10,a:"s"}));
    o.push(T(160,132,"loss = −log σ(2.1 − 0.4) = −log 0.85",{fs:10}));

    return o;
  }
};

batch4.rlhf = {
  cap: "The policy writes a response, the reward model scores it (r), and the update uses r minus a KL penalty that measures drift from the frozen SFT reference. The penalty keeps the policy from wandering off to exploit the reward model.",
  draw: function(){
    const o=[];
    o.push(D("M250,126 L250,136 L10,136 L10,43",{s:"mut",sw:2}), A({ x1: 10, y1: 43, x2: 22, y2: 43 },{s:"mut",hs:6}));
    o.push(R({ x: 22, y: 26, w: 80, h: 34 },{f:"a",op:0.3,s:"a",rx:6}), T(62,48,"policy π",{fs:11}));
    o.push(R({ x: 22, y: 94, w: 80, h: 30 },{f:"mut",op:0.4,s:"ink",rx:6}), T(62,113,"SFT ref (frozen)",{fs:9}));
    o.push(A({ x1: 62, y1: 78, x2: 62, y2: 62 },{sw:2}), A({ x1: 62, y1: 78, x2: 62, y2: 92 },{sw:2}), T(72,80,"KL",{fs:10,a:"s",b:1}));
    o.push(R({ x: 214, y: 26, w: 86, h: 34 },{f:"e",op:0.3,s:"e",rx:6}), T(257,48,"reward model",{fs:11}));
    o.push(A({ x1: 102, y1: 43, x2: 212, y2: 43 },{sw:2}), T(157,37,"response y",{fs:10}));
    o.push(R({ x: 184, y: 94, w: 116, h: 30 },{f:"card",s:"ink",rx:6}), T(242,113,"r − β·KL",{fs:12,b:1}));
    o.push(A({ x1: 257, y1: 60, x2: 257, y2: 92 },{sw:2}), T(266,80,"r",{fs:11,a:"s"}));
    o.push(A({ x1: 102, y1: 109, x2: 182, y2: 109 },{sw:2}), T(142,103,"KL",{fs:10}));
    o.push(T(150,152,"gradient update on policy",{fs:10}));

    return o;
  }
};

batch4.dpo = {
  cap: "DPO skips the reward model and the RL loop. For each preference pair it raises the chosen answer's log-probability ratio versus the reference and lowers the rejected one's; the gap (margin) goes into a logistic loss.",
  draw: function(){
    const o=[];
    o.push(R({ x: 12, y: 18, w: 46, h: 30 },{f:"none",s:"mut",sw:1.5,dash:"4 3",rx:5}), T(35,38,"RM",{fs:11,f:"mut"}), L({ x1: 14, y1: 20, x2: 56, y2: 46 },{s:"d",sw:2}), L({ x1: 56, y1: 20, x2: 14, y2: 46 },{s:"d",sw:2}));
    o.push(R({ x: 64, y: 18, w: 46, h: 30 },{f:"none",s:"mut",sw:1.5,dash:"4 3",rx:5}), T(87,38,"RL",{fs:11,f:"mut"}), L({ x1: 66, y1: 20, x2: 108, y2: 46 },{s:"d",sw:2}), L({ x1: 108, y1: 20, x2: 66, y2: 46 },{s:"d",sw:2}));
    o.push(R({ x: 14, y: 76, w: 40, h: 10 },{f:"c",rx:3}), R({ x: 14, y: 90, w: 40, h: 10 },{f:"d",rx:3}), A({ x1: 60, y1: 88, x2: 128, y2: 88 },{sw:2}));
    o.push(L({ x1: 132, y1: 88, x2: 304, y2: 88 },{s:"mut",sw:1.5}));
    o.push(R({ x: 158, y: 50, w: 36, h: 38 },{f:"c",rx:3}), T(176,44,"+1.2",{fs:10,f:"c",b:1}));
    o.push(R({ x: 246, y: 88, w: 36, h: 26 },{f:"d",rx:3}), T(264,126,"−0.8",{fs:10,f:"d",b:1}));
    o.push(A({ x1: 218, y1: 70, x2: 218, y2: 52 },{sw:1.5,hs:5}), A({ x1: 218, y1: 106, x2: 218, y2: 124 },{sw:1.5,hs:5}), L({ x1: 218, y1: 70, x2: 218, y2: 106 },{s:"ink",sw:1.5,dash:"3 3"}));
    o.push(T(226,80,"margin",{fs:10,a:"s"}));
    o.push(T(210,142,"loss = −log σ(β · margin);  log π/π_ref",{fs:10}));

    return o;
  }
};

batch4.rlvr = {
  cap: "Several answers are sampled for one question and a program checks each (green tick = correct). Rewards become group-relative advantages: correct answers are pushed up (+1), wrong ones down (−1). No learned reward model needed.",
  draw: function(){
    const o=[], ok=[1,0,1,0];
    o.push(R({ x: 10, y: 40, w: 36, h: 52 },{f:"card",s:"ink",rx:5}), T(28,70,"Q",{fs:14,b:1}));
    o.push(L({ x1: 46, y1: 66, x2: 56, y2: 66 },{s:"mut"}), L({ x1: 56, y1: 34, x2: 56, y2: 118 },{s:"mut"}));
    o.push(T(112,17,"samples",{fs:10}), T(186,17,"check",{fs:10}), T(262,17,"advantage",{fs:10}));
    o.push(L({ x1: 250, y1: 22, x2: 250, y2: 126 },{s:"mut",sw:1}));
    for(let i=0;i<4;i++){ const y=26+i*27;
      o.push(R({ x: 62, y, w: 100, h: 18 },{f:"card",s:"mut",rx:4}), L({ x1: 70, y1: y+9, x2: 150, y2: y+9 },{s:"mut",sw:2,dash:"6 4"}));
      if(nth(ok, i)!==0){ o.push(C(186,y+9,9,{f:"c",op:0.25,s:"c"}), P([[181,y+9],[185,y+13],[192,y+5]],{s:"c",sw:2.5}));
        o.push(R({ x: 250, y: y+3, w: 34, h: 12 },{f:"c",rx:3}), T(288,y+13,"+1",{fs:10,a:"s"})); }
      else { o.push(C(186,y+9,9,{f:"d",op:0.25,s:"d"}), L({ x1: 181, y1: y+4, x2: 191, y2: y+14 },{s:"d",sw:2.5}), L({ x1: 191, y1: y+4, x2: 181, y2: y+14 },{s:"d",sw:2.5}));
        o.push(R({ x: 216, y: y+3, w: 34, h: 12 },{f:"d",rx:3}), T(212,y+13,"−1",{fs:10,a:"e"})); }
    }
    o.push(T(160,142,"A = (r − mean) / std over the group",{fs:10}));

    return o;
  }
};

batch4.cai = {
  cap: "A written constitution (violet) guides an AI judge that compares two model responses and labels which is better. These AI-made preference pairs stand in for many human labels and feed reward-model or preference training.",
  draw: function(){
    const o=[];
    o.push(R({ x: 12, y: 24, w: 64, h: 86 },{f:"card",s:"e",rx:4}), R({ x: 20, y: 32, w: 48, h: 6 },{f:"e",rx:2}));
    for(let i=0;i<4;i++) o.push(L({ x1: 20, y1: 50+i*14, x2: 68, y2: 50+i*14 },{s:"e",sw:2,op:0.6}));
    o.push(T(44,122,"principles",{fs:10}));
    o.push(R({ x: 104, y: 14, w: 36, h: 16 },{f:"card",s:"ink",rx:3}), R({ x: 150, y: 14, w: 36, h: 16 },{f:"card",s:"ink",rx:3}), T(122,25,"y₁",{fs:10}), T(168,25,"y₂",{fs:10}));
    o.push(A({ x1: 122, y1: 31, x2: 132, y2: 52 },{sw:1.5,hs:5}), A({ x1: 168, y1: 31, x2: 158, y2: 52 },{sw:1.5,hs:5}));
    o.push(R({ x: 104, y: 54, w: 82, h: 44 },{f:"e",op:0.25,s:"e",rx:8}), T(145,72,"AI judge",{fs:11,b:1}), T(145,88,"which is better?",{fs:9}));
    o.push(A({ x1: 76, y1: 76, x2: 102, y2: 76 },{sw:2.5,s:"e"}));
    o.push(A({ x1: 188, y1: 76, x2: 226, y2: 76 },{sw:2.5}));
    o.push(R({ x: 230, y: 52, w: 76, h: 20 },{f:"c",op:0.8,rx:4}), T(268,66,"chosen",{fs:10}));
    o.push(R({ x: 230, y: 80, w: 76, h: 20 },{f:"d",op:0.8,rx:4}), T(268,94,"rejected",{fs:10}));
    o.push(T(268,118,"AI preference pair",{fs:10}));

    return o;
  }
};

batch4.distill = {
  cap: "The student is trained to match the teacher's full output distribution (dashed outlines), not just the top answer. The KL objective shrinks the gap between solid and dashed bars, passing on how likely each alternative is.",
  draw: function(){
    const o=[], tp=[0.55,0.25,0.12,0.08], sp=[0.40,0.30,0.17,0.13];
    o.push(R({ x: 12, y: 18, w: 118, h: 104 },{f:"card",s:"ink",rx:8}));
    tp.forEach(function(p,i){ o.push(R({ x: 26+i*26, y: 112-p*130, w: 20, h: p*130 },{f:"a",rx:2})); });
    o.push(R({ x: 206, y: 50, w: 92, h: 72 },{f:"card",s:"ink",rx:8}));
    sp.forEach(function(p,i){ o.push(R({ x: 216+i*20, y: 112-p*100, w: 14, h: p*100 },{f:"c",rx:2}), R({ x: 216+i*20, y: 112-nth(tp, i)*100, w: 14, h: nth(tp, i)*100 },{s:"ink",sw:1.2,dash:"3 2",rx:2})); });
    o.push(A({ x1: 134, y1: 72, x2: 202, y2: 72 },{sw:2.5}), T(168,64,"KL",{fs:11,b:1}));
    o.push(T(71,136,"large teacher",{fs:10}), T(252,136,"small student",{fs:10}));

    return o;
  }
};

batch4.synth = {
  cap: "A model generates many candidate examples. A verifier (checker or filter) keeps only the good ones (green) and discards the rest (faint); the kept examples form a new training set.",
  draw: function(){
    const o=[];
    o.push(R({ x: 10, y: 46, w: 50, h: 44 },{f:"a",op:0.3,s:"a",rx:6}), T(35,72,"LLM",{fs:12,b:1}));
    o.push(A({ x1: 62, y1: 68, x2: 80, y2: 68 },{sw:2.5}));
    o.push(GRID({ x: 84, y: 24, rows: 4, cols: 4, cw: 16, ch: 16 },function(r,c){ const k=(r*4+c);

 return k%3===0?{f:"c"}:{f:"mut",op:0.4}; },{gap:3}));
    o.push(R({ x: 172, y: 20, w: 10, h: 90 },{f:"e",rx:3}), T(177,126,"verifier",{fs:10}));
    o.push(A({ x1: 184, y1: 66, x2: 214, y2: 66 },{sw:2.5}));
    for(let i=0;i<3;i++) o.push(R({ x: 220+i*3, y: 34+i*20, w: 66, h: 18 },{f:"c",s:"card",sw:1.5,rx:4}));
    o.push(T(255,104,"new dataset",{fs:10}), T(120,120,"candidates",{fs:10}));

    return o;
  }
};

batch4.reasoning = {
  cap: "A plain model answers directly (top). A reasoning model first writes a long chain of thought, including checking and backtracking, before answering (bottom). More generated thinking tokens buy higher accuracy (illustrative bars).",
  draw: function(){
    const o=[];
    o.push(R({ x: 12, y: 22, w: 30, h: 18 },{f:"card",s:"ink",rx:4}), T(27,35,"Q",{fs:11}));
    o.push(A({ x1: 44, y1: 31, x2: 264, y2: 31 },{sw:2}), T(150,24,"direct answer",{fs:10}));
    o.push(R({ x: 268, y: 22, w: 38, h: 18 },{f:"d",op:0.5,s:"d",rx:4}));
    o.push(R({ x: 12, y: 64, w: 30, h: 18 },{f:"card",s:"ink",rx:4}), T(27,77,"Q",{fs:11}));
    o.push(L({ x1: 44, y1: 73, x2: 268, y2: 73 },{s:"mut",sw:2}));
    for(let i=0;i<7;i++) o.push(R({ x: 52+i*30, y: 64, w: 24, h: 18 },{f:"b",op:0.55,s:"b",rx:3}));
    o.push(D("M184,64 Q154,40 124,64",{s:"d",sw:2}), A({ x1: 128, y1: 58, x2: 124, y2: 64 },{s:"d",hs:6}), T(154,46,"wait, recheck",{fs:10,f:"d"}));
    o.push(R({ x: 268, y: 64, w: 38, h: 18 },{f:"c",rx:4}));
    o.push(T(160,98,"long chain of thought",{fs:10}));
    o.push(R({ x: 110, y: 118, w: 34, h: 14 },{f:"d",rx:2}), R({ x: 176, y: 102, w: 34, h: 30 },{f:"c",rx:2}), L({ x1: 100, y1: 132, x2: 220, y2: 132 },{s:"mut",sw:1.5}));
    o.push(T(127,146,"no CoT",{fs:10}), T(193,146,"long CoT",{fs:10}), T(60,126,"accuracy",{fs:10}));

    return o;
  }
};

batch4.tts = {
  cap: "Accuracy rises as you spend more compute at inference (more samples or longer thinking, log scale). With a verifier choosing the best answer the curve climbs further than simple majority voting, which flattens out.",
  draw: function(){
    const o=[];
    o.push(AXES({ x: 34, y: 24, w: 260, h: 100 }));
    o.push(CURVE({ x: 34, y: 24, w: 260, h: 100 },function(t){return 0.3+0.25*(1-Math.exp(-4*t));},{s:"b",sw:2.5}));
    o.push(CURVE({ x: 34, y: 24, w: 260, h: 100 },function(t){return 0.3+0.62*Math.pow(t,0.55);},{s:"a",sw:3}));
    [0,1/3,2/3,1].forEach(function(t,i){ const x=34+260*t, y=124-100*(0.3+0.62*Math.pow(t,0.55));
      o.push(C(x,y,4,{f:"a",s:"card",sw:1}), T(x,138,nth(["1","4","16","64"], i),{fs:10})); });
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
    o.push(R({ x: 90, y: 12, w: 140, h: 36 },{f:"a",op:0.2,s:"a",rx:5}));
    o.push(GRID({ x: 98, y: 18, rows: 2, cols: 8, cw: 12, ch: 10 },function(){return {f:"a"};},{gap:3,rx:2}));
    o.push(A({ x1: 160, y1: 50, x2: 160, y2: 70 },{sw:5,hs:8}), A({ x1: 160, y1: 70, x2: 160, y2: 50 },{sw:5,hs:8}));
    o.push(R({ x: 110, y: 72, w: 100, h: 18 },{f:"b",rx:4}), T(160,85,"SRAM  ~20 MB",{fs:10}));
    o.push(A({ x1: 160, y1: 92, x2: 160, y2: 108 },{sw:2,hs:6}), A({ x1: 160, y1: 108, x2: 160, y2: 92 },{sw:2,hs:6}));
    o.push(R({ x: 30, y: 110, w: 260, h: 24 },{f:"e",op:0.3,s:"e",rx:5}), T(160,126,"HBM  80 GB",{fs:11,b:1}));
    o.push(T(236,32,"tensor cores",{fs:10,a:"s"}), T(176,61,"fastest",{fs:10,a:"s"}), T(220,84,"tiny",{fs:10,a:"s"}), T(176,103,"~3 TB/s",{fs:10,a:"s"}));

    return o;
  }
};

batch4.dp = {
  cap: "Every device holds a full copy of the model and works on a different slice of the batch. Their gradients (coloured) are averaged with an all-reduce so every copy takes the identical step.",
  draw: function(){
    const o=[], cols=["a","b","c"] as const;
    for(let i=0;i<3;i++){ const x=18+i*100, cx=x+43;
      o.push(R({ x, y: 12, w: 86, h: 92 },{f:"none",s:"mut",sw:1.5,dash:"4 3",rx:6}));
      o.push(R({ x: x+8, y: 20, w: 70, h: 14 },{f:cols[i],rx:3}), T(cx,31,"batch slice",{fs:9}));
      o.push(R({ x: x+8, y: 42, w: 70, h: 24 },{f:"card",s:"ink",rx:4}), T(cx,58,"full model",{fs:10}));
      o.push(R({ x: x+8, y: 74, w: 70, h: 14 },{f:cols[i],op:0.5,rx:3}), T(cx,85,"gradient",{fs:9}));
      o.push(L({ x1: cx, y1: 104, x2: cx, y2: 116 },{s:"ink",sw:2}));
    }
    o.push(R({ x: 18, y: 116, w: 286, h: 18 },{f:"card",s:"ink",rx:5}), T(161,129,"all-reduce → mean gradient",{fs:11,b:1}));

    return o;
  }
};

batch4.tp = {
  cap: "One weight matrix W is split by columns across two GPUs. Both get the same input x, each computes half of the output, and the halves are gathered (concatenated) over a fast link, which is needed in every layer.",
  draw: function(){
    const o=[];
    o.push(R({ x: 12, y: 40, w: 16, h: 44 },{f:"b",rx:3}), T(20,98,"x",{fs:11,b:1,a:"m"}));
    o.push(A({ x1: 30, y1: 62, x2: 66, y2: 62 },{sw:2}));
    o.push(D("M20,40 L20,22 L148,22",{s:"ink",sw:2}), A({ x1: 148, y1: 22, x2: 148, y2: 34 },{hs:6}));
    o.push(R({ x: 68, y: 36, w: 52, h: 58 },{f:"a",op:0.45,s:"a",rx:4}), R({ x: 124, y: 36, w: 52, h: 58 },{f:"e",op:0.45,s:"e",rx:4}));
    o.push(T(94,62,"W₀",{fs:12,b:1}), T(150,62,"W₁",{fs:12,b:1}), T(94,80,"GPU 0",{fs:9}), T(150,80,"GPU 1",{fs:9}));
    o.push(A({ x1: 94, y1: 96, x2: 94, y2: 106 },{hs:5}), A({ x1: 150, y1: 96, x2: 150, y2: 106 },{hs:5}));
    o.push(R({ x: 68, y: 108, w: 52, h: 12 },{f:"a",rx:2}), R({ x: 124, y: 108, w: 52, h: 12 },{f:"e",rx:2}));
    o.push(L({ x1: 68, y1: 126, x2: 176, y2: 126 },{s:"ink",sw:2}), T(122,139,"y = [y₀ y₁]",{fs:10}));
    o.push(T(186,60,"half the columns each",{fs:10,a:"s"}), T(186,78,"all-gather per layer",{fs:10,a:"s"}), T(186,96,"(fast NVLink)",{fs:10,a:"s"}));

    return o;
  }
};

batch4.pp = {
  cap: "Rows are GPUs holding consecutive layers; columns are time. Micro-batches 1 to 4 (colours) flow down the pipeline. Faint cells are idle bubbles at the start and end; more micro-batches shrink them.",
  draw: function(){
    const o=[], cols=["a","b","c","e"] as const;
    o.push(GRID({ x: 60, y: 20, rows: 4, cols: 7, cw: 30, ch: 18 },function(s,t){ const m=t-s; if(m>=0&&m<4) return {f:cols[m],t:String(m+1),tf:"bg"};

 return {f:"mut",op:0.15}; },{gap:1.5,rx:3,fs:11}));
    for(let s=0;s<4;s++) o.push(T(54,34+s*19.5,"GPU "+String(s),{fs:10,a:"e"}));
    o.push(A({ x1: 60, y1: 112, x2: 279, y2: 112 },{s:"mut",sw:2}), T(279,126,"time",{fs:10,a:"e"}));
    o.push(R({ x: 60, y: 120, w: 14, h: 10 },{f:"mut",op:0.3,rx:2}), T(80,129,"idle bubble",{fs:10,a:"s"}));

    return o;
  }
};

batch4.fsdp = {
  cap: "Left: ordinary data parallelism keeps a full copy of parameters (blue), gradients (amber) and optimizer state (violet, the biggest) on every GPU. Right: each GPU stores only its third; full layers are all-gathered just in time.",
  draw: function(){
    const o=[];
    o.push(T(60,16,"every GPU full",{fs:10}), T(212,16,"sharded 1/3",{fs:10}));
    [22,52,82].forEach(function(x){ o.push(R({ x, y: 24, w: 22, h: 16 },{f:"a"}), R({ x, y: 40, w: 22, h: 16 },{f:"b"}), R({ x, y: 56, w: 22, h: 64 },{f:"e"})); });
    [182,212,242].forEach(function(x){ o.push(R({ x, y: 24, w: 22, h: 96 },{s:"mut",sw:1,dash:"3 3"}), R({ x, y: 24+16-5.3, w: 22, h: 5.3 },{f:"a"}), R({ x, y: 56-5.3, w: 22, h: 5.3 },{f:"b"}), R({ x, y: 120-21.3, w: 22, h: 21.3 },{f:"e"})); });
    o.push(A({ x1: 112, y1: 72, x2: 174, y2: 72 },{sw:2.5}), T(143,64,"shard",{fs:10}));
    o.push(R({ x: 276, y: 32, w: 8, h: 8 },{f:"a"}), R({ x: 276, y: 50, w: 8, h: 8 },{f:"b"}), R({ x: 276, y: 68, w: 8, h: 8 },{f:"e"}));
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
      o.push(st?R({ x, y: 22, w: 30, h: 24 },{f:"c",s:"ink",sw:1.5,rx:4}):R({ x, y: 22, w: 30, h: 24 },{f:"none",s:"mut",sw:1.5,dash:"4 3",rx:4})); }
    o.push(A({ x1: 300, y1: 62, x2: 16, y2: 62 },{s:"d",sw:2}), T(160,76,"backward",{fs:10,f:"d"}));
    o.push(R({ x: 16+4*37, y: 82, w: 30, h: 12 },{f:"b",rx:3}), R({ x: 16+5*37, y: 82, w: 30, h: 12 },{f:"b",rx:3}), T(16,92,"recomputed:",{fs:10,a:"s"}));
    o.push(R({ x: 16, y: 106, w: 8*22, h: 10 },{f:"mut",op:0.6,rx:2}), T(16+8*22+6,115,"store all: 8",{fs:10,a:"s"}));
    o.push(R({ x: 16, y: 122, w: 3*22, h: 10 },{f:"c",rx:2}), T(16+3*22+6,131,"checkpoints: 3",{fs:10,a:"s"}));

    return o;
  }
};

batch4.epar = {
  cap: "Each GPU holds one expert (bottom). Tokens (coloured by the expert the router chose) sit on whatever GPU they started on, so they are shipped across devices to their expert in an all-to-all exchange.",
  draw: function(){
    const o=[], cols=["a","b","c","e"] as const, tok=[[0,2],[1,0],[3,2],[1,3]], lines: Markup[]=[], toks: Markup[]=[];
    for(let d=0;d<4;d++){
      o.push(R({ x: 12+d*78, y: 12, w: 64, h: 46 },{f:"card",s:"mut",rx:5}), T(44+d*78,23,"GPU "+String(d),{fs:9}));
      o.push(R({ x: 12+d*78, y: 100, w: 64, h: 32 },{f:cols[d],op:0.35,s:cols[d],rx:5}), T(44+d*78,120,"expert "+String(d),{fs:10}));
      nth(tok, d).forEach(function(e,k){ const x=12+d*78+14+k*22+7;
        lines.push(L({ x1: x, y1: 40, x2: 12+e*78+32, y2: 100 },{s:cols[e],sw:2,op:0.85}));
        toks.push(R({ x: x-7, y: 28, w: 14, h: 14 },{f:cols[e],rx:3,s:"card",sw:1})); });
    }
    o.push(lines,toks);
    o.push(T(160,150,"all-to-all: tokens go to their expert's device",{fs:10}));

    return o;
  }
};
