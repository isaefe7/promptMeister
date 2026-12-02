import type { ContactTopic } from '../../components/contact/topics';

interface TopicText {
  label: string;
  description: string;
}

const topics: Record<ContactTopic, TopicText> = {
  genel: {
    label: 'Genel soru',
    description:
      'Proje, bu site ya da YZ ile çalışırken takıldığınız bir nokta hakkında aklınıza gelen her şey.',
  },
  'prompt-onerisi': {
    label: 'Prompt önerisi',
    description:
      'Prompt Kütüphanesi için yeni bir prompt ya da var olan bir prompt için düzeltme. Promptun amacını ve hangi tekniğe dayandığını yazarsanız değerlendirmesi kolaylaşır.',
  },
  'is-birligi': {
    label: 'İş birliği',
    description: 'Eğitim, içerik üretimi ya da topluluk çalışmaları için ortak proje fikirleri.',
  },
  'hata-bildirimi': {
    label: 'Hata bildirimi',
    description:
      'Bozuk bir bağlantı, yanlış bir bilgi ya da erişilebilirlik sorunu. Sayfanın adresini ve kullandığınız tarayıcıyı eklemeniz sorunu bulmamızı kolaylaştırır.',
  },
  'basin-ve-medya': {
    label: 'Basın ve medya',
    description: 'Proje hakkında bilgi, görüş ve röportaj talepleri.',
  },
};

const contact = {
  meta: {
    title: 'İletişim',
    description:
      'Sorularınız, prompt önerileriniz ve iş birliği fikirleriniz için bize e-postayla ya da iletişim formuyla ulaşın.',
  },
  title: 'İletişim',
  lead: 'Yapay zekâ (YZ) ile ilgili sorularınızı, prompt önerilerinizi ve iş birliği fikirlerinizi bekliyoruz. Prompt, bir YZ aracına ne istediğinizi anlatan yazılı talimattır; paylaşmak istediğiniz bir prompt varsa mesajınıza ekleyebilirsiniz.',
  topics: {
    heading: 'Hangi konularda yazabilirsiniz?',
    intro: 'Formdaki Konu alanında da aynı başlıkları bulursunuz.',
    items: topics,
  },
  form: {
    heading: 'Mesajınızı hazırlayın',
    intro:
      'Konuyu seçin ve mesajınızı yazın. Form, e-posta programınızda konu ve metni doldurulmuş bir taslak açar; taslağı göndermeden önce kontrol edip değiştirebilirsiniz.',
    noScript:
      'Form, tarayıcınızda JavaScript çalışırken kullanılabilir. JavaScript kapalıysa bize sayfanın başındaki e-posta adresinden doğrudan yazın.',
    topicLabel: 'Konu',
    nameLabel: 'Adınız',
    optional: '(isteğe bağlı)',
    nameHint: 'Yazarsanız mesajın sonuna eklenir.',
    messageLabel: 'Mesajınız',
    messageHint: (min: string, max: string) =>
      `En az ${min}, en çok ${max} karakter. Parola, API anahtarı (bir hizmete erişim için kullanılan gizli kod) ya da başkasına ait kişisel veri eklemeyin.`,
    counter: (count: string, max: string) => `${count} / ${max}`,
    counterOver: (count: string, max: string, over: string) => `${count} / ${max}, ${over} karakter fazla`,
    counterNearLive: (remaining: string) => `${remaining} karakter hakkınız kaldı.`,
    counterOverLive: (over: string) => `Karakter sınırını ${over} karakter aştınız.`,
    submit: 'E-postayı hazırla',
    errorPrefix: 'Hata:',
    errors: {
      summaryTitle: 'Devam etmeden önce şunları düzeltin:',
      topicMissing: 'Bir konu seçin.',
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
