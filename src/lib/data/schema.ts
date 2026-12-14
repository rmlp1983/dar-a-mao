/**
 * Data schemas (secção 6). Validated at build time; any error fails the build.
 * Cross-file rules (unique ids, existing categories/municipalities, publication
 * rules) live in validate.ts.
 */
import { z } from 'zod';

/** A date written as YYYY-MM-DD. */
const isoDate = z.iso.date();

/** https only (secção 6: URLs que não sejam https: falham o build). */
export const httpsUrl = z.url().refine((u) => u.startsWith('https://'), {
  message: 'URL must use https:',
});

/**
 * Portuguese phone numbers, stored as digits only:
 * 9 digits starting with 2, 3, 7, 8 or 9, or a national short service number.
 */
export const SHORT_NUMBERS = /^(112|144|116\d{3}|1411|1414|3060)$/;
export const NINE_DIGITS = /^[23789]\d{8}$/;
export const phoneNumber = z
  .string()
  .regex(/^\d+$/, 'Use digits only, without spaces (e.g. 800202148)')
  .refine((n) => NINE_DIGITS.test(n) || SHORT_NUMBERS.test(n), {
    message: 'Not a valid Portuguese number (9 digits or a known short number)',
  });

/** A time written as HH:MM, from 00:00 to 23:59, or 24:00 for "until midnight". */
export const time = z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d|24:00)$/, 'Use HH:MM');
export const DAYS = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su', 'ph'] as const; // ph = public holiday

/** When a channel answers: always, unknown, or weekly periods. */
export const openingHours = z.union([
  z.literal('24h'),
  /** Hours could not be confirmed at the source: shown as "Horário por confirmar". */
  z.literal('desconhecido'),
  z.object({
    periods: z
      .array(z.object({ days: z.array(z.enum(DAYS)).min(1), opens: time, closes: time }))
      .min(1),
    /** Plain-language note shown to people, e.g. "Pode variar em feriados". */
    note: z.string().max(200).optional(),
  }),
]);

/** Yes, no, or not confirmed at the source. */
const yesNoUnknown = z.union([z.boolean(), z.literal('desconhecido')]);

/** A public note under a channel, in plain language (e.g. routing at night). */
const channelNote = z.string().max(200).optional();

/** One way to reach a service: phone, SMS, WhatsApp, email, website or in person. */
export const channel = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('phone'),
    number: phoneNumber,
    label: z.string().max(80).optional(),
    free: yesNoUnknown,
    hours: openingHours,
    note: channelNote,
  }),
  z.strictObject({
    type: z.literal('sms'),
    number: phoneNumber,
    free: yesNoUnknown,
    hours: openingHours,
    note: channelNote,
  }),
  z.strictObject({
    type: z.literal('whatsapp'),
    number: phoneNumber,
    hours: openingHours,
    note: channelNote,
  }),
  z.strictObject({ type: z.literal('email'), address: z.email(), note: channelNote }),
  z.strictObject({ type: z.literal('web'), url: httpsUrl, label: z.string().max(80).optional() }),
  z.strictObject({
    type: z.literal('presencial'),
    address: z.string().min(5),
    postalCode: z.string().regex(/^\d{4}-\d{3}$/, 'Use NNNN-NNN'),
    geo: z.object({ lat: z.number().min(32).max(43), lon: z.number().min(-32).max(-6) }).optional(),
    hours: openingHours,
    requiresAppointment: yesNoUnknown,
    accessibility: z.string().max(300).optional(),
    note: channelNote,
  }),
]);

/** The official page a record was checked against, and when it was read. */
export const source = z.strictObject({
  url: httpsUrl,
  title: z.string().min(3),
  accessedAt: isoDate,
});

/** Life cycle of a record: only "verificado" is ever published. */
export const STATUSES = ['verificado', 'por-verificar', 'desatualizado', 'arquivado'] as const;

/** Who checked a record, when, how, and when it must be checked again. */
export const verification = z.strictObject({
  status: z.enum(STATUSES),
  verifiedAt: isoDate.optional(),
  /** Curator pseudonym. Never personal data. */
  verifiedBy: z.string().max(40).optional(),
  method: z.enum(['site-oficial', 'telefone', 'parceiro', 'presencial']).optional(),
  nextReviewBy: isoDate.optional(),
});

/** A stable lowercase id that is also the file name, e.g. "linha-1411". */
const slugId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use a lowercase slug (a-z, 0-9, -)');

/**
 * A document people must bring: a reference to data/documents/<id>.yaml (linked to its
 * page once published), or a plain description for one-off items.
 */
export const documentRef = z.union([
  z.strictObject({ doc: slugId, note: z.string().max(200).optional() }),
  z.string().min(3).max(200),
]);

/** A service people can contact: a helpline, a canteen, an office (data/resources). */
export const resource = z
  .object({
    id: slugId,
    name: z.string().min(3),
    shortDescription: z.string().min(10).max(140),
    description: z.string().optional(),
    provider: z.object({
      name: z.string().min(2),
      type: z.enum(['publico', 'ipss', 'ong', 'autarquia', 'misericordia', 'outro']),
      url: httpsUrl.optional(),
    }),
    categories: z.array(z.string()).min(1),
    /** Optional sub-categories (taxonomy children ids). */
    topics: z.array(z.string()).optional(),
    audiences: z.array(z.string()).optional(),
    scope: z.enum(['nacional', 'regional', 'distrital', 'concelhio', 'freguesia']),
    /** Municipality DTMN codes (CAOP), e.g. "1317" for Vila Nova de Gaia. */
    locations: z.array(z.object({ concelho: z.string().regex(/^\d{4}$/) })).optional(),
    channels: z.array(channel).min(1),
    howToAccess: z.array(z.string()).optional(),
    requiredDocuments: z.array(documentRef).optional(),
    languages: z.array(z.string().regex(/^[a-z]{2}$/)).optional(),
    cost: z.enum(['gratuito', 'custo-chamada', 'pago', 'desconhecido']),
    emergency: z.boolean(),
    available24h: z.boolean(),
    sources: z.array(source),
    verification,
    /**
     * Physical safety: in a sensitive category (protection from violence), an address is
     * published only when this is true, i.e. the official source itself publishes it.
     * Shelter addresses are confidential by law and must never be added.
     */
    addressIsPublic: z.boolean().optional(),
    /** Internal notes, never published. */
    notes: z.string().optional(),
  })
  .strict()
  .superRefine((r, ctx) => {
    // Local services must say which municipalities they serve.
    const local = r.scope === 'concelhio' || r.scope === 'freguesia';
    if (local && !r.locations?.length) {
      ctx.addIssue({ code: 'custom', message: `scope "${r.scope}" needs locations` });
    }
  });

/** A guide to a state benefit: who can apply, what you get, how to ask (data/benefits). */
export const benefit = z
  .object({
    id: slugId,
    name: z.string().min(3),
    summary: z.string().min(10).max(300),
    whoCanApply: z.array(z.string()).min(1),
    /** Describes what you get, never exact amounts (they change; the source has them). */
    whatYouGet: z.string().min(10),
    requiredDocuments: z.array(documentRef),
    howToApply: z
      .array(z.strictObject({ title: z.string().min(3), detail: z.string().optional() }))
      .min(1),
    /** Automatic benefits need no request: the page says so above the steps. */
    automatic: z.boolean().default(false),
    deadlines: z.string().optional(),
    /** Resource ids where people can get help with the request. */
    whereToGetHelp: z.array(z.string()).optional(),
    /** Announced change shown first, e.g. a benefit being replaced. Its source goes in `sources`. */
    changeNotice: z.string().min(10).max(400).optional(),
    categories: z.array(z.string()).min(1),
    audiences: z.array(z.string()).optional(),
    sources: z.array(source),
    verification,
    notes: z.string().optional(),
  })
  .strict();

/** An explanation of a document people are asked for (data/documents). */
export const document = z
  .object({
    id: slugId,
    name: z.string().min(2),
    plainExplanation: z.string().min(10),
    whereToGet: z.string().optional(),
    alternatives: z.string().optional(),
    cost: z.string().max(200).optional(),
    sources: z.array(source),
    verification,
    notes: z.string().optional(),
  })
  .strict();

/** A sub-topic of a need, e.g. "cantinas-sociais" under "alimentacao". */
const taxonomyChild = z.object({
  id: slugId,
  name: z.string(),
  synonyms: z.array(z.string()).default([]),
});

/** The needs people choose from, their sub-topics and the audiences (data/taxonomy.yaml). */
export const taxonomy = z
  .object({
    categories: z
      .array(
        z.object({
          id: slugId,
          slug: slugId,
          code: z.string().regex(/^[a-z]\d$/),
          name: z.string(),
          quizLabel: z.string(),
          /** F11 — English labels for the interface (the questionnaire and results). */
          en: z.strictObject({ name: z.string().min(2), quizLabel: z.string().min(2) }),
          sensitive: z.boolean().default(false),
          quizOnly: z.boolean().default(false),
          synonyms: z.array(z.string()).default([]),
          children: z.array(taxonomyChild).default([]),
        }),
      )
      .min(1),
    audiences: z.array(z.object({ id: slugId, name: z.string() })),
  })
  .superRefine((t, ctx) => {
    // Ids, URL slugs and neutral codes must each be unique across categories.
    for (const key of ['id', 'slug', 'code'] as const) {
      const values = t.categories.map((c) => c[key]);
      const dup = values.find((v, i) => values.indexOf(v) !== i);
      if (dup) ctx.addIssue({ code: 'custom', message: `duplicate category ${key} "${dup}"` });
    }
    // Sub-topic ids must be unique across all categories, not only within one.
    const childIds = t.categories.flatMap((c) => c.children.map((ch) => ch.id));
    const dupChild = childIds.find((v, i) => childIds.indexOf(v) !== i);
    if (dupChild) ctx.addIssue({ code: 'custom', message: `duplicate topic id "${dupChild}"` });
  });

/** The official list of Portugal's 308 municipalities (CAOP), with district and timezone. */
export const concelhos = z.object({
  source: z.string(),
  version: z.string(),
  accessedAt: isoDate,
  concelhos: z
    .array(
      z.object({
        code: z.string().regex(/^\d{4}$/),
        slug: slugId,
        name: z.string(),
        distrito: z.string(),
        nuts3: z.string().nullable(),
        region: z.enum(['continente', 'acores', 'madeira']),
        timezone: z.enum(['Europe/Lisbon', 'Atlantic/Azores', 'Atlantic/Madeira']),
        centroid: z.object({ lat: z.number(), lon: z.number() }),
      }),
    )
    .length(308),
});

// Types inferred from the schemas, used across the site.
export type Resource = z.infer<typeof resource>;
export type Benefit = z.infer<typeof benefit>;
export type Document = z.infer<typeof document>;
export type DocumentRef = z.infer<typeof documentRef>;
export type Taxonomy = z.infer<typeof taxonomy>;
export type Category = Taxonomy['categories'][number];
export type Concelho = z.infer<typeof concelhos>['concelhos'][number];
export type Channel = z.infer<typeof channel>;
export type OpeningHours = z.infer<typeof openingHours>;
