import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, CheckCircle2, AlertCircle, MailCheck } from 'lucide-react'
import api from '@/services/api'
import { parseApiError } from '@/utils/api'
import logo from '@/assets/logo.png'

const schema = z.object({
  email: z.string().email('E-mail inválido'),
})
type FormData = z.infer<typeof schema>

type Estado = 'verificando' | 'sucesso' | 'erro'

export default function VerificarEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [estado, setEstado] = useState<Estado>(token ? 'verificando' : 'erro')
  const [mensagem, setMensagem] = useState<string | null>(
    token ? null : 'Este link está incompleto. Solicite um novo e-mail de verificação abaixo.',
  )
  const [reenviado, setReenviado] = useState<string | null>(null)
  const [reenvioError, setReenvioError] = useState<string | null>(null)
  const tokenTentado = useRef<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (!token || tokenTentado.current === token) return
    tokenTentado.current = token
    api
      .post('/auth/verificar-email', { token })
      .then((res) => {
        setMensagem(res.data?.message ?? 'E-mail verificado com sucesso.')
        setEstado('sucesso')
      })
      .catch((err) => {
        setMensagem(parseApiError(err))
        setEstado('erro')
      })
  }, [token])

  async function onReenviar(data: FormData) {
    setReenvioError(null)
    try {
      const res = await api.post('/auth/reenviar-verificacao', data)
      setReenviado(
        res.data?.message ??
          'Se o endereço estiver cadastrado e ainda não estiver verificado, um novo e-mail foi enviado.',
      )
    } catch (err) {
      setReenvioError(parseApiError(err))
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src={logo} alt="Equili" className="h-24 w-auto mx-auto" />
          <p className="text-gray-500 mt-1 text-sm">Confirme seu e-mail para ativar a conta</p>
        </div>

        <div className="card p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Verificar e-mail</h2>

          <div aria-live="polite">
            {estado === 'verificando' && (
              <p className="flex items-center gap-2 text-sm text-gray-600">
                <Loader2 size={18} className="animate-spin text-primary-500 shrink-0" />
                Verificando seu e-mail...
              </p>
            )}

            {estado === 'sucesso' && (
              <div className="space-y-4 text-sm text-gray-600">
                <p className="flex items-start gap-2">
                  <CheckCircle2 size={18} className="text-primary-500 shrink-0 mt-0.5" />
                  {mensagem}
                </p>
                <Link to="/login" className="btn-primary w-full flex items-center justify-center">
                  Entrar na minha conta
                </Link>
              </div>
            )}

            {estado === 'erro' && (
              <div className="space-y-4">
                <p className="flex items-start gap-2 text-sm text-gray-600">
                  <AlertCircle size={18} className="text-danger-500 shrink-0 mt-0.5" />
                  {mensagem}
                </p>

                {reenviado ? (
                  <div className="space-y-3 text-sm text-gray-600">
                    <p className="flex items-start gap-2">
                      <MailCheck size={18} className="text-primary-500 shrink-0 mt-0.5" />
                      {reenviado}
                    </p>
                    <p>Não chegou? Confira a caixa de spam ou tente novamente em alguns minutos.</p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit(onReenviar)} noValidate className="space-y-4">
                    <p className="text-sm text-gray-500">
                      Informe o e-mail da sua conta e enviaremos um novo link de verificação.
                    </p>
                    <div>
                      <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                        E-mail
                      </label>
                      <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        className={`input-field ${errors.email ? 'border-danger-500 focus:ring-danger-500' : ''}`}
                        placeholder="seu@email.com"
                        {...register('email')}
                      />
                      {errors.email && (
                        <p className="mt-1 text-xs text-danger-500">{errors.email.message}</p>
                      )}
                    </div>

                    {reenvioError && (
                      <div className="rounded-lg bg-danger-100 border border-danger-200 px-3 py-2 text-sm text-danger-500">
                        {reenvioError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="btn-primary w-full flex items-center justify-center gap-2"
                    >
                      {isSubmitting && <Loader2 size={16} className="animate-spin" />}
                      {isSubmitting ? 'Enviando...' : 'Reenviar e-mail de verificação'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-sm text-gray-500 mt-4">
          <Link to="/login" className="text-primary-500 font-medium hover:underline">
            Voltar para o login
          </Link>
        </p>
      </div>
    </div>
  )
}
