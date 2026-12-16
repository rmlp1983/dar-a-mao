/**
 * Single source of truth for site-wide settings.
 * Changing the neutral name or the quick-exit destination only requires editing this file.
 */

/** Placeholder marker: production builds fail while any value still contains it. */
export const PLACEHOLDER = 'TODO-';

/** Site-wide settings, read by the layout, the pages and the build checks. */
export const site = {
  /** Neutral name shown in the browser tab and the PWA manifest (ADR 002). */
  neutralName: 'Guia Útil',
  /** Project name, shown only inside page content. */
  projectName: 'Dar a Mão',
  /** Neutral destination for the quick exit. Must be https. */
  quickExitUrl: 'https://www.ipma.pt/',
  /**
   * Dedicated project contact address (error reports, security.txt).
   * ⚠ Never a personal address. Replace before the first production deploy.
   */
  contactEmail: 'rmlpsoftware@gmail.com',
  repoUrl: 'https://github.com/rmlp1983/dar-a-mao',
  /** Person responsible for the site and for the personal data in emails (GDPR art. 13). */
  owner: 'Ricardo Pereira',
  /** Public profile of that person. Every mention of the name links here (OwnerLink.astro). */
  ownerUrl: 'https://www.linkedin.com/in/ricardo-pereira-03385914a/',
  /** How long emails sent to the project are kept before they are deleted. */
  emailRetentionMonths: 12,
  defaultLocale: 'pt-PT',
} as const;

/** Returns the names of settings that still hold placeholder values. */
export function unresolvedPlaceholders(): string[] {
  return Object.entries(site)
    .filter(([, value]) => typeof value === 'string' && value.includes(PLACEHOLDER))
    .map(([key]) => key);
}

/** Builds the browser-tab title: always neutral, with the page subject after it. */
export function pageTitle(subject?: string): string {
  return subject ? `${site.neutralName} — ${subject}` : site.neutralName;
}
