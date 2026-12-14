/**
 * Strings used by scripts in the browser (questionnaire, "aberto agora", share), in both
 * languages. Kept apart from the page dictionaries so the scripts stay small.
 * The language comes from <html lang>.
 */
import { fill } from './fill';

/** Browser strings in Portuguese. Its keys define ClientKey, so English must have them all. */
const pt = {
  'title.need': 'Encontrar ajuda',
  'title.results': 'Resultados',
  'multi.on': 'Escolher só uma opção',
  'multi.off': 'Preciso de ajuda com várias coisas',
  'multi.hintOn': 'Podes escolher mais do que uma opção.',
  'multi.hintOff': 'Escolhe o que é mais importante agora.',
  'place.loadError': 'Não foi possível carregar a lista de concelhos. Verifica a ligação.',
  'place.chosen': 'Escolheste {place}.',
  'place.suggestions1': '1 sugestão. Usa as setas para escolher.',
  'place.suggestionsN': '{n} sugestões. Usa as setas para escolher.',
  'place.noMatch': 'Nenhum concelho encontrado. Verifica o nome.',
  'geo.searching': 'A procurar o concelho mais próximo…',
  'geo.found': 'Parece que estás em {place}. Se não for, escreve o nome do concelho.',
  'geo.error': 'Não foi possível saber a localização. Escreve o nome do concelho.',
  'group.now': 'Agora mesmo, 24 horas',
  'group.local': 'Em {place}',
  'group.near': 'Perto de ti',
  'group.regional': 'Na tua região',
  'group.national': 'Em todo o país',
  'empty.local':
    'Ainda não temos recursos confirmados em {place}. Estes serviços nacionais podem ajudar-te já. Conheces um serviço local? ',
  'empty.suggest': 'Sugere-o aqui',
  'summary.help': 'Ajuda',
  'summary.in': '{what}, em {place}.',
  'summary.everywhere': '{what}, em todo o país.',
  'count.none':
    'Ainda não há serviços confirmados para esta escolha. Os números de emergência estão abaixo.',
  'count.one': '1 resultado.',
  'count.many': '{n} resultados.',
  'count.oneFiltered': '1 resultado com estes filtros.',
  'count.manyFiltered': '{n} resultados com estes filtros.',
  and: 'e',
  'open.always': 'Aberto agora · 24 horas',
  'open.closes': 'Aberto agora · fecha às {time}',
  'open.open': 'Aberto agora',
  'closed.closed': 'Fechado agora',
  'closed.today': 'Fechado agora · abre hoje às {time}',
  'closed.tomorrow': 'Fechado agora · abre amanhã às {time}',
  holiday: 'Hoje é feriado · o horário pode variar',
  'hours.unknown': 'Horário por confirmar',
  'share.copied': 'Mensagem copiada. Cola-a no WhatsApp, num SMS ou num email.',
  'share.heading': 'Contactos de ajuda:',
  'share.phone': 'Telefone: {phone}',
  'share.urgent': 'Em perigo: 112. Emergência social: 144. Chamadas gratuitas, 24 horas.',
} as const;

/** The name of a browser string, e.g. "place.chosen". */
export type ClientKey = keyof typeof pt;
/** Languages the browser scripts speak. */
export type ClientLocale = 'pt' | 'en';

/** Browser strings in English. */
const en: Record<ClientKey, string> = {
  'title.need': 'Find help',
  'title.results': 'Results',
  'multi.on': 'Choose only one option',
  'multi.off': 'I need help with several things',
  'multi.hintOn': 'You can choose more than one option.',
  'multi.hintOff': 'Choose what matters most right now.',
  'place.loadError': 'The list of municipalities could not be loaded. Check your connection.',
  'place.chosen': 'You chose {place}.',
  'place.suggestions1': '1 suggestion. Use the arrow keys to choose.',
  'place.suggestionsN': '{n} suggestions. Use the arrow keys to choose.',
  'place.noMatch': 'No municipality found. Check the name.',
  'geo.searching': 'Looking for the nearest municipality…',
  'geo.found': 'It looks like you are in {place}. If not, type the name of the municipality.',
  'geo.error': 'Your location could not be found. Type the name of the municipality.',
  'group.now': 'Right now, 24 hours',
  'group.local': 'In {place}',
  'group.near': 'Near you',
  'group.regional': 'In your region',
  'group.national': 'Anywhere in Portugal',
  'empty.local':
    'We do not have confirmed services in {place} yet. These national services can help you now. Do you know a local service? ',
  'empty.suggest': 'Suggest it here (in Portuguese)',
  'summary.help': 'Help',
  'summary.in': '{what}, in {place}.',
  'summary.everywhere': '{what}, anywhere in Portugal.',
  'count.none':
    'There are no confirmed services for this choice yet. The emergency numbers are below.',
  'count.one': '1 result.',
  'count.many': '{n} results.',
  'count.oneFiltered': '1 result with these filters.',
  'count.manyFiltered': '{n} results with these filters.',
  and: 'and',
  'open.always': 'Open now · 24 hours',
  'open.closes': 'Open now · closes at {time}',
  'open.open': 'Open now',
  'closed.closed': 'Closed now',
  'closed.today': 'Closed now · opens today at {time}',
  'closed.tomorrow': 'Closed now · opens tomorrow at {time}',
  holiday: 'Today is a public holiday · hours may vary',
  'hours.unknown': 'Hours to be confirmed',
  'share.copied': 'Message copied. Paste it into WhatsApp, a text message or an email.',
  'share.heading': 'Help contacts:',
  'share.phone': 'Phone: {phone}',
  'share.urgent': 'In danger: 112. Social emergency: 144. Free calls, 24 hours.',
};

/** Both dictionaries, by language. */
const strings: Record<ClientLocale, Record<ClientKey, string>> = { pt, en };

/** The page language, read from <html lang>. */
export function clientLocale(doc: Document = document): ClientLocale {
  return doc.documentElement.lang.startsWith('en') ? 'en' : 'pt';
}

/** A browser string in the page language, with its {placeholders} filled. */
export function ct(
  key: ClientKey,
  vars?: Record<string, string | number>,
  locale: ClientLocale = clientLocale(),
): string {
  return fill(strings[locale][key], vars);
}
