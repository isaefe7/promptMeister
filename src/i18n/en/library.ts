const library = {
  meta: {
    title: 'Prompt Library',
    description:
      'Prompts that explain why they work, sorted by technique, use case and level.',
  },
  title: 'Prompt Library',
  lead:
    'A prompt is the written instruction that tells artificial intelligence (AI) what you want. Every prompt here gives you a ready-to-use pattern and explains why it works, so you can carry the logic over to your own tasks.',
  notice: {
    title: 'This is a preview',
    body:
      'The prompts in the library have not been tested yet. The "Tested" badge will only be shown with recorded evidence: the model and its version, the parameters (settings that affect the answer), the date, several runs and the result.',
    bodyTested:
      'Prompts with the "Tested" badge were tested with recorded evidence; the others have not been tested yet. Each test shows its model and version, parameters, date, the prompt sent, every output and the result on the prompt page.',
  },
  filters: {
    guide: 'Getting started and technique glossary',
    advanced: 'Technique and sorting',
    formLabel: 'Search and filter prompts',
    search: 'Search',
    searchHint: 'Searches titles, descriptions and tags. Accents and special letters are optional.',
    searchPlaceholder: 'e.g. summary, table, student',
    technique: 'Technique',
    allTechniques: 'All techniques',
    useCase: 'Use case',
    allUseCases: 'All use cases',
    level: 'Level',
    allLevels: 'All levels',
    sort: 'Sort by',
    sortLevel: 'Level',
    sortTitle: 'A to Z',
    testedOnly: 'Tested only',
    clear: 'Clear filters',
  },
  start: {
    heading: 'Suggested starting order',
    intro: 'New to writing prompts? Work through the beginner prompts in this order. It starts with the most basic technique.',
  },
  results: {
    heading: 'Prompts',
    /** {total} and {shown} are filled in on the server and in the browser. */
    summaryAll: 'Showing {total} prompts.',
    summaryFiltered: 'Showing {shown} of {total} prompts.',
    emptyTitle: 'No matching prompts found.',
    emptyBody: 'Try a more general word or clear the filters.',
  },
  detail: {
    tagsHeading: 'Tags',
    updated: 'Last updated',
    purpose: 'Purpose',
    workbench: {
      heading: 'Personalise the prompt',
      intro:
        'A prompt is the written instruction you give artificial intelligence (AI). The parts of this prompt that change for you are its variables: as you fill in the fields, the text below updates, and any you leave empty stay in curly brackets.',
      introNoJs:
        'A prompt is the written instruction you give artificial intelligence (AI). The parts of this prompt that change for you are the variables in curly brackets. After copying the text, replace those parts with your own details.',
      noVariables: 'This prompt has no variables to fill in; you can use it as it is.',
      variablesHeading: 'Variables',
      exampleLabel: 'Example:',
      fillExamples: 'Use examples',
      reset: 'Clear fields',
      promptHeading: 'Prompt',
      characters: '{count} characters',
      copy: 'Copy prompt',
      copied: 'Copied',
      copyFailed: 'Could not copy. Select the text and copy it by hand.',
      placeholderNote:
        'Before you copy, check whether any variables are still in curly brackets.',
      transfer: 'Open with my values in a new tab',
      transferError: 'Transfer failed. Allow new tabs and try again.',
      openInArena: 'Compare in Arena',
      openInLab: 'Open template in Prompt Lab',
    },
    why: {
      heading: 'Why does it work?',
      techniquesHeading: 'Techniques used',
    },
    anatomy: {
      heading: 'Parts of the prompt',
      intro:
        'Each part tells the model something different. You can use the same skeleton when you write your own prompts.',
      exampleInput: 'Example input',
      exampleOutput: 'Example output',
      parts: {
        purpose: {
          label: 'Purpose',
          help: 'Sums up what you want to achieve with this prompt. It guides you, not the model.',
        },
        role: {
          label: 'Role',
          help: 'Sets the point of view and the tone the model answers with.',
        },
        context: {
          label: 'Context',
          help: 'The background that affects the task: who will read it, what is known, what the aim is.',
        },
        instructions: {
          label: 'Instructions',
          help: 'The steps the model follows. Ordered steps fix the skeleton of the answer.',
        },
        examples: {
          label: 'Examples',
          help: 'Show the expected input and output. The model works out the format and the logic from the examples.',
        },
        constraints: {
          label: 'Constraints',
          help: 'Limits on length, tone and scope. Telling the model what to do works better than telling it what not to do.',
        },
        outputFormat: {
          label: 'Output format',
          help: 'Defines the shape of the answer: headings, a list, a table or JSON (a structured data format).',
        },
        exitPath: {
          label: 'If the information is missing (exit path)',
          help: 'Tells the model what to do when it is unsure, so it says so or asks a question instead of making something up.',
        },
        input: {
          label: 'Input',
          help: 'The text you provide. Tags keep it apart from the instructions, so phrases inside the text are not read as instructions.',
        },
      },
    },
    tests: {
      heading: 'Test status',
      untested: 'This prompt has not been tested yet.',
      willRecord: 'Once it is tested, this section will show:',
      recordItems: [
        'The name and version of the model',
        'The parameters used, meaning the settings that affect the answer; for example, temperature sets how much the answers vary',
        'The date of the test',
        'The number of runs; a single output does not count as evidence, so at least two runs are needed',
        'The result: worked, did not work or sometimes worked',
      ],
      reTest: 'When the model is updated, the prompt is tested again and the last test date appears here.',
      tableCaption: 'Recorded tests',
      columns: {
        model: 'Model',
        version: 'Version',
        date: 'Date',
        parameters: 'Parameters',
        runs: 'Runs',
        result: 'Result',
        notes: 'Notes',
      },
      results: {
        ok: 'Worked',
        'not-ok': 'Did not work',
        'sometimes-ok': 'Sometimes worked',
      },
      lastTested: 'Last tested',
      providers: {
        anthropic: 'Anthropic',
        gemini: 'Google Gemini',
        ollama: 'Ollama (local open model)',
        openai: 'OpenAI',
      },
      showRun: 'Show the input and {count} outputs for {model}',
      sentPrompt: 'Prompt sent',
      runHeading: 'Run {n}',
      tokens: 'input {input} / output {output} tokens',
      tokenHint: 'Tokens are the small pieces a model splits text into.',
      finish: 'finish: {reason}',
      truncated: 'The output was cut off at the length limit.',
      emptyOutput: 'The model returned an empty response.',
      stale: 'This test used an earlier version of the prompt; it does not count towards the badge.',
      notSent: 'Settings not listed used the provider default.',
      outputLabel: '{model}, output of run {n}',
    },
    modelNotes: {
      heading: 'Model note',
      intro: 'Tips specific to a model. The principle above stays the same for every model.',
    },
    cautions: {
      heading: 'Before you use it',
      general:
        'AI can produce fluent but wrong answers. Do not use the output without checking it, and do not put personal data or confidential information in the prompt.',
    },
    sources: {
      heading: 'Sources and further reading',
      intro: 'Papers, standards and reference material on the techniques used in this prompt. The text on this page is our own.',
      languageNames: { tr: 'Turkish', en: 'English' },
    },
    related: {
      heading: 'Similar prompts',
    },
    backToLibrary: 'Back to the library',
  },
};

export default library;
