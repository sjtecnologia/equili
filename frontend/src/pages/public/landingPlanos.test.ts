import { describe, expect, it } from 'vitest'

import { formatarPreco, PLANOS_LANDING, precoDoPlano } from './landingPlanos'

describe('planos da landing page', () => {
  it('mantém os preços definidos no catálogo do backend', () => {
    const [gratuito, premium, pro] = PLANOS_LANDING

    expect(precoDoPlano(gratuito, 'mensal')).toBe(0)
    expect(precoDoPlano(premium, 'mensal')).toBe(19.9)
    expect(precoDoPlano(premium, 'anual')).toBe(199)
    expect(precoDoPlano(pro, 'mensal')).toBe(34.9)
    expect(precoDoPlano(pro, 'anual')).toBe(349)
  })

  it('destaca apenas o Premium', () => {
    expect(PLANOS_LANDING.filter((plano) => plano.destaque)).toHaveLength(1)
    expect(PLANOS_LANDING.find((plano) => plano.destaque)?.nome).toBe('Premium')
  })

  it('formata preços em reais', () => {
    expect(formatarPreco(19.9)).toContain('19,90')
    expect(formatarPreco(0)).toContain('0,00')
  })
})
