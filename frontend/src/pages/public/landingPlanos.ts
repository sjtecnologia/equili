export type PeriodoCobranca = 'mensal' | 'anual'

export interface PlanoLanding {
  nome: string
  descricao: string
  precoMensal: number
  precoAnual: number
  destaque?: boolean
  recursos: string[]
}

/**
 * Espelho comercial de `backend/app/core/planos.py` (fonte da verdade).
 * Ao alterar preços ou limites lá, atualize aqui também.
 */
export const PLANOS_LANDING: PlanoLanding[] = [
  {
    nome: 'Gratuito',
    descricao: 'Para começar a organizar a vida financeira.',
    precoMensal: 0,
    precoAnual: 0,
    recursos: [
      'Contas a pagar e receber',
      'Até 3 dívidas ativas e 1 cartão',
      '1 meta financeira',
      'Plano de Ação com IA (3 por mês)',
      'Chat com IA (15 mensagens por mês)',
    ],
  },
  {
    nome: 'Premium',
    descricao: 'Controle completo, sem limites, para você.',
    precoMensal: 19.9,
    precoAnual: 199,
    destaque: true,
    recursos: [
      'Tudo do Gratuito, sem limites de volume',
      'Contas bancárias e investimentos',
      'Assistente de voz para lançar gastos',
      'Relatórios avançados e exportação Excel/PDF',
      'Alertas e resumo semanal',
    ],
  },
  {
    nome: 'Pro / Família',
    descricao: 'Tudo do Premium, mais família e NFS-e para autônomos.',
    precoMensal: 34.9,
    precoAnual: 349,
    recursos: [
      'Tudo do Premium',
      'Família compartilhada com até 6 membros',
      'Notas fiscais NFS-e com leitura de QR',
      'IA prioritária',
    ],
  },
]

export function precoDoPlano(plano: PlanoLanding, periodo: PeriodoCobranca): number {
  return periodo === 'mensal' ? plano.precoMensal : plano.precoAnual
}

export function formatarPreco(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
