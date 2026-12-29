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

/** The social preview for pages without their own. If og.png changes, update alt to match. */
export const DEFAULT_SOCIAL_IMAGE = {
  src: '/og.png',
  alt: 'HexGuard Security: Hardware, Firmware, Product Security. An orange hexagonal H mark beside the company name on a dark background.',
} as const;

/** A page's social preview. Only the default image gets the default description. */
export const socialPreview = (src: string = DEFAULT_SOCIAL_IMAGE.src, alt?: string) => ({
  src,
  alt: alt || (src === DEFAULT_SOCIAL_IMAGE.src ? DEFAULT_SOCIAL_IMAGE.alt : undefined),
});

export type Social = { name: 'X' | 'LinkedIn' | 'GitHub' | 'Facebook' | 'Instagram' | 'YouTube'; href: string };

export const SOCIALS: Social[] = [
  { name: 'X', href: 'https://x.com/hexguardsec' },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/company/hexguardsec' },
  { name: 'GitHub', href: 'https://github.com/HexGuard-Security' },
  { name: 'Facebook', href: 'https://www.facebook.com/hexguardsec' },
  { name: 'Instagram', href: 'https://www.instagram.com/hexguardsec' },
  { name: 'YouTube', href: 'https://www.youtube.com/@hexguardsec' },
];
