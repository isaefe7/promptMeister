import type { ContactTopic } from '../../components/contact/topics';

interface TopicText {
  label: string;
  description: string;
  placeholder: string;
}

const topics: Record<ContactTopic, TopicText> = {
  genel: {
    label: 'General question',
    description: 'Ask about the project, the website or AI.',
    placeholder: 'Write your question here…',
  },
  'prompt-onerisi': {
    label: 'Prompt suggestion',
    description: 'Suggest a new prompt or a change to an existing one.',
    placeholder: 'Share your prompt and its purpose…',
  },
  'is-birligi': {
    label: 'Collaboration',
    description: 'Tell us about an education, content or community project.',
    placeholder: 'Describe your project and how we could work together…',
  },
  'hata-bildirimi': {
    label: 'Bug report',
    description: 'Include the page URL, your browser and what you expected.',
    placeholder: 'What happened and on which page?',
  },
  'basin-ve-medya': {
    label: 'Press and media',
    description: 'Include your publication and any deadline.',
    placeholder: 'Describe your request for information or an interview…',
  },
};

const contact = {
  meta: {
    title: 'Contact',
    description:
      'Reach us by email or through the contact form with your questions, prompt suggestions and ideas for collaboration.',
  },
  title: 'Contact',
  lead: 'Choose a topic and write your message. Review and send the draft in your email app.',
  topics: {
    heading: 'Choose a topic',
    items: topics,
  },
  form: {
    heading: 'Prepare your message',
    noScript:
      'The form works when JavaScript is running in your browser. If JavaScript is turned off, write to us directly at the email address on this page.',
    addName: 'Add your name (optional)',
    nameLabel: 'Your name',
    optional: '(optional)',
    nameHint: 'If you enter it, it is added to the end of the message.',
    messageLabel: 'Your message',
    messageHint: (min: string, max: string) =>
      `${min}–${max} characters. Keep passwords, API keys and other people’s personal data out of your message.`,
    counter: (count: string, max: string) => `${count} / ${max}`,
    counterOver: (count: string, max: string, over: string) => `${count} / ${max}, ${over} characters over`,
    counterNearLive: (remaining: string) => `${remaining} characters left.`,
    counterOverLive: (over: string) => `You are ${over} characters over the limit.`,
    submit: 'Prepare email',
    errorPrefix: 'Error:',
    errors: {
      summaryTitle: 'Please fix the following before you continue:',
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
