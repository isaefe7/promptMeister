/** Kayıt, giriş ve parola sayfalarının metinleri. Parola kuralları src/lib/auth-validation.ts içinde. */
const auth = {
  meta: {
    login: {
      title: 'Giriş Yap',
      description: 'Prompt Meister hesabınıza e-posta adresiniz ve parolanızla giriş yapın.',
    },
    signup: {
      title: 'Kayıt Ol',
      description: 'Ücretsiz bir Prompt Meister hesabı oluşturun.',
    },
    forgotPassword: {
      title: 'Parolamı unuttum',
      description: 'Parolanızı sıfırlama bağlantısını e-postayla alın.',
    },
    resetPassword: {
      title: 'Yeni parola belirle',
      description: 'Prompt Meister hesabınız için yeni bir parola belirleyin.',
    },
  },
  login: {
    title: 'Giriş Yap',
    lead: 'Hesabınıza e-posta adresiniz ve parolanızla giriş yapın.',
    submit: 'Giriş Yap',
    submitting: 'Giriş yapılıyor…',
    rememberMe: 'Beni hatırla',
    forgotLink: 'Parolamı unuttum',
    noAccount: 'Hesabınız yok mu?',
    signupLink: 'Kayıt olun',
    success: 'Giriş yaptınız. Ana sayfaya yönlendiriliyorsunuz.',
    registeredNotice: 'Kaydınız tamamlandı. E-posta adresiniz ve parolanızla giriş yapabilirsiniz.',
    alreadySignedIn: (email: string) => `${email} hesabıyla zaten giriş yaptınız.`,
    goHome: 'Ana sayfaya git',
    checking: 'Oturumunuz kontrol ediliyor…',
  },
  signup: {
    title: 'Kayıt Ol',
    lead: 'Ücretsiz bir hesap oluşturun. Kaydı tamamlamak için e-posta adresinize 6 haneli doğrulama kodu gönderilir.',
    submit: 'Doğrulama kodu gönder',
    submitting: 'Kod gönderiliyor…',
    hasAccount: 'Zaten hesabınız var mı?',
    loginLink: 'Giriş yapın',
    successTitle: 'E-posta adresinizi doğrulayın',
    successConfirm: (email: string) =>
      `${email} adresine 6 haneli bir doğrulama kodu gönderdik. Kaydınızı tamamlamak için kodu aşağıya girin. E-posta birkaç dakika içinde gelmezse istenmeyen (spam) klasörüne bakın.`,
    successSignedIn: 'Kaydınız tamamlandı. Giriş sayfasına yönlendiriliyorsunuz.',
    otp: {
      label: '6 haneli doğrulama kodu',
      hint: 'E-postanıza gelen 6 rakamlı kodu yazın.',
      placeholder: '000000',
      verify: 'Kodu doğrula ve kaydı tamamla',
      verifying: 'Doğrulanıyor…',
      verifiedRedirect: 'E-posta adresiniz doğrulandı ve kaydınız tamamlandı. Giriş sayfasına yönlendiriliyorsunuz…',
      resend: 'Kodu yeniden gönder',
      resendCooldown: (seconds: string) => `Kodu yeniden gönder (${seconds} sn)`,
      resending: 'Gönderiliyor…',
      resent: 'Yeni 6 haneli doğrulama kodu e-posta adresinize gönderildi.',
      changeEmail: 'Bilgileri düzenle',
    },
    privacy: {
      before: 'Kayıt olarak verilerinizin ',
      link: 'Gizlilik Politikası',
      after: ' sayfasında anlatıldığı gibi işleneceğini kabul etmiş olursunuz.',
    },
  },
  forgotPassword: {
    title: 'Parolamı unuttum',
    lead: 'Hesabınızın e-posta adresini yazın; parolanızı sıfırlamanız için bir bağlantı gönderelim.',
    submit: 'Bağlantı gönder',
    submitting: 'Gönderiliyor…',
    success: (email: string) =>
      `${email} adresi kayıtlıysa sıfırlama bağlantısı için gelen kutunuzu ve spam klasörünü kontrol edin. E-posta birkaç dakika içinde gelmezse tekrar deneyin.`,
    backToLogin: 'Giriş sayfasına dön',
  },
  resetPassword: {
    title: 'Yeni parola belirle',
    lead: 'Hesabınız için yeni bir parola yazın.',
    submit: 'Parolayı kaydet',
    submitting: 'Kaydediliyor…',
    success: 'Parolanız değiştirildi ve giriş yaptınız. Ana sayfaya yönlendiriliyorsunuz.',
    checking: 'Bağlantınız kontrol ediliyor…',
    invalidLink:
      'Bu sayfayı parola sıfırlama e-postasındaki bağlantıyla açmanız gerekiyor. Bağlantının süresi dolmuş olabilir; yeni bir bağlantı isteyin.',
    requestNewLink: 'Yeni bağlantı iste',
  },
  /** Google ve GitHub ile giriş (Supabase OAuth). */
  oauth: {
    divider: 'veya şununla devam et',
    google: 'Google ile Devam Et',
    github: 'GitHub ile Devam Et',
    redirecting: 'Yönlendiriliyor…',
    startFailed: (provider: string) =>
      `${provider} ile giriş başlatılamadı. Yeniden deneyin ya da e-posta adresinizle devam edin.`,
    returnFailed:
      'Google ya da GitHub ile giriş tamamlanamadı. Yeniden deneyin ya da e-posta adresinizle giriş yapın.',
    dismiss: 'Kapat',
  },
  fields: {
    nickname: 'Kullanıcı adı (nickname)',
    nicknameHint: (min: string, max: string) =>
      `Profilinizde görünür. ${min}-${max} karakter; Latin ve Türkçe harfler, rakam, nokta (.), alt çizgi (_) ve kısa çizgi (-) kullanabilirsiniz, boşluk olmaz. Çok benzeri başka bir hesapta olan ad alınamaz.`,
    email: 'E-posta',
    emailHint: 'Örnek: ad@ornek.com',
    password: 'Parola',
    newPassword: 'Yeni parola',
    passwordHint: (min: string) =>
      `En az ${min} karakter; en az bir harf ve bir rakam içermeli, kullanıcı adınızı içermemeli.`,
    passwordConfirm: 'Parola (tekrar)',
    newPasswordConfirm: 'Yeni parola (tekrar)',
    passwordConfirmHint: 'Parolanızı bir kez daha yazın.',
    showPassword: 'Parolayı göster',
  },
  errors: {
    summaryTitle: 'Devam etmeden önce şunları düzeltin:',
    errorPrefix: 'Hata:',
    nicknameMissing: 'Bir kullanıcı adı yazın.',
    nicknameTooShort: (min: string) => `Kullanıcı adınız en az ${min} harf ya da rakam içermeli.`,
    nicknameTooLong: (max: string) => `Kullanıcı adınız en fazla ${max} karakter olabilir.`,
    nicknameTaken:
      'Bu kullanıcı adı ya da çok benzeri (büyük/küçük harf, Türkçe harfler, nokta, alt çizgi ve kısa çizgi farkı gözetilmez) başka bir hesapta kullanılıyor. Başka bir ad seçin.',
    nicknameInvalid:
      'Kullanıcı adında yalnızca Latin ve Türkçe harfler, rakam, nokta (.), alt çizgi (_) ve kısa çizgi (-) kullanın; boşluk olmasın.',
    emailMissing: 'E-posta adresinizi yazın.',
    emailInvalid: 'E-posta adresini ad@ornek.com biçiminde yazın.',
    passwordMissing: 'Parolanızı yazın.',
    passwordTooShort: (min: string) => `Parola en az ${min} karakter olmalı.`,
    /** The limit is 72 bytes (bcrypt), so letters such as ş or ğ count twice. */
    passwordTooLong: (max: string) =>
      `Parola çok uzun (en fazla ${max} bayt). Daha az karakter kullanın; ş, ğ, ı gibi harfler iki karakter sayılır.`,
    passwordWeak: 'Parola en az bir harf ve bir rakam içermeli.',
    passwordContainsNickname: 'Parola kullanıcı adınızı içermemeli. Başka bir parola seçin.',
    passwordConfirmMissing: 'Parolanızı tekrar yazın.',
    passwordMismatch: 'İki parola aynı değil. Aynı parolayı iki kez yazın.',
    otpMissing: 'E-postanıza gelen 6 haneli doğrulama kodunu yazın.',
    otpInvalid: 'Doğrulama kodu 6 rakamdan oluşmalı.',
  },
  /** Supabase'in döndürdüğü hataların kullanıcıya gösterilen karşılıkları (src/lib/auth-errors.ts). */
  server: {
    invalidCredentials: 'E-posta adresi ya da parola hatalı.',
    emailNotConfirmed:
      'E-posta adresiniz henüz doğrulanmadı. E-postanıza yeni bir 6 haneli doğrulama kodu gönderdik; aşağıya girerek hesabınızı etkinleştirin.',
    otpInvalid: 'Doğrulama kodu hatalı ya da süresi dolmuş. Kodu kontrol edin veya yeni kod gönderin.',
    userAlreadyExists: 'Bu e-posta adresiyle zaten bir hesap var. Giriş yapmayı ya da parolanızı sıfırlamayı deneyin.',
    weakPassword: 'Bu parola yeterince güçlü değil. Daha uzun ve tahmin edilmesi zor bir parola seçin.',
    samePassword: 'Yeni parola eskisinden farklı olmalı.',
    rateLimited: 'Çok fazla deneme yapıldı. Birkaç dakika bekleyip yeniden deneyin.',
    signupDisabled: 'Yeni kayıtlar şu anda kapalı.',
    sessionMissing: 'Oturumunuzun süresi doldu. Yeniden giriş yapın ya da yeni bir parola sıfırlama bağlantısı isteyin.',
    network: 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.',
    unknown: 'Beklenmeyen bir hata oluştu. Yeniden deneyin; sorun sürerse bize yazın.',
  },
  notConfigured:
    'Hesap sistemi henüz yapılandırılmadı, bu yüzden şu anda kayıt olunamıyor ve giriş yapılamıyor. Lütfen daha sonra yeniden deneyin.',
  noScript: 'Kayıt ve giriş için tarayıcınızda JavaScript açık olmalı.',
};

export default auth;
