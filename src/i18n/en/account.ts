import type tr from '../tr/account';

/** Text of the My account page (src/views/AccountView.astro, src/scripts/account.ts). */
const account: typeof tr = {
  meta: {
    title: 'My account',
    description: 'Your Prompt Meister account details, changing your password and deleting your account.',
  },
  title: 'My account',
  lead: 'See your account details, change your password or delete your account.',
  checking: 'Checking your session…',
  signedOut: {
    text: 'Log in to see this page.',
    login: 'Log in',
  },
  profile: {
    heading: 'Profile',
    nickname: 'Nickname',
    email: 'Email',
    providers: 'Sign-in method',
    created: 'Account created',
    notSet: 'Not set',
    nicknameNote: 'Your nickname cannot be changed for now.',
    providerNames: {
      email: 'Email and password',
      google: 'Google',
      github: 'GitHub',
    },
  },
  password: {
    heading: 'Change password',
    intro: 'For your security, enter your current password first.',
    current: 'Current password',
    submit: 'Change password',
    submitting: 'Changing…',
    success: 'Your password has been changed.',
    oauthOnly:
      'You sign in to this account with Google or GitHub, so it has no separate password. Manage your password in your Google or GitHub account.',
  },
  delete: {
    heading: 'Delete account',
    intro:
      'Your account and its session data are deleted permanently. This cannot be undone; you can sign up again later with the same email address.',
    password: 'Your password',
    confirm: 'Type your email address to confirm',
    confirmHint: 'Type your account’s email address exactly.',
    submit: 'Delete my account permanently',
    submitting: 'Deleting…',
    success: 'Your account has been deleted. Taking you to the home page.',
  },
  choose: {
    metaTitle: 'Choose your nickname',
    metaDescription: 'Choose a nickname for your Prompt Meister account.',
    title: 'Choose your nickname',
    lead: 'Before you continue, choose the nickname shown on your profile. It cannot be changed later.',
    submit: 'Save',
    submitting: 'Saving…',
    success: 'Your nickname has been saved. Taking you back.',
    signedOut: 'Log in first to choose a nickname.',
  },
  errors: {
    currentMissing: 'Enter your current password.',
    currentWrong: 'Your current password is incorrect.',
    confirmMissing: 'Type your email address to confirm.',
    confirmMismatch: 'The address you typed does not match your account’s email address.',
  },
};

export default account;
