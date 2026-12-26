import type { FeatureKey } from '../tr/features';

interface Feature {
  /** Fragment id of the section, also used by the table of contents. */
  anchor: string;
  name: string;
  status: 'preview' | 'soon';
  /** What the section does. */
  summary: string;
  /** How it will work: 3-5 points. */
  points: string[];
  /** Who it is for. */
  audience: string;
}

interface Term {
  term: string;
  description: string;
}

const sections: Record<FeatureKey, Feature> = {
  library: {
    anchor: 'prompt-library',
    name: 'Prompt Library',
    status: 'preview',
    summary:
      'The section that collects prompts sorted into categories and turned into reusable patterns. The prompts here are written not just to be copied but to show why they work. You can already explore the first example prompts in the preview.',
    points: [
      'Each prompt card shows the purpose, role, context, instruction, examples, constraints and output format separately.',
      'Each card explains why the prompt works and which technique it uses, e.g. few-shot prompting (guiding the model with one or a few examples).',
      'Prompts are tagged by technique, use case and level. You can find what you need with search and filters.',
      "You can fill in a prompt's {{variable}} fields to adapt it to your own task, then copy it.",
      'The “Tested” badge will only appear on prompts with recorded test evidence.',
    ],
    audience:
      'People writing their first structured prompts; students and professionals who want to learn the logic rather than copy ready-made prompts.',
  },
  lab: {
    anchor: 'prompt-lab',
    name: 'Prompt Lab',
    status: 'preview',
    summary:
      'An in-browser workspace where you build and refine your own prompt step by step. No code or download is needed; in the preview you can compose a prompt part by part, run it through a structural checklist, copy it or download it.',
    points: [
      'You edit your prompt part by part — role, context, task, examples, constraints, output format and exit path — while the checklist highlights missing pieces straight away.',
      'You can open any template from the Prompt Library in one click as a starting point and adapt it to your own task.',
      'Everything you type stays in your browser tab and is never sent to a server (unless you log in and press “Save”, which saves it to your account); copy your finished prompt or export it as Markdown (.md).',
      'If you already have a prompt, paste it: the Lab shows in colour which part each sentence went to and moves it into the form fields in one click.',
      'You can adapt your prompt to the layout GPT, Claude, Gemini or open models read best, fill in its {{variable}} values, and see the token count and the cost with your own provider’s prices.',
      'In a future update, you will be able to send your refined prompt straight to the Arena to compare models (Arena link coming soon).',
    ],
    audience:
      'People who want to adapt a ready-made prompt to their own situation and spend less time and fewer credits on trial and error.',
  },
  arena: {
    anchor: 'arena',
    name: 'Arena',
    status: 'soon',
    summary:
      'The section where you will see the outputs of the same prompt from different models side by side, in one click. The aim is not to declare a winner but to let you see for yourself which approach suits your task.',
    points: [
      'The same prompt will be run on Claude, Gemini, GPT and open models, with none given prominence. An open model is one released so that anyone can download it and run it on their own computer.',
      'Every shared prompt will be linked to the Arena; you will be able to see how a prompt performs on different models straight from its card.',
      'Next to each output, the model version and the parameters, meaning the settings that affect the answer, will be shown. For example, temperature controls how much the answer varies.',
      'Model-specific tips will be given separately from the general principle, as a “Model note”.',
    ],
    audience:
      'People who want to see, with their own prompt, which model suits their work better; developers and company teams choosing a model.',
  },
  learn: {
    anchor: 'learn',
    name: 'Learn',
    status: 'preview',
    summary:
      'Structured packages that build your AI literacy step by step, meaning the ability to use AI tools thoughtfully and critically. Prepared with instructional design principles in an order that makes topics easier to grasp; you can explore the first four core packages in the preview.',
    points: [
      'The packages run from the basics upwards: how AI produces answers, prompt anatomy (the parts that make up a prompt), guiding with examples and safe reasoning.',
      'Each technique is introduced by its established name with a short explanation, e.g. chain-of-thought (asking the model to reason step by step).',
      'Every package includes a before-and-after prompt comparison, a short self-check exercise and links to example templates in the Prompt Library.',
      'Responsible use is part of every package, such as checking output and not sharing personal data.',
    ],
    audience:
      'People new to AI, students learning about AI, and those who want to give their team a shared AI vocabulary.',
  },
  qa: {
    anchor: 'qa',
    name: 'Q&A',
    status: 'soon',
    summary:
      'A structured question-and-answer section focused on AI education. When you get stuck on a prompt or a technique, you will be able to get support from the community.',
    points: [
      'Questions will be organised with technique, use case and level tags, making similar questions easier to find.',
      'Questions involving model output will include the prompt, model, version and parameters together, so others can try to reproduce the problem.',
      'Factual claims without a source will be marked “unverified”.',
    ],
    audience:
      'People who cannot get a prompt to work, who are not getting the result they expected, or who want to understand a technique in more depth.',
  },
  community: {
    anchor: 'community',
    name: 'Community',
    status: 'preview',
    summary:
      "The section where you will share your prompts, improve others' prompts together and learn from each other. Shared content will go through moderation, that is, a check against the rules before it is published.",
    points: [
      'The first step is live: you can send a prompt you saved in the Lab with “Share to Community”; once an administrator approves it, it is published on the Community page with your nickname.',
      'Version history is live: when you share a prompt again, its new state is reviewed as a separate version; approved versions are numbered and each can be opened in the Lab. Tags and search make prompts easy to find.',
      "You will be able to contribute to someone else's prompt with a PR (pull request). A PR means sending the change you want to make to a prompt as a suggestion that its owner can review and accept.",
      'Badges and scores will be awarded against transparent criteria; anyone will be able to see why a badge was earned.',
      'Your profile will become a portfolio of the prompts you have shared and contributed to.',
      "You create your account yourself (self-service sign-up); you do not need to wait for anyone's approval to get started. Your account will be ready when the Community features go live.",
    ],
    audience:
      "People who want to share what they know and gain visibility, content creators who prepare prompt templates, and anyone who wants to learn from others' experience.",
  },
};

const evidence: Term[] = [
  { term: 'Model and version', description: 'Which version of which model the prompt was tried on.' },
  {
    term: 'Parameters',
    description: 'Settings that affect the answer, e.g. temperature and maximum response length.',
  },
  { term: 'Date', description: 'The day the test was run. The last test date will be shown on the prompt card.' },
  {
    term: 'Multiple runs',
    description: 'Each test will be run at least twice; a single successful output will not count as enough.',
  },
  {
    term: 'Result',
    description: 'The result of each test will be stated clearly: “Worked”, “Did not work” or “Sometimes worked”.',
  },
];

const principles: Term[] = [
  { term: 'Same prompt, same input', description: 'Every model will receive exactly the same prompt text and the same input.' },
  {
    term: 'Equivalent parameters',
    description: 'Settings such as temperature will be kept equivalent across models.',
  },
  {
    term: 'Parameters next to the output',
    description: 'Each output will show, right beside it, which model version and which settings produced it.',
  },
  {
    term: 'Visible scoring criteria',
    description: 'Criteria such as relevance, accuracy, completeness and format compliance will be explained before scoring.',
  },
  {
    term: 'Neutral presentation',
    description:
      'No model or provider will be given prominence. Model-specific tips will be given separately as a “Model note”.',
  },
];

const features = {
  meta: {
    title: 'Features',
    description:
      'Prompt Library, Prompt Lab, Arena, Learn, Q&A and Community: the sections of Prompt Meister and where each one stands.',
  },
  title: 'Features',
  lead: 'Prompt Meister will have six sections that help you learn how to get the result you want when working with artificial intelligence (AI). A prompt is the instruction text you write to get AI to do a task; each section will take on one step towards writing that text better.',
  notice: {
    title: 'The Prompt Library, Learn, Prompt Lab and Community previews are live',
    body: 'Arena and Q&A are in development, which is why they carry the “Coming soon” label. Below, we describe the live previews and how we plan the remaining sections to work.',
  },
  tocTitle: 'On this page',
  labels: {
    how: 'How will it work?',
    howPreview: 'How does it work?',
    audience: 'Who is it for?',
    libraryCta: 'Explore the library',
    learnCta: 'Explore Learn packages',
    labCta: 'Open Prompt Lab',
    communityCta: 'Browse shared prompts',
  },
  sections,
  loop: {
    anchor: 'learning-loop',
    heading: 'The learning loop',
    intro:
      'The sections are designed not as separate tools but as a loop in which each one feeds the next. The loop will run in this order:',
    steps: {
      learn: 'You will learn the logic of a technique.',
      library: 'You will find a prompt that uses that technique.',
      lab: 'You will adapt the prompt to your own task and refine it.',
      arena: 'You will check the result by seeing it from different models side by side.',
      qa: 'You will ask the community wherever you get stuck.',
      community: 'You will share the prompt you have improved.',
    } satisfies Record<FeatureKey, string>,
    closing:
      'The prompt you share will become new learning material for someone else, and the loop will start again with Learn.',
  },
  badge: {
    anchor: 'tested-badge',
    tocLabel: '“Tested” badge',
    heading: 'What will the “Tested” badge mean?',
    intro:
      'An AI model can give a different answer to the same prompt each time. That is why a single successful attempt will not count as evidence. A prompt will only earn the “Tested” badge when the following details are recorded:',
    evidence,
    retest:
      'When a model or its version changes, the prompt will be tested again. This is not an automated job; it will be a review carried out by hand by the team that prepares the content.',
    untested:
      'None of the prompts in the preview have a test record yet, which is why they all carry the “Not yet tested” label.',
  },
  fairness: {
    anchor: 'fair-comparison',
    tocLabel: 'Fair comparison',
    heading: 'Fair comparison in the Arena',
    intro: 'A comparison is only meaningful when the conditions are equal. The Arena will work to these principles:',
    principles,
  },
};

export default features;
