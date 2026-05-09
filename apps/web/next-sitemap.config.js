/* eslint-disable no-undef */
/** @type {import('next-sitemap').IConfig} */
export default {
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ?? 'https://fullstack-starter.example.com',
  generateRobotsTxt: true,
};
