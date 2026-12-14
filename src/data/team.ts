// Everyone is a team member: no individual roles. Keep alphabetical by first name.
export const TEAM: string[] = [
  "Adlin Seedon D'Souza",
  "Franveen Deepak D'Souza",
  'Madhu M Jadhav',
  'Minhaj',
  'Mohd. Arif',
  'Prashant KV',
  'Sanju Patil',
];

export function initials(name: string): string {
  const words = name.replace(/\./g, '').split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? '';
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return (first + last).toUpperCase();
}

// Team members with their own page under /team/<slug>/.
export const PROFILES: Record<string, string> = {
  "Adlin Seedon D'Souza": 'adlin-seedon-dsouza',
};
