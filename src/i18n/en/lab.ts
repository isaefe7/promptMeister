import type { LabCheckId, LabCheckStatus } from '../../lib/prompt-lab';
import type labTr from '../tr/lab';

const checks: Record<LabCheckId, Record<LabCheckStatus, string>> = {
  taskPresent: {
    pass: 'Task steps are defined.',
    tip: 'Add task steps.',
    warn: 'No task written yet: add at least one step stating what the model should do.',
  },
  roleAndContext: {
    pass: 'Both role and context are set.',
    tip: 'Filling in role and context anchors the tone and the intended audience.',
    warn: 'Role or context is missing.',
  },
  outputFormat: {
    pass: 'Output format is specified.',
    tip: 'Specify an output format (e.g. section headings, table columns or a JSON schema).',
    warn: 'Output format is missing.',
  },
  exitPath: {
    pass: 'An exit path is defined for missing facts.',
    tip: 'Add an exit path ("If the text lacks this detail, say so rather than guessing") to cut down hallucinations.',
    warn: 'Exit path is missing.',
  },
  inputDelimiters: {
    pass: 'The input block is separated from instructions with delimiters (tags, triple quotes or code fences).',
    tip: 'Wrap the input in delimiters.',
    warn: 'Input has no clear delimiters: wrap outside text in tags such as <input>…</input> to reduce prompt injection risk.',
  },
  positiveConstraints: {
    pass: 'Constraints include positive, checkable rules.',
    tip: 'Rather than listing only "do not / avoid" bans, state checkable positive targets (e.g. "at most 120 words").',
    warn: 'Constraints look vague.',
  },
  brokenBraces: {
    pass: 'Variable braces are balanced.',
    tip: 'Check variable braces.',
    warn: 'Unmatched curly brace found: write variables with double braces on both sides, like {{variable_name}}.',
  },
  sensitivePattern: {
    pass: 'No email address or secret-key pattern spotted.',
    tip: 'Check for personal data.',
    warn: 'Text contains what looks like an email address or API key; remove personal data and secrets before pasting into an AI tool.',
  },
};

const lab: typeof labTr = {
  meta: {
    title: 'Prompt Lab',
    description:
      'Build and refine your own prompt in the browser part by part — role, context, task, examples, constraints, output format and exit path — check quality and export as Markdown.',
  },
  title: 'Prompt Lab',
  lead: 'A browser workspace for building your prompt part by part and spotting missing pieces straight away. Start from a blank canvas or load any template from the Prompt Library and adapt it to your task.',
  notice: {
    title: 'In-browser preview: your text never leaves this tab',
    body: 'Everything you write here is processed only inside this browser tab; nothing is sent to any server or saved. Copy your prompt or download it as a Markdown (.md) file before closing the page. Multi-model testing (Arena link) is coming soon.',
  },
  noJs: {
    body: 'The Prompt Lab runs interactively in your browser and requires JavaScript. You can still browse ready-made templates in the Prompt Library or study core principles in Learn.',
    libraryCta: 'Explore the library',
    learnCta: 'Go to Learn packages',
  },
  starter: {
    label: 'Starting template',
    blankOption: 'Blank workspace (start from scratch)',
    loadButton: 'Load template',
    clearButton: 'Clear all',
    loadedAnnouncement: (name: string) => `Loaded "${name}" into the workspace.`,
    clearedAnnouncement: 'Cleared the workspace.',
  },
  fields: {
    heading: 'Prompt parts',
    title: {
      label: 'Template title (optional)',
      hint: 'Used as the heading and file name when you download a .md file.',
      placeholder: 'e.g. Weekly report summary',
    },
    role: {
      label: 'Role',
      hint: 'Set the expertise and tone the model should answer with.',
      placeholder: 'e.g. You are an experienced editor who turns dense technical notes into plain English.',
    },
    context: {
      label: 'Context',
      hint: 'Who will read the answer, what background applies and what is the goal?',
      placeholder: 'e.g. Non-technical project stakeholders will read this summary. Use {{target_audience}} for reusable slots.',
    },
    instructions: {
      label: 'Task steps',
      hint: 'Write one step per line; they are numbered automatically in the output. Lead with action verbs.',
      placeholder: 'State the core issue in the text in one sentence.\nSummarise the proposed fixes in at most three bullet points.',
    },
    examples: {
      heading: 'Examples (optional — few-shot prompting)',
      hint: 'Add one or more worked input-and-output pairs when prose alone leaves the format ambiguous.',
      inputLabel: (index: string) => `Example ${index} input`,
      outputLabel: (index: string) => `Example ${index} output`,
      add: 'Add example',
      remove: 'Remove example',
    },
    constraints: {
      label: 'Constraints (optional)',
      hint: 'Write one limit per line; they become bullet points. Prefer measurable positive rules over "do not" bans.',
      placeholder: 'Do not exceed 120 words.\nUse only figures stated explicitly in the provided text.',
    },
    outputFormat: {
      label: 'Output format',
      hint: 'Spell out the section headings, table columns or JSON schema.',
      placeholder: 'e.g. Write two short sections headed "Summary" and "Open questions".',
    },
    exitPath: {
      label: 'If the information is missing (exit path)',
      hint: 'Tell the model what to do instead of guessing when details are absent or ambiguous.',
      placeholder: 'e.g. If the text does not answer the question, do not guess; write "The text provided does not contain this information."',
    },
    input: {
      label: 'Input block (optional)',
      hint: 'Wrap outside text or {{variable}} placeholders in delimiters.',
      placeholder: '<text>\n{{text}}\n</text>',
      wrapButton: 'Wrap in <input> tags',
      defaultTag: 'input',
    },
  },
  output: {
    heading: 'Assembled prompt',
    empty: 'Fill in the parts on the left to build your structured prompt here.',
    stats: '{chars} characters · ~{tokens} approx. tokens',
    tokenNote: 'Token count is a rough estimate; exact counts depend on the model you use.',
    copy: 'Copy prompt',
    copied: 'Copied',
    copyFailed: 'Could not copy. Select the text and copy it by hand.',
    download: 'Download Markdown (.md)',
    variablesHeading: 'Detected {{variables}}',
    noVariables: 'No {{variables}} detected yet. Write reusable slots as {{example}} to turn your prompt into a template.',
  },
  checklist: {
    heading: 'Quality and safety checklist',
    intro: 'Transparent structural checks run locally in your browser — no AI scoring, no data sent anywhere.',
    statusLabels: {
      pass: 'OK',
      tip: 'Tip',
      warn: 'Check',
    } satisfies Record<LabCheckStatus, string>,
    checks,
  },
};

export default lab;
