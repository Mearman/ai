import type { CategoryKey } from "./categories.ts";

export interface ConceptRecord {
  readonly id: string;
  readonly label: string;
  readonly area: CategoryKey;
  readonly prerequisites: readonly string[];
  readonly description: string;
}

/** Concepts in source order. A prerequisite always names another concept in this list. */
export const concepts: readonly ConceptRecord[] = [
  {
    "id": "linalg",
    "label": "Linear algebra",
    "area": "M",
    "prerequisites": [],
    "description": "Vectors, matrices, dot products and matrix multiplication: the language in which almost every machine learning model is written, and the basis of similarity measures."
  },
  {
    "id": "calc",
    "label": "Calculus & chain rule",
    "area": "M",
    "prerequisites": [],
    "description": "Derivatives and the chain rule: how a small change in one parameter changes a model's output. The mathematical basis of learning by gradient."
  },
  {
    "id": "prob",
    "label": "Probability",
    "area": "M",
    "prerequisites": [],
    "description": "Random variables, conditional probability, the chain rule and distributions: the mathematics of uncertainty that most machine learning models are built on. A language model is a conditional distribution over the next token."
  },
  {
    "id": "stats",
    "label": "Statistics & estimation",
    "area": "M",
    "prerequisites": [
      "prob"
    ],
    "description": "Estimating unknown quantities from samples: expectation, variance, bias and sampling noise. It underlies minibatch gradients, normalization statistics and the error bars on evaluation results."
  },
  {
    "id": "info",
    "label": "Information theory",
    "area": "M",
    "prerequisites": [
      "prob"
    ],
    "description": "Entropy, cross-entropy, Kullback-Leibler (KL) divergence and related measures of how much information a probability distribution carries or how far two distributions differ."
  },
  {
    "id": "optim",
    "label": "Optimization basics",
    "area": "M",
    "prerequisites": [
      "calc",
      "linalg"
    ],
    "description": "Minimizing a function by following its gradient: direction of steepest ascent, convexity, local minima, saddle points and step sizes. Nearly all model training is an optimization problem."
  },
  {
    "id": "numerics",
    "label": "Floating-point numerics",
    "area": "M",
    "prerequisites": [
      "linalg"
    ],
    "description": "Finite-precision number formats, overflow, underflow and rounding error, and how they limit what computations can be trusted."
  },
  {
    "id": "lowrank",
    "label": "Low-rank structure",
    "area": "M",
    "prerequisites": [
      "linalg"
    ],
    "description": "Large matrices can often be approximated by products of thinner ones, as found by singular value decomposition. This underlies many compression and efficiency techniques."
  },
  {
    "id": "symbols",
    "label": "Text as discrete symbols",
    "area": "D",
    "prerequisites": [
      "prob"
    ],
    "description": "Text treated as a sequence drawn from a finite vocabulary of units such as characters, words, subwords or bytes. The choice of unit shapes how language models are built."
  },
  {
    "id": "autoreg",
    "label": "Autoregressive modeling",
    "area": "D",
    "prerequisites": [
      "prob",
      "symbols"
    ],
    "description": "Modeling a sequence by the chain rule of probability: P(x1..xn) is the product of P(xt given everything before t). It reduces modeling a whole sequence to predicting the next element, the idea large language models (LLMs) are built on."
  },
  {
    "id": "ngram",
    "label": "n-gram models",
    "area": "D",
    "prerequisites": [
      "autoreg",
      "stats",
      "bayes"
    ],
    "description": "Count-based next-token prediction from the previous n-1 tokens. The first practical language models, limited by sparse counts."
  },
  {
    "id": "bpe",
    "label": "Subword tokenization",
    "area": "D",
    "prerequisites": [
      "symbols",
      "info"
    ],
    "description": "Learns a vocabulary by repeatedly merging the most frequent pairs of bytes or characters, turning text into subword tokens. It is the standard tokenizer for large language models."
  },
  {
    "id": "embed",
    "label": "Embeddings",
    "area": "D",
    "prerequisites": [
      "linalg",
      "symbols"
    ],
    "description": "A learned mapping from discrete items such as words, tokens or categories to dense vectors, placed so that similar items lie close together."
  },
  {
    "id": "w2v",
    "label": "Word embeddings (word2vec)",
    "area": "D",
    "prerequisites": [
      "embed",
      "sgd"
    ],
    "description": "Vectors for words learned by predicting the words around them. It showed that useful meaning can emerge from a simple prediction task."
  },
  {
    "id": "corpus",
    "label": "Web-scale text corpora",
    "area": "D",
    "prerequisites": [
      "symbols"
    ],
    "description": "Very large collections of crawled web pages, books, code and papers, often trillions of tokens. They are the training data from which language models acquire most of their knowledge."
  },
  {
    "id": "curation",
    "label": "Data curation & mixtures",
    "area": "D",
    "prerequisites": [
      "corpus",
      "bpe"
    ],
    "description": "Choosing and cleaning training data: deduplication, quality filtering, safety and removal of personally identifiable information (PII), domain mixing ratios and benchmark decontamination. It is often the largest quality lever in a training run."
  },
  {
    "id": "template",
    "label": "Chat template & tokens",
    "area": "D",
    "prerequisites": [
      "bpe"
    ],
    "description": "Reserved tokens such as begin/end markers, role tags and tool-call delimiters that flatten system prompts, turns and tool results into one token stream for a large language model (LLM)."
  },
  {
    "id": "mle",
    "label": "Maximum likelihood",
    "area": "L",
    "prerequisites": [
      "stats"
    ],
    "description": "Chooses the parameters that make the observed data most probable. For language models, it means maximizing the log-probability of the training text."
  },
  {
    "id": "softmax",
    "label": "Softmax & logits",
    "area": "L",
    "prerequisites": [
      "prob",
      "calc"
    ],
    "description": "Turns arbitrary real-valued scores (logits) into a probability distribution, differentiably. Used for classifier outputs, attention weights and next-token prediction."
  },
  {
    "id": "xent",
    "label": "Cross-entropy loss",
    "area": "L",
    "prerequisites": [
      "info",
      "mle",
      "softmax"
    ],
    "description": "The negative log-probability a model assigns to the correct outcome. It equals maximum likelihood and is the loss large language models are pretrained with."
  },
  {
    "id": "gd",
    "label": "Gradient descent",
    "area": "L",
    "prerequisites": [
      "optim"
    ],
    "description": "An optimization method that repeatedly moves parameters a small step opposite the gradient of the loss. It works well even on the non-convex loss surfaces of neural networks."
  },
  {
    "id": "sgd",
    "label": "Stochastic gradient descent",
    "area": "L",
    "prerequisites": [
      "gd",
      "stats"
    ],
    "description": "Estimating the gradient from a small random minibatch instead of the full dataset. It is noisy but cheap, and the noise acts as mild regularization. It makes training on very large datasets feasible."
  },
  {
    "id": "logreg",
    "label": "Logistic regression",
    "area": "L",
    "prerequisites": [
      "softmax",
      "xent",
      "gd",
      "linreg"
    ],
    "description": "A linear model that passes a weighted sum through a sigmoid or softmax and is trained by cross-entropy. The simplest classifier."
  },
  {
    "id": "generalize",
    "label": "Generalization",
    "area": "L",
    "prerequisites": [
      "stats"
    ],
    "description": "How well a model performs on unseen data compared with its training data, covering overfitting, bias and variance, and train, validation and test splits."
  },
  {
    "id": "regularize",
    "label": "Regularization",
    "area": "L",
    "prerequisites": [
      "generalize"
    ],
    "description": "Techniques such as weight decay, early stopping, dropout and data augmentation that constrain a model to trade a little training fit for better generalization."
  },
  {
    "id": "mlp",
    "label": "Neurons & multilayer networks",
    "area": "N",
    "prerequisites": [
      "linalg",
      "logreg"
    ],
    "description": "Stacked linear maps with nonlinearities between them, such as y = W2 f(W1 x). The basic building block of most neural networks."
  },
  {
    "id": "act",
    "label": "Activation functions",
    "area": "N",
    "prerequisites": [
      "mlp"
    ],
    "description": "Nonlinear functions applied between linear maps, without which a stack of layers collapses into one linear map. The rectified linear unit (ReLU) has largely given way to the Gaussian error linear unit (GELU) and gated variants such as Swish-gated linear units (SwiGLU) in large language models."
  },
  {
    "id": "universal",
    "label": "Universal approximation",
    "area": "N",
    "prerequisites": [
      "mlp",
      "act"
    ],
    "description": "The theorem that a wide enough network with one hidden layer and a nonlinearity can approximate any continuous function on a bounded domain. It says what networks can represent, not how to learn it."
  },
  {
    "id": "backprop",
    "label": "Backpropagation",
    "area": "N",
    "prerequisites": [
      "calc",
      "mlp"
    ],
    "description": "Applies the chain rule layer by layer from the loss backward to compute every parameter's gradient in one pass, at about twice the cost of the forward pass."
  },
  {
    "id": "autodiff",
    "label": "Automatic differentiation",
    "area": "N",
    "prerequisites": [
      "backprop"
    ],
    "description": "Software records the computation graph of a program and derives exact gradients automatically, so new architectures need no hand-written derivatives. PyTorch and JAX are examples."
  },
  {
    "id": "init",
    "label": "Weight initialization",
    "area": "N",
    "prerequisites": [
      "mlp",
      "prob"
    ],
    "description": "Choosing the initial weight scale (Xavier or He initialization, small residual-branch scales) so activations and gradients neither explode nor vanish at the start of training."
  },
  {
    "id": "norm",
    "label": "LayerNorm / RMSNorm",
    "area": "N",
    "prerequisites": [
      "mlp",
      "stats"
    ],
    "description": "Rescales each layer's activations to stable statistics so deep networks train reliably. Large language models commonly use root mean square normalization before each sublayer."
  },
  {
    "id": "residual",
    "label": "Residual connections",
    "area": "N",
    "prerequisites": [
      "backprop"
    ],
    "description": "A skip connection computing y = x + f(x). It gives gradients a direct path through depth, so very deep networks can be trained, and each layer acts as a refinement of its input."
  },
  {
    "id": "dropout",
    "label": "Dropout",
    "area": "N",
    "prerequisites": [
      "regularize",
      "mlp"
    ],
    "description": "A regularizer that randomly zeroes activations during training so units cannot co-adapt. It was common in early deep networks and is mostly unused in large-scale large language model (LLM) pretraining, where data is seen about once."
  },
  {
    "id": "rnn",
    "label": "Recurrent neural networks",
    "area": "N",
    "prerequisites": [
      "mlp",
      "autoreg",
      "backprop"
    ],
    "description": "A network that carries a hidden state across a sequence, updated one step at a time and trained with backpropagation through time."
  },
  {
    "id": "vanish",
    "label": "Vanishing gradients",
    "area": "N",
    "prerequisites": [
      "rnn",
      "backprop"
    ],
    "description": "Gradients shrink, or explode, as they are multiplied through many time steps or layers, so early parts of the network learn almost nothing."
  },
  {
    "id": "lstm",
    "label": "Gated recurrent networks",
    "area": "N",
    "prerequisites": [
      "rnn",
      "vanish"
    ],
    "description": "Gated recurrent cells (long short-term memory, LSTM, and gated recurrent unit, GRU) that learn what to remember and what to forget, easing learning over long sequences."
  },
  {
    "id": "seq2seq",
    "label": "Encoder-decoder (seq2seq)",
    "area": "N",
    "prerequisites": [
      "lstm",
      "embed"
    ],
    "description": "An encoder reads a source sequence into a vector and a decoder generates the target step by step. Classic for machine translation."
  },
  {
    "id": "bahdanau",
    "label": "Attention (additive)",
    "area": "N",
    "prerequisites": [
      "seq2seq",
      "softmax"
    ],
    "description": "The first attention mechanism: a decoder looks back over all encoder states with learned soft weights instead of relying on one summary vector."
  },
  {
    "id": "momentum",
    "label": "Momentum & adaptive rates",
    "area": "N",
    "prerequisites": [
      "sgd"
    ],
    "description": "Optimizer techniques that keep running averages of gradients (momentum) and of squared gradients (root mean square propagation). They smooth noise and scale the step size per parameter."
  },
  {
    "id": "adam",
    "label": "AdamW",
    "area": "N",
    "prerequisites": [
      "momentum",
      "regularize"
    ],
    "description": "Adam with decoupled weight decay, the default optimizer for training transformers and many other deep networks. It stores two extra values per parameter."
  },
  {
    "id": "lrsched",
    "label": "Learning-rate schedules",
    "area": "N",
    "prerequisites": [
      "sgd"
    ],
    "description": "Varies the learning rate during training, usually ramping up briefly and then decaying by a cosine, linear or similar schedule. It stabilizes early steps and improves final loss."
  },
  {
    "id": "gclip",
    "label": "Gradient clipping",
    "area": "N",
    "prerequisites": [
      "backprop",
      "numerics"
    ],
    "description": "Capping the global gradient norm so that a rare bad batch cannot destabilize training."
  },
  {
    "id": "dotattn",
    "label": "Dot-product attention",
    "area": "A",
    "prerequisites": [
      "bahdanau",
      "linalg"
    ],
    "description": "Attention scored by dot products: softmax(QKᵀ/√d)V. Each query weighs all keys, and the weights mix the values."
  },
  {
    "id": "selfattn",
    "label": "Self-attention",
    "area": "A",
    "prerequisites": [
      "dotattn"
    ],
    "description": "Attention in which queries, keys and values all come from the same sequence, so every position can read every other in one parallel step, removing the need for recurrence."
  },
  {
    "id": "causal",
    "label": "Causal masking",
    "area": "A",
    "prerequisites": [
      "selfattn",
      "autoreg"
    ],
    "description": "Blocking attention to future positions so that position t sees only earlier positions. It lets one forward pass train all next-token predictions in parallel while keeping the model autoregressive."
  },
  {
    "id": "mha",
    "label": "Multi-head attention",
    "area": "A",
    "prerequisites": [
      "selfattn"
    ],
    "description": "Runs several smaller attention operations in parallel with different learned projections so heads can capture different relations."
  },
  {
    "id": "posenc",
    "label": "Positional encoding",
    "area": "A",
    "prerequisites": [
      "selfattn"
    ],
    "description": "Adds information about token order to a model that otherwise treats its inputs as an unordered set, using sinusoidal, learned absolute or relative schemes."
  },
  {
    "id": "rope",
    "label": "Rotary embeddings (RoPE)",
    "area": "A",
    "prerequisites": [
      "posenc",
      "linalg"
    ],
    "description": "Rotary position embeddings: query and key vectors are rotated by position-dependent angles so their dot product depends on relative distance. Standard in most open large language models (LLMs)."
  },
  {
    "id": "ffn",
    "label": "Feed-forward block",
    "area": "A",
    "prerequisites": [
      "mlp",
      "act"
    ],
    "description": "A per-token two-layer multilayer perceptron (MLP) in each transformer block. It holds most of the parameters and much of the stored knowledge."
  },
  {
    "id": "block",
    "label": "Transformer block",
    "area": "A",
    "prerequisites": [
      "mha",
      "ffn",
      "residual",
      "norm"
    ],
    "description": "The repeating unit of a transformer: normalization, attention and a residual add, then normalization, a feed-forward network and another residual add."
  },
  {
    "id": "transformer",
    "label": "Transformer",
    "area": "A",
    "prerequisites": [
      "block",
      "posenc",
      "embed",
      "seq2seq"
    ],
    "description": "The attention-based architecture from 'Attention Is All You Need' (2017). It processes all positions in parallel and scales unusually well with data and compute, and it is now used for text, images, audio and more."
  },
  {
    "id": "unembed",
    "label": "Output head (unembedding)",
    "area": "A",
    "prerequisites": [
      "embed",
      "softmax",
      "linalg"
    ],
    "description": "The final normalization and linear map from a hidden state to one score per vocabulary item, often sharing weights with the input embedding."
  },
  {
    "id": "decoder",
    "label": "Decoder-only language models",
    "area": "A",
    "prerequisites": [
      "transformer",
      "causal",
      "unembed"
    ],
    "description": "A transformer with only the causally masked decoder stack: embed tokens, run many blocks, and predict the next token. It is the architecture behind GPT-style large language models (LLMs)."
  },
  {
    "id": "encoder",
    "label": "Encoder-only language models",
    "area": "A",
    "prerequisites": [
      "transformer"
    ],
    "description": "A bidirectional transformer trained to fill in masked tokens (Bidirectional Encoder Representations from Transformers, or BERT). Strong for embeddings and classification, not for open-ended text generation."
  },
  {
    "id": "gqa",
    "label": "Grouped-query attention",
    "area": "A",
    "prerequisites": [
      "mha",
      "kvcache"
    ],
    "description": "Shares key and value heads across groups of query heads. It shrinks the key-value (KV) cache and speeds up decoding with little quality loss."
  },
  {
    "id": "mla",
    "label": "Multi-head latent attention",
    "area": "A",
    "prerequisites": [
      "gqa",
      "lowrank"
    ],
    "description": "An attention variant that caches a compressed low-rank latent in place of full keys and values and rebuilds them on demand, as used in DeepSeek models."
  },
  {
    "id": "sparseattn",
    "label": "Sparse / local attention",
    "area": "A",
    "prerequisites": [
      "selfattn"
    ],
    "description": "Attention variants that let each token attend to a window or a chosen subset of positions instead of all of them. This avoids the quadratic cost of full attention on long sequences."
  },
  {
    "id": "linattn",
    "label": "Linear attention",
    "area": "A",
    "prerequisites": [
      "selfattn",
      "rnn"
    ],
    "description": "Rewrites attention as a recurrent update with a fixed-size state, giving linear time and constant memory per token at some cost in recall."
  },
  {
    "id": "ssm",
    "label": "State-space models (Mamba)",
    "area": "A",
    "prerequisites": [
      "rnn",
      "linalg"
    ],
    "description": "Sequence models built on linear recurrences, often with input-dependent gating, that train efficiently with parallel scans. Mamba is the best-known example and hybrids mix it with attention."
  },
  {
    "id": "moe",
    "label": "Mixture of experts",
    "area": "A",
    "prerequisites": [
      "ffn",
      "softmax"
    ],
    "description": "Replaces one feed-forward block with many expert blocks plus a router that sends each input to a few of them, growing parameters without matching growth in compute."
  },
  {
    "id": "flash",
    "label": "FlashAttention",
    "area": "A",
    "prerequisites": [
      "selfattn",
      "gpu"
    ],
    "description": "Computes exact attention in tiles held in fast on-chip memory, never forming the full score matrix. A large speed and memory gain."
  },
  {
    "id": "longctx",
    "label": "Long-context extension",
    "area": "A",
    "prerequisites": [
      "rope",
      "flash"
    ],
    "description": "Techniques that extend a model's usable context to hundreds of thousands of tokens, such as position interpolation, frequency rescaling and staged long-sequence training."
  },
  {
    "id": "vit",
    "label": "Vision transformer",
    "area": "A",
    "prerequisites": [
      "transformer",
      "cnn"
    ],
    "description": "A transformer applied to images by cutting them into fixed-size patches and treating each patch as a token. It showed that convolutions are not required for strong vision models."
  },
  {
    "id": "pretrain",
    "label": "Pretraining (next token)",
    "area": "T",
    "prerequisites": [
      "decoder",
      "xent",
      "curation",
      "selfsup",
      "mixedprec",
      "tp",
      "gradaccum",
      "lrsched"
    ],
    "description": "Training a large model on broad unlabeled data with a self-supervised objective; for large language models (LLMs), next-token cross-entropy over trillions of tokens."
  },
  {
    "id": "flops",
    "label": "Compute accounting (6ND)",
    "area": "T",
    "prerequisites": [
      "mlp",
      "gpu"
    ],
    "description": "Training compute is roughly 6 times parameters times training examples (or tokens) in floating-point operations. It lets teams budget hardware, time and cost before a run."
  },
  {
    "id": "scaling",
    "label": "Scaling laws",
    "area": "T",
    "prerequisites": [
      "pretrain",
      "flops",
      "generalize"
    ],
    "description": "Empirical finding that loss falls as a smooth power law in parameters, data and compute. Used to plan training runs and choose model and data size."
  },
  {
    "id": "mixedprec",
    "label": "Mixed precision (bf16/fp8)",
    "area": "T",
    "prerequisites": [
      "numerics",
      "gpu"
    ],
    "description": "Computing in low precision while keeping master weights and accumulators in 32-bit precision. It roughly halves memory and raises throughput."
  },
  {
    "id": "gradaccum",
    "label": "Gradient accumulation",
    "area": "T",
    "prerequisites": [
      "sgd"
    ],
    "description": "Summing gradients over several micro-batches before one update, to emulate a very large batch within the memory limits of a device."
  },
  {
    "id": "icl",
    "label": "In-context learning",
    "area": "T",
    "prerequisites": [
      "pretrain",
      "selfattn"
    ],
    "description": "The ability of a large pretrained model to pick up a task from examples or instructions in its prompt, with no weight updates. It emerges with scale and is what makes prompting work."
  },
  {
    "id": "transfer",
    "label": "Transfer learning",
    "area": "T",
    "prerequisites": [
      "sgd",
      "generalize"
    ],
    "description": "Starting from pretrained weights and continuing training on a narrower dataset instead of starting from random initialization."
  },
  {
    "id": "sft",
    "label": "Instruction tuning",
    "area": "P",
    "prerequisites": [
      "transfer",
      "template"
    ],
    "description": "Fine-tunes a pretrained model on curated prompt and response demonstrations so it follows instructions in a chat format."
  },
  {
    "id": "peft",
    "label": "Parameter-efficient fine-tuning",
    "area": "P",
    "prerequisites": [
      "transfer",
      "lowrank"
    ],
    "description": "Parameter-efficient fine-tuning (PEFT), such as low-rank adaptation (LoRA): train small low-rank adapter matrices instead of all weights, giving cheap adaptation with swappable per-task adapters."
  },
  {
    "id": "rl",
    "label": "Reinforcement learning",
    "area": "P",
    "prerequisites": [
      "prob",
      "optim"
    ],
    "description": "Learning to act by maximizing expected reward, using policies, returns and a balance of exploration and exploitation."
  },
  {
    "id": "pg",
    "label": "Policy gradient",
    "area": "P",
    "prerequisites": [
      "rl",
      "calc"
    ],
    "description": "Methods such as REINFORCE that raise the probability of sampled actions in proportion to how good the outcome was, allowing optimization of rewards that are not differentiable."
  },
  {
    "id": "ppo",
    "label": "Proximal policy optimization",
    "area": "P",
    "prerequisites": [
      "pg"
    ],
    "description": "A policy-gradient algorithm that clips each update so the new policy stays close to the previous one. It uses a learned value baseline to reduce variance."
  },
  {
    "id": "rm",
    "label": "Reward model",
    "area": "P",
    "prerequisites": [
      "prob",
      "xent"
    ],
    "description": "A model trained on human preference pairs to score responses, a learned proxy for what people prefer."
  },
  {
    "id": "rlhf",
    "label": "Learning from human feedback",
    "area": "P",
    "prerequisites": [
      "rm",
      "ppo",
      "info"
    ],
    "description": "Reinforcement learning from human feedback optimizes a model against a learned reward, with a Kullback-Leibler (KL) penalty toward a reference model to limit drift and reward hacking."
  },
  {
    "id": "dpo",
    "label": "Direct preference optimization",
    "area": "P",
    "prerequisites": [
      "rlhf"
    ],
    "description": "Direct preference optimization: a closed-form classification loss applied to preference pairs, with no separate reward model or reinforcement learning loop."
  },
  {
    "id": "rlvr",
    "label": "Learning from verifiable rewards",
    "area": "P",
    "prerequisites": [
      "pg",
      "rlhf"
    ],
    "description": "Reinforcement learning where the reward is an automatically checkable outcome, such as a correct math answer or passing tests. Used to elicit long reasoning in large language models."
  },
  {
    "id": "cai",
    "label": "Constitutional AI & AI feedback",
    "area": "P",
    "prerequisites": [
      "rlhf"
    ],
    "description": "A method that replaces part of human feedback with AI feedback guided by a written set of principles, making oversight easier to scale."
  },
  {
    "id": "distill",
    "label": "Distillation",
    "area": "P",
    "prerequisites": [
      "info",
      "sgd"
    ],
    "description": "Training a smaller student model to match a teacher's output distribution, typically with a Kullback-Leibler (KL) objective. It often beats training the small model on the original labels alone."
  },
  {
    "id": "synth",
    "label": "Synthetic data",
    "area": "P",
    "prerequisites": [
      "sft",
      "distill"
    ],
    "description": "Model-generated data such as instructions, answers and reasoning traces, usually filtered by verifiers, to cover what human-written data lacks."
  },
  {
    "id": "reasoning",
    "label": "Reasoning models",
    "area": "P",
    "prerequisites": [
      "rlvr",
      "cot"
    ],
    "description": "Models trained to produce long chains of thought before answering, turning extra generated tokens into better accuracy on hard problems."
  },
  {
    "id": "tts",
    "label": "Test-time compute scaling",
    "area": "P",
    "prerequisites": [
      "reasoning",
      "selfcons",
      "scaling"
    ],
    "description": "Spending more compute at inference, through longer reasoning, many sampled answers or verifier-guided search, to get better results from the same trained model."
  },
  {
    "id": "gpu",
    "label": "GPUs & memory hierarchy",
    "area": "S",
    "prerequisites": [
      "linalg"
    ],
    "description": "Massively parallel processors with matrix units, fed from large slow memory and small fast on-chip memory. Much performance engineering is about moving less data."
  },
  {
    "id": "dp",
    "label": "Data parallelism",
    "area": "S",
    "prerequisites": [
      "sgd",
      "gpu"
    ],
    "description": "Training with a full copy of the model on every device, splitting each batch across them and averaging gradients with an all-reduce."
  },
  {
    "id": "tp",
    "label": "Tensor parallelism",
    "area": "S",
    "prerequisites": [
      "gpu",
      "linalg"
    ],
    "description": "Splitting individual weight matrices across several devices so each computes part of every layer. It needs fast communication between devices, so it is used within a node."
  },
  {
    "id": "pp",
    "label": "Pipeline parallelism",
    "area": "S",
    "prerequisites": [
      "gpu",
      "backprop"
    ],
    "description": "Assigns consecutive layers to different devices and streams micro-batches through them, trading idle bubbles for memory."
  },
  {
    "id": "fsdp",
    "label": "Sharded data parallelism",
    "area": "S",
    "prerequisites": [
      "dp",
      "adam"
    ],
    "description": "Shards parameters, gradients and optimizer states across workers and gathers them only when needed, so models larger than one device's memory can be trained."
  },
  {
    "id": "ckpt",
    "label": "Activation checkpointing",
    "area": "S",
    "prerequisites": [
      "backprop",
      "gpu"
    ],
    "description": "Recomputing activations during the backward pass instead of storing them, trading roughly a third more compute for large memory savings."
  },
  {
    "id": "epar",
    "label": "Expert parallelism",
    "area": "S",
    "prerequisites": [
      "moe",
      "dp"
    ],
    "description": "Places different experts of a mixture-of-experts model on different devices and routes tokens between them."
  },
  {
    "id": "sampling",
    "label": "Decoding & sampling",
    "area": "I",
    "prerequisites": [
      "softmax",
      "autoreg"
    ],
    "description": "Ways of turning a model's output probabilities into a chosen output, for example greedy, temperature, top-k, top-p and min-p, trading diversity against determinism."
  },
  {
    "id": "beam",
    "label": "Beam search",
    "area": "I",
    "prerequisites": [
      "autoreg"
    ],
    "description": "A decoding method that keeps the k highest-scoring partial sequences at each step. It suits tasks like translation and is rarely used for open-ended chat."
  },
  {
    "id": "kvcache",
    "label": "Key-value cache",
    "area": "I",
    "prerequisites": [
      "selfattn",
      "causal"
    ],
    "description": "Stores every past token's keys and values so each new token needs O(n) attention work instead of recomputation, at a large memory cost."
  },
  {
    "id": "roofline",
    "label": "Memory-bound decoding",
    "area": "I",
    "prerequisites": [
      "gpu",
      "kvcache"
    ],
    "description": "Generating one token reads all weights and the cache for very few arithmetic operations, so decoding is limited by memory bandwidth rather than compute."
  },
  {
    "id": "contbatch",
    "label": "Continuous batching",
    "area": "I",
    "prerequisites": [
      "kvcache",
      "roofline"
    ],
    "description": "Scheduling inference requests at token granularity so the accelerator stays busy despite varying request lengths, sharing each weight read across many users."
  },
  {
    "id": "paged",
    "label": "PagedAttention",
    "area": "I",
    "prerequisites": [
      "kvcache",
      "contbatch"
    ],
    "description": "Manages the key-value (KV) cache in fixed-size blocks, like virtual memory in an operating system, removing fragmentation and allowing sharing."
  },
  {
    "id": "prefix",
    "label": "Prefix caching",
    "area": "I",
    "prerequisites": [
      "kvcache"
    ],
    "description": "Reusing the stored keys and values of a shared prompt prefix, such as a system prompt or long document, across many requests."
  },
  {
    "id": "quant",
    "label": "Quantization",
    "area": "I",
    "prerequisites": [
      "numerics",
      "roofline"
    ],
    "description": "Storing weights, and sometimes activations or caches, in 8 or 4 bits with scaling factors. Fewer bytes per value means less memory and faster inference."
  },
  {
    "id": "spec",
    "label": "Speculative decoding",
    "area": "I",
    "prerequisites": [
      "sampling",
      "roofline"
    ],
    "description": "A small draft model proposes several tokens and the large model verifies them in one pass, giving a lossless speedup."
  },
  {
    "id": "structured",
    "label": "Structured decoding",
    "area": "I",
    "prerequisites": [
      "sampling",
      "bpe"
    ],
    "description": "Masks invalid tokens at each decoding step so that the output is guaranteed to match a grammar or JavaScript Object Notation (JSON) schema."
  },
  {
    "id": "perplexity",
    "label": "Perplexity",
    "area": "X",
    "prerequisites": [
      "info",
      "autoreg"
    ],
    "description": "The exponential of cross-entropy: the model's effective branching factor per token. The standard intrinsic metric for language models."
  },
  {
    "id": "prompting",
    "label": "Prompting",
    "area": "X",
    "prerequisites": [
      "icl"
    ],
    "description": "Steering a frozen model with instructions, examples and context instead of changing its weights."
  },
  {
    "id": "cot",
    "label": "Chain-of-thought",
    "area": "X",
    "prerequisites": [
      "prompting"
    ],
    "description": "Prompting a model to write out intermediate steps, which improves multi-step problems because the generated tokens act as working memory."
  },
  {
    "id": "selfcons",
    "label": "Self-consistency & best-of-n",
    "area": "X",
    "prerequisites": [
      "cot",
      "sampling"
    ],
    "description": "Sampling several reasoning paths and taking the majority answer, or the one a verifier scores highest. It trades extra inference compute for accuracy."
  },
  {
    "id": "vecsearch",
    "label": "Vector search",
    "area": "X",
    "prerequisites": [
      "embed",
      "linalg",
      "knn",
      "kmeans"
    ],
    "description": "Indexes embeddings (hierarchical navigable small world graphs, inverted file indexes) for fast approximate nearest-neighbour retrieval over millions or billions of vectors."
  },
  {
    "id": "rag",
    "label": "Retrieval-augmented generation",
    "area": "X",
    "prerequisites": [
      "vecsearch",
      "prompting"
    ],
    "description": "Retrieval-augmented generation fetches relevant documents and places them in the model's context, adding fresh or private knowledge without retraining."
  },
  {
    "id": "tools",
    "label": "Tool use / function calls",
    "area": "X",
    "prerequisites": [
      "sft",
      "structured",
      "prompting"
    ],
    "description": "Letting a model emit structured calls (search, code execution, APIs) that a runtime executes, returning the results to the model."
  },
  {
    "id": "agents",
    "label": "Agents",
    "area": "X",
    "prerequisites": [
      "tools",
      "cot"
    ],
    "description": "Systems that loop through planning, calling tools, observing results and revising, to complete multi-step tasks."
  },
  {
    "id": "mcp",
    "label": "Tool protocols",
    "area": "X",
    "prerequisites": [
      "tools"
    ],
    "description": "Standard interfaces that let a model connect to any compatible tool or data source without custom integration code."
  },
  {
    "id": "ctxeng",
    "label": "Context engineering",
    "area": "X",
    "prerequisites": [
      "rag",
      "longctx",
      "prefix",
      "prompting"
    ],
    "description": "The practice of deciding what goes into a model's finite context window: retrieved documents, summaries, memory, tool outputs and instructions."
  },
  {
    "id": "clip",
    "label": "Contrastive image-text learning",
    "area": "X",
    "prerequisites": [
      "vit",
      "embed",
      "info",
      "selfsup"
    ],
    "description": "Trains image and text encoders so matching pairs land close together in a shared embedding space."
  },
  {
    "id": "multimodal",
    "label": "Multimodal language models",
    "area": "X",
    "prerequisites": [
      "vit",
      "clip",
      "sft"
    ],
    "description": "Large language models (LLMs) that read images or audio by projecting encoder outputs into the token embedding space, so one transformer handles every modality."
  },
  {
    "id": "eval",
    "label": "Evaluation",
    "area": "X",
    "prerequisites": [
      "perplexity",
      "generalize",
      "metrics"
    ],
    "description": "Measuring model quality with benchmarks, held-out tests, human and model judges, and contamination checks."
  },
  {
    "id": "halluc",
    "label": "Hallucination",
    "area": "X",
    "prerequisites": [
      "pretrain",
      "eval"
    ],
    "description": "Fluent but false model output. Language models are trained for plausibility, not truth, so they can state wrong things confidently."
  },
  {
    "id": "safety",
    "label": "Safety & red-teaming",
    "area": "X",
    "prerequisites": [
      "rlhf",
      "eval"
    ],
    "description": "Work to find and reduce harmful behaviour, jailbreaks, misuse and misalignment in AI systems, together with the governance around them."
  },
  {
    "id": "linreg",
    "label": "Linear regression",
    "area": "L",
    "prerequisites": [
      "linalg",
      "stats",
      "optim"
    ],
    "description": "Fitting a linear function of the inputs to a numeric target by minimizing squared error. It is the simplest supervised model and has a closed-form solution."
  },
  {
    "id": "knn",
    "label": "Nearest neighbours",
    "area": "C",
    "prerequisites": [
      "linalg",
      "stats"
    ],
    "description": "Predicts a label or value for a point from its k closest training examples, with no training step beyond storing the data."
  },
  {
    "id": "bayes",
    "label": "Naive Bayes & Bayesian inference",
    "area": "C",
    "prerequisites": [
      "prob",
      "stats"
    ],
    "description": "A classic method that applies Bayes' rule to update beliefs given data. Naive Bayes classifiers assume features are independent given the class and work well with little data."
  },
  {
    "id": "tree",
    "label": "Decision trees",
    "area": "C",
    "prerequisites": [
      "info",
      "stats"
    ],
    "description": "A model that predicts by asking a sequence of feature-based yes/no questions, splitting the data at each step into purer groups."
  },
  {
    "id": "ensemble",
    "label": "Random forests & boosting",
    "area": "C",
    "prerequisites": [
      "tree",
      "generalize"
    ],
    "description": "Combine many models so their errors average out. Random forests average independent trees, while boosting adds trees that correct earlier mistakes."
  },
  {
    "id": "svm",
    "label": "Support vector machines",
    "area": "C",
    "prerequisites": [
      "linalg",
      "optim",
      "regularize"
    ],
    "description": "A classifier that finds the boundary with the largest margin between classes, and uses kernel functions to separate data that is not linearly separable."
  },
  {
    "id": "kmeans",
    "label": "Clustering (k-means)",
    "area": "C",
    "prerequisites": [
      "linalg",
      "stats"
    ],
    "description": "An unsupervised algorithm that groups points into k clusters by alternately assigning points to the nearest centre and moving each centre to the mean of its points."
  },
  {
    "id": "pca",
    "label": "Principal component analysis",
    "area": "C",
    "prerequisites": [
      "linalg",
      "lowrank",
      "stats"
    ],
    "description": "Projects data onto the few orthogonal directions that capture the most variance, to compress it or reveal structure."
  },
  {
    "id": "conv",
    "label": "Convolution",
    "area": "N",
    "prerequisites": [
      "linalg",
      "mlp"
    ],
    "description": "Slides a small learned filter across an input and takes weighted sums at each position, detecting local patterns with shared weights. It suits grids such as images and sequences."
  },
  {
    "id": "cnn",
    "label": "Convolutional networks",
    "area": "N",
    "prerequisites": [
      "conv",
      "backprop"
    ],
    "description": "A neural network that applies small shared filters across a grid, such as an image, to detect local patterns at increasing scale."
  },
  {
    "id": "augment",
    "label": "Data augmentation",
    "area": "L",
    "prerequisites": [
      "generalize",
      "regularize"
    ],
    "description": "Enlarging a training set by applying label-preserving transformations to examples, such as flips, crops or noise."
  },
  {
    "id": "ae",
    "label": "Autoencoders",
    "area": "G",
    "prerequisites": [
      "mlp",
      "lowrank"
    ],
    "description": "A network trained to compress its input into a small code and reconstruct it, learning useful features without labels."
  },
  {
    "id": "vae",
    "label": "Variational autoencoders",
    "area": "G",
    "prerequisites": [
      "ae",
      "info",
      "prob"
    ],
    "description": "A generative model that learns a probabilistic encoder and decoder through a latent space, trained by maximizing a lower bound on data likelihood. A Kullback-Leibler (KL) term keeps the latent distribution close to a simple prior."
  },
  {
    "id": "gan",
    "label": "Generative adversarial networks",
    "area": "G",
    "prerequisites": [
      "mlp",
      "xent"
    ],
    "description": "A pair of networks trained against each other: a generator makes samples and a discriminator tries to tell them from real data."
  },
  {
    "id": "unet",
    "label": "U-Net & encoder-decoder CNNs",
    "area": "G",
    "prerequisites": [
      "cnn",
      "residual"
    ],
    "description": "A convolutional encoder-decoder that shrinks an input to a compact representation and expands it back, with skip connections linking matching resolutions. It outputs data the same size as its input."
  },
  {
    "id": "diffusion",
    "label": "Diffusion models",
    "area": "G",
    "prerequisites": [
      "unet",
      "prob"
    ],
    "description": "A generative model that learns to reverse a gradual noising process, creating data such as images by denoising random noise step by step."
  },
  {
    "id": "gnn",
    "label": "Graph neural networks",
    "area": "N",
    "prerequisites": [
      "mlp",
      "linalg"
    ],
    "description": "Neural networks for data shaped as graphs. Each node repeatedly updates its vector from its neighbours."
  },
  {
    "id": "selfsup",
    "label": "Self-supervised learning",
    "area": "L",
    "prerequisites": [
      "ae",
      "generalize",
      "augment",
      "w2v"
    ],
    "description": "Learning from labels made from the data itself, such as predicting masked or next parts, so very large unlabelled datasets can be used."
  },
  {
    "id": "dqn",
    "label": "Deep Q-networks",
    "area": "P",
    "prerequisites": [
      "rl",
      "mlp"
    ],
    "description": "Deep Q-networks use a neural network to estimate the value of each action in a state, learning from reward by temporal-difference updates. Replay memory and a target network keep training stable."
  },
  {
    "id": "metrics",
    "label": "Classification metrics",
    "area": "L",
    "prerequisites": [
      "prob",
      "generalize"
    ],
    "description": "Numbers such as accuracy, precision, recall, F1 and area under the curve (AUC) that summarize how well a classifier performs on held-out data."
  },
  {
    "id": "sae",
    "label": "Sparse autoencoders",
    "area": "X",
    "prerequisites": [
      "ae",
      "interp"
    ],
    "description": "Autoencoders with a very wide hidden layer trained so only a few units fire per input; applied to a model's activations they split superposed features into units that can be read one at a time."
  },
  {
    "id": "interp",
    "label": "Interpretability",
    "area": "X",
    "prerequisites": [
      "transformer",
      "lowrank",
      "ae"
    ],
    "description": "Reverse-engineers the circuits and features inside a trained network using probes, superposition analysis and sparse autoencoders, to explain how it computes."
  }
];
