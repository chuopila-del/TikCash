import { TikTokTask } from '../types';

export const CORE_TASK_REWARD_USD = 0.5;
export const FOLLOW_BONUS_REWARD_USD = 2.0;
export const REFERRAL_BONUS_USD = 3.0;
export const MIN_WITHDRAWAL_USD = 15.0;
export const DAILY_VIDEO_LIMIT = 10;
export const DAILY_LOCK_WINDOW_MS = 24 * 60 * 60 * 1000;

const ACCENTS = ['#FE2C55', '#25F4EE', '#F59E0B', '#8B5CF6', '#10B981'];

const RAW_TASK_LINKS: { url: string; comment: string }[] = [
  {
    url: 'https://vm.tiktok.com/ZSppaUxgR/',
    comment: 'Assisti até o final! Vídeo muito bom e super bem editado.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppaA6Re/',
    comment: 'Amei demais esse conteúdo, já deixei meu adoro!',
  },
  {
    url: 'https://vm.tiktok.com/ZSppamDdH/',
    comment: 'Sensacional! Esse merece pegar muitas visualizações.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppmRm34/',
    comment: 'Ficou incrível do início ao fim, parabéns pelo trabalho!',
  },
  {
    url: 'https://vm.tiktok.com/ZSppaWYnQ/',
    comment: 'Muito criativo! Curti bastante a ideia desse vídeo.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppava5y/',
    comment: 'Excelente vídeo, já salvei e compartilhei por aqui!',
  },
  {
    url: 'https://vm.tiktok.com/ZSppabQUf/',
    comment: 'Top demais! Cada detalhe desse clipe ficou perfeito.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppac7Ak/',
    comment: 'Conteúdo de qualidade! Vale muito a pena assistir tudo.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppanmwE/',
    comment: 'Que energia boa nesse vídeo, curti muito mesmo!',
  },
  {
    url: 'https://vm.tiktok.com/ZSppanLuj/',
    comment: 'Mandou muito bem! Já acompanho e recomendo demais.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppa753d/',
    comment: 'Assisti completo e achei muito interessante, parabéns!',
  },
  {
    url: 'https://vm.tiktok.com/ZSppmhJLW/',
    comment: 'Simplesmente genial, não dava pra pular nem um segundo!',
  },
  {
    url: 'https://vm.tiktok.com/ZSppmu3DW/',
    comment: 'Adorei a dinâmica do vídeo, ficou muito bem feito.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppmPV9a/',
    comment: 'Nota dez! Continue postando vídeos nesse estilo.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppma1GP/',
    comment: 'Que vídeo bem produzido, merece todo o engajamento!',
  },
  {
    url: 'https://vm.tiktok.com/ZSppm36Ug/',
    comment: 'Muito bom! Esse final surpreendeu demais.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppmnXGn/',
    comment: 'Curti muito, conteúdo direto e super agradável de ver.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppuDtt1/',
    comment: 'Ficou show de bola! Já deixei meu like aqui.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppu2rcK/',
    comment: 'Incrível como o vídeo prende a atenção até o último segundo!',
  },
  {
    url: 'https://vm.tiktok.com/ZSppuPL88/',
    comment: 'Excelente! Mais pessoas precisam assistir a isso.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppu8TQE/',
    comment: 'Muito legal esse vídeo, já garanti meu adoro!',
  },
  {
    url: 'https://vm.tiktok.com/ZSppurWHA/',
    comment: 'Perfeito! A edição e o ritmo ficaram ótimos.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppupH51/',
    comment: 'Que postagem top! Assisti inteiro e recomendo.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppuQT6S/',
    comment: 'Bom demais ver conteúdo caprichado assim no TikTok.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppuT5Eu/',
    comment: 'Adorei! Esse vídeo melhorou meu dia por aqui.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppubUd2/',
    comment: 'Espetacular! Tudo muito claro e bem apresentado.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppu4LxC/',
    comment: 'Maravilhoso! Já deixei o coração vermelho.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppuqorp/',
    comment: 'Ótimo vídeo, parabéns pela dedicação em cada cena!',
  },
  {
    url: 'https://vm.tiktok.com/ZSppHUJpj/',
    comment: 'Muito bom mesmo! Valeu cada segundo assistido.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppHFxw3/',
    comment: 'Impressionante a qualidade desse vídeo, parabéns!',
  },
  {
    url: 'https://vm.tiktok.com/ZSppHLvnV/',
    comment: 'Gostei bastante! Conteúdo leve e muito bem gravado.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppHkXdB/',
    comment: 'Show! Já curti e vou ficar de olho nos próximos.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppHeJXd/',
    comment: 'Que vídeo incrível! Merece ir direto para o Para Você.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppHGfsg/',
    comment: 'Muito top! Assistindo até o final com certeza.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppHgSwd/',
    comment: 'Amei o estilo desse vídeo, ficou super autêntico!',
  },
  {
    url: 'https://vm.tiktok.com/ZSppHss6M/',
    comment: 'Excelente produção, deu pra ver o cuidado nos detalhes.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppHG9un/',
    comment: 'Demais! Esse vídeo está perfeito do começo ao fim.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppHnXhM/',
    comment: 'Muito bem feito! Já deixei meu adoro e apoio.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppHtubq/',
    comment: 'Curti muito a proposta desse vídeo, nota mil!',
  },
  {
    url: 'https://vm.tiktok.com/ZSppHbwbw/',
    comment: 'Sensacional! Um dos melhores vídeos que vi hoje.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppHXj5G/',
    comment: 'Fantástico! Conteúdo muito bem pensado e executado.',
  },
  {
    url: 'https://vm.tiktok.com/ZSpp9LpUH/',
    comment: 'Adorei assistir até o fim, parabéns pelo resultado!',
  },
  {
    url: 'https://vm.tiktok.com/ZSpp9LbKp/',
    comment: 'Muito bom! Esse vídeo merece milhares de curtidas.',
  },
  {
    url: 'https://vm.tiktok.com/ZSpp98MeW/',
    comment: 'Top! Curti demais a vibe e a mensagem do vídeo.',
  },
  {
    url: 'https://vm.tiktok.com/ZSppHwHW5/',
    comment: 'Excelente trabalho! Já deixei meu like garantido.',
  },
  {
    url: 'https://vm.tiktok.com/ZSpp9aqwS/',
    comment: 'Incrível! Ficou muito natural e envolvente.',
  },
  {
    url: 'https://vm.tiktok.com/ZSpp9XjkW/',
    comment: 'Muito bom mesmo, recomendo assistir até o último segundo!',
  },
  {
    url: 'https://vm.tiktok.com/ZSpst9XSx/',
    comment: 'Adorei esse clipe, qualidade impecável!',
  },
  {
    url: 'https://vm.tiktok.com/ZSpstPmny/',
    comment: 'Brilhante! Já deixei meu like e apoio ao criador.',
  },
  {
    url: 'https://vm.tiktok.com/ZSpstvgqk/',
    comment: 'Maravilha de vídeo! Fechou com chave de ouro.',
  },
];

export const INITIAL_TASKS: TikTokTask[] = RAW_TASK_LINKS.map((item, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  const codeMatch = item.url.match(/vm\.tiktok\.com\/([a-zA-Z0-9]+)/i);
  const code = codeMatch ? codeMatch[1] : `link${num}`;

  return {
    id: `tk_${code}`,
    creatorHandle: `Criador #${num}`,
    creatorName: `Criador #${num}`,
    creatorInitials: num,
    creatorAccent: ACCENTS[idx % ACCENTS.length],
    verified: true,
    category: 'Vídeo TikTok',
    title: `Tarefa #${num} · Assistir completo, curtir e comentar`,
    tiktokUrl: item.url,
    requiredComment: item.comment,
    baseRewardUsd: CORE_TASK_REWARD_USD,
    followBonusUsd: FOLLOW_BONUS_REWARD_USD,
    createdAt: 'Hoje',
  };
});

export const SUGGESTED_COMMENTS = [
  'Conteúdo excelente, assisti até o final e já curti!',
  'Muito bom esse vídeo, explicação clara e direta!',
  'Amei demais o resultado, parabéns pelo trabalho!',
  'Já deixei meu like e salvei para ver de novo!',
  'Qualidade absurda, merece muito engajamento!',
];
