/** Interface strings in European Portuguese (pt-PT). Plain language, B1 level. */
export const pt = {
  'skip.main': 'Saltar para o conteúdo',
  'emergency.region': 'Contactos de emergência',
  'emergency.lead': 'Em perigo agora?',
  'emergency.call': 'Ligar',
  'emergency.112': 'Emergência',
  'emergency.144': 'Emergência Social',
  'emergency.more': 'Mais linhas de ajuda',
  'quickExit.label': 'Sair rápido',
  'quickExit.hint':
    'Sai já deste site para uma página de meteorologia. Também podes carregar duas vezes na tecla Esc.',
  'nav.home': 'Início',
  'footer.disclaimer':
    'Este site é informativo e não substitui os serviços oficiais. Não tem ligação a nenhuma entidade pública.',
  'footer.privacy': 'Não recolhemos dados sobre ti: sem contas, sem cookies, sem rastreadores.',
} as const;

export type UiKey = keyof typeof pt;
