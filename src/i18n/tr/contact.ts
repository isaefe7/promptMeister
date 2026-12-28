import type { ContactTopic } from '../../components/contact/topics';

interface TopicText {
  label: string;
  description: string;
  placeholder: string;
}

const topics: Record<ContactTopic, TopicText> = {
  genel: {
    label: 'Genel soru',
    description: 'Proje, site veya yapay zekâ hakkında soru sorabilirsiniz.',
    placeholder: 'Sorunuzu buraya yazın…',
  },
  'prompt-onerisi': {
    label: 'Prompt önerisi',
    description: 'Yeni bir prompt önerebilir veya bir düzeltme paylaşabilirsiniz.',
    placeholder: 'Promptunuzu ve kullanım amacını paylaşın…',
  },
  'is-birligi': {
    label: 'İş birliği',
    description: 'Eğitim, içerik veya topluluk projelerinden bahsedebilirsiniz.',
    placeholder: 'Projenizi ve nasıl birlikte çalışabileceğimizi anlatın…',
  },
  'hata-bildirimi': {
    label: 'Hata bildirimi',
    description: 'Sayfanın adresini, tarayıcınızı ve beklediğiniz sonucu ekleyin.',
    placeholder: 'Hangi sayfada ne oldu?',
  },
  'basin-ve-medya': {
    label: 'Basın ve medya',
    description: 'Yayın adını ve varsa son yanıt tarihini ekleyin.',
    placeholder: 'Bilgi ya da röportaj talebinizi yazın…',
  },
};

const contact = {
  meta: {
    title: 'İletişim',
    description:
      'Sorularınız, prompt önerileriniz ve iş birliği fikirleriniz için bize e-postayla ya da iletişim formuyla ulaşın.',
  },
  title: 'İletişim',
  lead: 'Bir konu seçin ve mesajınızı yazın. Taslağı e-posta uygulamanızda kontrol edip gönderebilirsiniz.',
  topics: {
    heading: 'Konu seçin',
    items: topics,
  },
  form: {
    heading: 'Mesajınızı hazırlayın',
    noScript:
      'Form, tarayıcınızda JavaScript çalışırken kullanılabilir. JavaScript kapalıysa bize sayfadaki e-posta adresinden doğrudan yazın.',
    addName: 'Adınızı ekleyin (isteğe bağlı)',
    nameLabel: 'Adınız',
    optional: '(isteğe bağlı)',
    nameHint: 'Yazarsanız mesajın sonuna eklenir.',
    messageLabel: 'Mesajınız',
    messageHint: (min: string, max: string) =>
      `${min}–${max} karakter. Parola, API anahtarı veya başkasına ait kişisel veri eklemeyin.`,
    counter: (count: string, max: string) => `${count} / ${max}`,
    counterOver: (count: string, max: string, over: string) => `${count} / ${max}, ${over} karakter fazla`,
    counterNearLive: (remaining: string) => `${remaining} karakter hakkınız kaldı.`,
    counterOverLive: (over: string) => `Karakter sınırını ${over} karakter aştınız.`,
    submit: 'E-postayı hazırla',
    errorPrefix: 'Hata:',
    errors: {
      summaryTitle: 'Devam etmeden önce şunları düzeltin:',
      messageMissing: 'Mesajınızı yazın.',
      messageTooShort: (min: string) => `Mesajınız en az ${min} karakter olmalı.`,
      messageTooLong: (max: string, over: string) =>
        `Mesajınız en çok ${max} karakter olabilir. Metni ${over} karakter kısaltın.`,
    },
    mail: {
      subject: (topic: string) => `Prompt Meister – ${topic}`,
      toLabel: 'Kime',
      subjectLabel: 'Konu',
    },
    result: {
      opened: 'E-posta programınız açılmış olmalı. Taslağı kontrol edip gönderin.',
      fallbackTitle: 'E-posta programınız açılmadıysa',
      addressOption: 'Kendi e-posta hesabınızdan şu adrese yazın:',
      copyOption: 'Hazırladığınız metni kopyalayın ve yeni bir e-postaya yapıştırın.',
      copyLabel: 'Metni kopyala',
      copiedLabel: 'Metin kopyalandı',
    },
    note: {
      before:
        'Bu form hiçbir yere veri göndermez ve hiçbir şey kaydetmez. Yazdıklarınız yalnızca kendi e-posta programınızda açılan taslağa aktarılır. Ayrıntılar için ',
      link: 'Gizlilik Politikası',
      after: ' sayfasına bakın.',
    },
  },
};

export default contact;
