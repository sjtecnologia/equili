import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Eye, EyeOff, CheckCircle2 } from 'lucide-react'
import api from '@/services/api'
import { parseApiError } from '@/utils/api'
import logo from '@/assets/logo.png'

const schema = z
  .object({
    nova_senha: z
      .string()
      .min(8, 'Mínimo 8 caracteres')
      .regex(/[A-Z]/, 'Deve ter pelo menos uma letra maiúscula')
      .regex(/[0-9]/, 'Deve ter pelo menos um número'),
    confirmar_senha: z.string(),
  })
  .refine((data) => data.nova_senha === data.confirmar_senha, {
    message: 'As senhas não conferem',
    path: ['confirmar_senha'],
  })
type FormData = z.infer<typeof schema>

export default function RedefinirSenhaPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [concluido, setConcluido] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  async function onSubmit(data: FormData) {
    if (!token) return
    setServerError(null)
    try {
      await api.post('/auth/redefinir-senha', { token, nova_senha: data.nova_senha })
      setConcluido(true)
    } catch (err) {
      setServerError(parseApiError(err))
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src={logo} alt="Equili" className="h-24 w-auto mx-auto" />
          <p className="text-gray-500 mt-1 text-sm">Crie uma nova senha para sua conta</p>
        </div>

        <div className="card p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Redefinir senha</h2>

          {concluido ? (
            <div className="space-y-4 text-sm text-gray-600">
              <p className="flex items-start gap-2">
                <CheckCircle2 size={18} className="text-primary-500 shrink-0 mt-0.5" />
                Senha redefinida com sucesso. Por segurança, suas sessões anteriores foram
                encerradas.
              </p>
              <Link to="/login" className="btn-primary w-full flex items-center justify-center">
                Entrar com a nova senha
              </Link>
            </div>
          ) : !token ? (
            <div className="space-y-4 text-sm text-gray-600">
              <p>
                Este link está incompleto. Solicite um novo link de recuperação para continuar.
              </p>
              <Link to="/esqueci-senha" className="btn-primary w-full flex items-center justify-center">
                Solicitar novo link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              <div>
                <label htmlFor="nova_senha" className="block text-sm font-medium text-gray-700 mb-1">
                  Nova senha
                </label>
                <div className="relative">
                  <input
                    id="nova_senha"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className={`input-field pr-10 ${errors.nova_senha ? 'border-danger-500 focus:ring-danger-500' : ''}`}
                    placeholder="Mín. 8 chars, 1 maiúscula, 1 número"
                    {...register('nova_senha')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.nova_senha && (
                  <p className="mt-1 text-xs text-danger-500">{errors.nova_senha.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="confirmar_senha" className="block text-sm font-medium text-gray-700 mb-1">
                  Confirmar nova senha
                </label>
                <input
                  id="confirmar_senha"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`input-field ${errors.confirmar_senha ? 'border-danger-500 focus:ring-danger-500' : ''}`}
                  placeholder="Repita a nova senha"
                  {...register('confirmar_senha')}
                />
                {errors.confirmar_senha && (
                  <p className="mt-1 text-xs text-danger-500">{errors.confirmar_senha.message}</p>
                )}
              </div>

              {serverError && (
                <div className="rounded-lg bg-danger-100 border border-danger-200 px-3 py-2 text-sm text-danger-500">
                  {serverError}{' '}
                  <Link to="/esqueci-senha" className="font-medium underline">
                    Solicitar novo link
                  </Link>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                {isSubmitting && <Loader2 size={16} className="animate-spin" />}
                {isSubmitting ? 'Salvando...' : 'Salvar nova senha'}
              </button>
            </form>
          )}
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
