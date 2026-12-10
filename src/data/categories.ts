export interface Category {
  readonly name: string;
  readonly colour: string;
}

export const categoryKeys = ["M", "D", "L", "N", "A", "T", "P", "S", "I", "X", "C", "G"] as const;

export type CategoryKey = (typeof categoryKeys)[number];

export const categories: Readonly<Record<CategoryKey, Category>> = {
  "M": {
    "name": "Math & information",
    "colour": "#7b8cff"
  },
  "D": {
    "name": "Sequences, language & data",
    "colour": "#e2a52b"
  },
  "L": {
    "name": "Learning basics",
    "colour": "#34b594"
  },
  "N": {
    "name": "Neural networks",
    "colour": "#3e9de0"
  },
  "A": {
    "name": "Transformer & architecture",
    "colour": "#e5607f"
  },
  "T": {
    "name": "Pretraining & scaling",
    "colour": "#9d78e6"
  },
  "P": {
    "name": "Reinforcement learning & alignment",
    "colour": "#e8873f"
  },
  "S": {
    "name": "Hardware & distributed training",
    "colour": "#8fa84a"
  },
  "I": {
    "name": "Inference",
    "colour": "#2fb3c9"
  },
  "X": {
    "name": "Applications, agents & evaluation",
    "colour": "#c768b4"
  },
  "C": {
    "name": "Classical machine learning",
    "colour": "#8b8fa3"
  },
  "G": {
    "name": "Generative models",
    "colour": "#b5845a"
  }
};
