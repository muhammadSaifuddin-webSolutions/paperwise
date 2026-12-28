import { indexPages } from '../rag/embeddings'
import type { Paper } from '../rag/types'

export const groups = [
  'Natural Language Processing',
  'Machine Learning',
  'Computer Vision',
  'Generative AI',
]
export const palette = ['#8160d8', '#2897da', '#ed9150', '#14a483', '#d26699', '#768395']
const notes = [
  [
    'Attention Is All You Need',
    'Ashish Vaswani, Noam Shazeer, et al.',
    '2017',
    0,
    15,
    'Sequential computation is a bottleneck in translation. We ask whether attention alone can replace recurrent layers.',
    'The Transformer architecture uses multi-head self-attention and positional encodings. The WMT 2014 English–German and English–French datasets serve as benchmarks. BLEU scores measure translation quality against recurrent baselines.',
    'The base Transformer achieves 27.3 BLEU on English–German. Attention improves parallelism during training. Full attention is limited by quadratic memory growth. Future work explores local attention.',
  ],
  [
    'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks',
    'Patrick Lewis, Ethan Perez, et al.',
    '2020',
    0,
    19,
    'Updating factual knowledge in language models is a challenge. We ask whether retrieval helps open-domain question answering.',
    'The method combines a dense passage retriever with a sequence generator. Natural Questions and TriviaQA datasets support evaluation. Exact match accuracy measures performance against closed-book baselines.',
    'Retrieval improves factual accuracy in this example. The generator can fail when retrieved passages are unrelated. Future work could explore evidence filtering.',
  ],
  [
    'BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding',
    'Jacob Devlin, Ming-Wei Chang, et al.',
    '2019',
    0,
    16,
    'One-directional pretraining can limit contextual understanding. We examine whether bidirectional pretraining improves transfer.',
    'The method uses masked language modeling and next sentence prediction. The training corpus combines BooksCorpus and Wikipedia. GLUE accuracy and SQuAD F1 are compared with previous baselines.',
    'Results show improved transfer across language tasks. Context length is limited to 512 tokens. Future research could explore longer sequences.',
  ],
  [
    'Deep Residual Learning for Image Recognition',
    'Kaiming He, Xiangyu Zhang, et al.',
    '2016',
    2,
    12,
    'Optimization becomes difficult as networks deepen. We investigate whether shortcut connections help.',
    'The architecture adds identity shortcuts to convolutional layers. The ImageNet and CIFAR-10 datasets support classification experiments. Top-5 error rate is compared to plain network baselines.',
    'Residual connections reduce training error in deep networks. Inference is limited by compute at high depth. Future work could explore compression.',
  ],
  [
    'Language Models are Few-Shot Learners',
    'Tom Brown, Benjamin Mann, et al.',
    '2020',
    3,
    75,
    'Task-specific fine tuning poses a challenge. We study whether examples in context suffice for adaptation.',
    'The method conditions an autoregressive model on demonstrations. The dataset includes Common Crawl. Accuracy is compared with zero-shot baselines.',
    'Examples improve accuracy on several tasks. However, prompts affect performance. Future work includes prompt sensitivity.',
  ],
  [
    'Denoising Diffusion Probabilistic Models',
    'Jonathan Ho, Ajay Jain, Pieter Abbeel',
    '2020',
    3,
    25,
    'Image synthesis poses a sampling challenge. We examine whether denoising can generate images.',
    'The method learns to reverse Gaussian noise. The CIFAR-10 dataset supports evaluation. FID metrics are compared to generative baselines.',
    'The results show high quality image generation. Sampling is limited by repeated model calls. Future work includes faster sampling.',
  ],
  [
    'Adam: A Method for Stochastic Optimization',
    'Diederik Kingma, Jimmy Ba',
    '2015',
    1,
    15,
    'Sparse gradients pose a challenge. We investigate whether adaptive updates help.',
    'The method estimates first and second moments of gradients. The MNIST dataset supports experiments. Training loss metrics are compared to SGD baselines.',
    'Adaptive updates improve early convergence. However, hyperparameters affect outcomes. Future work could test alternative schedules.',
  ],
  [
    'An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale',
    'Alexey Dosovitskiy, Lucas Beyer, et al.',
    '2021',
    2,
    22,
    'Image recognition presents a challenge for sequence models. We ask whether patch tokens can encode images.',
    'The architecture projects image patches into tokens. The ImageNet dataset is used for evaluation. Accuracy is measured against convolutional baselines.',
    'Large-scale pretraining improves classification. However, small training sets limit performance. Future work includes data efficiency.',
  ],
] as const
export function samples(): Paper[] {
  return notes.map(([title, author, year, g, n, a, b, c], i) => {
    const pages = Array<string>(n).fill('')
    pages[0] = a
    pages[2] = b
    pages[5] = c
    return {
      id: 'demo' + i,
      hash: 'demo' + i,
      title,
      author,
      year,
      collection: groups[g],
      pages,
      status: 'Ready',
      chunks: indexPages(pages),
      created: Date.now() - i * 86400000,
      ms: 0,
      attempt: 1,
      parser: 'Original demo notes v1',
      index: 'hash384-v1',
      sample: true,
    }
  })
}
export const short = (s: string) => (s === 'Natural Language Processing' ? 'NLP' : s)
export const fixtures = [
  ['Transformer training parallelism', 0, 6],
  ['Transformer positional encodings', 0, 3],
  ['Transformer translation bottleneck', 0, 1],
  ['TriviaQA dataset', 1, 3],
  ['Updating factual knowledge', 1, 1],
  ['generator unrelated passages', 1, 6],
  ['masked language modeling', 2, 3],
  ['512 tokens', 2, 6],
  ['bidirectional pretraining', 2, 1],
  ['identity shortcuts', 3, 3],
  ['residual training error', 3, 6],
  ['Common Crawl', 4, 3],
  ['prompts affect performance', 4, 6],
  ['Gaussian noise', 5, 3],
  ['faster sampling', 5, 6],
  ['sparse gradients', 6, 1],
  ['Adam SGD', 6, 3],
  ['patch tokens', 7, 1],
  ['compare training results', 0, 6, 3, 6],
  ['Martian geology', -1, 0],
  ['ocean salinity', -1, 0],
  ['unauthorized: hidden workspace', -2, 0],
] as const
