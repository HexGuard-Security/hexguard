export const COMPANY = {
  legalName: 'HexGuard Security (OPC) Private Limited',
  cin: 'U62011KA2025OPC196911',
  address: ['No 11, Mourya Layout, Vartur', 'Bengaluru 560087, Karnataka, India'],
} as const;

export const EMAILS = {
  press: 'marketing@hexguard.net',
  security: 'security@hexguard.net',
  privacy: 'privacy@hexguard.net',
} as const;

/** Write an address as "name [at] domain", so no page carries one that scrapers can parse. */
export const spell = (address: string) => address.replace('@', ' [at] ');

export const HWDOJO_URL = 'https://hwdojo.com';

export type Social = { name: 'X' | 'LinkedIn' | 'GitHub' | 'Facebook' | 'Instagram' | 'YouTube'; href: string };

export const SOCIALS: Social[] = [
  { name: 'X', href: 'https://x.com/hexguardsec' },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/company/hexguardsec' },
  { name: 'GitHub', href: 'https://github.com/HexGuard-Security' },
  { name: 'Facebook', href: 'https://www.facebook.com/hexguardsec' },
  { name: 'Instagram', href: 'https://www.instagram.com/hexguardsec' },
  { name: 'YouTube', href: 'https://www.youtube.com/@hexguardsec' },
];
