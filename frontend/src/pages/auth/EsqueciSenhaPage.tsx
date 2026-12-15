import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, MailCheck } from 'lucide-react'
import api from '@/services/api'
import { parseApiError } from '@/utils/api'
import logo from '@/assets/logo.png'

const schema = z.object({
  email: z.string().email('E-mail inválido'),
})
type FormData = z.infer<typeof schema>

export default function EsqueciSenhaPage() {
  const [serverError, setServerError] = useState<string | null>(null)
  const [enviado, setEnviado] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  async function onSubmit(data: FormData) {
    setServerError(null)
    try {
      await api.post('/auth/solicitar-redefinicao-senha', data)
      setEnviado(true)
    } catch (err) {
      setServerError(parseApiError(err))
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src={logo} alt="Equili" className="h-24 w-auto mx-auto" />
          <p className="text-gray-500 mt-1 text-sm">Recupere o acesso à sua conta</p>
        </div>

        <div className="card p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Esqueci minha senha</h2>

          {enviado ? (
            <div className="space-y-3 text-sm text-gray-600">
              <p className="flex items-start gap-2">
                <MailCheck size={18} className="text-primary-500 shrink-0 mt-0.5" />
                Se o endereço estiver cadastrado, você receberá um e-mail com um link para
                redefinir a senha. O link vale por 60 minutos.
              </p>
              <p>Não chegou? Confira a caixa de spam ou tente novamente em alguns minutos.</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-500">
                Informe o e-mail da sua conta e enviaremos um link para você criar uma nova senha.
              </p>
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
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
                  {errors.email && <p className="mt-1 text-xs text-danger-500">{errors.email.message}</p>}
                </div>

                {serverError && (
                  <div className="rounded-lg bg-danger-100 border border-danger-200 px-3 py-2 text-sm text-danger-500">
                    {serverError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary w-full flex items-center justify-center gap-2"
                >
                  {isSubmitting && <Loader2 size={16} className="animate-spin" />}
                  {isSubmitting ? 'Enviando...' : 'Enviar link de recuperação'}
                </button>
              </form>
            </>
          )}
        </div>

        <p className="text-center text-sm text-gray-500 mt-4">
          Lembrou a senha?{' '}
          <Link to="/login" className="text-primary-500 font-medium hover:underline">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  )
}
