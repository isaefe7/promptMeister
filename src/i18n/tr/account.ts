/** Hesabım sayfasının metinleri (src/views/AccountView.astro, src/scripts/account.ts). */
const account = {
  meta: {
    title: 'Hesabım',
    description: 'Prompt Meister hesabınızın bilgileri, parola değiştirme ve hesap silme.',
  },
  title: 'Hesabım',
  lead: 'Hesap bilgilerinizi görün, parolanızı değiştirin ya da hesabınızı silin.',
  checking: 'Oturumunuz kontrol ediliyor…',
  signedOut: {
    text: 'Bu sayfayı görmek için giriş yapın.',
    login: 'Giriş Yap',
  },
  profile: {
    heading: 'Profil',
    nickname: 'Kullanıcı adı',
    email: 'E-posta',
    providers: 'Giriş yöntemi',
    created: 'Hesabın oluşturulduğu tarih',
    notSet: 'Belirtilmemiş',
    nicknameNote: 'Kullanıcı adı şimdilik değiştirilemiyor.',
    providerNames: {
      email: 'E-posta ve parola',
      google: 'Google',
      github: 'GitHub',
    },
  },
  password: {
    heading: 'Parolayı değiştir',
    intro: 'Güvenliğiniz için önce mevcut parolanızı yazın.',
    current: 'Mevcut parola',
    submit: 'Parolayı değiştir',
    submitting: 'Değiştiriliyor…',
    success: 'Parolanız değiştirildi.',
    oauthOnly:
      'Bu hesaba Google ya da GitHub ile giriş yapıyorsunuz; hesabın ayrı bir parolası yok. Parolanızı Google ya da GitHub hesabınızdan yönetin.',
  },
  delete: {
    heading: 'Hesabı sil',
    intro:
      'Hesabınız ve ona bağlı oturum bilgileri kalıcı olarak silinir. Bu işlem geri alınamaz; aynı e-posta adresiyle daha sonra yeniden kayıt olabilirsiniz.',
    password: 'Parolanız',
    confirm: 'Onay için e-posta adresinizi yazın',
    confirmHint: 'Hesabınızın e-posta adresini aynen yazın.',
    submit: 'Hesabımı kalıcı olarak sil',
    submitting: 'Siliniyor…',
    success: 'Hesabınız silindi. Ana sayfaya yönlendiriliyorsunuz.',
  },
  /** Kullanıcı adı olmayan hesaplar (Google/GitHub ile girenler, eski hesaplar) için seçim sayfası. */
  choose: {
    metaTitle: 'Kullanıcı adınızı seçin',
    metaDescription: 'Prompt Meister hesabınız için bir kullanıcı adı seçin.',
    title: 'Kullanıcı adınızı seçin',
    lead: 'Devam etmeden önce profilinizde görünecek bir kullanıcı adı seçin. Kullanıcı adı daha sonra değiştirilemez.',
    submit: 'Kaydet',
    submitting: 'Kaydediliyor…',
    success: 'Kullanıcı adınız kaydedildi. Yönlendiriliyorsunuz.',
    signedOut: 'Kullanıcı adı seçmek için önce giriş yapın.',
  },
  errors: {
    currentMissing: 'Mevcut parolanızı yazın.',
    currentWrong: 'Mevcut parola hatalı.',
    confirmMissing: 'Onay için e-posta adresinizi yazın.',
    confirmMismatch: 'Yazdığınız adres hesabınızın e-posta adresiyle aynı değil.',
  },
};

export default account;
