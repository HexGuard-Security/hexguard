// Source of truth: https://hwdojo.com/arsenal. Update these entries when that page changes.
// Keep each entry short: full specs live on hwdojo.com.

export type ToolStatus = 'In development' | 'On the drawing board' | 'Coming soon';

export interface Tool {
  name: string;
  tagline: string;
  facts: string[]; // at most 3
  status: ToolStatus;
  progress?: string;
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
    href: 'https://hwdojo.com/arsenal/shuriken-mk1',
    featured: true,
  },
  {
    name: 'Fault-injection glitcher',
    tagline: 'A standalone voltage glitcher you drive from your browser over its own Wi-Fi.',
    facts: ['No screen: rows of LEDs show its state', 'Pairs with the glitch target board'],
    status: 'On the drawing board',
    href: 'https://hwdojo.com/arsenal',
  },
  {
    name: 'Dojo Probe',
    tagline: 'One USB probe for the wired Paths.',
    facts: ['UART console at 1.8, 3.3 or 5 V', 'SWD, SPI and I²C', 'Pins labelled like the tools on the Bench'],
    status: 'On the drawing board',
    href: 'https://hwdojo.com/arsenal',
  },
  {
    name: 'Practice targets',
    tagline: 'The boards from the Bench, built for real.',
    facts: ['11 boards, from a door lock to a CAN sensor node', 'Run the same firmware as their Labs'],
    status: 'Coming soon',
    href: 'https://hwdojo.com/arsenal',
  },
];
