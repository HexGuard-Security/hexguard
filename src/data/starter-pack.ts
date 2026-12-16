// Source: https://github.com/seedon198/Hardware-Hacking-Starter-Pack (README.md content table, sections/**/*.md headings). Content taken 2026-12-16.
// Chapter paths are relative to the repo root. Titles are shortened and set in sentence case.

export interface Chapter { title: string; path: string }
export interface Section { title: string; level: string; chapters: Chapter[] }

export const SECTIONS: Section[] = [
  {
    title: 'Foundations',
    level: 'Beginner',
    chapters: [
      { title: 'Introduction to hardware hacking', path: 'sections/01-foundations/01-introduction.md' },
      { title: 'Setting up your hardware hacking lab', path: 'sections/01-foundations/02-lab-setup.md' },
      { title: 'Essential tools and equipment', path: 'sections/01-foundations/03-tools-equipment.md' },
      { title: 'Basic electronics for hackers', path: 'sections/01-foundations/04-basic-electronics.md' },
    ],
  },
  {
    title: 'Communication protocols',
    level: 'Beginner to advanced',
    chapters: [
      { title: 'Hardware communication protocols', path: 'sections/02-communication-protocols/index.md' },
      { title: 'UART and serial communication', path: 'sections/02-communication-protocols/wired/01-uart-protocol.md' },
      { title: 'I²C protocol', path: 'sections/02-communication-protocols/wired/02-i2c-protocol.md' },
      { title: 'SPI protocol', path: 'sections/02-communication-protocols/wired/03-spi-protocol.md' },
      { title: 'JTAG and SWD protocols', path: 'sections/02-communication-protocols/wired/04-jtag-swd.md' },
      { title: 'USB protocol', path: 'sections/02-communication-protocols/wired/05-usb-protocol.md' },
      { title: 'Ethernet and network protocols', path: 'sections/02-communication-protocols/wired/06-ethernet-protocols.md' },
      { title: 'The wireless spectrum', path: 'sections/02-communication-protocols/wireless/index.md' },
      { title: 'RF physics for hardware hackers', path: 'sections/02-communication-protocols/wireless/01-rf-fundamentals.md' },
      { title: 'WiFi (IEEE 802.11)', path: 'sections/02-communication-protocols/wireless/02-wifi.md' },
      { title: 'Bluetooth and BLE', path: 'sections/02-communication-protocols/wireless/03-bluetooth.md' },
      { title: 'Zigbee', path: 'sections/02-communication-protocols/wireless/04-zigbee.md' },
      { title: 'LoRa and LPWAN', path: 'sections/02-communication-protocols/wireless/05-lora-lpwan.md' },
      { title: 'RFID and NFC', path: 'sections/02-communication-protocols/wireless/06-rfid-nfc.md' },
    ],
  },
  {
    title: 'Firmware',
    level: 'Intermediate',
    chapters: [
      { title: 'Firmware analysis', path: 'sections/03-firmware/01-firmware-analysis.md' },
    ],
  },
  {
    title: 'Attack vectors',
    level: 'Intermediate to advanced',
    chapters: [
      { title: 'Hardware attack vectors', path: 'sections/04-attack-vectors/index.md' },
      { title: 'Physical access attacks', path: 'sections/04-attack-vectors/01-physical-access.md' },
      { title: 'Side-channel attacks', path: 'sections/04-attack-vectors/02-side-channel.md' },
      { title: 'Fault injection techniques', path: 'sections/04-attack-vectors/03-fault-injection.md' },
      { title: 'Fault injection techniques, part 2', path: 'sections/04-attack-vectors/03-fault-injection-2.md' },
      { title: 'Hardware implants', path: 'sections/04-attack-vectors/04-hardware-implants.md' },
      { title: 'Supply chain attacks, part 1', path: 'sections/04-attack-vectors/05-supply-chain-1.md' },
      { title: 'Supply chain attacks, part 2', path: 'sections/04-attack-vectors/05-supply-chain-2.md' },
      { title: 'Supply chain attacks, part 3', path: 'sections/04-attack-vectors/05-supply-chain-3.md' },
    ],
  },
  {
    title: 'Reverse engineering',
    level: 'Intermediate to advanced',
    chapters: [
      { title: 'Reverse engineering hardware', path: 'sections/05-reverse-engineering/index.md' },
      { title: 'Reverse engineering fundamentals', path: 'sections/05-reverse-engineering/01-re-fundamentals.md' },
      { title: 'PCB analysis and circuit tracing', path: 'sections/05-reverse-engineering/02-pcb-analysis.md' },
      { title: 'Component identification', path: 'sections/05-reverse-engineering/03-component-id.md' },
      { title: 'Circuit extraction and schematic capture', path: 'sections/05-reverse-engineering/04-circuit-extraction.md' },
      { title: 'Decapsulation and microprobing', path: 'sections/05-reverse-engineering/05-advanced-techniques.md' },
    ],
  },
  {
    title: 'Embedded security',
    level: 'Intermediate to advanced',
    chapters: [
      { title: 'Embedded device security', path: 'sections/06-embedded-security/index.md' },
      { title: 'Secure boot and trust anchors', path: 'sections/06-embedded-security/01-secure-boot.md' },
      { title: 'Memory protection and execution security', path: 'sections/06-embedded-security/02-memory-protection.md' },
      { title: 'Secure communications for embedded devices', path: 'sections/06-embedded-security/03-secure-communications.md' },
      { title: 'Physical security mechanisms', path: 'sections/06-embedded-security/04-physical-security.md' },
      { title: 'Security testing and vulnerability checks', path: 'sections/06-embedded-security/05-security-testing.md' },
    ],
  },
  {
    title: 'Specialized domains',
    level: 'Advanced',
    chapters: [
      { title: 'Mobile device hardware hacking', path: 'sections/07-specialized-domains/01-mobile-hacking.md' },
      { title: 'IoT device security', path: 'sections/07-specialized-domains/02-iot-security.md' },
    ],
  },
  {
    title: 'Professional development',
    level: 'All levels',
    chapters: [
      { title: 'Learning path and progression', path: 'sections/08-professional/01-learning-path.md' },
      { title: 'Certifications and training', path: 'sections/08-professional/02-certifications.md' },
      { title: 'Community resources', path: 'sections/08-professional/03-community-resources.md' },
      { title: 'Online forums and discussion platforms', path: 'sections/08-professional/03a-forums-discussions.md' },
      { title: 'Chat platforms and events', path: 'sections/08-professional/03b-chat-events.md' },
      { title: 'Content platforms and publications', path: 'sections/08-professional/03c-content-publications.md' },
      { title: 'Open source projects and tools', path: 'sections/08-professional/03d-opensource-tools.md' },
      { title: 'Legal and ethical considerations', path: 'sections/08-professional/04-legal-ethical.md' },
      { title: 'Project ideas for hardware hackers', path: 'sections/08-professional/05-project-ideas.md' },
      { title: 'Glossary of hardware hacking terms', path: 'sections/08-professional/06-glossary.md' },
    ],
  },
  {
    title: 'Resources',
    level: 'All levels',
    chapters: [
      { title: 'Hardware security resources', path: 'sections/09-resources/index.md' },
      { title: 'Hardware security conferences', path: 'sections/09-resources/01-conferences.md' },
      { title: 'Hardware security talks and videos', path: 'sections/09-resources/02-talks-videos.md' },
      { title: 'Hardware security labs and training environments', path: 'sections/09-resources/03-labs.md' },
      { title: 'Hardware bug bounty programs', path: 'sections/09-resources/04-bug-bounties.md' },
    ],
  },
];
