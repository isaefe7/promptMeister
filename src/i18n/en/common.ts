import type { Level, Technique, UseCase } from '../../data/taxonomy';
import type { PromptSectionLabels } from '../../lib/prompt';

interface TaxonomyLabel {
  label: string;
  description: string;
}

const techniques: Record<Technique, TaxonomyLabel> = {
  'rol-ve-baglam': {
    label: 'Role prompting',
    description:
      'Giving the model an expert role and background specific to the task, so you set the tone, focus and depth of its answer.',
  },
  'az-ornekli': {
    label: 'Few-shot prompting',
    description: 'Adding a few worked examples to the prompt to show the model the format and reasoning you expect.',
  },
  'yapilandirilmis-cikti': {
    label: 'Structured output',
    description: 'Spelling out the shape of the output (a list, a table, or JSON, a field-and-value format that programs can read) to get consistent answers you can process.',
  },
  'dusunce-zinciri': {
    label: 'Chain-of-thought',
    description:
      'Asking the model to write out its intermediate steps before the final answer, so its reasoning is visible and can be checked.',
  },
  'kaynaga-dayandirma': {
    label: 'Grounding',
    description: 'Basing the answer only on the text you provide and asking for evidence from that source for every claim.',
  },
  'oz-degerlendirme': {
    label: 'Self-critique',
    description: 'Having the model review its own draft against set criteria and then correct it.',
  },
  'gorev-ayristirma': {
    label: 'Task decomposition',
    description: 'Breaking a complex job into a plan and smaller tasks, and having the model solve them step by step.',
  },
  'prompt-injection-savunmasi': {
    label: 'Prompt injection defence',
    description:
      'Separating untrusted text from your instructions with delimiters, so that commands hidden in the text are not carried out.',
  },
  'uslup-uyarlama': {
    label: 'Style adaptation',
    description: "Having a text rewritten to suit the audience's level and the channel's style.",
  },
  'kisitlar-ve-cikis-yolu': {
    label: 'Constraints and exit path',
    description:
      'Setting limits on length, tone and scope, and asking the model to say so plainly when it lacks the information instead of making something up.',
  },
};

const useCases: Record<UseCase, TaxonomyLabel> = {
  egitim: { label: 'Education', description: 'Lessons, exercises and learning support.' },
  'musteri-destegi': { label: 'Customer support', description: 'Replies to customer messages and support processes.' },
  pazarlama: { label: 'Marketing and social media', description: 'Promotional copy and channel content.' },
  'veri-analizi': { label: 'Data analysis', description: 'Classification, data extraction and summarising.' },
  kod: { label: 'Software and code', description: 'Writing and reviewing code, and integrating AI safely.' },
  arastirma: { label: 'Research', description: 'Reading documents, answering with sources and taking notes.' },
  'is-ve-operasyon': { label: 'Business and operations', description: 'Planning, meetings and process work.' },
  'yaratici-yazarlik': { label: 'Creative writing', description: 'Developing stories, copy and drafts.' },
};

const levels: Record<Level, TaxonomyLabel> = {
  baslangic: { label: 'Beginner', description: 'For people writing their first structured prompts.' },
  orta: { label: 'Intermediate', description: 'For people learning to guide with examples and format the output.' },
  ileri: { label: 'Advanced', description: 'For multi-step work and tasks that call for security.' },
};

const promptLabels: PromptSectionLabels = {
  role: 'Role',
  context: 'Context',
  task: 'Task',
  examples: 'Examples',
  exampleInput: 'Example input',
  exampleOutput: 'Example output',
  constraints: 'Constraints',
  outputFormat: 'Output format',
  exitPath: 'If the information is missing',
  input: 'Input',
};

const common = {
  site: {
    name: 'Prompt Meister',
    tagline: 'Learn to talk, share what you learn.',
    description:
      'A learning project that teaches the logic of talking to artificial intelligence (AI). Learn why a prompt works, and share what you learn.',
    email: 'support@prompt-meister.com',
    copyright: (year: number) => `© ${year} Prompt Meister`,
  },
  meta: {
    titleSeparator: ' | ',
  },
  redirect: {
    linkText: 'Go to the Prompt Meister home page',
  },
  a11y: {
    skipToContent: 'Skip to content',
    mainNav: 'Main menu',
    footerNav: 'Footer links',
    menu: 'Menu',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    homeLink: 'Prompt Meister home page',
    breadcrumb: 'You are here',
    tableOfContents: 'Contents',
    opensNewTab: '(opens in a new tab)',
    languageSwitcher: 'Language selection',
    accountMenu: 'Account menu',
  },
  theme: {
    /** Accessible name: the button always names the theme it switches to. */
    toDark: 'Switch to dark theme',
    toLight: 'Switch to light theme',
  },
  language: {
    /** Visible label of the switcher button; the current language code follows it. */
    label: 'Language',
    /** Accessible name of the switcher button, e.g. "Language: English. Change language". */
    buttonLabel: (current: string) => `Language: ${current}. Change language`,
    current: 'Current language',
  },
  account: {
    login: 'Log in',
    signup: 'Sign up',
    logout: 'Log out',
    signedInAs: 'Signed in as',
    myAccount: 'My account',
    loggingOut: 'Logging out…',
    loggedOut: 'You have logged out.',
    logoutFailed: 'We could not log you out. Please try again.',
    switchAccount: 'Switch account',
    closeDrawer: 'Close account drawer',
    backToMenu: 'Back to menu',
    setStatus: 'Set status',
    editStatus: 'Edit status',
    busyBadge: 'Busy',
    menu: {
      profile: 'Your profile',
      settings: 'Settings',
      featurePreview: 'Feature preview',
      appearance: 'Appearance',
      accessibility: 'Accessibility',
      tryEnterprise: 'Try Enterprise',
      signOut: 'Sign out',
    },
    statusModal: {
      title: 'Edit status',
      whatsHappening: "What's happening",
      placeholder: 'What are you working on?',
      chooseEmoji: 'Choose status emoji',
      charsRemaining: (n: number) => `${n} characters remaining`,
      presets: {
        vacation: 'On vacation',
        sick: 'Out sick',
        wfh: 'Working from home',
        focusing: 'Focusing',
      },
      busyLabel: 'Busy',
      busyHint: 'When ticked, your profile shows that you have limited availability.',
      expirationLabel: 'Expiration',
      expirationHint: 'Your status will be cleared automatically after the selected time.',
      expirations: {
        never: 'Never',
        '30m': 'In 30 minutes',
        '1h': 'In 1 hour',
        '4h': 'In 4 hours',
        today: 'Today',
        week: 'This week',
      },
      visibilityLabel: 'Visible to',
      visibilityHint: 'Choose who can see your status.',
      visibilities: {
        everyone: 'Everyone',
        members: 'Signed-in members',
      },
      clear: 'Clear status',
      save: 'Set status',
      saving: 'Saving…',
      saved: 'Status updated.',
      cleared: 'Status cleared.',
      error: 'Could not save status. Please try again.',
    },
    appearancePanel: {
      title: 'Appearance',
      themeLabel: 'Theme preferences',
      themeSystem: 'System default',
      themeLight: 'Light',
      themeDark: 'Dark',
      contrastLabel: 'Contrast',
      contrastNormal: 'Standard',
      contrastMore: 'Increase contrast',
      contrastDark: 'Dark high contrast',
      contrastLight: 'Light high contrast',
      tabSizeLabel: 'Tab size preference',
      tabSizeOption: (n: number) => `${n} spaces`,
      syncedHint: 'Your choices apply immediately in this browser and sync with your account.',
    },
    accessibilityPanel: {
      title: 'Accessibility',
      reducedMotionLabel: 'Reduce motion',
      reducedMotionHint: 'Stops page transitions and the background light animation.',
      highContrastLabel: 'Increase contrast',
      highContrastHint: 'Sharpens borders, text contrast, and focus rings.',
      keyboardHeading: 'Keyboard navigation',
      keyboardHint:
        'Press Tab first to reach the Skip to content link, and press Escape to close any open menu or drawer.',
    },
    featurePreviewPanel: {
      title: 'Feature preview',
      lead: 'Try tools currently in preview and see upcoming capabilities.',
      items: {
        lab: {
          name: 'Prompt Lab',
          desc: 'Part-based builder, splitting, model adaptation, and token estimates.',
        },
        learn: {
          name: 'Learning packs',
          desc: '4 structured AI literacy and side-by-side comparison lesson packs.',
        },
        community: {
          name: 'Community sharing',
          desc: 'Moderated prompt sharing with one-click opening in the Lab.',
        },
        arena: {
          name: 'Arena',
          desc: 'Compare outputs of the same prompt across different AI models side by side.',
        },
      },
    },
  },
  nav: {
    home: 'Home',
    features: 'Features',
    library: 'Prompt Library',
    /** Short names; the links lead to the "Coming soon" sections on the Features page. */
    lab: 'Lab',
    learn: 'Learning',
    community: 'Community',
    about: 'About',
    contact: 'Contact',
    privacy: 'Privacy Policy',
  },
  footer: {
    about:
      'A model-agnostic learning project that teaches the logic of talking to artificial intelligence (AI).',
    siteHeading: 'Site',
    contactHeading: 'Contact',
    emailLabel: 'Email',
    privacyNote: 'This site uses no cookies and no analytics.',
    lockupAlt: 'Prompt Meister logo',
  },
  status: {
    preview: 'Preview',
    soon: 'Coming soon',
    untested: 'Not yet tested',
    tested: 'Tested',
  },
  actions: {
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Could not copy. Select the text and copy it by hand.',
    copyEmail: 'Copy address',
    emailCopied: 'Email address copied',
    reset: 'Reset',
    clearFilters: 'Clear filters',
    showAll: 'Show all',
    viewPrompt: 'View prompt',
  },
  taxonomy: {
    techniques,
    useCases,
    levels,
    techniqueHeading: 'Technique',
    useCaseHeading: 'Use case',
    levelHeading: 'Level',
    glossaryTitle: 'What do the techniques in the tags mean?',
    sourceLabel: 'Source:',
  },
  prompt: {
    labels: promptLabels,
    purpose: 'Purpose',
    instructions: 'Instructions',
    variables: 'Variables',
    whyItWorks: 'Why does it work?',
    testStatus: 'Test status',
    lastUpdated: 'Last updated',
    lastTested: 'Last tested',
    modelNote: 'Model note',
    tagsLabel: 'Tags',
  },
};

export default common;
