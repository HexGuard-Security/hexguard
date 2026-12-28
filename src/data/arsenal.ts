// Source of truth: https://hwdojo.com/arsenal. Update these entries when that page changes.
// Keep each entry short: full specs live on hwdojo.com.
// The #tools and #targets links depend on the sections with those ids on that page. If an id goes, the link opens the top of the page.

export type ToolStatus = 'In development' | 'On the drawing board' | 'In planning';

export interface Tool {
  name: string;
  tagline: string;
  facts: string[]; // at most 3
  status: ToolStatus;
  progress?: string;
  testing?: string; // shown on the home page; keep in step with SHURIKEN.status in research.ts
  href: string;
  featured?: boolean;
}

export const TOOLS: Tool[] = [
  {
    name: 'SHURIKEN Mk.I',
    tagline: 'A credit-card-sized multi-tool for radio and hardware exploration.',
    facts: ['ESP32-S3, 8 MB flash', 'Sub-GHz · LoRa · NFC · 2.4 GHz · IR', '54 × 85.6 mm, 4-layer board'],
    status: 'In development',
    progress: '3 of 11 steps',
    testing: 'It has not been tested on real hardware yet.',
    href: 'https://hwdojo.com/arsenal/shuriken-mk1',
    featured: true,
  },
  {
    name: 'Fault-injection glitcher',
    tagline: 'A standalone voltage glitcher you drive from your browser over its own Wi-Fi.',
    facts: ['No screen: rows of LEDs show its state', 'Pairs with the glitch target board'],
    status: 'On the drawing board',
    href: 'https://hwdojo.com/arsenal#tools',
  },
  {
    name: 'Dojo Probe',
    tagline: 'One USB probe for the wired Paths.',
    facts: ['UART console at 1.8, 3.3 or 5 V', 'SWD, SPI and I²C', 'Pins labelled like the tools on the Bench'],
    status: 'On the drawing board',
    href: 'https://hwdojo.com/arsenal#tools',
  },
  {
    name: 'Practice targets',
    tagline: 'Physical versions of all eleven boards are still in planning.',
    facts: ['Nine virtual boards are available in HWDOJO Labs today.', 'Two boards have no Labs yet.'],
    status: 'In planning',
    href: 'https://hwdojo.com/arsenal#targets',
  },
];
