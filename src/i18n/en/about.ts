interface Term {
  term: string;
  description: string;
}

const problems: Term[] = [
  {
    term: 'Give a fish, or teach how to fish?',
    description:
      'Copying a ready-made prompt is like being handed a fish: it gets you through the day, but it does not teach you to fish. As soon as the situation changes a little, you are back at square one.',
  },
  {
    term: 'The cost of trial and error',
    description:
      'Every attempt you make before you get the result you want costs time and usage credits.',
  },
  {
    term: 'The Tower of Babel problem',
    description:
      'Each model seems to speak its own language: there is no shared, model-agnostic standard. A method you learn with one model may not give the same result with another.',
  },
];

const solutions: Term[] = [
  {
    term: 'No reinventing the wheel for every model',
    description:
      'We will teach the principles that hold for every model first, and give model-specific details separately as a "Model note". That way you will not have to start over with each new model.',
  },
  {
    term: 'Packages that teach the logic',
    description:
      'We will teach the logic of talking to AI and the new literacy it calls for, meaning the ability to use AI tools with understanding, through structured packages built with instructional design.',
  },
  {
    term: 'A Prompt Library that is tested',
    description:
      'We are building a Prompt Library of tested prompts turned into reusable patterns. A preview is live, but the prompts in the preview have not been tested yet; a prompt will only earn the "Tested" badge with recorded test evidence.',
  },
];

const principles: Term[] = [
  {
    term: 'We teach',
    description:
      'Every prompt comes with an explanation of why it works. Our aim is for you to be able to write your own prompts.',
  },
  {
    term: 'We are model-agnostic',
    description:
      'We do not favour any provider. We explain the principle that holds for every model first, and give model-specific tips separately as a "Model note".',
  },
  {
    term: 'We are honest',
    description:
      'A feature that does not exist yet is marked "Coming soon". Numbers come from real data, the "Tested" badge is only given with recorded evidence, and we never present our goals as results.',
  },
  {
    term: 'We are original',
    description:
      'We write our own original content. We do not copy or translate word for word from other websites, books or videos; we link to the sources we draw on.',
  },
  {
    term: 'We respect your privacy',
    description:
      'This site uses no cookies and no analytics; your browser stores session details only when you log in. The prompts and interaction data you share in the future will not be analysed or used to train models without your explicit consent.',
  },
];

const goals: Term[] = [
  {
    term: 'User goal',
    description: 'We aim to reach more than 5,000 active users in the first 12 months.',
  },
  {
    term: 'Quality goal',
    description: 'We aim for users to get the right output on the first attempt 80% of the time.',
  },
];

const roles: Term[] = [
  {
    term: 'Founder and product development',
    description: 'Sets the direction of the product and builds it.',
  },
  {
    term: 'Backend and AI integration',
    description:
      'Will build the server infrastructure that Prompt Lab and Arena need, and the secure connection to AI models.',
  },
  {
    term: 'Interface and user experience (UI/UX)',
    description: 'Designs and builds the screens you see and use.',
  },
];

const about = {
  meta: {
    title: 'About',
    description: 'Why Prompt Meister exists, what it aims for and the principles it works by.',
  },
  title: 'About',
  lead: 'Our aim is for everyone who works with artificial intelligence (AI) to get the result they want. We want to do this by teaching the logic, not by handing out ready-made answers.',
  mission: {
    heading: 'Our mission',
    paragraphs: [
      'We want to teach people how to get the result they want from AI. The written instruction you give AI to get a job done is called a prompt. Many people get inconsistent or low-quality results from AI because they do not know how to ask it the right question.',
      'That is why we do not just share prompts: we also explain why each one works. A ready-made prompt solves one task once; knowing the logic behind it helps you with every new task.',
    ],
  },
  problems: {
    heading: 'Three problems, three solutions',
    intro: 'The project starts from three problems that everyone who works with AI runs into at some point.',
    problemsHeading: 'The problems',
    solutionsHeading: 'Our solutions',
    problems,
    solutions,
  },
  community: {
    heading: 'A community, the GitHub way',
    paragraphs: [
      'GitHub is a platform where software developers share their code openly, suggest changes to each other’s projects and keep a history of every change.',
      'We want to bring the same approach to prompts: you will be able to share your prompts, improve other people’s prompts together and see the history of every version. A community where everyone shares what they learn, and where people build on each other’s work, makes learning more productive too.',
    ],
    sloganIntro: 'Our slogan sums up the idea:',
    slogan: 'Learn to talk, share what you learn.',
    featuresLink: 'Read how the Community section will work',
  },
  principles: {
    heading: 'Our principles',
    items: principles,
    privacyLink: 'Read the Privacy Policy',
  },
  status: {
    heading: 'Where are we now?',
    paragraphs: [
      'Prompt Meister is an early-stage start-up, currently in pre-incubation. Pre-incubation is the first phase, in which a start-up idea is tested and developed before it becomes a product.',
      'This site is our first step. We have published previews of the Prompt Library and Learn; Prompt Lab, Arena, Q&A and Community are still in development.',
    ],
    featuresLink: 'See the status of each section on the Features page',
    goalsHeading: 'Our goals',
    goalsIntro: 'These are goals we want to reach; they are not results we have achieved or measured.',
    goals,
  },
  team: {
    heading: 'Team',
    intro: 'We are a small founding team. These are the roles in the team:',
    roles,
  },
  vision: {
    heading: 'Our vision',
    paragraphs: [
      'In the long run, we want to build a global AI Prompt Dictionary, where AI users around the world share and improve prompts and learn from each other. What GitHub is for software developers, we want this to be for AI users: a place where they meet.',
      'We are starting this journey with the Turkish-speaking community. The site is built to support more languages, and this English version is the first of them.',
    ],
  },
  difference: {
    heading: 'What do we do differently?',
    intro: 'Today, someone who works with AI often goes to a different place for each of these steps:',
    steps: ['Finding prompt ideas', 'Comparing outputs across different models', 'Asking questions when they get stuck'],
    closing:
      'We want to bring these scattered steps together in one place: one that suits beginners, is structured, and lets you try prompts without leaving the page. Prompt Library, Arena and Q&A will cover these steps.',
  },
  cta: {
    heading: 'Write to us',
    body: 'If you have a question, a suggestion or an idea for working together, we would love to hear from you.',
    button: 'Get in touch',
  },
};

export default about;
