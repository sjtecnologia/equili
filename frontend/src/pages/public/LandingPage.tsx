import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart3,
  Bot,
  Check,
  CreditCard,
  Landmark,
  Mic,
  Sparkles,
  Target,
  Users,
} from 'lucide-react'

import logo from '@/assets/logo.png'
import {
  formatarPreco,
  PLANOS_LANDING,
  precoDoPlano,
  type PeriodoCobranca,
} from './landingPlanos'

const FUNCIONALIDADES = [
  {
    icone: Sparkles,
    titulo: 'Plano de Ação com IA',
    texto:
      'A partir das suas dívidas e da sua renda, a IA monta um plano prático para você sair do vermelho passo a passo.',
  },
  {
    icone: Bot,
    titulo: 'Chat e assistente de voz',
    texto:
      'Pergunte sobre a sua situação financeira ou lance um gasto falando, sem precisar preencher formulário. Voz nos planos Premium e Pro.',
  },
  {
    icone: Users,
    titulo: 'Família no mesmo controle',
    texto:
      'Convide quem divide as contas com você e acompanhem juntos o orçamento da casa. Família compartilhada no plano Pro.',
  },
  {
    icone: Landmark,
    titulo: 'Contas, cartões e extrato',
    texto:
      'Contas bancárias, cartões de crédito e importação de extrato OFX/QFX para não digitar lançamento por lançamento.',
  },
  {
    icone: Target,
    titulo: 'Metas e dívidas sob controle',
    texto:
      'Acompanhe dívidas, parcelas e metas com prazos claros, e veja o progresso mês a mês.',
  },
  {
    icone: BarChart3,
    titulo: 'Relatórios que fazem sentido',
    texto:
      'Fluxo de caixa, extrato detalhado e exportação para Excel e PDF nos planos Premium e Pro.',
  },
]

const PASSOS = [
  {
    titulo: 'Cadastre suas contas e dívidas',
    texto: 'Comece grátis, sem cartão: registre renda, contas a pagar e receber, cartões e dívidas.',
  },
  {
    titulo: 'Receba o plano da IA',
    texto: 'O Equili analisa o seu cenário e sugere a ordem certa para quitar dívidas e sobrar dinheiro.',
  },
  {
    titulo: 'Acompanhe com a família',
    texto: 'Veja o progresso no painel, receba alertas e ajuste o plano conforme a vida acontece.',
  },
]

const FAQ = [
  {
    pergunta: 'O Equili é gratuito?',
    resposta:
      'Sim. O plano Gratuito é permanente e já inclui contas a pagar e receber, metas, dívidas e o Plano de Ação com IA com limites mensais. Você pode evoluir para Premium ou Pro quando precisar de mais.',
  },
  {
    pergunta: 'Preciso de cartão de crédito para começar?',
    resposta: 'Não. Você cria a conta grátis e usa o plano Gratuito sem informar nenhum dado de pagamento.',
  },
  {
    pergunta: 'Como funciona a inteligência artificial?',
    resposta:
      'Com a sua autorização explícita, a IA usa os dados que você cadastrou para gerar o Plano de Ação, responder no chat e interpretar comandos de voz. Você pode revogar a autorização a qualquer momento nas configurações; sem ela, os recursos de IA ficam desativados e o restante do app continua funcionando.',
  },
  {
    pergunta: 'Posso usar com a minha família?',
    resposta:
      'Sim. No plano Pro / Família, até 6 membros compartilham o mesmo espaço financeiro, com convite por e-mail.',
  },
  {
    pergunta: 'O Equili se conecta ao meu banco?',
    resposta:
      'Não fazemos conexão automática com bancos. Você pode importar o extrato em arquivo OFX/QFX, que a maioria dos bancos oferece, e o Equili organiza os lançamentos para você.',
  },
  {
    pergunta: 'Como cancelo ou excluo minha conta?',
    resposta:
      'Assinaturas feitas no iPhone são gerenciadas nos Ajustes do aparelho, em Assinaturas. Para excluir a conta e todos os dados, use Configurações > Privacidade (LGPD) no app ou fale com suporte@equili.com.br.',
  },
]

function MiniDashboard() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-md rounded-card border border-primary-100 bg-white p-5 shadow-lg"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-gray-900">Resumo do mês</span>
        <span className="rounded-full bg-primary-100 px-2.5 py-1 text-xs font-semibold text-primary-600">
          Plano de Ação ativo
        </span>
      </div>
      <p className="mt-4 text-xs font-medium uppercase tracking-wide text-gray-500">Saldo previsto</p>
      <p className="text-3xl font-bold text-gray-900">R$ 1.240,00</p>
      <div className="mt-5 space-y-3 text-sm">
        <div>
          <div className="flex justify-between">
            <span className="text-gray-600">Meta: reserva de emergência</span>
            <span className="font-semibold text-primary-600">68%</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-primary-100">
            <div className="h-2 w-[68%] rounded-full bg-primary-500" />
          </div>
        </div>
        <div>
          <div className="flex justify-between">
            <span className="text-gray-600">Dívidas quitadas</span>
            <span className="font-semibold text-primary-600">3 de 5</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-primary-100">
            <div className="h-2 w-[60%] rounded-full bg-accent-500" />
          </div>
        </div>
      </div>
      <div className="mt-5 flex items-start gap-2 rounded-card bg-primary-100/60 p-3 text-sm text-gray-700">
        <Sparkles size={18} className="mt-0.5 shrink-0 text-primary-500" />
        <span>
          <strong className="text-gray-900">Sugestão da IA:</strong> quite o cartão primeiro e
          direcione R$ 300/mês para a reserva.
        </span>
      </div>
    </div>
  )
}

export default function LandingPage() {
  const [periodo, setPeriodo] = useState<PeriodoCobranca>('mensal')

  return (
    <div className="h-dvh overflow-y-auto bg-gray-50 font-sans text-gray-900">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a href="#inicio" className="flex items-center gap-2" aria-label="Equili — início">
            <img src={logo} alt="" className="h-9 w-auto" />
            <span className="text-lg font-bold">Equili</span>
          </a>
          <nav className="hidden items-center gap-6 text-sm font-medium text-gray-600 md:flex">
            <a href="#funcionalidades" className="hover:text-primary-600">Funcionalidades</a>
            <a href="#como-funciona" className="hover:text-primary-600">Como funciona</a>
            <a href="#planos" className="hover:text-primary-600">Planos</a>
            <a href="#faq" className="hover:text-primary-600">Perguntas frequentes</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login" className="btn-ghost px-4 py-2 text-sm">Entrar</Link>
            <Link to="/cadastro" className="btn-primary px-4 py-2 text-sm">Criar conta grátis</Link>
          </div>
        </div>
      </header>

      <main id="inicio">
        <section className="bg-gradient-to-b from-primary-100/70 to-gray-50 px-4 py-14 sm:px-6 lg:py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
            <div>
              <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
                Saia das dívidas com um plano feito para você
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-gray-600">
                O Equili é o controle financeiro familiar com inteligência artificial: organize
                contas, cartões e metas, receba um plano de ação personalizado e acompanhe tudo
                junto com a sua família.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/cadastro" className="btn-primary">Criar conta grátis</Link>
                <a href="#planos" className="btn-secondary">Ver planos</a>
              </div>
              <p className="mt-4 text-sm text-gray-500">
                Comece no plano Gratuito, sem cartão de crédito.
              </p>
            </div>
            <MiniDashboard />
          </div>
        </section>

        <section id="como-funciona" className="px-4 py-14 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-center text-3xl font-bold">Como funciona</h2>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {PASSOS.map((passo, indice) => (
                <li key={passo.titulo} className="rounded-card bg-white p-6 shadow-xs">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-500 font-bold text-white">
                    {indice + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{passo.titulo}</h3>
                  <p className="mt-2 leading-relaxed text-gray-600">{passo.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="funcionalidades" className="bg-white px-4 py-14 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-center text-3xl font-bold">Tudo o que a sua família precisa</h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-gray-600">
              Do lançamento do dia a dia ao plano para quitar as dívidas, em um só lugar — na web
              e no celular.
            </p>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FUNCIONALIDADES.map((item) => (
                <article key={item.titulo} className="rounded-card border border-gray-100 bg-gray-50 p-6">
                  <item.icone size={26} className="text-primary-500" aria-hidden="true" />
                  <h3 className="mt-4 text-lg font-semibold">{item.titulo}</h3>
                  <p className="mt-2 leading-relaxed text-gray-600">{item.texto}</p>
                </article>
              ))}
            </div>
            <p className="mt-8 flex items-center justify-center gap-2 text-center text-sm text-gray-500">
              <CreditCard size={16} aria-hidden="true" />
              Também com contas a pagar e receber, investimentos, listas e notificações.
              <Mic size={16} aria-hidden="true" className="hidden sm:inline" />
            </p>
          </div>
        </section>

        <section id="planos" className="px-4 py-14 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-center text-3xl font-bold">Planos para cada momento</h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-gray-600">
              Comece grátis e evolua quando precisar. Sem fidelidade: cancele quando quiser.
            </p>

            <div className="mt-8 flex justify-center" role="group" aria-label="Período de cobrança">
              <div className="inline-flex rounded-full border border-gray-200 bg-white p-1">
                {(['mensal', 'anual'] as const).map((opcao) => (
                  <button
                    key={opcao}
                    type="button"
                    aria-pressed={periodo === opcao}
                    onClick={() => setPeriodo(opcao)}
                    className={`rounded-full px-5 py-2 text-sm font-semibold capitalize transition-colors ${
                      periodo === opcao
                        ? 'bg-primary-500 text-white'
                        : 'text-gray-600 hover:text-primary-600'
                    }`}
                  >
                    {opcao}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-3">
              {PLANOS_LANDING.map((plano) => (
                <article
                  key={plano.nome}
                  className={`flex flex-col rounded-card bg-white p-6 shadow-xs ${
                    plano.destaque ? 'border-2 border-primary-500 lg:-my-3 lg:py-9' : 'border border-gray-100'
                  }`}
                >
                  {plano.destaque && (
                    <span className="mb-3 w-fit rounded-full bg-accent-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-gray-800">
                      Mais escolhido
                    </span>
                  )}
                  <h3 className="text-xl font-bold">{plano.nome}</h3>
                  <p className="mt-1 text-sm text-gray-600">{plano.descricao}</p>
                  <p className="mt-5">
                    <span className="text-4xl font-bold">{formatarPreco(precoDoPlano(plano, periodo))}</span>
                    <span className="text-gray-500">/{periodo === 'mensal' ? 'mês' : 'ano'}</span>
                  </p>
                  <ul className="mt-6 flex-1 space-y-3 text-sm text-gray-700">
                    {plano.recursos.map((recurso) => (
                      <li key={recurso} className="flex gap-2">
                        <Check size={18} className="shrink-0 text-primary-500" aria-hidden="true" />
                        <span>{recurso}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to="/cadastro"
                    className={`${plano.destaque ? 'btn-primary' : 'btn-secondary'} mt-8 text-center`}
                  >
                    Começar grátis
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="bg-white px-4 py-14 sm:px-6">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center text-3xl font-bold">Perguntas frequentes</h2>
            <div className="mt-10 divide-y divide-gray-200 rounded-card border border-gray-100 bg-gray-50">
              {FAQ.map((item) => (
                <details key={item.pergunta} className="group px-6 py-4">
                  <summary className="cursor-pointer list-none font-semibold marker:hidden">
                    {item.pergunta}
                  </summary>
                  <p className="mt-2 leading-relaxed text-gray-600">{item.resposta}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-primary-500 px-4 py-14 text-center text-white sm:px-6">
          <h2 className="mx-auto max-w-2xl text-3xl font-bold">
            Equilíbrio financeiro para a sua família começa hoje
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-primary-100">
            Crie sua conta gratuita em minutos e receba o primeiro plano de ação da IA.
          </p>
          <Link
            to="/cadastro"
            className="mt-8 inline-block rounded bg-white px-6 py-3 font-semibold text-primary-600 transition-colors hover:bg-primary-100"
          >
            Criar conta grátis
          </Link>
        </section>
      </main>

      <footer className="bg-gray-900 px-4 py-10 text-gray-300 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex items-center gap-2">
            <img src={logo} alt="" className="h-8 w-auto" />
            <span className="font-bold text-white">Equili</span>
          </div>
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
            <Link to="/privacidade" className="hover:text-white">Privacidade</Link>
            <Link to="/termos" className="hover:text-white">Termos de Uso</Link>
            <Link to="/suporte" className="hover:text-white">Suporte</Link>
            <a href="mailto:suporte@equili.com.br" className="hover:text-white">suporte@equili.com.br</a>
          </nav>
        </div>
        <p className="mx-auto mt-6 max-w-6xl text-center text-xs text-gray-500 md:text-left">
          Equili — controle financeiro familiar com IA.
        </p>
      </footer>
    </div>
  )
}
