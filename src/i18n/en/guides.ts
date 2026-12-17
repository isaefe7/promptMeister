import type tr from '../tr/guides';
export default {
  "insert": "Use sample reply",
  "nav": {
    "upm": ".upm guide",
    "start": "Getting started",
    "workflows": "Workflows"
  },
  "navTitle": "Lab guides",
  "upm": {
    "title": "What is .upm?",
    "desc": "Universal Prompt Module (.upm) stores the goal, rules and steps of a prompt in one text file. Open it in a text editor, adapt it and share it."
  },
  "workflows": {
    "title": "Workflow library",
    "desc": "Choose a goal, review its steps and open the workflow directly in the Prompt Lab. Each step uses the previous reply."
  },
  "start": {
    "title": "Your first workflow",
    "desc": "Build a study plan in three steps. No account needed. Try the sample reply to see what carries over from one step to the next."
  },
  "open": "Open in the Lab",
  "download": "Download .upm",
  "view": "Review steps",
  "steps": "steps",
  "budget": "Input budget per step",
  "category": "Topic",
  "all": "All",
  "categories": [
    "Learning",
    "Research and writing",
    "Projects"
  ],
  "search": "Find a workflow",
  "placeholder": "Study, report, project…",
  "empty": "No matching workflows. Change the topic or try a different search.",
  "clear": "Clear filters",
  "why": "How it works",
  "results": "workflows",
  "note": "Adapt the tasks to your topic. Opening a workflow does not run it. Paste replies manually or select a compatible Ollama model on your device.",
  "sample": "Study plan",
  "task": "Prepare a three-day study plan for probability.",
  "rule": "Allow no more than 45 minutes per day.",
  "output": "Return a table with columns for day, topic and exercise.",
  "example": "Inside the file",
  "intro": "Write a .upm file",
  "copy": "Copy example",
  "copied": "Copied",
  "copyFail": "Select the text and copy it manually.",
  "parts": [
    [
      "---",
      "The header between these delimiters identifies the file. Quote the upm version. Choose a short lower-case id and a display name."
    ],
    [
      "## @goal",
      "Describe the result you want. This heading is required in a single-task module."
    ],
    [
      "## @constraints",
      "Put each rule on its own line. MUST indicates a requirement, MUST NOT a prohibition and SHOULD a preference."
    ],
    [
      "## @output",
      "Specify the format. Naming the columns makes results easier to compare."
    ],
    [
      "## @role · ## @context",
      "These optional fields specify a role and background. Use a placeholder such as {{topic}} for text that changes. Declare it under variables in the header and fill it in before running automation."
    ]
  ],
  "more": "Multiple steps",
  "multi": "The steps list in the header defines step IDs. Use needs to refer to the preceding step. Each step starts with # @step and its ID, followed by its own ## @goal. Prompt Meister stores input budgets in x-pm-budgets.",
  "limits": "Workflow import supports up to 20 sequential steps and 4,000 characters per task. Branches, conditions and explicit step references are unsupported. The Lab adds the previous reply automatically.",
  "formats": "Which file should I save?",
  "formatA": "Download .upm to share a workflow. The template contains tasks and budgets. Remove private details from task instructions before sharing.",
  "formatB": "Download project JSON to resume work. It includes your current step, replies, summary and manual snapshots.",
  "trouble": "If a file will not open",
  "help": "Check UTF-8 encoding and the .upm extension. Make sure the file does not end in .upm.txt. Compare the header delimiters and @goal heading with the example.",
  "tutorial": [
    [
      "Open the workflow",
      "The button below loads three tasks into the Lab. Change the subject and duration in the first task or keep the example."
    ],
    [
      "Add your first reply",
      "Select “Prepare prompt” to see the input. Expand “Sample reply” and select “Use sample reply”. For your own work, use the response from your chosen model."
    ],
    [
      "Check the second step",
      "Select “Save and continue”. Find your previous reply and the exercise task in the new prompt. If you exceed the input budget, shorten the previous reply or increase the limit."
    ],
    [
      "Save your progress",
      "Select “Download project JSON”. Later, use “Open .upm or other file” in Context manager to load that JSON file. For work in the same browser, name your project and enable autosave."
    ]
  ],
  "demo": "Sample reply",
  "demoText": "Day 1 · Constructing sample spaces, 45 minutes\nDay 2 · Conditional probability, 45 minutes\nDay 3 · Independent events and revision, 45 minutes",
  "launch": "Start study workflow",
  "back": "All workflows",
  "sampleLabel": "Example file",
  "items": [
    {
      "title": "Three-day study plan",
      "desc": "Schedule a topic over three days with exercises and an answer key.",
      "steps": [
        "Create a three-day probability study plan with one learning goal per day and a maximum of 45 minutes daily.",
        "Keep the plan. Add a worked example and a practice question to each day.",
        "Check the questions. Return the plan, exercises and an answer key with explanations."
      ],
      "category": 0,
      "budget": 1800
    },
    {
      "title": "Mock exam",
      "desc": "Revise a topic with questions of increasing difficulty.",
      "steps": [
        "Identify five skills to test on functions at secondary school level and sketch a question for each.",
        "Write five exam questions in increasing order of difficulty. Withhold solutions.",
        "Solve each question. Separate questions, marking criteria and common mistakes."
      ],
      "category": 0,
      "budget": 2400
    },
    {
      "title": "Compare sources",
      "desc": "Separate agreements and contradictions using evidence from two sources.",
      "steps": [
        "Match claims from two excerpts to a source label and brief evidence. If missing, stop and request both. Source A {{source_a}}\nSource B {{source_b}}",
        "Group claims as shared, contradictory or unique to one source. Preserve evidence and attribution.",
        "Using only that evidence, prepare a comparison table and list the remaining questions."
      ],
      "category": 1,
      "budget": 4000
    },
    {
      "title": "Meeting report",
      "desc": "Turn notes into decisions, owners and due dates.",
      "steps": [
        "Extract decisions and actions. Leave missing owners and dates blank. Notes: Design due Friday. Deniz will review the draft.",
        "Retain decisions. Build a table of tasks, owners, dates and missing information.",
        "Prepare a concise team report including the table. Ask about missing details at the end."
      ],
      "category": 1,
      "budget": 2000
    },
    {
      "title": "Plan a first release",
      "desc": "Break a product idea into small tasks with acceptance tests.",
      "steps": [
        "Choose one user need for the first release of a free study tracker. List exclusions.",
        "Preserve the need and scope. Write up to five tasks in dependency order with acceptance criteria.",
        "Review the plan, add one test per task and highlight what to do first."
      ],
      "category": 2,
      "budget": 2400
    },
    {
      "title": "Resume unfinished work",
      "desc": "Prepare a short handover for a new conversation.",
      "steps": [
        "Separate the goal, completed work and pending tasks without assumptions. Notes: I am building a portfolio site. Navigation is ready. The mobile layout is unchecked.",
        "Retain the summary. Identify the next task and a way to verify completion.",
        "Create a handover prompt of at most 100 words for a new chat. Keep the goal, status and verification criterion."
      ],
      "category": 2,
      "budget": 1200
    }
  ]
} satisfies typeof tr;
