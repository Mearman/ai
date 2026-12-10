export interface Paper {
  readonly title: string;
  readonly authors: string;
  readonly year: number;
  readonly url: string;
}

export interface Reference {
  readonly wiki?: string;
  readonly simple?: string;
  readonly paper?: Paper;
}

/** External sources per concept: Wikipedia article titles and the paper that introduced it. */
export const references: Readonly<Record<string, Reference>> = {
  "linalg": {
    "wiki": "Linear algebra",
    "simple": "Linear algebra"
  },
  "calc": {
    "wiki": "Chain rule",
    "simple": "Chain rule"
  },
  "prob": {
    "wiki": "Probability",
    "simple": "Probability"
  },
  "stats": {
    "wiki": "Estimation theory"
  },
  "info": {
    "wiki": "Information theory",
    "simple": "Information theory",
    "paper": {
      "title": "A Mathematical Theory of Communication",
      "authors": "Shannon",
      "year": 1948,
      "url": "https://doi.org/10.1002/j.1538-7305.1948.tb01338.x"
    }
  },
  "optim": {
    "wiki": "Mathematical optimization",
    "simple": "Mathematical optimization"
  },
  "numerics": {
    "wiki": "Floating-point arithmetic",
    "simple": "Floating point"
  },
  "lowrank": {
    "wiki": "Low-rank approximation",
    "paper": {
      "title": "The Approximation of One Matrix by Another of Lower Rank",
      "authors": "Eckart & Young",
      "year": 1936,
      "url": "https://doi.org/10.1007/BF02288367"
    }
  },
  "symbols": {
    "wiki": "Alphabet (formal languages)",
    "simple": "Alphabet (computer science)"
  },
  "autoreg": {
    "wiki": "Autoregressive model",
    "simple": "Autoregressive model"
  },
  "ngram": {
    "wiki": "N-gram",
    "paper": {
      "title": "Prediction and Entropy of Printed English",
      "authors": "Shannon",
      "year": 1951,
      "url": "https://doi.org/10.1002/j.1538-7305.1951.tb01366.x"
    }
  },
  "bpe": {
    "wiki": "Byte-pair encoding",
    "paper": {
      "title": "Neural Machine Translation of Rare Words with Subword Units",
      "authors": "Sennrich et al.",
      "year": 2015,
      "url": "https://arxiv.org/abs/1508.07909"
    }
  },
  "embed": {
    "wiki": "Embedding (machine learning)"
  },
  "w2v": {
    "wiki": "Word2Vec",
    "paper": {
      "title": "Efficient Estimation of Word Representations in Vector Space",
      "authors": "Mikolov et al.",
      "year": 2013,
      "url": "https://arxiv.org/abs/1301.3781"
    }
  },
  "corpus": {
    "wiki": "Text corpus",
    "simple": "Corpus (linguistics)",
    "paper": {
      "title": "The Pile: An 800GB Dataset of Diverse Text for Language Modeling",
      "authors": "Gao et al.",
      "year": 2020,
      "url": "https://arxiv.org/abs/2101.00027"
    }
  },
  "curation": {
    "wiki": "Data cleansing",
    "paper": {
      "title": "Deduplicating Training Data Makes Language Models Better",
      "authors": "Lee et al.",
      "year": 2021,
      "url": "https://arxiv.org/abs/2107.06499"
    }
  },
  "mle": {
    "wiki": "Maximum likelihood estimation",
    "simple": "Maximum likelihood",
    "paper": {
      "title": "On the mathematical foundations of theoretical statistics",
      "authors": "Fisher",
      "year": 1922,
      "url": "https://doi.org/10.1098/rsta.1922.0009"
    }
  },
  "softmax": {
    "wiki": "Softmax function"
  },
  "xent": {
    "wiki": "Cross-entropy"
  },
  "gd": {
    "wiki": "Gradient descent"
  },
  "sgd": {
    "wiki": "Stochastic gradient descent",
    "paper": {
      "title": "A Stochastic Approximation Method",
      "authors": "Robbins & Monro",
      "year": 1951,
      "url": "https://doi.org/10.1214/aoms/1177729586"
    }
  },
  "logreg": {
    "wiki": "Logistic regression",
    "simple": "Logistic regression",
    "paper": {
      "title": "The Regression Analysis of Binary Sequences",
      "authors": "Cox",
      "year": 1958,
      "url": "https://doi.org/10.1111/j.2517-6161.1958.tb00292.x"
    }
  },
  "generalize": {
    "wiki": "Generalization error"
  },
  "regularize": {
    "wiki": "Regularization (mathematics)"
  },
  "mlp": {
    "wiki": "Multilayer perceptron",
    "paper": {
      "title": "The perceptron: A probabilistic model for information storage and organization in the brain",
      "authors": "Rosenblatt",
      "year": 1958,
      "url": "https://doi.org/10.1037/h0042519"
    }
  },
  "act": {
    "wiki": "Activation function"
  },
  "universal": {
    "wiki": "Universal approximation theorem",
    "paper": {
      "title": "Approximation by superpositions of a sigmoidal function",
      "authors": "Cybenko",
      "year": 1989,
      "url": "https://doi.org/10.1007/BF02551274"
    }
  },
  "backprop": {
    "wiki": "Backpropagation",
    "simple": "Backpropagation",
    "paper": {
      "title": "Learning representations by back-propagating errors",
      "authors": "Rumelhart et al.",
      "year": 1986,
      "url": "https://doi.org/10.1038/323533a0"
    }
  },
  "autodiff": {
    "wiki": "Automatic differentiation",
    "paper": {
      "title": "Automatic differentiation in machine learning: a survey",
      "authors": "Baydin et al.",
      "year": 2015,
      "url": "https://arxiv.org/abs/1502.05767"
    }
  },
  "init": {
    "wiki": "Weight initialization",
    "paper": {
      "title": "Delving Deep into Rectifiers: Surpassing Human-Level Performance on ImageNet Classification",
      "authors": "He et al.",
      "year": 2015,
      "url": "https://arxiv.org/abs/1502.01852"
    }
  },
  "norm": {
    "wiki": "Normalization (machine learning)",
    "paper": {
      "title": "Layer Normalization",
      "authors": "Ba et al.",
      "year": 2016,
      "url": "https://arxiv.org/abs/1607.06450"
    }
  },
  "residual": {
    "wiki": "Residual neural network",
    "paper": {
      "title": "Deep Residual Learning for Image Recognition",
      "authors": "He et al.",
      "year": 2015,
      "url": "https://arxiv.org/abs/1512.03385"
    }
  },
  "dropout": {
    "wiki": "Dropout (neural networks)",
    "paper": {
      "title": "Improving neural networks by preventing co-adaptation of feature detectors",
      "authors": "Hinton et al.",
      "year": 2012,
      "url": "https://arxiv.org/abs/1207.0580"
    }
  },
  "rnn": {
    "wiki": "Recurrent neural network",
    "simple": "Recurrent neural network",
    "paper": {
      "title": "Finding Structure in Time",
      "authors": "Elman",
      "year": 1990,
      "url": "https://doi.org/10.1207/s15516709cog1402_1"
    }
  },
  "vanish": {
    "wiki": "Vanishing gradient problem",
    "paper": {
      "title": "On the difficulty of training Recurrent Neural Networks",
      "authors": "Pascanu et al.",
      "year": 2012,
      "url": "https://arxiv.org/abs/1211.5063"
    }
  },
  "lstm": {
    "wiki": "Long short-term memory",
    "paper": {
      "title": "Long Short-Term Memory",
      "authors": "Hochreiter & Schmidhuber",
      "year": 1997,
      "url": "https://doi.org/10.1162/neco.1997.9.8.1735"
    }
  },
  "seq2seq": {
    "wiki": "Seq2seq",
    "paper": {
      "title": "Sequence to Sequence Learning with Neural Networks",
      "authors": "Sutskever et al.",
      "year": 2014,
      "url": "https://arxiv.org/abs/1409.3215"
    }
  },
  "bahdanau": {
    "wiki": "Attention (machine learning)",
    "paper": {
      "title": "Neural Machine Translation by Jointly Learning to Align and Translate",
      "authors": "Bahdanau et al.",
      "year": 2014,
      "url": "https://arxiv.org/abs/1409.0473"
    }
  },
  "momentum": {
    "wiki": "Stochastic gradient descent",
    "paper": {
      "title": "Adam: A Method for Stochastic Optimization",
      "authors": "Kingma & Ba",
      "year": 2014,
      "url": "https://arxiv.org/abs/1412.6980"
    }
  },
  "adam": {
    "wiki": "Stochastic gradient descent",
    "paper": {
      "title": "Decoupled Weight Decay Regularization",
      "authors": "Loshchilov & Hutter",
      "year": 2017,
      "url": "https://arxiv.org/abs/1711.05101"
    }
  },
  "lrsched": {
    "wiki": "Learning rate",
    "paper": {
      "title": "SGDR: Stochastic Gradient Descent with Warm Restarts",
      "authors": "Loshchilov & Hutter",
      "year": 2016,
      "url": "https://arxiv.org/abs/1608.03983"
    }
  },
  "gclip": {
    "paper": {
      "title": "On the difficulty of training Recurrent Neural Networks",
      "authors": "Pascanu et al.",
      "year": 2012,
      "url": "https://arxiv.org/abs/1211.5063"
    }
  },
  "dotattn": {
    "wiki": "Attention (machine learning)",
    "paper": {
      "title": "Attention Is All You Need",
      "authors": "Vaswani et al.",
      "year": 2017,
      "url": "https://arxiv.org/abs/1706.03762"
    }
  },
  "selfattn": {
    "wiki": "Attention (machine learning)",
    "paper": {
      "title": "Attention Is All You Need",
      "authors": "Vaswani et al.",
      "year": 2017,
      "url": "https://arxiv.org/abs/1706.03762"
    }
  },
  "causal": {
    "paper": {
      "title": "Generating Wikipedia by Summarizing Long Sequences",
      "authors": "Liu et al.",
      "year": 2018,
      "url": "https://arxiv.org/abs/1801.10198"
    }
  },
  "mha": {
    "wiki": "Attention (machine learning)",
    "paper": {
      "title": "Attention Is All You Need",
      "authors": "Vaswani et al.",
      "year": 2017,
      "url": "https://arxiv.org/abs/1706.03762"
    }
  },
  "posenc": {
    "wiki": "Positional encoding",
    "paper": {
      "title": "Attention Is All You Need",
      "authors": "Vaswani et al.",
      "year": 2017,
      "url": "https://arxiv.org/abs/1706.03762"
    }
  },
  "rope": {
    "wiki": "Positional encoding",
    "paper": {
      "title": "RoFormer: Enhanced Transformer with Rotary Position Embedding",
      "authors": "Su et al.",
      "year": 2021,
      "url": "https://arxiv.org/abs/2104.09864"
    }
  },
  "ffn": {
    "wiki": "Multilayer perceptron",
    "paper": {
      "title": "Transformer Feed-Forward Layers Are Key-Value Memories",
      "authors": "Geva et al.",
      "year": 2020,
      "url": "https://arxiv.org/abs/2012.14913"
    }
  },
  "block": {
    "wiki": "Transformer (deep learning)",
    "simple": "Transformer (machine learning model)",
    "paper": {
      "title": "Attention Is All You Need",
      "authors": "Vaswani et al.",
      "year": 2017,
      "url": "https://arxiv.org/abs/1706.03762"
    }
  },
  "transformer": {
    "wiki": "Transformer (deep learning)",
    "simple": "Transformer (machine learning model)",
    "paper": {
      "title": "Attention Is All You Need",
      "authors": "Vaswani et al.",
      "year": 2017,
      "url": "https://arxiv.org/abs/1706.03762"
    }
  },
  "unembed": {
    "paper": {
      "title": "Using the Output Embedding to Improve Language Models",
      "authors": "Press & Wolf",
      "year": 2016,
      "url": "https://arxiv.org/abs/1608.05859"
    }
  },
  "decoder": {
    "wiki": "Generative pre-trained transformer",
    "paper": {
      "title": "Generating Wikipedia by Summarizing Long Sequences",
      "authors": "Liu et al.",
      "year": 2018,
      "url": "https://arxiv.org/abs/1801.10198"
    }
  },
  "encoder": {
    "wiki": "BERT (language model)",
    "paper": {
      "title": "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding",
      "authors": "Devlin et al.",
      "year": 2018,
      "url": "https://arxiv.org/abs/1810.04805"
    }
  },
  "gqa": {
    "wiki": "Attention (machine learning)",
    "paper": {
      "title": "GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints",
      "authors": "Ainslie et al.",
      "year": 2023,
      "url": "https://arxiv.org/abs/2305.13245"
    }
  },
  "mla": {
    "wiki": "Attention (machine learning)",
    "paper": {
      "title": "DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model",
      "authors": "DeepSeek-AI",
      "year": 2024,
      "url": "https://arxiv.org/abs/2405.04434"
    }
  },
  "sparseattn": {
    "wiki": "Attention (machine learning)",
    "paper": {
      "title": "Generating Long Sequences with Sparse Transformers",
      "authors": "Child et al.",
      "year": 2019,
      "url": "https://arxiv.org/abs/1904.10509"
    }
  },
  "linattn": {
    "wiki": "Attention (machine learning)",
    "paper": {
      "title": "Transformers are RNNs: Fast Autoregressive Transformers with Linear Attention",
      "authors": "Katharopoulos et al.",
      "year": 2020,
      "url": "https://arxiv.org/abs/2006.16236"
    }
  },
  "ssm": {
    "wiki": "Mamba (deep learning architecture)",
    "paper": {
      "title": "Mamba: Linear-Time Sequence Modeling with Selective State Spaces",
      "authors": "Gu & Dao",
      "year": 2023,
      "url": "https://arxiv.org/abs/2312.00752"
    }
  },
  "moe": {
    "wiki": "Mixture of experts",
    "paper": {
      "title": "Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer",
      "authors": "Shazeer et al.",
      "year": 2017,
      "url": "https://arxiv.org/abs/1701.06538"
    }
  },
  "flash": {
    "paper": {
      "title": "FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness",
      "authors": "Dao et al.",
      "year": 2022,
      "url": "https://arxiv.org/abs/2205.14135"
    }
  },
  "longctx": {
    "paper": {
      "title": "Extending Context Window of Large Language Models via Positional Interpolation",
      "authors": "Chen et al.",
      "year": 2023,
      "url": "https://arxiv.org/abs/2306.15595"
    }
  },
  "vit": {
    "wiki": "Vision transformer",
    "paper": {
      "title": "An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale",
      "authors": "Dosovitskiy et al.",
      "year": 2020,
      "url": "https://arxiv.org/abs/2010.11929"
    }
  },
  "pretrain": {
    "wiki": "Self-supervised learning",
    "paper": {
      "title": "Semi-supervised Sequence Learning",
      "authors": "Dai & Le",
      "year": 2015,
      "url": "https://arxiv.org/abs/1511.01432"
    }
  },
  "flops": {
    "wiki": "Neural scaling law",
    "paper": {
      "title": "Scaling Laws for Neural Language Models",
      "authors": "Kaplan et al.",
      "year": 2020,
      "url": "https://arxiv.org/abs/2001.08361"
    }
  },
  "scaling": {
    "wiki": "Neural scaling law",
    "paper": {
      "title": "Scaling Laws for Neural Language Models",
      "authors": "Kaplan et al.",
      "year": 2020,
      "url": "https://arxiv.org/abs/2001.08361"
    }
  },
  "mixedprec": {
    "wiki": "Mixed-precision arithmetic",
    "paper": {
      "title": "Mixed Precision Training",
      "authors": "Micikevicius et al.",
      "year": 2017,
      "url": "https://arxiv.org/abs/1710.03740"
    }
  },
  "icl": {
    "wiki": "Prompt engineering",
    "paper": {
      "title": "Language Models are Few-Shot Learners",
      "authors": "Brown et al.",
      "year": 2020,
      "url": "https://arxiv.org/abs/2005.14165"
    }
  },
  "transfer": {
    "wiki": "Transfer learning",
    "paper": {
      "title": "How transferable are features in deep neural networks?",
      "authors": "Yosinski et al.",
      "year": 2014,
      "url": "https://arxiv.org/abs/1411.1792"
    }
  },
  "sft": {
    "wiki": "Fine-tuning (deep learning)",
    "paper": {
      "title": "Finetuned Language Models Are Zero-Shot Learners",
      "authors": "Wei et al.",
      "year": 2021,
      "url": "https://arxiv.org/abs/2109.01652"
    }
  },
  "peft": {
    "wiki": "Fine-tuning (deep learning)",
    "paper": {
      "title": "LoRA: Low-Rank Adaptation of Large Language Models",
      "authors": "Hu et al.",
      "year": 2021,
      "url": "https://arxiv.org/abs/2106.09685"
    }
  },
  "rl": {
    "wiki": "Reinforcement learning",
    "simple": "Reinforcement learning"
  },
  "pg": {
    "wiki": "Policy gradient method",
    "paper": {
      "title": "Simple statistical gradient-following algorithms for connectionist reinforcement learning",
      "authors": "Williams",
      "year": 1992,
      "url": "https://doi.org/10.1007/BF00992696"
    }
  },
  "ppo": {
    "wiki": "Proximal policy optimization",
    "paper": {
      "title": "Proximal Policy Optimization Algorithms",
      "authors": "Schulman et al.",
      "year": 2017,
      "url": "https://arxiv.org/abs/1707.06347"
    }
  },
  "rm": {
    "wiki": "Reinforcement learning from human feedback",
    "paper": {
      "title": "Deep reinforcement learning from human preferences",
      "authors": "Christiano et al.",
      "year": 2017,
      "url": "https://arxiv.org/abs/1706.03741"
    }
  },
  "rlhf": {
    "wiki": "Reinforcement learning from human feedback",
    "paper": {
      "title": "Training language models to follow instructions with human feedback",
      "authors": "Ouyang et al.",
      "year": 2022,
      "url": "https://arxiv.org/abs/2203.02155"
    }
  },
  "dpo": {
    "wiki": "Reinforcement learning from human feedback",
    "paper": {
      "title": "Direct Preference Optimization: Your Language Model is Secretly a Reward Model",
      "authors": "Rafailov et al.",
      "year": 2023,
      "url": "https://arxiv.org/abs/2305.18290"
    }
  },
  "rlvr": {
    "paper": {
      "title": "Tulu 3: Pushing Frontiers in Open Language Model Post-Training",
      "authors": "Lambert et al.",
      "year": 2024,
      "url": "https://arxiv.org/abs/2411.15124"
    }
  },
  "cai": {
    "paper": {
      "title": "Constitutional AI: Harmlessness from AI Feedback",
      "authors": "Bai et al.",
      "year": 2022,
      "url": "https://arxiv.org/abs/2212.08073"
    }
  },
  "distill": {
    "wiki": "Knowledge distillation",
    "paper": {
      "title": "Distilling the Knowledge in a Neural Network",
      "authors": "Hinton et al.",
      "year": 2015,
      "url": "https://arxiv.org/abs/1503.02531"
    }
  },
  "synth": {
    "wiki": "Synthetic data",
    "paper": {
      "title": "Self-Instruct: Aligning Language Models with Self-Generated Instructions",
      "authors": "Wang et al.",
      "year": 2022,
      "url": "https://arxiv.org/abs/2212.10560"
    }
  },
  "reasoning": {
    "wiki": "Reasoning model",
    "paper": {
      "title": "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models",
      "authors": "Wei et al.",
      "year": 2022,
      "url": "https://arxiv.org/abs/2201.11903"
    }
  },
  "tts": {
    "wiki": "Neural scaling law",
    "paper": {
      "title": "Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters",
      "authors": "Snell et al.",
      "year": 2024,
      "url": "https://arxiv.org/abs/2408.03314"
    }
  },
  "gpu": {
    "wiki": "Graphics processing unit",
    "simple": "Graphics processing unit"
  },
  "dp": {
    "wiki": "Data parallelism",
    "simple": "Data parallelism",
    "paper": {
      "title": "One weird trick for parallelizing convolutional neural networks",
      "authors": "Krizhevsky",
      "year": 2014,
      "url": "https://arxiv.org/abs/1404.5997"
    }
  },
  "tp": {
    "paper": {
      "title": "Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism",
      "authors": "Shoeybi et al.",
      "year": 2019,
      "url": "https://arxiv.org/abs/1909.08053"
    }
  },
  "pp": {
    "paper": {
      "title": "GPipe: Efficient Training of Giant Neural Networks using Pipeline Parallelism",
      "authors": "Huang et al.",
      "year": 2018,
      "url": "https://arxiv.org/abs/1811.06965"
    }
  },
  "fsdp": {
    "paper": {
      "title": "ZeRO: Memory Optimizations Toward Training Trillion Parameter Models",
      "authors": "Rajbhandari et al.",
      "year": 2019,
      "url": "https://arxiv.org/abs/1910.02054"
    }
  },
  "ckpt": {
    "paper": {
      "title": "Training Deep Nets with Sublinear Memory Cost",
      "authors": "Chen et al.",
      "year": 2016,
      "url": "https://arxiv.org/abs/1604.06174"
    }
  },
  "epar": {
    "paper": {
      "title": "GShard: Scaling Giant Models with Conditional Computation and Automatic Sharding",
      "authors": "Lepikhin et al.",
      "year": 2020,
      "url": "https://arxiv.org/abs/2006.16668"
    }
  },
  "sampling": {
    "wiki": "Top-p sampling",
    "paper": {
      "title": "The Curious Case of Neural Text Degeneration",
      "authors": "Holtzman et al.",
      "year": 2019,
      "url": "https://arxiv.org/abs/1904.09751"
    }
  },
  "beam": {
    "wiki": "Beam search"
  },
  "kvcache": {
    "paper": {
      "title": "Efficiently Scaling Transformer Inference",
      "authors": "Pope et al.",
      "year": 2022,
      "url": "https://arxiv.org/abs/2211.05102"
    }
  },
  "roofline": {
    "wiki": "Roofline model",
    "paper": {
      "title": "Roofline: an insightful visual performance model for multicore architectures",
      "authors": "Williams et al.",
      "year": 2009,
      "url": "https://doi.org/10.1145/1498765.1498785"
    }
  },
  "paged": {
    "paper": {
      "title": "Efficient Memory Management for Large Language Model Serving with PagedAttention",
      "authors": "Kwon et al.",
      "year": 2023,
      "url": "https://arxiv.org/abs/2309.06180"
    }
  },
  "prefix": {
    "paper": {
      "title": "SGLang: Efficient Execution of Structured Language Model Programs",
      "authors": "Zheng et al.",
      "year": 2023,
      "url": "https://arxiv.org/abs/2312.07104"
    }
  },
  "quant": {
    "paper": {
      "title": "Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference",
      "authors": "Jacob et al.",
      "year": 2017,
      "url": "https://arxiv.org/abs/1712.05877"
    }
  },
  "spec": {
    "wiki": "Speculative decoding",
    "paper": {
      "title": "Fast Inference from Transformers via Speculative Decoding",
      "authors": "Leviathan et al.",
      "year": 2022,
      "url": "https://arxiv.org/abs/2211.17192"
    }
  },
  "structured": {
    "paper": {
      "title": "Efficient Guided Generation for Large Language Models",
      "authors": "Willard & Louf",
      "year": 2023,
      "url": "https://arxiv.org/abs/2307.09702"
    }
  },
  "perplexity": {
    "wiki": "Perplexity"
  },
  "prompting": {
    "wiki": "Prompt engineering",
    "paper": {
      "title": "Language Models are Few-Shot Learners",
      "authors": "Brown et al.",
      "year": 2020,
      "url": "https://arxiv.org/abs/2005.14165"
    }
  },
  "cot": {
    "wiki": "Prompt engineering",
    "paper": {
      "title": "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models",
      "authors": "Wei et al.",
      "year": 2022,
      "url": "https://arxiv.org/abs/2201.11903"
    }
  },
  "selfcons": {
    "paper": {
      "title": "Self-Consistency Improves Chain of Thought Reasoning in Language Models",
      "authors": "Wang et al.",
      "year": 2022,
      "url": "https://arxiv.org/abs/2203.11171"
    }
  },
  "vecsearch": {
    "wiki": "Nearest neighbor search",
    "paper": {
      "title": "Billion-scale similarity search with GPUs",
      "authors": "Johnson et al.",
      "year": 2017,
      "url": "https://arxiv.org/abs/1702.08734"
    }
  },
  "rag": {
    "wiki": "Retrieval-augmented generation",
    "paper": {
      "title": "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks",
      "authors": "Lewis et al.",
      "year": 2020,
      "url": "https://arxiv.org/abs/2005.11401"
    }
  },
  "tools": {
    "paper": {
      "title": "Toolformer: Language Models Can Teach Themselves to Use Tools",
      "authors": "Schick et al.",
      "year": 2023,
      "url": "https://arxiv.org/abs/2302.04761"
    }
  },
  "agents": {
    "wiki": "Intelligent agent",
    "simple": "Intelligent agent",
    "paper": {
      "title": "ReAct: Synergizing Reasoning and Acting in Language Models",
      "authors": "Yao et al.",
      "year": 2022,
      "url": "https://arxiv.org/abs/2210.03629"
    }
  },
  "mcp": {
    "wiki": "Model Context Protocol"
  },
  "clip": {
    "wiki": "Contrastive language–image pre-training",
    "paper": {
      "title": "Learning Transferable Visual Models From Natural Language Supervision",
      "authors": "Radford et al.",
      "year": 2021,
      "url": "https://arxiv.org/abs/2103.00020"
    }
  },
  "multimodal": {
    "wiki": "Multimodal learning",
    "paper": {
      "title": "Visual Instruction Tuning",
      "authors": "Liu et al.",
      "year": 2023,
      "url": "https://arxiv.org/abs/2304.08485"
    }
  },
  "eval": {
    "paper": {
      "title": "Holistic Evaluation of Language Models",
      "authors": "Liang et al.",
      "year": 2022,
      "url": "https://arxiv.org/abs/2211.09110"
    }
  },
  "halluc": {
    "wiki": "Hallucination (artificial intelligence)",
    "simple": "Hallucination (artificial intelligence)",
    "paper": {
      "title": "Survey of Hallucination in Natural Language Generation",
      "authors": "Ji et al.",
      "year": 2022,
      "url": "https://arxiv.org/abs/2202.03629"
    }
  },
  "safety": {
    "wiki": "AI safety",
    "paper": {
      "title": "Red Teaming Language Models with Language Models",
      "authors": "Perez et al.",
      "year": 2022,
      "url": "https://arxiv.org/abs/2202.03286"
    }
  },
  "linreg": {
    "wiki": "Linear regression",
    "simple": "Linear regression"
  },
  "knn": {
    "wiki": "K-nearest neighbors algorithm",
    "paper": {
      "title": "Nearest neighbor pattern classification",
      "authors": "Cover & Hart",
      "year": 1967,
      "url": "https://doi.org/10.1109/TIT.1967.1053964"
    }
  },
  "bayes": {
    "wiki": "Naive Bayes classifier"
  },
  "tree": {
    "wiki": "Decision tree learning",
    "paper": {
      "title": "Induction of decision trees",
      "authors": "Quinlan",
      "year": 1986,
      "url": "https://doi.org/10.1007/BF00116251"
    }
  },
  "ensemble": {
    "wiki": "Random forest",
    "simple": "Random forest",
    "paper": {
      "title": "Random Forests",
      "authors": "Breiman",
      "year": 2001,
      "url": "https://doi.org/10.1023/A:1010933404324"
    }
  },
  "svm": {
    "wiki": "Support vector machine",
    "paper": {
      "title": "Support-vector networks",
      "authors": "Cortes & Vapnik",
      "year": 1995,
      "url": "https://doi.org/10.1007/BF00994018"
    }
  },
  "kmeans": {
    "wiki": "K-means clustering",
    "paper": {
      "title": "Least squares quantization in PCM",
      "authors": "Lloyd",
      "year": 1982,
      "url": "https://doi.org/10.1109/TIT.1982.1056489"
    }
  },
  "pca": {
    "wiki": "Principal component analysis",
    "paper": {
      "title": "On lines and planes of closest fit to systems of points in space",
      "authors": "Pearson",
      "year": 1901,
      "url": "https://doi.org/10.1080/14786440109462720"
    }
  },
  "conv": {
    "wiki": "Convolution",
    "paper": {
      "title": "Backpropagation Applied to Handwritten Zip Code Recognition",
      "authors": "LeCun et al.",
      "year": 1989,
      "url": "https://doi.org/10.1162/neco.1989.1.4.541"
    }
  },
  "cnn": {
    "wiki": "Convolutional neural network",
    "simple": "Convolutional neural network",
    "paper": {
      "title": "Gradient-based learning applied to document recognition",
      "authors": "LeCun et al.",
      "year": 1998,
      "url": "https://doi.org/10.1109/5.726791"
    }
  },
  "augment": {
    "wiki": "Data augmentation",
    "paper": {
      "title": "mixup: Beyond Empirical Risk Minimization",
      "authors": "Zhang et al.",
      "year": 2017,
      "url": "https://arxiv.org/abs/1710.09412"
    }
  },
  "ae": {
    "wiki": "Autoencoder",
    "paper": {
      "title": "Reducing the Dimensionality of Data with Neural Networks",
      "authors": "Hinton & Salakhutdinov",
      "year": 2006,
      "url": "https://doi.org/10.1126/science.1127647"
    }
  },
  "vae": {
    "wiki": "Variational autoencoder",
    "simple": "Variational autoencoder",
    "paper": {
      "title": "Auto-Encoding Variational Bayes",
      "authors": "Kingma & Welling",
      "year": 2013,
      "url": "https://arxiv.org/abs/1312.6114"
    }
  },
  "gan": {
    "wiki": "Generative adversarial network",
    "simple": "Generative adversarial network",
    "paper": {
      "title": "Generative Adversarial Networks",
      "authors": "Goodfellow et al.",
      "year": 2014,
      "url": "https://arxiv.org/abs/1406.2661"
    }
  },
  "unet": {
    "wiki": "U-Net",
    "paper": {
      "title": "U-Net: Convolutional Networks for Biomedical Image Segmentation",
      "authors": "Ronneberger et al.",
      "year": 2015,
      "url": "https://arxiv.org/abs/1505.04597"
    }
  },
  "diffusion": {
    "wiki": "Diffusion model",
    "paper": {
      "title": "Denoising Diffusion Probabilistic Models",
      "authors": "Ho et al.",
      "year": 2020,
      "url": "https://arxiv.org/abs/2006.11239"
    }
  },
  "gnn": {
    "wiki": "Graph neural network",
    "paper": {
      "title": "Semi-Supervised Classification with Graph Convolutional Networks",
      "authors": "Kipf & Welling",
      "year": 2016,
      "url": "https://arxiv.org/abs/1609.02907"
    }
  },
  "selfsup": {
    "wiki": "Self-supervised learning",
    "paper": {
      "title": "A Simple Framework for Contrastive Learning of Visual Representations",
      "authors": "Chen et al.",
      "year": 2020,
      "url": "https://arxiv.org/abs/2002.05709"
    }
  },
  "dqn": {
    "wiki": "Q-learning",
    "paper": {
      "title": "Playing Atari with Deep Reinforcement Learning",
      "authors": "Mnih et al.",
      "year": 2013,
      "url": "https://arxiv.org/abs/1312.5602"
    }
  },
  "metrics": {
    "wiki": "Evaluation of binary classifiers"
  },
  "interp": {
    "wiki": "Mechanistic interpretability",
    "paper": {
      "title": "Toy Models of Superposition",
      "authors": "Elhage et al.",
      "year": 2022,
      "url": "https://arxiv.org/abs/2209.10652"
    }
  },
  "sae": {
    "paper": {
      "title": "Sparse Autoencoders Find Highly Interpretable Features in Language Models",
      "authors": "Cunningham et al.",
      "year": 2023,
      "url": "https://arxiv.org/abs/2309.08600"
    }
  }
};
