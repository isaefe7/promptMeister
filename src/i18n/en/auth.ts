import type tr from '../tr/auth';

/** Texts of the sign-up, log-in and password pages. Password rules live in src/lib/auth-validation.ts. */
const auth: typeof tr = {
  meta: {
    login: {
      title: 'Log in',
      description: 'Log in to your Prompt Meister account with your email address and password.',
    },
    signup: {
      title: 'Sign up',
      description: 'Create a free Prompt Meister account.',
    },
    forgotPassword: {
      title: 'Forgot password',
      description: 'Get a link by email to reset your password.',
    },
    resetPassword: {
      title: 'Set a new password',
      description: 'Choose a new password for your Prompt Meister account.',
    },
  },
  login: {
    title: 'Log in',
    lead: 'Log in to your account with your email address and password.',
    submit: 'Log in',
    submitting: 'Logging in…',
    rememberMe: 'Remember me',
    forgotLink: 'Forgot password',
    noAccount: 'No account yet?',
    signupLink: 'Sign up',
    success: 'You are logged in. Taking you to the home page.',
    registeredNotice: 'Your registration is complete. You can now log in with your email address and password.',
    alreadySignedIn: (email: string) => `You are already logged in as ${email}.`,
    goHome: 'Go to the home page',
    checking: 'Checking your session…',
  },
  signup: {
    title: 'Sign up',
    lead: 'Create a free account. We will send a 6-digit verification code to your email address to complete sign-up.',
    submit: 'Send verification code',
    submitting: 'Sending code…',
    hasAccount: 'Already have an account?',
    loginLink: 'Log in',
    successTitle: 'Verify your email address',
    successConfirm: (email: string) =>
      `We have sent a 6-digit verification code to ${email}. Enter the code below to complete your registration. If it has not arrived within a few minutes, check your spam folder.`,
    successSignedIn: 'Your registration is complete. Redirecting to the login page.',
    otp: {
      label: '6-digit verification code',
      hint: 'Enter the 6-digit code sent to your email.',
      placeholder: '000000',
      verify: 'Verify code and complete sign-up',
      verifying: 'Verifying…',
      verifiedRedirect: 'Your email address has been verified and registration is complete. Redirecting to log in…',
      resend: 'Resend code',
      resendCooldown: (seconds: string) => `Resend code (${seconds}s)`,
      resending: 'Sending…',
      resent: 'A new 6-digit verification code has been sent to your email address.',
      changeEmail: 'Edit details',
    },
    privacy: {
      before: 'By signing up, you agree that your data will be processed as described in our ',
      link: 'Privacy Policy',
      after: '.',
    },
  },
  forgotPassword: {
    title: 'Forgot password',
    lead: 'Enter the email address of your account and we will send you a link to reset your password.',
    submit: 'Send link',
    submitting: 'Sending…',
    success: (email: string) =>
      `If ${email} is registered, check your inbox and spam folder for a reset link. If it does not arrive within a few minutes, try again.`,
    backToLogin: 'Back to log in',
  },
  resetPassword: {
    title: 'Set a new password',
    lead: 'Enter a new password for your account.',
    submit: 'Save password',
    submitting: 'Saving…',
    success: 'Your password has been changed and you are logged in. Taking you to the home page.',
    checking: 'Checking your link…',
    invalidLink:
      'You need to open this page from the link in your password reset email. The link may have expired; request a new one.',
    requestNewLink: 'Request a new link',
  },
  /** Log in with Google or GitHub (Supabase OAuth). */
  oauth: {
    divider: 'or continue with',
    google: 'Continue with Google',
    github: 'Continue with GitHub',
    redirecting: 'Redirecting…',
    startFailed: (provider: string) =>
      `We could not start logging in with ${provider}. Try again or continue with your email address.`,
    returnFailed: 'Logging in with Google or GitHub did not complete. Try again or log in with your email address.',
    dismiss: 'Dismiss',
  },
  fields: {
    nickname: 'Nickname',
    nicknameHint: (min: string, max: string) =>
      `Shown on your profile. ${min}–${max} characters; you can use Latin and Turkish letters, numbers, full stops (.), underscores (_) and hyphens (-), but no spaces. A name very like one already in use cannot be taken.`,
    email: 'Email',
    emailHint: 'For example: name@example.com',
    password: 'Password',
    newPassword: 'New password',
    passwordHint: (min: string) =>
      `At least ${min} characters, including at least one letter and one number. It must not contain your nickname.`,
    passwordConfirm: 'Confirm password',
    newPasswordConfirm: 'Confirm new password',
    passwordConfirmHint: 'Type your password again.',
    showPassword: 'Show password',
  },
  errors: {
    summaryTitle: 'Please fix the following before you continue:',
    errorPrefix: 'Error:',
    nicknameMissing: 'Enter a nickname.',
    nicknameTooShort: (min: string) => `Your nickname must contain at least ${min} letters or numbers.`,
    nicknameTooLong: (max: string) => `Your nickname can be at most ${max} characters.`,
    nicknameTaken:
      'This nickname, or one very like it (ignoring case, Turkish letters, full stops, underscores and hyphens), is already used by another account. Choose a different one.',
    nicknameInvalid:
      'Use only Latin and Turkish letters, numbers, full stops (.), underscores (_) and hyphens (-) in your nickname, with no spaces.',
    emailMissing: 'Enter your email address.',
    emailInvalid: 'Enter your email address in the format name@example.com.',
    passwordMissing: 'Enter your password.',
    passwordTooShort: (min: string) => `Your password must be at least ${min} characters.`,
    /** The limit is 72 bytes (bcrypt), so letters such as é or ş count twice. */
    passwordTooLong: (max: string) =>
      `Your password is too long (at most ${max} bytes). Use fewer characters; letters such as é or ş count as two.`,
    passwordWeak: 'Your password must include at least one letter and one number.',
    passwordContainsNickname: 'Your password must not contain your nickname. Choose a different password.',
    passwordConfirmMissing: 'Type your password again.',
    passwordMismatch: 'The two passwords do not match. Type the same password twice.',
    otpMissing: 'Enter the 6-digit verification code sent to your email.',
    otpInvalid: 'The verification code must be 6 digits.',
  },
  /** What visitors see for errors returned by Supabase (src/lib/auth-errors.ts). */
  server: {
    invalidCredentials: 'The email address or password is incorrect.',
    emailNotConfirmed:
      'Your email address has not been confirmed yet. We have sent a new 6-digit verification code to your email; enter it below to activate your account.',
    otpInvalid: 'The verification code is incorrect or has expired. Check the code or request a new one.',
    userAlreadyExists: 'An account with this email address already exists. Try logging in or resetting your password.',
    weakPassword: 'This password is not strong enough. Choose a longer password that is harder to guess.',
    samePassword: 'Your new password must be different from your old one.',
    rateLimited: 'Too many attempts. Wait a few minutes and try again.',
    signupDisabled: 'New sign-ups are closed at the moment.',
    sessionMissing: 'Your session has expired. Log in again or request a new password reset link.',
    network: 'We could not reach the server. Check your internet connection and try again.',
    unknown: 'Something unexpected went wrong. Try again; if the problem continues, contact us.',
  },
  notConfigured:
    'Accounts have not been set up yet, so you cannot sign up or log in at the moment. Please try again later.',
  noScript: 'You need JavaScript turned on in your browser to sign up and log in.',
};

export default auth;
