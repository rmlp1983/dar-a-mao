import type { UiKey } from './pt';

/** Interface strings in English. Every key in pt.ts must exist here (enforced by the type). */
export const en: Record<UiKey, string> = {
  'skip.main': 'Skip to content',
  'emergency.region': 'Emergency contacts',
  'emergency.lead': 'In danger now?',
  'emergency.call': 'Call',
  'emergency.112': 'Emergency',
  'emergency.144': 'Social Emergency',
  'emergency.more': 'More helplines',
  'quickExit.label': 'Quick exit',
  'quickExit.hint': 'Leave this site now for a weather page. You can also press Esc twice.',
  'nav.home': 'Home',
  'footer.disclaimer':
    'This site is for information only and does not replace official services. It is not linked to any public body.',
  'footer.privacy': 'We collect no data about you: no accounts, no cookies, no trackers.',
};
