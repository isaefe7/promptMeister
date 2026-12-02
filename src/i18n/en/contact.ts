import type { ContactTopic } from '../../components/contact/topics';

interface TopicText {
  label: string;
  description: string;
}

const topics: Record<ContactTopic, TopicText> = {
  genel: {
    label: 'General question',
    description:
      'Anything on your mind about the project, this site or something you are stuck on while working with AI.',
  },
  'prompt-onerisi': {
    label: 'Prompt suggestion',
    description:
      'A new prompt for the Prompt Library, or a correction to an existing one. Telling us what the prompt is for and which technique it relies on makes it easier to review.',
  },
  'is-birligi': {
    label: 'Collaboration',
    description: 'Ideas for joint projects in education, content creation or community work.',
  },
  'hata-bildirimi': {
    label: 'Bug report',
    description:
      'A broken link, incorrect information or an accessibility problem. Including the page address and the browser you use helps us find the problem.',
  },
  'basin-ve-medya': {
    label: 'Press and media',
    description: 'Requests for information, comment and interviews about the project.',
  },
};

const contact = {
  meta: {
    title: 'Contact',
    description:
      'Reach us by email or through the contact form with your questions, prompt suggestions and ideas for collaboration.',
  },
  title: 'Contact',
  lead: 'We welcome your questions about artificial intelligence (AI), your prompt suggestions and your ideas for collaboration. A prompt is the written instruction that tells an AI tool what you want; if you have one you would like to share, you can add it to your message.',
  topics: {
    heading: 'What can you write to us about?',
    intro: 'You will find the same topics in the Topic field of the form.',
    items: topics,
  },
  form: {
    heading: 'Prepare your message',
    intro:
      'Choose a topic and write your message. The form opens a draft in your email program with the subject and text filled in; you can check and change the draft before you send it.',
    noScript:
      'The form works when JavaScript is running in your browser. If JavaScript is turned off, write to us directly at the email address at the top of this page.',
    topicLabel: 'Topic',
    nameLabel: 'Your name',
    optional: '(optional)',
    nameHint: 'If you enter it, it is added to the end of the message.',
    messageLabel: 'Your message',
    messageHint: (min: string, max: string) =>
      `At least ${min} and at most ${max} characters. Do not include passwords, API keys (secret codes used to access a service) or anyone else's personal data.`,
    counter: (count: string, max: string) => `${count} / ${max}`,
    counterOver: (count: string, max: string, over: string) => `${count} / ${max}, ${over} characters over`,
    counterNearLive: (remaining: string) => `${remaining} characters left.`,
    counterOverLive: (over: string) => `You are ${over} characters over the limit.`,
    submit: 'Prepare email',
    errorPrefix: 'Error:',
    errors: {
      summaryTitle: 'Please fix the following before you continue:',
      topicMissing: 'Choose a topic.',
      messageMissing: 'Write your message.',
      messageTooShort: (min: string) => `Your message must be at least ${min} characters long.`,
      messageTooLong: (max: string, over: string) =>
        `Your message can be at most ${max} characters long. Shorten it by ${over} characters.`,
    },
    mail: {
      subject: (topic: string) => `Prompt Meister – ${topic}`,
      toLabel: 'To',
      subjectLabel: 'Subject',
    },
    result: {
      opened: 'Your email program should now be open. Check the draft and send it.',
      fallbackTitle: 'If your email program did not open',
      addressOption: 'Write from your own email account to this address:',
      copyOption: 'Copy the text you prepared and paste it into a new email.',
      copyLabel: 'Copy text',
      copiedLabel: 'Text copied',
    },
    note: {
      before:
        'This form does not send data anywhere and does not save anything. What you write is only passed to the draft that opens in your own email program. For details, see the ',
      link: 'Privacy Policy',
      after: '.',
    },
  },
};

export default contact;
