import env from './env';

export const siteConfig = {
  title: 'Emailoduct',
  description:
    'Email-to-webhook extraction. Define skills as prompts, point endpoints at them, forward email, receive structured JSON.',
  url: env.NEXT_PUBLIC_SITE_URL ?? 'https://emailoduct.example.com',
};
