const home = {
  meta: {
    title: 'Prompt Meister | The new alphabet of AI',
    description:
      'Learn the logic of talking to artificial intelligence (AI): a model-agnostic project that explains why prompts work, built first for Turkish speakers.',
  },
  hero: {
    title: 'The new alphabet of AI',
    lead: "Don't just ask – get the result you want and share it.",
    intro:
      'On this site, artificial intelligence (AI) means the chat and language models that respond to the text you write. The request or instruction you write to these models is called a prompt. Rather than memorising ready-made prompts, here you learn which parts a good prompt is made of and why each part works.',
    primaryCta: 'Explore the library',
    secondaryCta: 'See the features',
  },
  anatomy: {
    title: 'Anatomy of a prompt',
    intro:
      'A good prompt is made of parts, each doing its own job. In the example below, a student asks AI for a study plan for an upcoming exam.',
    caption: 'Example prompt: a study plan for an exam',
    legend: {
      token: '{{ }}',
      text: 'Fields in curly braces are variables: when you use the prompt, you replace them with your own details.',
    },
    controlsLabel: 'Parts',
    hint: 'Choose a part: it is highlighted in the panel, and what it does appears here.',
    allShown: 'All parts are shown.',
    explanationsTitle: 'What does each part do?',
    parts: [
      {
        id: 'rol',
        label: 'Role',
        lines: ['You are an experienced study coach who helps university students prepare for exams.'],
        explanation: 'Sets the expertise and the tone the model should answer with.',
      },
      {
        id: 'baglam',
        label: 'Context',
        lines: [
          'My {{course}} final exam is in {{days_left}} days. On weekdays I can study for two hours a day at most. The topic I struggle with most is {{hard_topic}}.',
        ],
        explanation: 'Describes your situation, so the plan is built around you rather than a one-size-fits-all template.',
      },
      {
        id: 'gorev',
        label: 'Task',
        lines: [
          'Draw up a study plan for every day until the exam. Give more time to the topic I struggle with, and leave the last day for general revision.',
        ],
        explanation: 'States in one place exactly what you want from the model and what to prioritise.',
      },
      {
        id: 'ornek',
        label: 'Example',
        lines: ['Each row of the plan should look like this:', '| Day 3 | {{hard_topic}} | 90 min | Summarise the topic, solve 15 questions |'],
        explanation:
          'A single example row shows the level of detail you expect more clearly than a long explanation; this technique, guiding the model with one or a few examples, is called few-shot prompting.',
      },
      {
        id: 'kisitlar',
        label: 'Constraints',
        lines: [
          '- Daily study time must not exceed two hours.',
          '- Keep at least one day a week for rest.',
          "- If you don't know the course topics, don't make them up; ask me first.",
        ],
        explanation: 'Draws the boundaries and makes the model ask you, rather than make things up, when information is missing.',
      },
      {
        id: 'cikti',
        label: 'Output format',
        lines: [
          'Write a table with the columns Day, Topic, Time and Task. Below the table, add a short list of no more than three tips.',
        ],
        explanation:
          'Sets the structure of the answer in advance, so the result is easier to read and reuse; this technique is called structured output.',
      },
    ],
  },
  problems: {
    title: 'Why is it hard to get the result you want from AI?',
    lead: 'More often than not, the problem is not the model but how we write the request. Three obstacles stand out.',
    items: [
      {
        title: "A ready-made prompt doesn't teach the logic",
        text: "Copying someone else's prompt may work once. But if you don't know why it worked, you start from scratch on the next task: being handed a fish is no substitute for learning to fish.",
      },
      {
        title: 'Trial and error is costly',
        text: 'Rewriting a request until the result comes out the way you want takes time. With paid tools, every new attempt also uses up credits.',
      },
      {
        title: 'There is no common language',
        text: 'Separate tips circulate for every model, and what you learn with one model does not carry over easily to another. We call this fragmentation the Tower of Babel problem.',
      },
    ],
  },
  approach: {
    title: 'Logic, not memorisation',
    lead: 'Rather than handing out ready-made prompts, we aim to teach why a good prompt works. We plan to do this through six sections; for now, the Prompt Library, Learn, Prompt Lab and Community are live as previews.',
    items: [
      {
        id: 'library',
        title: 'Prompt Library',
        text: 'Prompts sorted into categories. Each one explains which technique it uses and why it works.',
      },
      {
        id: 'lab',
        title: 'Prompt Lab',
        text: 'A workspace where you will refine your own prompt step by step, right in your browser, without writing code.',
      },
      {
        id: 'arena',
        title: 'Arena',
        text: 'A space where you will compare the outputs of the same prompt from different models side by side, with the same input and equivalent settings.',
      },
      {
        id: 'learn',
        title: 'Learn',
        text: 'Structured packages, built on instructional design, that explain the logic of talking to AI step by step.',
      },
      {
        id: 'qa',
        title: 'Q&A',
        text: 'A question-and-answer space focused on AI education, where you can get help from the community when you are stuck.',
      },
      {
        id: 'community',
        title: 'Community',
        text: 'Where you share the prompts you built in the Lab; after an administrator approves them, everyone can see them. Version history and contribution suggestions are coming soon.',
      },
    ],
    link: 'Explore the features in detail',
  },
  pillars: {
    title: 'Three value pillars',
    lead: 'We weigh everything we do against these three principles.',
    items: [
      {
        title: 'Sustainable AI Literacy',
        text: 'A lasting skill instead of one-off recipes: you learn to break a prompt into its parts and understand why it works. Tools may change, but this AI literacy stays with you.',
      },
      {
        title: 'Speed and Cost Savings',
        text: 'A well-built prompt helps you reach the result you want in fewer attempts. Fewer attempts mean less time and fewer credits used.',
      },
      {
        title: 'Model-Agnostic Standardisation',
        text: 'Model-agnostic means not tied to any particular model or provider. The patterns we teach are not written for a single tool; they are designed to work with the same logic across different models.',
      },
    ],
  },
  library: {
    title: 'Picks from the Prompt Library',
    lead: 'Every prompt comes with notes on what it does and why it works. The prompts in the preview have not been tested yet.',
    leadTested:
      'Every prompt comes with notes on what it does and why it works. Tested ones carry recorded evidence, with every output.',
    empty: 'There are no featured prompts right now. You can find every prompt in the library.',
    link: 'See all prompts',
  },
  faq: {
    title: 'Frequently asked questions',
    items: [
      {
        id: 'what',
        question: 'What is a prompt?',
        answer: [
          'A prompt is the request or instruction you write to an AI model. The more clearly you state what you want, in what context and in what form, the more accurate the answer you get. You can explore the parts of a good prompt one by one in the example at the top of this page.',
        ],
      },
      {
        id: 'models',
        question: 'Which models do the prompts work with?',
        answer: [
          'Prompts are written to general principles rather than for a single model; you can apply these principles with the same logic in most text-based chat models. Where a model-specific tip is needed, it is given separately on the prompt page under the heading “Model note”.',
          'Outputs can vary from model to model. For important work, always check the result yourself.',
        ],
      },
      {
        id: 'tested',
        question: 'Have the prompts been tested?',
        answer: [
          'Not yet. None of the prompts in the preview have been tested so far, which is why the cards say “Not yet tested”.',
          'The “Tested” badge will only be shown when there is recorded evidence: the model name and version, the settings used (parameters), the test date, several runs and the result. The last test date will always be visible, and the test will be repeated when a model changes.',
        ],
      },
      {
        id: 'schedule',
        question: 'When will Arena, Q&A and Community open?',
        answer: [
          'There is no date yet. Previews of the Prompt Library, Learn, Prompt Lab and Community are live; the remaining two sections are marked “Coming soon” and will not be presented as working until they are ready.',
        ],
        link: {
          before: 'You can read how they will work on the ',
          label: 'Features',
          after: ' page.',
        },
      },
      {
        id: 'data',
        question: 'Is my data collected?',
        answer: [
          'This site does not use cookies or analytics. You do not need an account to use the site; if you create one, the name, email address and password you give at sign-up are processed, along with technical records such as log-in times and IP address for security, and session information is stored in your browser only when you log in. Search and filters in the library run only in your browser. What you write in the Prompt Lab is processed only in your browser; if you log in and choose to save it, it is stored in your account and visible only to you. When you open pages, the hosting service may keep technical access logs, such as your IP address; these logs are used only for the security and operation of the site.',
        ],
        link: {
          before: 'For details, including the technical logs kept by the hosting service, see our ',
          label: 'Privacy Policy',
          after: '.',
        },
      },
      {
        id: 'contribute',
        question: 'How can I contribute?',
        answer: [
          'By email, for now. If you have a prompt to suggest, a correction or an idea, write to us. Once the Community section opens, you will be able to contribute directly on the site.',
        ],
        link: {
          before: 'You will find our email address and the topics you can write to us about on the ',
          label: 'Contact',
          after: ' page.',
        },
      },
    ],
  },
  closing: {
    text: 'Start by exploring a prompt in the library, or send us the question on your mind.',
    libraryLink: 'Explore prompts',
    contactLink: 'Write to us',
  },
};

export default home;
