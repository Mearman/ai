/** The layout search result for the concept graph, keyed by `sig`, the concept ids and edges it was computed for. */
export const precomputedLayout = {
  "sig": "linalg,calc,prob,stats,info,optim,numerics,lowrank,symbols,autoreg,ngram,bpe,embed,w2v,corpus,curation,template,mle,softmax,xent,gd,sgd,logreg,generalize,regularize,mlp,act,universal,backprop,autodiff,init,norm,residual,dropout,rnn,vanish,lstm,seq2seq,bahdanau,momentum,adam,lrsched,gclip,dotattn,selfattn,causal,mha,posenc,rope,ffn,block,transformer,unembed,decoder,encoder,gqa,mla,sparseattn,linattn,ssm,moe,flash,longctx,vit,pretrain,flops,scaling,mixedprec,gradaccum,icl,transfer,sft,peft,rl,pg,ppo,rm,rlhf,dpo,rlvr,cai,distill,synth,reasoning,tts,gpu,dp,tp,pp,fsdp,ckpt,epar,sampling,beam,kvcache,roofline,contbatch,paged,prefix,quant,spec,structured,perplexity,prompting,cot,selfcons,vecsearch,rag,tools,agents,mcp,ctxeng,clip,multimodal,eval,halluc,safety,linreg,knn,bayes,tree,ensemble,svm,kmeans,pca,conv,cnn,augment,ae,vae,gan,unet,diffusion,gnn,selfsup,dqn,metrics,sae,interp|prob>stats,prob>info,calc>optim,linalg>optim,linalg>numerics,linalg>lowrank,prob>symbols,prob>autoreg,symbols>autoreg,autoreg>ngram,stats>ngram,bayes>ngram,symbols>bpe,info>bpe,linalg>embed,symbols>embed,embed>w2v,sgd>w2v,symbols>corpus,corpus>curation,bpe>curation,bpe>template,stats>mle,prob>softmax,calc>softmax,info>xent,mle>xent,softmax>xent,optim>gd,gd>sgd,stats>sgd,softmax>logreg,xent>logreg,gd>logreg,linreg>logreg,stats>generalize,generalize>regularize,linalg>mlp,logreg>mlp,mlp>act,mlp>universal,act>universal,calc>backprop,mlp>backprop,backprop>autodiff,mlp>init,prob>init,mlp>norm,stats>norm,backprop>residual,regularize>dropout,mlp>dropout,mlp>rnn,autoreg>rnn,backprop>rnn,rnn>vanish,backprop>vanish,rnn>lstm,vanish>lstm,lstm>seq2seq,embed>seq2seq,seq2seq>bahdanau,softmax>bahdanau,sgd>momentum,momentum>adam,regularize>adam,sgd>lrsched,backprop>gclip,numerics>gclip,bahdanau>dotattn,linalg>dotattn,dotattn>selfattn,selfattn>causal,autoreg>causal,selfattn>mha,selfattn>posenc,posenc>rope,linalg>rope,mlp>ffn,act>ffn,mha>block,ffn>block,residual>block,norm>block,block>transformer,posenc>transformer,embed>transformer,seq2seq>transformer,embed>unembed,softmax>unembed,linalg>unembed,transformer>decoder,causal>decoder,unembed>decoder,transformer>encoder,mha>gqa,kvcache>gqa,gqa>mla,lowrank>mla,selfattn>sparseattn,selfattn>linattn,rnn>linattn,rnn>ssm,linalg>ssm,ffn>moe,softmax>moe,selfattn>flash,gpu>flash,rope>longctx,flash>longctx,transformer>vit,cnn>vit,decoder>pretrain,xent>pretrain,curation>pretrain,selfsup>pretrain,mixedprec>pretrain,tp>pretrain,gradaccum>pretrain,lrsched>pretrain,mlp>flops,gpu>flops,pretrain>scaling,flops>scaling,generalize>scaling,numerics>mixedprec,gpu>mixedprec,sgd>gradaccum,pretrain>icl,selfattn>icl,sgd>transfer,generalize>transfer,transfer>sft,template>sft,transfer>peft,lowrank>peft,prob>rl,optim>rl,rl>pg,calc>pg,pg>ppo,prob>rm,xent>rm,rm>rlhf,ppo>rlhf,info>rlhf,rlhf>dpo,pg>rlvr,rlhf>rlvr,rlhf>cai,info>distill,sgd>distill,sft>synth,distill>synth,rlvr>reasoning,cot>reasoning,reasoning>tts,selfcons>tts,scaling>tts,linalg>gpu,sgd>dp,gpu>dp,gpu>tp,linalg>tp,gpu>pp,backprop>pp,dp>fsdp,adam>fsdp,backprop>ckpt,gpu>ckpt,moe>epar,dp>epar,softmax>sampling,autoreg>sampling,autoreg>beam,selfattn>kvcache,causal>kvcache,gpu>roofline,kvcache>roofline,kvcache>contbatch,roofline>contbatch,kvcache>paged,contbatch>paged,kvcache>prefix,numerics>quant,roofline>quant,sampling>spec,roofline>spec,sampling>structured,bpe>structured,info>perplexity,autoreg>perplexity,icl>prompting,prompting>cot,cot>selfcons,sampling>selfcons,embed>vecsearch,linalg>vecsearch,knn>vecsearch,kmeans>vecsearch,vecsearch>rag,prompting>rag,sft>tools,structured>tools,prompting>tools,tools>agents,cot>agents,tools>mcp,rag>ctxeng,longctx>ctxeng,prefix>ctxeng,prompting>ctxeng,vit>clip,embed>clip,info>clip,selfsup>clip,vit>multimodal,clip>multimodal,sft>multimodal,perplexity>eval,generalize>eval,metrics>eval,pretrain>halluc,eval>halluc,rlhf>safety,eval>safety,linalg>linreg,stats>linreg,optim>linreg,linalg>knn,stats>knn,prob>bayes,stats>bayes,info>tree,stats>tree,tree>ensemble,generalize>ensemble,linalg>svm,optim>svm,regularize>svm,linalg>kmeans,stats>kmeans,linalg>pca,lowrank>pca,stats>pca,linalg>conv,mlp>conv,conv>cnn,backprop>cnn,generalize>augment,regularize>augment,mlp>ae,lowrank>ae,ae>vae,info>vae,prob>vae,mlp>gan,xent>gan,cnn>unet,residual>unet,unet>diffusion,prob>diffusion,mlp>gnn,linalg>gnn,ae>selfsup,generalize>selfsup,augment>selfsup,w2v>selfsup,rl>dqn,mlp>dqn,prob>metrics,generalize>metrics,ae>sae,interp>sae,transformer>interp,lowrank>interp,ae>interp",
  "slots": {
    "linalg": 5,
    "calc": 10,
    "prob": 15,
    "stats": 12,
    "info": 15,
    "optim": 9,
    "numerics": 0,
    "lowrank": 4,
    "symbols": 10,
    "autoreg": 15,
    "ngram": 16,
    "bpe": 10,
    "embed": 7,
    "w2v": 8,
    "corpus": 9,
    "curation": 9,
    "template": 10,
    "mle": 11,
    "softmax": 10,
    "xent": 11,
    "gd": 9,
    "sgd": 12,
    "logreg": 8,
    "generalize": 14,
    "regularize": 11,
    "mlp": 7,
    "act": 4,
    "universal": 4,
    "backprop": 5,
    "autodiff": 2,
    "init": 16,
    "norm": 7,
    "residual": 5,
    "dropout": 9,
    "rnn": 11,
    "vanish": 11,
    "lstm": 11,
    "seq2seq": 7,
    "bahdanau": 9,
    "momentum": 12,
    "adam": 13,
    "lrsched": 11,
    "gclip": 1,
    "dotattn": 8,
    "selfattn": 9,
    "causal": 12,
    "mha": 6,
    "posenc": 9,
    "rope": 8,
    "ffn": 7,
    "block": 7,
    "transformer": 7,
    "unembed": 6,
    "decoder": 8,
    "encoder": 7,
    "gqa": 6,
    "mla": 3,
    "sparseattn": 10,
    "linattn": 11,
    "ssm": 5,
    "moe": 10,
    "flash": 8,
    "longctx": 8,
    "vit": 6,
    "pretrain": 11,
    "flops": 10,
    "scaling": 14,
    "mixedprec": 0,
    "gradaccum": 13,
    "icl": 9,
    "transfer": 14,
    "sft": 15,
    "peft": 12,
    "rl": 18,
    "pg": 19,
    "ppo": 20,
    "rm": 20,
    "rlhf": 20,
    "dpo": 20,
    "rlvr": 19,
    "cai": 21,
    "distill": 15,
    "synth": 16,
    "reasoning": 17,
    "tts": 14,
    "gpu": 8,
    "dp": 12,
    "tp": 9,
    "pp": 8,
    "fsdp": 13,
    "ckpt": 6,
    "epar": 10,
    "sampling": 15,
    "beam": 19,
    "kvcache": 12,
    "roofline": 12,
    "contbatch": 12,
    "paged": 12,
    "prefix": 12,
    "quant": 0,
    "spec": 14,
    "structured": 15,
    "perplexity": 17,
    "prompting": 9,
    "cot": 13,
    "selfcons": 14,
    "vecsearch": 5,
    "rag": 5,
    "tools": 15,
    "agents": 13,
    "mcp": 15,
    "ctxeng": 8,
    "clip": 13,
    "multimodal": 13,
    "eval": 17,
    "halluc": 16,
    "safety": 18,
    "linreg": 8,
    "knn": 7,
    "bayes": 16,
    "tree": 13,
    "ensemble": 13,
    "svm": 10,
    "kmeans": 8,
    "pca": 1,
    "conv": 3,
    "cnn": 3,
    "augment": 14,
    "ae": 6,
    "vae": 15,
    "gan": 11,
    "unet": 4,
    "diffusion": 15,
    "gnn": 2,
    "selfsup": 13,
    "dqn": 18,
    "metrics": 18,
    "sae": 5,
    "interp": 4
  },
  "rows": {
    "linalg": 1,
    "calc": 1,
    "prob": 0,
    "stats": 1,
    "info": 2,
    "optim": 2,
    "numerics": 6,
    "lowrank": 5,
    "symbols": 3,
    "autoreg": 4,
    "ngram": 5,
    "bpe": 4,
    "embed": 4,
    "w2v": 5,
    "corpus": 4,
    "curation": 5,
    "template": 5,
    "mle": 2,
    "softmax": 2,
    "xent": 3,
    "gd": 3,
    "sgd": 4,
    "logreg": 4,
    "generalize": 4,
    "regularize": 5,
    "mlp": 5,
    "act": 6,
    "universal": 7,
    "backprop": 6,
    "autodiff": 7,
    "init": 6,
    "norm": 6,
    "residual": 7,
    "dropout": 6,
    "rnn": 7,
    "vanish": 8,
    "lstm": 9,
    "seq2seq": 10,
    "bahdanau": 11,
    "momentum": 5,
    "adam": 6,
    "lrsched": 17,
    "gclip": 7,
    "dotattn": 12,
    "selfattn": 13,
    "causal": 14,
    "mha": 14,
    "posenc": 14,
    "rope": 15,
    "ffn": 7,
    "block": 15,
    "transformer": 16,
    "unembed": 5,
    "decoder": 17,
    "encoder": 17,
    "gqa": 16,
    "mla": 17,
    "sparseattn": 14,
    "linattn": 14,
    "ssm": 8,
    "moe": 8,
    "flash": 14,
    "longctx": 16,
    "vit": 17,
    "pretrain": 18,
    "flops": 7,
    "scaling": 19,
    "mixedprec": 7,
    "gradaccum": 17,
    "icl": 19,
    "transfer": 5,
    "sft": 6,
    "peft": 6,
    "rl": 3,
    "pg": 4,
    "ppo": 5,
    "rm": 4,
    "rlhf": 6,
    "dpo": 7,
    "rlvr": 7,
    "cai": 7,
    "distill": 5,
    "synth": 7,
    "reasoning": 22,
    "tts": 23,
    "gpu": 6,
    "dp": 7,
    "tp": 7,
    "pp": 7,
    "fsdp": 8,
    "ckpt": 7,
    "epar": 9,
    "sampling": 16,
    "beam": 5,
    "kvcache": 15,
    "roofline": 16,
    "contbatch": 17,
    "paged": 18,
    "prefix": 21,
    "quant": 17,
    "spec": 17,
    "structured": 17,
    "perplexity": 5,
    "prompting": 20,
    "cot": 21,
    "selfcons": 22,
    "vecsearch": 5,
    "rag": 21,
    "tools": 21,
    "agents": 22,
    "mcp": 22,
    "ctxeng": 22,
    "clip": 18,
    "multimodal": 19,
    "eval": 6,
    "halluc": 19,
    "safety": 7,
    "linreg": 3,
    "knn": 2,
    "bayes": 2,
    "tree": 3,
    "ensemble": 5,
    "svm": 6,
    "kmeans": 2,
    "pca": 6,
    "conv": 6,
    "cnn": 7,
    "augment": 6,
    "ae": 6,
    "vae": 7,
    "gan": 6,
    "unet": 8,
    "diffusion": 9,
    "gnn": 6,
    "selfsup": 7,
    "dqn": 6,
    "metrics": 5,
    "sae": 18,
    "interp": 17
  },
  "lanes": {
    "prob>info": [
      15,
      0
    ],
    "linalg>numerics": [
      5,
      2
    ],
    "linalg>lowrank": [
      5,
      0
    ],
    "prob>symbols": [
      15,
      2
    ],
    "prob>autoreg": [
      15,
      1
    ],
    "stats>ngram": [
      13,
      1
    ],
    "bayes>ngram": [
      16,
      5
    ],
    "info>bpe": [
      15,
      4
    ],
    "linalg>embed": [
      7,
      0
    ],
    "prob>softmax": [
      15,
      3
    ],
    "stats>sgd": [
      12,
      0
    ],
    "softmax>logreg": [
      10,
      5
    ],
    "stats>generalize": [
      14,
      1
    ],
    "linalg>mlp": [
      6,
      5
    ],
    "mlp>universal": [
      7,
      3
    ],
    "calc>backprop": [
      10,
      1
    ],
    "prob>init": [
      16,
      1
    ],
    "stats>norm": [
      12,
      1
    ],
    "mlp>rnn": [
      8,
      2
    ],
    "autoreg>rnn": [
      14,
      5
    ],
    "backprop>vanish": [
      6,
      5
    ],
    "rnn>lstm": [
      11,
      5
    ],
    "embed>seq2seq": [
      7,
      4
    ],
    "softmax>bahdanau": [
      10,
      2
    ],
    "sgd>lrsched": [
      12,
      2
    ],
    "linalg>dotattn": [
      6,
      2
    ],
    "autoreg>causal": [
      15,
      4
    ],
    "linalg>rope": [
      6,
      0
    ],
    "mlp>ffn": [
      7,
      5
    ],
    "ffn>block": [
      7,
      3
    ],
    "residual>block": [
      6,
      4
    ],
    "norm>block": [
      7,
      2
    ],
    "posenc>transformer": [
      8,
      2
    ],
    "embed>transformer": [
      7,
      0
    ],
    "seq2seq>transformer": [
      7,
      5
    ],
    "softmax>unembed": [
      8,
      2
    ],
    "linalg>unembed": [
      7,
      1
    ],
    "causal>decoder": [
      11,
      3
    ],
    "unembed>decoder": [
      7,
      1
    ],
    "mha>gqa": [
      6,
      2
    ],
    "lowrank>mla": [
      4,
      0
    ],
    "rnn>linattn": [
      11,
      4
    ],
    "linalg>ssm": [
      5,
      1
    ],
    "softmax>moe": [
      10,
      3
    ],
    "gpu>flash": [
      8,
      1
    ],
    "flash>longctx": [
      8,
      1
    ],
    "cnn>vit": [
      4,
      2
    ],
    "xent>pretrain": [
      11,
      0
    ],
    "curation>pretrain": [
      10,
      0
    ],
    "selfsup>pretrain": [
      13,
      1
    ],
    "mixedprec>pretrain": [
      1,
      0
    ],
    "tp>pretrain": [
      10,
      5
    ],
    "mlp>flops": [
      8,
      3
    ],
    "flops>scaling": [
      10,
      4
    ],
    "generalize>scaling": [
      14,
      0
    ],
    "sgd>gradaccum": [
      13,
      0
    ],
    "selfattn>icl": [
      9,
      1
    ],
    "prob>rl": [
      20,
      1
    ],
    "calc>pg": [
      11,
      4
    ],
    "prob>rm": [
      20,
      0
    ],
    "rm>rlhf": [
      21,
      0
    ],
    "info>rlhf": [
      20,
      2
    ],
    "pg>rlvr": [
      19,
      0
    ],
    "info>distill": [
      14,
      2
    ],
    "distill>synth": [
      16,
      3
    ],
    "rlvr>reasoning": [
      19,
      0
    ],
    "scaling>tts": [
      12,
      4
    ],
    "linalg>gpu": [
      6,
      1
    ],
    "sgd>dp": [
      12,
      4
    ],
    "linalg>tp": [
      6,
      4
    ],
    "adam>fsdp": [
      13,
      5
    ],
    "dp>epar": [
      12,
      1
    ],
    "softmax>sampling": [
      11,
      1
    ],
    "autoreg>sampling": [
      15,
      3
    ],
    "selfattn>kvcache": [
      10,
      1
    ],
    "gpu>roofline": [
      12,
      5
    ],
    "kvcache>contbatch": [
      12,
      4
    ],
    "kvcache>paged": [
      11,
      4
    ],
    "kvcache>prefix": [
      12,
      3
    ],
    "numerics>quant": [
      0,
      0
    ],
    "bpe>structured": [
      11,
      2
    ],
    "info>perplexity": [
      16,
      4
    ],
    "sampling>selfcons": [
      15,
      3
    ],
    "linalg>vecsearch": [
      4,
      0
    ],
    "knn>vecsearch": [
      7,
      2
    ],
    "kmeans>vecsearch": [
      8,
      1
    ],
    "vecsearch>rag": [
      5,
      0
    ],
    "sft>tools": [
      15,
      1
    ],
    "structured>tools": [
      15,
      4
    ],
    "longctx>ctxeng": [
      8,
      1
    ],
    "prompting>ctxeng": [
      9,
      0
    ],
    "embed>clip": [
      8,
      4
    ],
    "info>clip": [
      15,
      0
    ],
    "selfsup>clip": [
      14,
      2
    ],
    "vit>multimodal": [
      6,
      2
    ],
    "sft>multimodal": [
      16,
      4
    ],
    "generalize>eval": [
      15,
      1
    ],
    "eval>halluc": [
      17,
      0
    ],
    "linalg>linreg": [
      7,
      4
    ],
    "stats>linreg": [
      12,
      3
    ],
    "prob>bayes": [
      16,
      2
    ],
    "stats>tree": [
      12,
      4
    ],
    "tree>ensemble": [
      13,
      2
    ],
    "linalg>svm": [
      6,
      3
    ],
    "optim>svm": [
      10,
      4
    ],
    "linalg>pca": [
      5,
      3
    ],
    "stats>pca": [
      1,
      0
    ],
    "linalg>conv": [
      5,
      4
    ],
    "generalize>augment": [
      14,
      4
    ],
    "info>vae": [
      16,
      2
    ],
    "prob>vae": [
      16,
      0
    ],
    "xent>gan": [
      11,
      3
    ],
    "prob>diffusion": [
      15,
      5
    ],
    "linalg>gnn": [
      5,
      5
    ],
    "generalize>selfsup": [
      14,
      3
    ],
    "w2v>selfsup": [
      9,
      1
    ],
    "rl>dqn": [
      18,
      0
    ],
    "prob>metrics": [
      19,
      1
    ],
    "ae>sae": [
      6,
      1
    ],
    "lowrank>interp": [
      4,
      1
    ],
    "ae>interp": [
      5,
      3
    ]
  },
  "ports": {
    "prob>stats": [
      3499.5384615384614,
      2890
    ],
    "prob>info": [
      3526.6153846153848,
      3574
    ],
    "calc>optim": [
      2416.4,
      2235.3333333333335
    ],
    "linalg>optim": [
      1373.2,
      2176.6666666666665
    ],
    "linalg>numerics": [
      1241.2,
      154
    ],
    "linalg>lowrank": [
      1232.4,
      1066
    ],
    "prob>symbols": [
      3540.153846153846,
      2434
    ],
    "prob>autoreg": [
      3513.076923076923,
      3603.3333333333335
    ],
    "symbols>autoreg": [
      2416.4,
      3544.6666666666665
    ],
    "autoreg>ngram": [
      3611.714285714286,
      3802
    ],
    "stats>ngram": [
      2860.6666666666665,
      3758
    ],
    "bayes>ngram": [
      3802,
      3846
    ],
    "symbols>bpe": [
      2451.6,
      2463.3333333333335
    ],
    "info>bpe": [
      3544.6666666666665,
      2404.6666666666665
    ],
    "linalg>embed": [
      1346.8,
      1720.6666666666667
    ],
    "symbols>embed": [
      2486.8,
      1779.3333333333333
    ],
    "embed>w2v": [
      1812.857142857143,
      1948.6666666666667
    ],
    "sgd>w2v": [
      2824,
      2007.3333333333333
    ],
    "symbols>corpus": [
      2381.2,
      2206
    ],
    "corpus>curation": [
      2206,
      2235.3333333333335
    ],
    "bpe>curation": [
      2390,
      2176.6666666666665
    ],
    "bpe>template": [
      2434,
      2434
    ],
    "stats>mle": [
      2816.6666666666665,
      2662
    ],
    "prob>softmax": [
      3553.6923076923076,
      2404.6666666666665
    ],
    "calc>softmax": [
      2451.6,
      2463.3333333333335
    ],
    "info>xent": [
      3603.3333333333335,
      2706
    ],
    "mle>xent": [
      2662,
      2662
    ],
    "softmax>xent": [
      2496.8571428571427,
      2618
    ],
    "optim>gd": [
      2188.4,
      2206
    ],
    "gd>sgd": [
      2235.3333333333335,
      2860.6666666666665
    ],
    "stats>sgd": [
      2846,
      2919.3333333333335
    ],
    "softmax>logreg": [
      2446.5714285714284,
      1960.4
    ],
    "xent>logreg": [
      2714.8,
      1925.2
    ],
    "gd>logreg": [
      2176.6666666666665,
      2030.8
    ],
    "linreg>logreg": [
      1978,
      1995.6
    ],
    "stats>generalize": [
      2963.3333333333335,
      3346
    ],
    "generalize>regularize": [
      3313.6666666666665,
      2662
    ],
    "linalg>mlp": [
      1285.2,
      1720.6666666666667
    ],
    "logreg>mlp": [
      1978,
      1779.3333333333333
    ],
    "mlp>act": [
      1685.4666666666667,
      1060
    ],
    "mlp>universal": [
      1767.6,
      1092.3333333333333
    ],
    "act>universal": [
      1036.6666666666667,
      1036.6666666666667
    ],
    "calc>backprop": [
      2381.2,
      1323.3333333333333
    ],
    "mlp>backprop": [
      1673.7333333333333,
      1264.6666666666667
    ],
    "backprop>autodiff": [
      1245.111111111111,
      610
    ],
    "mlp>init": [
      1826.2666666666667,
      3772.6666666666665
    ],
    "prob>init": [
      3634.923076923077,
      3831.3333333333335
    ],
    "mlp>norm": [
      1714.6666666666667,
      1776.3333333333333
    ],
    "stats>norm": [
      2904.6666666666665,
      1726.6666666666667
    ],
    "backprop>residual": [
      1284.2222222222222,
      1294
    ],
    "regularize>dropout": [
      2609.2,
      2176.6666666666665
    ],
    "mlp>dropout": [
      1791.0666666666666,
      2235.3333333333335
    ],
    "mlp>rnn": [
      1782.3333333333333,
      2618
    ],
    "autoreg>rnn": [
      3561.4285714285716,
      2662
    ],
    "backprop>rnn": [
      1342.888888888889,
      2706
    ],
    "rnn>vanish": [
      2714.8,
      2691.3333333333335
    ],
    "backprop>vanish": [
      1303.7777777777778,
      2632.6666666666665
    ],
    "rnn>lstm": [
      2679.6,
      2632.6666666666665
    ],
    "vanish>lstm": [
      2662,
      2691.3333333333335
    ],
    "lstm>seq2seq": [
      2662,
      1779.3333333333333
    ],
    "embed>seq2seq": [
      1787.7142857142858,
      1720.6666666666667
    ],
    "seq2seq>bahdanau": [
      1779.3333333333333,
      2176.6666666666665
    ],
    "softmax>bahdanau": [
      2396.285714285714,
      2235.3333333333335
    ],
    "sgd>momentum": [
      2890,
      2890
    ],
    "momentum>adam": [
      2890,
      3147.3333333333335
    ],
    "regularize>adam": [
      2644.4,
      3088.6666666666665
    ],
    "sgd>lrsched": [
      2846,
      2662
    ],
    "backprop>gclip": [
      1225.5555555555557,
      352.6666666666667
    ],
    "numerics>gclip": [
      198,
      411.3333333333333
    ],
    "bahdanau>dotattn": [
      2206,
      2007.3333333333333
    ],
    "linalg>dotattn": [
      1320.4,
      1948.6666666666667
    ],
    "dotattn>selfattn": [
      1978,
      2206
    ],
    "selfattn>causal": [
      2254.8888888888887,
      2860.6666666666665
    ],
    "autoreg>causal": [
      3586.5714285714284,
      2919.3333333333335
    ],
    "selfattn>mha": [
      2157.1111111111113,
      1522
    ],
    "selfattn>posenc": [
      2196.222222222222,
      2206
    ],
    "posenc>rope": [
      2176.6666666666665,
      2007.3333333333333
    ],
    "linalg>rope": [
      1338,
      1948.6666666666667
    ],
    "mlp>ffn": [
      1744.1333333333334,
      1720.6666666666667
    ],
    "act>ffn": [
      1101.3333333333333,
      1779.3333333333333
    ],
    "mha>block": [
      1551.3333333333333,
      1732.4
    ],
    "ffn>block": [
      1720.6666666666667,
      1802.8
    ],
    "residual>block": [
      1317.3333333333333,
      1697.2
    ],
    "norm>block": [
      1750,
      1767.6
    ],
    "block>transformer": [
      1750,
      1697.2
    ],
    "posenc>transformer": [
      2235.3333333333335,
      1732.4
    ],
    "embed>transformer": [
      1737.4285714285713,
      1767.6
    ],
    "seq2seq>transformer": [
      1720.6666666666667,
      1802.8
    ],
    "embed>unembed": [
      1712.2857142857142,
      1522
    ],
    "softmax>unembed": [
      2371.1428571428573,
      1566
    ],
    "linalg>unembed": [
      1276.4,
      1478
    ],
    "transformer>decoder": [
      1802.8,
      1975
    ],
    "causal>decoder": [
      2857.6666666666665,
      2022
    ],
    "unembed>decoder": [
      1522,
      1934
    ],
    "transformer>encoder": [
      1767.6,
      1750
    ],
    "mha>gqa": [
      1492.6666666666667,
      1492.6666666666667
    ],
    "kvcache>gqa": [
      2831.3333333333335,
      1551.3333333333333
    ],
    "gqa>mla": [
      1522,
      808.6666666666666
    ],
    "lowrank>mla": [
      1072,
      867.3333333333334
    ],
    "selfattn>sparseattn": [
      2274.4444444444443,
      2434
    ],
    "selfattn>linattn": [
      2215.777777777778,
      2691.3333333333335
    ],
    "rnn>linattn": [
      2644.4,
      2632.6666666666665
    ],
    "rnn>ssm": [
      2609.2,
      1326.3333333333333
    ],
    "linalg>ssm": [
      1214.8,
      1261.6666666666667
    ],
    "ffn>moe": [
      1779.3333333333333,
      2404.6666666666665
    ],
    "softmax>moe": [
      2421.4285714285716,
      2463.3333333333335
    ],
    "selfattn>flash": [
      2137.5555555555557,
      1948.6666666666667
    ],
    "gpu>flash": [
      2026.888888888889,
      2007.3333333333333
    ],
    "rope>longctx": [
      1978,
      2007.3333333333333
    ],
    "flash>longctx": [
      1978,
      1948.6666666666667
    ],
    "transformer>vit": [
      1697.2,
      1551.3333333333333
    ],
    "cnn>vit": [
      808.6666666666666,
      1492.6666666666667
    ],
    "decoder>pretrain": [
      1978,
      2613.1111111111113
    ],
    "xent>pretrain": [
      2679.6,
      2691.3333333333335
    ],
    "curation>pretrain": [
      2206,
      2632.6666666666665
    ],
    "selfsup>pretrain": [
      3085.6666666666665,
      2730.4444444444443
    ],
    "mixedprec>pretrain": [
      154,
      2593.5555555555557
    ],
    "tp>pretrain": [
      2206,
      2652.222222222222
    ],
    "gradaccum>pretrain": [
      3118,
      2710.8888888888887
    ],
    "lrsched>pretrain": [
      2662,
      2671.777777777778
    ],
    "mlp>flops": [
      1755.8666666666666,
      2404.6666666666665
    ],
    "gpu>flops": [
      2007.3333333333333,
      2463.3333333333335
    ],
    "pretrain>scaling": [
      2618,
      3390
    ],
    "flops>scaling": [
      2434,
      3346
    ],
    "generalize>scaling": [
      3336.222222222222,
      3302
    ],
    "numerics>mixedprec": [
      154,
      124.66666666666666
    ],
    "gpu>mixedprec": [
      1909.5555555555557,
      183.33333333333331
    ],
    "sgd>gradaccum": [
      2956,
      3118
    ],
    "pretrain>icl": [
      2662,
      2235.3333333333335
    ],
    "selfattn>icl": [
      2176.6666666666665,
      2176.6666666666665
    ],
    "sgd>transfer": [
      2912,
      3322.6666666666665
    ],
    "generalize>transfer": [
      3375.3333333333335,
      3375.3333333333335
    ],
    "transfer>sft": [
      3282.3333333333335,
      3603.3333333333335
    ],
    "template>sft": [
      2434,
      3544.6666666666665
    ],
    "transfer>peft": [
      3264,
      2919.3333333333335
    ],
    "lowrank>peft": [
      1124.6666666666667,
      2860.6666666666665
    ],
    "prob>rl": [
      3580.769230769231,
      4287.333333333333
    ],
    "optim>rl": [
      2258.8,
      4228.666666666667
    ],
    "rl>pg": [
      4287.333333333333,
      4515.333333333333
    ],
    "calc>pg": [
      2486.8,
      4456.666666666667
    ],
    "pg>ppo": [
      4515.333333333333,
      4711
    ],
    "prob>rm": [
      3607.846153846154,
      4743.333333333333
    ],
    "xent>rm": [
      2644.4,
      4684.666666666667
    ],
    "rm>rlhf": [
      4717,
      4758
    ],
    "ppo>rlhf": [
      4714,
      4714
    ],
    "info>rlhf": [
      3622.8888888888887,
      4670
    ],
    "rlhf>dpo": [
      4731.6,
      4714
    ],
    "pg>rlvr": [
      4456.666666666667,
      4456.666666666667
    ],
    "rlhf>rlvr": [
      4696.4,
      4515.333333333333
    ],
    "rlhf>cai": [
      4766.8,
      4942
    ],
    "info>distill": [
      3525.1111111111113,
      3603.3333333333335
    ],
    "sgd>distill": [
      2934,
      3544.6666666666665
    ],
    "sft>synth": [
      3580,
      3772.6666666666665
    ],
    "distill>synth": [
      3574,
      3831.3333333333335
    ],
    "rlvr>reasoning": [
      4486,
      4059.3333333333335
    ],
    "cot>reasoning": [
      3162,
      4000.6666666666665
    ],
    "reasoning>tts": [
      4030,
      3390
    ],
    "selfcons>tts": [
      3346,
      3346
    ],
    "scaling>tts": [
      3346,
      3302
    ],
    "linalg>gpu": [
      1329.2,
      2060
    ],
    "sgd>dp": [
      2868,
      2860.6666666666665
    ],
    "gpu>dp": [
      1968.2222222222222,
      2919.3333333333335
    ],
    "gpu>tp": [
      2046.4444444444443,
      2235.3333333333335
    ],
    "linalg>tp": [
      1302.8,
      2176.6666666666665
    ],
    "gpu>pp": [
      1948.6666666666667,
      1948.6666666666667
    ],
    "backprop>pp": [
      1362.4444444444443,
      2007.3333333333333
    ],
    "dp>fsdp": [
      2919.3333333333335,
      3144.3333333333335
    ],
    "adam>fsdp": [
      3118,
      3094.6666666666665
    ],
    "backprop>ckpt": [
      1323.3333333333333,
      1492.6666666666667
    ],
    "gpu>ckpt": [
      1929.111111111111,
      1551.3333333333333
    ],
    "moe>epar": [
      2434,
      2404.6666666666665
    ],
    "dp>epar": [
      2860.6666666666665,
      2463.3333333333335
    ],
    "softmax>sampling": [
      2471.714285714286,
      3544.6666666666665
    ],
    "autoreg>sampling": [
      3511.1428571428573,
      3603.3333333333335
    ],
    "autoreg>beam": [
      3636.8571428571427,
      4486
    ],
    "selfattn>kvcache": [
      2235.3333333333335,
      2916.3333333333335
    ],
    "causal>kvcache": [
      2925.3333333333335,
      2863.6666666666665
    ],
    "gpu>roofline": [
      1987.7777777777778,
      2857.6666666666665
    ],
    "kvcache>roofline": [
      2919.3333333333335,
      2919.3333333333335
    ],
    "kvcache>contbatch": [
      2948.6666666666665,
      2860.6666666666665
    ],
    "roofline>contbatch": [
      2890,
      2919.3333333333335
    ],
    "kvcache>paged": [
      2866.6666666666665,
      2860.6666666666665
    ],
    "contbatch>paged": [
      2890,
      2919.3333333333335
    ],
    "kvcache>prefix": [
      2890,
      2890
    ],
    "numerics>quant": [
      110,
      124.66666666666666
    ],
    "roofline>quant": [
      2846,
      183.33333333333331
    ],
    "sampling>spec": [
      3530,
      3375.3333333333335
    ],
    "roofline>spec": [
      2934,
      3316.6666666666665
    ],
    "sampling>structured": [
      3618,
      3603.3333333333335
    ],
    "bpe>structured": [
      2478,
      3544.6666666666665
    ],
    "info>perplexity": [
      3642.4444444444443,
      4000.6666666666665
    ],
    "autoreg>perplexity": [
      3536.285714285714,
      4059.3333333333335
    ],
    "icl>prompting": [
      2206,
      2206
    ],
    "prompting>cot": [
      2223.6,
      3118
    ],
    "cot>selfcons": [
      3118,
      3316.6666666666665
    ],
    "sampling>selfcons": [
      3574,
      3375.3333333333335
    ],
    "embed>vecsearch": [
      1687.142857142857,
      1311.6
    ],
    "linalg>vecsearch": [
      1223.6,
      1241.2
    ],
    "knn>vecsearch": [
      1750,
      1276.4
    ],
    "kmeans>vecsearch": [
      2053,
      1346.8
    ],
    "vecsearch>rag": [
      1294,
      1264.6666666666667
    ],
    "prompting>rag": [
      2153.2,
      1323.3333333333333
    ],
    "sft>tools": [
      3615,
      3574
    ],
    "structured>tools": [
      3574,
      3618
    ],
    "prompting>tools": [
      2258.8,
      3530
    ],
    "tools>agents": [
      3544.6666666666665,
      3147.3333333333335
    ],
    "cot>agents": [
      3074,
      3088.6666666666665
    ],
    "tools>mcp": [
      3603.3333333333335,
      3574
    ],
    "rag>ctxeng": [
      1294,
      1925.2
    ],
    "longctx>ctxeng": [
      1984,
      1960.4
    ],
    "prefix>ctxeng": [
      2890,
      1995.6
    ],
    "prompting>ctxeng": [
      2188.4,
      2030.8
    ],
    "vit>clip": [
      1551.3333333333333,
      3065.2
    ],
    "embed>clip": [
      1762.5714285714287,
      3135.6
    ],
    "info>clip": [
      3583.777777777778,
      3170.8
    ],
    "selfsup>clip": [
      3150.3333333333335,
      3100.4
    ],
    "vit>multimodal": [
      1492.6666666666667,
      3074
    ],
    "clip>multimodal": [
      3118,
      3118
    ],
    "sft>multimodal": [
      3572,
      3162
    ],
    "perplexity>eval": [
      4030,
      4030
    ],
    "generalize>eval": [
      3355.777777777778,
      3986
    ],
    "metrics>eval": [
      4258,
      4074
    ],
    "pretrain>halluc": [
      2706,
      3772.6666666666665
    ],
    "eval>halluc": [
      4000.6666666666665,
      3831.3333333333335
    ],
    "rlhf>safety": [
      4661.2,
      4287.333333333333
    ],
    "eval>safety": [
      4059.3333333333335,
      4228.666666666667
    ],
    "linalg>linreg": [
      1355.6,
      1934
    ],
    "stats>linreg": [
      2919.3333333333335,
      2060
    ],
    "optim>linreg": [
      2153.2,
      2044
    ],
    "linalg>knn": [
      1294,
      1720.6666666666667
    ],
    "stats>knn": [
      2890,
      1779.3333333333333
    ],
    "prob>bayes": [
      3621.3846153846152,
      3772.6666666666665
    ],
    "stats>bayes": [
      2948.6666666666665,
      3831.3333333333335
    ],
    "info>tree": [
      3564.222222222222,
      3088.6666666666665
    ],
    "stats>tree": [
      2934,
      3147.3333333333335
    ],
    "tree>ensemble": [
      3118,
      3088.6666666666665
    ],
    "generalize>ensemble": [
      3277.5555555555557,
      3147.3333333333335
    ],
    "linalg>svm": [
      1311.6,
      2390
    ],
    "optim>svm": [
      2223.6,
      2434
    ],
    "regularize>svm": [
      2714.8,
      2478
    ],
    "linalg>kmeans": [
      1364.4,
      1948.6666666666667
    ],
    "stats>kmeans": [
      2831.3333333333335,
      2007.3333333333333
    ],
    "linalg>pca": [
      1250,
      426
    ],
    "lowrank>pca": [
      1007.3333333333334,
      382
    ],
    "stats>pca": [
      2875.3333333333335,
      338
    ],
    "linalg>conv": [
      1258.8,
      808.6666666666666
    ],
    "mlp>conv": [
      1708.9333333333334,
      867.3333333333334
    ],
    "conv>cnn": [
      838,
      867.3333333333334
    ],
    "backprop>cnn": [
      1264.6666666666667,
      808.6666666666666
    ],
    "generalize>augment": [
      3394.8888888888887,
      3285.3333333333335
    ],
    "regularize>augment": [
      2673.6,
      3270
    ],
    "mlp>ae": [
      1732.4,
      1551.3333333333333
    ],
    "lowrank>ae": [
      1095.3333333333333,
      1492.6666666666667
    ],
    "ae>vae": [
      1574.8,
      3572
    ],
    "info>vae": [
      3505.5555555555557,
      3621
    ],
    "prob>vae": [
      3648.4615384615386,
      3586
    ],
    "mlp>gan": [
      1802.8,
      2632.6666666666665
    ],
    "xent>gan": [
      2609.2,
      2694.3333333333335
    ],
    "cnn>unet": [
      867.3333333333334,
      1036.6666666666667
    ],
    "residual>unet": [
      1270.6666666666667,
      1095.3333333333333
    ],
    "unet>diffusion": [
      1066,
      3544.6666666666665
    ],
    "prob>diffusion": [
      3567.230769230769,
      3603.3333333333335
    ],
    "mlp>gnn": [
      1697.2,
      639.3333333333334
    ],
    "linalg>gnn": [
      1267.6,
      580.6666666666666
    ],
    "ae>selfsup": [
      1539.6,
      3100.4
    ],
    "generalize>selfsup": [
      3297.1111111111113,
      3135.6
    ],
    "augment>selfsup": [
      3346,
      3170.8
    ],
    "w2v>selfsup": [
      2060,
      3065.2
    ],
    "rl>dqn": [
      4228.666666666667,
      4287.333333333333
    ],
    "mlp>dqn": [
      1814.5333333333333,
      4228.666666666667
    ],
    "prob>metrics": [
      3594.3076923076924,
      4287.333333333333
    ],
    "generalize>metrics": [
      3414.4444444444443,
      4228.666666666667
    ],
    "ae>sae": [
      1469.2,
      1323.3333333333333
    ],
    "interp>sae": [
      1066,
      1264.6666666666667
    ],
    "transformer>interp": [
      1732.4,
      1066
    ],
    "lowrank>interp": [
      1036.6666666666667,
      1110
    ],
    "ae>interp": [
      1504.4,
      1022
    ]
  },
  "metrics": {
    "crossings": 1060,
    "hits": 240,
    "len": 606,
    "rows": 902,
    "plen": 164747,
    "cost": 3226.7368421052633
  }
};
