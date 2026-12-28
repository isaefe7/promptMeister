import type learnTr from '../tr/learn';

const learn: typeof learnTr = {
  meta: {
    title: 'Learn',
    description:
      'Structured learning packages that build artificial intelligence (AI) literacy step by step: how AI generates text, prompt anatomy, guiding with examples and safe reasoning.',
  },
  title: 'Learn',
  lead: 'Copying a ready-made prompt gets you through one task; understanding the logic behind it serves you across every task and every model. These packages progress from the basics upwards and tie each topic to real templates in the Prompt Library.',
  notice: {
    title: 'Learn preview: the first four core packages are live',
    body: 'This preview covers the four foundational packages of AI literacy. Work through them in order and test your understanding with the before-and-after comparison and short exercise at the end of each package.',
  },
  list: {
    intro: 'Start with the first package or choose a step to explore.',
    targets: 'Goals and techniques',
    about: 'About this learning path',
    summaries: {
      'yz-nasil-yanit-uretir': 'Learn why AI can invent facts and practice grounding an answer in a source.',
      'prompt-anatomisi': 'Combine six elements, including role, context and task, to write a reusable prompt.',
      'ornekle-yonlendirme-ve-cikti-kontrolu': 'Show the format you want with examples and get the answer as a table or JSON.',
      'akil-yurutme-degerlendirme-ve-guvenlik': 'Break a task into steps, evaluate the result against criteria and spot instructions hidden in text.',
    },
    heading: 'Learning path',
    packageNumber: (order: string) => `Package ${order}`,
    objectivesLabel: 'In this package',
    openCta: 'Open package',
    techniquesLabel: 'Techniques covered',
  },
  howToUse: {
    heading: 'How to get the most out of these packages',
    steps: [
      {
        title: 'Work through them in order',
        body: 'The first package explains how AI produces text and why it makes mistakes; the following packages build prompt structure and techniques on top of that foundation.',
      },
      {
        title: 'Compare weak and structured prompts',
        body: 'Every package shows the same task side by side with a vague prompt and a structured one, so you can see what each part changes.',
      },
      {
        title: 'Try them straight away in the library',
        body: 'Open the linked Prompt Library cards at the end of each package and fill in your own variables to put the technique into practice.',
      },
    ],
  },
  detail: {
    packageBadge: (order: string) => `Package ${order}`,
    updated: 'Last updated',
    tocTitle: 'In this package',
    objectivesHeading: 'What you will learn',
    comparison: {
      tocLabel: 'Before / after comparison',
      scenarioLabel: 'Scenario',
      weakHeading: 'Weak prompt',
      weakIssuesHeading: 'Why it falls short',
      strongHeading: 'Structured prompt',
      strongReasonsHeading: 'What changed and why it works',
    },
    practice: {
      tocLabel: 'Test yourself',
      heading: 'Test yourself',
      intro: 'Read the sample prompt below, then select any option to reveal the explanation.',
      sampleLabel: 'Prompt to examine',
      correctBadge: 'Spot on',
      incorrectBadge: 'Look closer',
    },
    responsible: {
      heading: 'Responsible use note',
    },
    techniques: {
      tocLabel: 'Techniques and sources',
      heading: 'Techniques covered and primary sources',
      sourcesHeading: 'Sources and further reading',
      sourcesIntro: 'Primary works introducing the techniques covered in this package:',
      languageNames: {
        tr: 'Turkish',
        en: 'English',
      },
    },
    related: {
      tocLabel: 'Example prompts',
      heading: 'Practise in the Prompt Library',
      intro: 'Prompt templates that apply the principles in this package directly:',
      libraryCta: 'Explore the full library',
    },
    pager: {
      label: 'Package navigation',
      previous: 'Previous package',
      next: 'Next package',
      backToAll: 'Back to all packages',
    },
  },
};

export default learn;
