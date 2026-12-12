/** When a concept emerged: the year, whether the year is approximate (1) or exact (0), and a note on the source. */
export type Emergence = readonly [year: number, approximate: 0 | 1, note: string];

export const years: Readonly<Record<string, Emergence>> = {
  "linalg": [
    1844,
    0,
    "Grassmann, vector spaces (matrix algebra: Cayley 1858)"
  ],
  "calc": [
    1684,
    0,
    "Leibniz, calculus"
  ],
  "prob": [
    1654,
    0,
    "Pascal and Fermat"
  ],
  "stats": [
    1713,
    0,
    "Bernoulli, law of large numbers (least squares: Legendre 1805)"
  ],
  "info": [
    1948,
    0,
    "Shannon"
  ],
  "optim": [
    1847,
    0,
    "Cauchy, steepest descent"
  ],
  "numerics": [
    1985,
    0,
    "IEEE 754 floating point"
  ],
  "lowrank": [
    1873,
    0,
    "Beltrami and Jordan, singular value decomposition (Eckart-Young: 1936)"
  ],
  "symbols": [
    1913,
    0,
    "Markov, letters as a chain of symbols"
  ],
  "autoreg": [
    1927,
    0,
    "Yule, autoregressive models"
  ],
  "ngram": [
    1948,
    0,
    "Shannon, n-gram approximations of English"
  ],
  "bpe": [
    1994,
    0,
    "Gage, byte-pair encoding (for neural translation: Sennrich 2015)"
  ],
  "embed": [
    2003,
    0,
    "Bengio et al., neural language model"
  ],
  "w2v": [
    2013,
    0,
    "Mikolov et al."
  ],
  "corpus": [
    2008,
    0,
    "Common Crawl"
  ],
  "curation": [
    2020,
    0,
    "Brown et al. and Gao et al., filtering, deduplication, mixtures (C4: 2019)"
  ],
  "template": [
    2022,
    1,
    "chat formats from InstructGPT onward"
  ],
  "mle": [
    1922,
    0,
    "Fisher"
  ],
  "softmax": [
    1868,
    0,
    "Boltzmann distribution (named softmax by Bridle 1989)"
  ],
  "xent": [
    1951,
    0,
    "Kullback and Leibler"
  ],
  "gd": [
    1847,
    0,
    "Cauchy"
  ],
  "sgd": [
    1951,
    0,
    "Robbins and Monro"
  ],
  "logreg": [
    1958,
    0,
    "Cox"
  ],
  "generalize": [
    1931,
    0,
    "Larson, shrinkage on held-out data (VC theory: 1971)"
  ],
  "regularize": [
    1963,
    0,
    "Tikhonov"
  ],
  "mlp": [
    1958,
    0,
    "Rosenblatt, perceptron"
  ],
  "act": [
    1958,
    0,
    "Rosenblatt, threshold unit (McCulloch and Pitts 1943)"
  ],
  "universal": [
    1989,
    0,
    "Cybenko"
  ],
  "backprop": [
    1986,
    0,
    "Rumelhart, Hinton and Williams"
  ],
  "autodiff": [
    1970,
    0,
    "Linnainmaa, reverse-mode automatic differentiation (survey: Baydin et al. 2015)"
  ],
  "init": [
    2010,
    0,
    "Glorot and Bengio"
  ],
  "norm": [
    2016,
    0,
    "Ba et al., layer normalisation"
  ],
  "residual": [
    2015,
    0,
    "He et al., ResNet"
  ],
  "dropout": [
    2012,
    0,
    "Hinton et al."
  ],
  "rnn": [
    1990,
    0,
    "Elman"
  ],
  "vanish": [
    1991,
    0,
    "Hochreiter"
  ],
  "lstm": [
    1997,
    0,
    "Hochreiter and Schmidhuber"
  ],
  "seq2seq": [
    2014,
    0,
    "Sutskever et al."
  ],
  "bahdanau": [
    2014,
    0,
    "Bahdanau et al."
  ],
  "momentum": [
    1964,
    0,
    "Polyak"
  ],
  "adam": [
    2017,
    0,
    "Loshchilov and Hutter, AdamW (Adam: 2014)"
  ],
  "lrsched": [
    2016,
    0,
    "Loshchilov and Hutter, SGDR"
  ],
  "gclip": [
    2012,
    0,
    "Pascanu et al."
  ],
  "dotattn": [
    2015,
    0,
    "Luong et al."
  ],
  "selfattn": [
    2016,
    0,
    "Cheng et al."
  ],
  "causal": [
    2018,
    0,
    "Liu et al."
  ],
  "mha": [
    2017,
    0,
    "Vaswani et al."
  ],
  "posenc": [
    2017,
    0,
    "Vaswani et al."
  ],
  "rope": [
    2021,
    0,
    "Su et al., RoFormer"
  ],
  "ffn": [
    2017,
    0,
    "Vaswani et al."
  ],
  "block": [
    2017,
    0,
    "Vaswani et al."
  ],
  "transformer": [
    2017,
    0,
    "Vaswani et al."
  ],
  "unembed": [
    2016,
    0,
    "Press and Wolf, weight tying"
  ],
  "decoder": [
    2018,
    0,
    "Liu et al. and Radford et al., decoder-only transformers (GPT)"
  ],
  "encoder": [
    2018,
    0,
    "Devlin et al., BERT"
  ],
  "gqa": [
    2023,
    0,
    "Ainslie et al."
  ],
  "mla": [
    2024,
    0,
    "DeepSeek-V2"
  ],
  "sparseattn": [
    2019,
    0,
    "Child et al."
  ],
  "linattn": [
    2020,
    0,
    "Katharopoulos et al."
  ],
  "ssm": [
    2023,
    0,
    "Gu and Dao, Mamba"
  ],
  "moe": [
    2017,
    0,
    "Shazeer et al., sparsely-gated experts (Jacobs et al. 1991)"
  ],
  "flash": [
    2022,
    0,
    "Dao et al."
  ],
  "longctx": [
    2023,
    0,
    "Chen et al., position interpolation"
  ],
  "vit": [
    2020,
    0,
    "Dosovitskiy et al."
  ],
  "pretrain": [
    2015,
    0,
    "Dai and Le, pretraining a sequence model (GPT: 2018, GPT-3: 2020)"
  ],
  "flops": [
    2020,
    0,
    "Kaplan et al."
  ],
  "scaling": [
    2020,
    0,
    "Kaplan et al."
  ],
  "mixedprec": [
    2017,
    0,
    "Micikevicius et al."
  ],
  "gradaccum": [
    2014,
    1,
    "no single origin; standard practice by the mid-2010s"
  ],
  "icl": [
    2020,
    0,
    "Brown et al., GPT-3"
  ],
  "transfer": [
    1976,
    0,
    "Bozinovski and Fulgosi"
  ],
  "sft": [
    2021,
    0,
    "Wei et al., FLAN (InstructGPT: 2022)"
  ],
  "peft": [
    2021,
    0,
    "Hu et al., LoRA (adapters: Houlsby et al. 2019)"
  ],
  "rl": [
    1957,
    0,
    "Bellman, dynamic programming"
  ],
  "pg": [
    1992,
    0,
    "Williams, REINFORCE"
  ],
  "ppo": [
    2017,
    0,
    "Schulman et al."
  ],
  "rm": [
    2017,
    0,
    "Christiano et al."
  ],
  "rlhf": [
    2017,
    0,
    "Christiano et al. (language models: 2019-2022)"
  ],
  "dpo": [
    2023,
    0,
    "Rafailov et al."
  ],
  "rlvr": [
    2024,
    0,
    "Lambert et al., Tulu 3"
  ],
  "cai": [
    2022,
    0,
    "Bai et al."
  ],
  "distill": [
    2015,
    0,
    "Hinton et al."
  ],
  "synth": [
    2022,
    0,
    "Wang et al., Self-Instruct"
  ],
  "reasoning": [
    2024,
    0,
    "OpenAI o1"
  ],
  "tts": [
    2024,
    0,
    "Snell et al."
  ],
  "gpu": [
    1999,
    0,
    "NVIDIA GeForce 256"
  ],
  "dp": [
    2014,
    0,
    "Krizhevsky"
  ],
  "tp": [
    2019,
    0,
    "Shoeybi et al., Megatron-LM"
  ],
  "pp": [
    2018,
    0,
    "Huang et al., GPipe"
  ],
  "fsdp": [
    2019,
    0,
    "Rajbhandari et al., ZeRO"
  ],
  "ckpt": [
    2016,
    0,
    "Chen et al."
  ],
  "epar": [
    2020,
    0,
    "Lepikhin et al., GShard"
  ],
  "sampling": [
    2019,
    0,
    "Holtzman et al., nucleus sampling"
  ],
  "beam": [
    1976,
    0,
    "Lowerre, Harpy"
  ],
  "kvcache": [
    2018,
    1,
    "in use in transformer decoders from about 2018"
  ],
  "roofline": [
    2019,
    0,
    "Shazeer, fast transformer decoding is memory-bound (roofline model: Williams 2009)"
  ],
  "contbatch": [
    2022,
    0,
    "Yu et al., Orca"
  ],
  "paged": [
    2023,
    0,
    "Kwon et al."
  ],
  "prefix": [
    2023,
    0,
    "Zheng et al., SGLang"
  ],
  "quant": [
    2022,
    0,
    "Dettmers et al., LLM.int8() (earlier network quantization: Jacob et al. 2017)"
  ],
  "spec": [
    2022,
    0,
    "Leviathan et al."
  ],
  "structured": [
    2023,
    0,
    "Willard and Louf"
  ],
  "perplexity": [
    1977,
    0,
    "Jelinek et al."
  ],
  "prompting": [
    2020,
    0,
    "Brown et al."
  ],
  "cot": [
    2022,
    0,
    "Wei et al."
  ],
  "selfcons": [
    2022,
    0,
    "Wang et al."
  ],
  "vecsearch": [
    2017,
    0,
    "Johnson et al., FAISS"
  ],
  "rag": [
    2020,
    0,
    "Lewis et al."
  ],
  "tools": [
    2023,
    0,
    "Schick et al., Toolformer (WebGPT: 2021)"
  ],
  "agents": [
    2023,
    0,
    "Toolformer and agent frameworks (ReAct: Yao et al. 2022)"
  ],
  "mcp": [
    2024,
    0,
    "Anthropic, Model Context Protocol"
  ],
  "ctxeng": [
    2025,
    1,
    "term came into use in 2025"
  ],
  "clip": [
    2021,
    0,
    "Radford et al."
  ],
  "multimodal": [
    2023,
    0,
    "Liu et al., LLaVA"
  ],
  "eval": [
    2022,
    0,
    "Liang et al., HELM"
  ],
  "halluc": [
    2022,
    0,
    "Ji et al., survey of hallucination (first studied around 2018)"
  ],
  "safety": [
    2022,
    0,
    "Ganguli et al. and Perez et al., red teaming (Amodei et al. 2016)"
  ],
  "linreg": [
    1886,
    0,
    "Galton, regression (least squares: Legendre 1805)"
  ],
  "knn": [
    1951,
    0,
    "Fix and Hodges"
  ],
  "bayes": [
    1763,
    0,
    "Bayes"
  ],
  "tree": [
    1984,
    0,
    "Breiman et al., CART"
  ],
  "ensemble": [
    1995,
    0,
    "Freund and Schapire, AdaBoost"
  ],
  "svm": [
    1995,
    0,
    "Cortes and Vapnik"
  ],
  "kmeans": [
    1957,
    0,
    "Lloyd"
  ],
  "pca": [
    1901,
    0,
    "Pearson"
  ],
  "conv": [
    1989,
    0,
    "LeCun et al."
  ],
  "cnn": [
    1989,
    0,
    "LeCun et al., backpropagation-trained convolutional network (neocognitron: 1980)"
  ],
  "augment": [
    1998,
    1,
    "in use from the late 1990s"
  ],
  "ae": [
    1986,
    0,
    "Rumelhart et al."
  ],
  "vae": [
    2013,
    0,
    "Kingma and Welling"
  ],
  "gan": [
    2014,
    0,
    "Goodfellow et al."
  ],
  "unet": [
    2015,
    0,
    "Ronneberger et al."
  ],
  "diffusion": [
    2020,
    0,
    "Ho et al., DDPM (Sohl-Dickstein et al. 2015)"
  ],
  "gnn": [
    2009,
    0,
    "Scarselli et al."
  ],
  "selfsup": [
    2018,
    1,
    "modern form from about 2018"
  ],
  "dqn": [
    2013,
    0,
    "Mnih et al."
  ],
  "metrics": [
    1955,
    1,
    "precision and recall, c. 1955"
  ],
  "sae": [
    2023,
    0,
    "Cunningham et al., Bricken et al."
  ],
  "interp": [
    2020,
    1,
    "circuits work, c. 2020"
  ]
};
