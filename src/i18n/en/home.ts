const home = {
  meta: {
    title: 'Prompt Meister | The new alphabet of AI',
    description:
      'Learn to write prompts, reduce token use and resume projects in a new chat. Explore ready-made workflows and share your own as .upm files.',
  },
  hero: {
    title: 'The new alphabet of AI',
    lead: "Don't just ask – get the result you want and share it.",
    intro:
      'A prompt is an instruction you give an AI model. Explore examples to see how prompts work. Break a larger task into steps, set a token budget for each one and pick up your project in a new chat when you reach a usage limit.',
    primaryCta: 'Explore workflows',
    secondaryCta: 'Getting started',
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
    title: 'What makes it hard to finish a task?',
    lead: 'When you work on a report, you may find yourself repeating the same instructions from the first draft to the final review.',
    items: [
      {
        title: 'Where do I start?',
        text: '“Write a report” leaves the audience, sources and format open to interpretation. An example can show you where to add each detail.',
      },
      {
        title: 'Longer chats leave less room',
        text: 'Models process text in small units called tokens. Sending the same notes and instructions at every step leaves less space for new information.',
      },
      {
        title: 'The chat ends mid-task',
        text: 'When you reach a usage limit, a new chat may lack the decisions you made earlier. You have to explain what you finished and what to do next.',
      },
    ],
  },
  approach: {
    title: 'What would you like to do?',
    lead: 'Explore an example, write your own prompt or choose a tool for a project already in progress.',
    items: [
      {
        id: 'library',
        title: 'Prompt Library',
        text: 'Choose an example, see why the technique works and adapt the prompt to your task.',
      },
      {
        id: 'lab',
        title: 'Prompt Lab',
        text: 'Define the role, goal and constraints step by step. Adapt the prompt to different models and download it as a .upm file.',
      },
      {
        id: 'optimize',
        title: 'Token optimiser',
        text: 'Find repetitions, compare token counts before and after edits and split long text to fit your budget.',
      },
      {
        id: 'learn',
        title: 'Learn',
        text: 'Use short lessons and examples to decide what information to give a model.',
      },
      {
        id: 'context',
        title: 'Context manager',
        text: 'Bring decisions and outstanding tasks together. Prepare a handover you can paste into a new chat.',
      },
      {
        id: 'community',
        title: 'Community',
        text: 'Try prompts shared by others and submit your own for review.',
      },
    ],
    link: 'Explore the features in detail',
  },
  pillars: {
    title: 'How does this help?',
    lead: 'Learn to build a prompt, cut repetition and move your work between models.',
    items: [
      {
        title: 'Build your own prompts',
        text: 'Once you see how the role, context and task shape a reply, you can adapt an example to a different job.',
      },
      {
        title: 'Cut repetition',
        text: 'Set an input budget for each step of a workflow. Carry forward just the part of the last reply that you need.',
      },
      {
        title: 'Take your work with you',
        text: 'Share tasks and budgets in one .upm file. To keep your replies and resume later, download the project JSON.',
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
          'A prompt is a request or instruction you give an AI model. “Make a three-day study plan. Allow no more than 45 minutes per day.” specifies both a goal and a time limit.',
        ],
      },
      {
        id: 'models',
        question: 'Do I need a model account to use workflows?',
        answer: [
          'Try your first workflow with a sample reply and no account. For your own work, paste replies from your chosen model or run the steps locally with a compatible Ollama model on your computer.',
        ],
        link: { label: 'Open the getting started guide' },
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
        id: 'resume',
        question: 'How do I continue after reaching a chat limit?',
        answer: [
          'Add your notes or conversation to Context manager. Check the summary, mark completed tasks and paste the handover into a new chat. Your provider’s usage limits still apply.',
        ],
        link: { label: 'Open Context manager' },
      },
      {
        id: 'data',
        question: 'Where is my work saved?',
        answer: [
          'If you enable autosave in Context manager, projects stay in the same browser profile. Others using that profile can access them. Download the project JSON before switching devices or clearing site data. Prompts saved to your account are stored separately.',
        ],
        link: { label: 'Read the privacy policy' },
      },
      {
        id: 'contribute',
        question: 'How can I share my prompt?',
        answer: [
          'Download a .upm file to share directly. To publish in Community, submit a prompt saved in your account for review. Approved submissions are public. Remove personal details before sharing.',
        ],
        link: { label: 'Explore Community' },
      },
    ],
  },
  closing: {
    text: 'Try a workflow or learn how to share your tasks in a single .upm file.',
    startLink: 'Try a first workflow',
    guideLink: '.upm guide',
  },
};

export default home;
