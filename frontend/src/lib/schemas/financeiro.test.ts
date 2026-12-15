import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { contaBancariaSchema, investimentoSchema, rendaSchema } from './financeiro'

describe('schemas financeiros (zod 4)', () => {
  it('coage valores numéricos vindos de inputs de texto', () => {
    const parsed = rendaSchema.parse({
      descricao: 'Salário',
      valor: '1500.50',
      frequencia: 'mensal',
      tipo: 'salario',
    })

    expect(parsed.valor).toBe(1500.5)
  })

  it('aplica o valor padrão de cor', () => {
    const parsed = contaBancariaSchema.parse({
      nome: 'Conta principal',
      banco: 'Banco Exemplo',
      tipo: 'corrente',
      saldo_inicial: '100',
    })

    expect(parsed.saldo_inicial).toBe(100)
    expect(parsed.cor).toBe('#2E7D5E')
  })

  it('mantém a mensagem em pt-BR para valor de investimento inválido', () => {
    const result = investimentoSchema.safeParse({
      nome: 'Tesouro Selic',
      tipo: 'tesouro',
      valor_investido: 'abc',
      valor_atual: 100,
      data_aplicacao: '2026-12-15',
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Informe o valor')
    }
  })

  it('valida e-mail com a API top-level do zod 4', () => {
    expect(z.email('E-mail inválido').safeParse('a@b.com').success).toBe(true)

    const invalido = z.email('E-mail inválido').safeParse('não-é-email')
    expect(invalido.success).toBe(false)
    if (!invalido.success) {
      expect(invalido.error.issues[0]?.message).toBe('E-mail inválido')
    }
  })
})
