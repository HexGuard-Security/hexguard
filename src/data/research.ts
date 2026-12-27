// Detail for the Research page. SHURIKEN and the practice targets mirror hwdojo.com/arsenal
// (copy from the HWDOJO message catalogue, images from its public/images/arsenal); the open-source
// projects come from their GitHub READMEs. Update by hand when those change, but keep the captions
// that say which SHURIKEN pictures are 3D renders and which screen shows sample data.

const IMG = '/images/research';

export interface Render {
  src: string;
  srcset: string;
  width: number;
  height: number;
  alt: string;
  caption?: string;
}

function render(name: string, width: number, height: number, alt: string, caption?: string): Render {
  return { src: `${IMG}/${name}-960.webp`, srcset: `${IMG}/${name}-480.webp 480w, ${IMG}/${name}-960.webp 960w`, width, height, alt, caption };
}

export const SHURIKEN = {
  repo: 'https://github.com/seedon198/Shuriken-MKI',
  page: 'https://hwdojo.com/arsenal/shuriken-mk1',
  status: 'The first boards are at the fab and the firmware is being written. Nothing has been tested on real hardware yet, so there is no price or order date.',
  facts: [
    ['Processor', 'ESP32-S3, 8 MB flash'],
    ['Size', '54 × 85.6 mm, a bank card'],
    ['Board', '4-layer PCB'],
    ['Radios', 'Four, plus infrared'],
  ] as const,
  hero: render('shuriken-mk1', 960, 1099, 'A 3D render of the front of SHURIKEN Mk.I at an angle: a black card with an SMA antenna connector, a LoRa module, buttons, a joystick and an ESP32-S3 module.', '3D render'),
  renderNote: 'A render is made from the design file and is not a photograph of a working board.',
  gallery: [
    render('shuriken-mk1-front', 960, 1703, 'A 3D render of the front of the board, seen straight on.', 'Front · 3D render'),
    render('shuriken-mk1-back', 960, 1693, 'A 3D render of the back of the board, with the microSD slot, the nRF24 radio module, the buzzer and the vibration motor.', 'Back · 3D render'),
    render('shuriken-mk1-layout', 960, 1666, 'The PCB layout, showing the copper on every layer and the NFC coil etched along the bottom edge.', 'PCB layout'),
  ],
  features: [
    ['Sub-GHz', 'TI CC1101, switched filter paths, SMA connector', '315, 433, 868 and 915 MHz'],
    ['LoRa', 'Seeed Wio-SX1262, chip antenna', '868 MHz'],
    ['NFC and HF RFID', 'ST25R3916, coil etched into the PCB', '13.56 MHz'],
    ['2.4 GHz', 'nRF24L01+ with PA and LNA', '2.400 to 2.525 GHz'],
    ['Infrared', 'TSOP75438 receiver, 940 nm LED', '38 kHz'],
    ['Display', 'ST7789V', '1.54-inch IPS, 240 × 240'],
    ['Controls', '5-way joystick and buttons', 'OK, BACK, RESET'],
    ['Storage', 'microSD', 'Captures and dumps'],
    ['Feedback', '3 WS2812B LEDs, buzzer, vibration motor', 'Light, sound and haptics'],
    ['Expansion', 'GPIO pads and UART', '4 GPIO, switchable 5 V'],
    ['Power', 'LiPo charger, MAX17048 fuel gauge, USB-C', 'Hard power switch'],
  ] as const,
  architecture:
    'The ESP32-S3 runs everything. All four radios share one SPI bus and one switched 3.3 V rail: the firmware turns the rail on, waits 5 ms, then talks to whichever chip it needs, and releases the SPI pins before turning it off so they cannot power the chips through their inputs.',
  firmware:
    'The interface is built before the hardware arrives, in a desktop emulator that runs the same app code as the board. These screens come from the real firmware, fed with mock data. Transmit is locked again at every boot.',
  screens: [
    ['home', 'Home: a grid of apps', 'The home screen: a status bar with 72 % charge, and a grid of apps for Sub-GHz, LoRa, NFC, 2.4 GHz, Infrared, Files, GPIO, Wi-Fi and Settings.'],
    ['subghz', 'Sub-GHz: a preview with sample data', 'A preview of the Sub-GHz app with sample data: a spectrum around 433 MHz, with a peak at 433.45 MHz and −48 dBm.'],
    ['gpio', 'GPIO tools', 'The GPIO app: header pins H1 to H4 set as inputs or outputs, the 5 V pad switch, and an I²C bus scan.'],
    ['files', 'Files on the microSD', 'The Files app listing Sub-GHz captures in /shuriken/subghz on the microSD card.'],
    ['settings', 'Settings', 'The Settings app: transmit unlock, backlight, LED brightness and radio region, set to IN865.'],
    ['about', 'About', 'The About screen: Mk.I rev 1.0, an ESP32-S3-MINI-1-N8, firmware 0.1.0-dev.'],
  ].map(([id, caption, alt]) => ({ src: `${IMG}/shuriken-ui-${id}.png`, caption, alt })),
  steps: [
    ['Design the board', true],
    ['Send it to the fab', true],
    ['Firmware interface in the desktop emulator', true],
    ['Hand-solder the LoRa module, display and battery', false],
    ['Boot, USB log, status LED', false],
    ['I²C, buttons, display', false],
    ['Buzzer, motor, LEDs, microSD', false],
    ['Radio power-up and chip identification', false],
    ['Infrared capture and replay', false],
    ['Sub-GHz, LoRa, NFC and 2.4 GHz apps', false],
    ['GPIO and UART tools', false],
  ] as const,
};

export const TARGETS = [
  ['hwdojo-doorlock', 'A keypad door lock with an SWD header and secure boot. Read its firmware, reverse its PIN check and patch it.', 6],
  ['hwdojo-router', 'A home router with a SOIC-8 SPI flash and a serial console. Dump the flash, carve its partitions and read its config.', 5],
  ['hwdojo-keypad', 'A door keypad that keeps its settings in an I²C EEPROM. Read the chip, change a setting and study the whole device.', 2],
  ['hwdojo-securegate', 'An access controller with no console and a five-pad debug header. Wire up SWD, halt the chip and read what it keeps to itself.', 1],
  ['hwdojo-cam', 'A camera board with four unlabelled test pads. Find the debug console among them, work out its baud rate and listen in.', 1],
  ['hwdojo-door', 'A badge reader and door controller joined by a Wiegand cable, on a virtual terminal block you can tap.', 1],
  ['hwdojo-node', 'Sensor nodes on a small CAN bus with a terminated harness. Capture the frames and work out what each one means.', 1],
  ['hwdojo-plug', 'A virtual ESP32 smart plug with USB power and no mains connection. Dump its flash and decode what it keeps in NVS.', 1],
  ['hwdojo-thermostat', 'A wall thermostat for your first measurements: find ground, check each pad’s voltage and only then connect.', 1],
  ['Glitch target', 'A planned board for glitching with a socketed chip, a shunt and a crowbar point on its core supply, and a trigger pin when the check runs.', 0],
  ['PCB reverse-engineering board', 'A planned four-layer board with unlabelled test points, hidden traces and an answer key for tracing it back to a schematic.', 0],
].map(([name, text, labs]) => ({ name: name as string, text: text as string, labs: labs as number }));

export interface OpenProject {
  name: string;
  repo: string;
  page: string;
  tagline: string;
  points: string[];
  status: string;
  image?: { src: string; width: number; height: number; alt: string };
  extra?: { label: string; href: string };
}

export const OPEN_SOURCE: OpenProject[] = [
  {
    name: 'Farsight',
    page: '/research/farsight/',
    repo: 'https://github.com/seedon198/Farsight',
    tagline: 'A fast, modular reconnaissance and threat-intelligence framework, for the command line and the browser. Works with or without API keys.',
    points: [
      'Organisation discovery: WHOIS, certificate transparency, passive DNS and related domains',
      'Asset discovery: DNS, subdomains, netblocks, cloud IP ranges and exposed storage',
      'Leak and typosquatting detection, news monitoring, and Markdown or PDF reports',
    ],
    status: 'Shown at SecTor 2025 and DEF CON 34 · pip install farsight-recon',
    image: { src: `${IMG}/farsight-graph-960.webp`, width: 960, height: 468, alt: 'The Farsight web interface showing an attack-surface graph of a domain and the assets linked to it.' },
    extra: { label: 'farsight.click/docs', href: 'https://farsight.click/docs/' },
  },
  {
    name: 'Magnetite',
    page: '/research/magnetite/',
    repo: 'https://github.com/seedon198/magnetite',
    tagline: 'A hardened, capability-based x86-64 microkernel, written from scratch in Rust.',
    points: [
      'Every resource is reached through an unforgeable capability: no ambient authority',
      'Drivers run as isolated user-space servers, with an IOMMU confining their devices',
      'No unsafe code outside three small, audited places',
    ],
    status: 'Pre-alpha · boots on x86-64 in QEMU (UEFI and BIOS)',
    image: { src: `${IMG}/magnetite.webp`, width: 1280, height: 640, alt: 'The Magnetite banner: an Fe3O4 periodic-table tile beside the words "Capability-based x86-64 microkernel in Rust, hardened by construction".' },
  },
  {
    name: 'Hardware Hacking Starter Pack',
    page: '/research/hardware-hacking-starter-pack/',
    repo: 'https://github.com/seedon198/Hardware-Hacking-Starter-Pack',
    tagline: 'A free guide to hardware security, from first principles to advanced techniques.',
    points: [
      'Nine sections: foundations, wired and wireless protocols, firmware, attack methods, reverse engineering, embedded security and more',
      'An interactive version with progress tracking, filters and bookmarks',
    ],
    status: 'Free to read · interactive version on hw101.me',
    extra: { label: 'hw101.me', href: 'https://hw101.me/Hardware-Hacking-Starter-Pack/' },
  },
  {
    name: 'DroneSec Resources',
    page: '/research/dronesec-resources/',
    repo: 'https://github.com/seedon198/DroneSec-Resources',
    tagline: 'A curated collection of resources for learning drone and UAV security.',
    points: [
      'Radio links, GPS, MAVLink, firmware analysis and side-channel attacks',
      'Papers, talks, tools, practice labs and a learning path',
    ],
    status: 'Reading list',
  },
];
