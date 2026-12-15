import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Eye, EyeOff, ScanFace } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { AppleSignIn, SignInScope } from '@capawesome/capacitor-apple-sign-in'
import api from '@/services/api'
import { biometricLogin, isBiometricReady, saveBiometricCredentials } from '../../services/biometrics'
import { getRefreshToken, saveRefreshToken } from '@/services/secureSession'
import { useAuthStore } from '@/stores/authStore'
import { useBiometricAuth } from '@/hooks/useBiometricAuth'
import { useGoogleAuth } from '@/hooks/useGoogleAuth'
import { parseApiError } from '@/utils/api'
import logo from '@/assets/logo.png'

const IconGoogle = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden>
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
)

const IconApple = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden>
    <path
      fill="currentColor"
      d="M16.36 1.43c0 1.16-.44 2.23-1.31 3.18-.93 1.02-2.02 1.6-3.19 1.5-.14-1.11.42-2.3 1.25-3.15.91-.94 2.22-1.61 3.25-1.53ZM20.58 17.33c-.46 1.06-.68 1.54-1.27 2.48-.82 1.25-1.97 2.82-3.4 2.84-1.27.02-1.6-.82-3.33-.81-1.73.01-2.1.84-3.37.82-1.43-.02-2.52-1.42-3.34-2.68-2.28-3.49-2.52-7.58-1.11-9.76 1-1.55 2.58-2.46 4.07-2.46 1.52 0 2.47.83 3.72.83 1.22 0 1.96-.83 3.72-.83 1.33 0 2.74.72 3.74 1.98-3.29 1.81-2.76 6.5.57 7.59Z"
    />
  </svg>
)

const schema = z.object({
  email: z.string().email('E-mail inválido'),
  senha: z.string().min(1, 'Informe sua senha'),
})
type FormData = z.infer<typeof schema>

export default function LoginPage() {
  const navigate = useNavigate()
  const authenticateWithToken = useAuthStore((s) => s.authenticateWithToken)
  const bootstrapSession = useAuthStore((s) => s.bootstrapSession)
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const { getIdToken, loading: googleLoading } = useGoogleAuth()
  const [appleLoading, setAppleLoading] = useState(false)
  const [bioDisponivel, setBioDisponivel] = useState(false)
  const [bioHabilitado, setBioHabilitado] = useState(false)
  const [biometricReady, setBiometricReady] = useState(false)
  const [biometricLoading, setBiometricLoading] = useState(false)
  const autoBiometricTried = useRef(false)

  const bio = useBiometricAuth()
  const isNative = Capacitor.isNativePlatform()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (!isNative) return
    Promise.all([bio.isDisponivel(), bio.isHabilitado()]).then(([disp, hab]) => {
      setBioDisponivel(disp)
      setBioHabilitado(hab)
    })
  }, [isNative])

  /**
   * Oferece a ativação do Face ID/biometria após qualquer login (e-mail/senha,
   * Google ou Apple). A disponibilidade e o flag são lidos na hora: o estado
   * da tela pode estar defasado e o prompt acaba sendo perdido.
   */
  async function oferecerBiometria(): Promise<void> {
    if (!isNative) return
    try {
      const [disp, hab] = await Promise.all([bio.isDisponivel(), bio.isHabilitado()])
      setBioDisponivel(disp)
      if (!disp || hab) {
        setBioHabilitado(hab)
        return
      }
      const ok = window.confirm('Deseja habilitar o login com Face ID / biometria?')
      if (ok) {
        await bio.habilitar()
        setBioHabilitado(true)
      }
    } catch (err) {
      console.warn('[biometria] falha ao habilitar após login', err)
    }
  }

  async function finalizarLogin(accessToken: string, refreshToken?: string | null) {
    // Persistimos explicitamente o token nativo antes de oferecer biometria.
    // Assim o primeiro acesso por Google/Apple já pode ser restaurado pelo Face ID.
    if (refreshToken) await saveRefreshToken(refreshToken)
    await authenticateWithToken(accessToken)
    // Vale para contas sociais e para e-mail/senha: o botão "Entrar com Face
    // ID" usa o refresh token guardado no Keychain/Keystore via
    // `bootstrapSession`, então não precisamos da senha para ativá-lo.
    await oferecerBiometria()
    navigate('/dashboard', { replace: true })
  }

  async function doLogin(email: string, password: string) {
    setServerError(null)
    try {
      const res = await api.post<{ access_token: string; refresh_token?: string | null }>('/auth/login', { email, senha: password })

      await finalizarLogin(res.data.access_token, res.data.refresh_token)
      try {
        await saveBiometricCredentials(email, password)
      } catch (err) {
        console.error('[biometria] falha ao salvar credenciais', err)
      }
    } catch (e: unknown) {
      const error = e as {
        name?: string
        message?: string
        code?: string
        response?: { status?: number }
        config?: { url?: string }
        request?: { responseURL?: string }
      }
      console.error('[LOGIN_DEBUG]', JSON.stringify({
        name: error.name,
        message: error.message,
        code: error.code,
        responseStatus: error.response?.status ?? null,
        url: error.config?.url ?? error.request?.responseURL ?? null,
      }, null, 2))
      setServerError(parseApiError(e))
    }
  }

  async function onSubmit(data: FormData) {
    await doLogin(data.email, data.senha)
  }

  async function handleBiometricLogin(): Promise<void> {
    if (biometricLoading) return
    setBiometricLoading(true)
    try {
      const creds = await biometricLogin()
      if (creds) {
        await doLogin(creds.username, creds.password)
      }
    } finally {
      setBiometricLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    ;(async () => {
      const temSessaoSalva = (await getRefreshToken()) !== null
      const ready = await isBiometricReady()
      if (!active) return
      setBiometricReady(ready)
      // Com sessão salva no Keychain, a restauração com biometria acontece na
      // abertura do app (bootstrapSession); este gatilho automático cobre o
      // caminho legado de credenciais salvas (e-mail/senha) sem pedir biometria
      // de novo para quem acabou de cancelar na abertura.
      if (ready && !temSessaoSalva && !autoBiometricTried.current) {
        autoBiometricTried.current = true
        setTimeout(() => { void handleBiometricLogin() }, 400)
      }
    })()
    return () => { active = false }
  }, [])

  async function loginComBiometria() {
    setServerError(null)
    const ok = await bio.autenticarComBiometria()
    if (!ok) {
      setServerError('Biometria cancelada ou falhou.')
      return
    }
    try {
      const restored = await bootstrapSession({ autenticarBiometria: false })
      if (!restored) {
        setServerError('Sessão expirada. Faça login com e-mail e senha novamente.')
        return
      }
      navigate('/dashboard', { replace: true })
    } catch {
      setServerError('Sessão expirada. Faça login com e-mail e senha novamente.')
    }
  }

  async function loginGoogle() {
    setServerError(null)
    const { token, error } = await getIdToken()
    if (!token) {
      if (error) setServerError(error)
      return
    }
    try {
      const res = await api.post<{ access_token: string; refresh_token?: string | null }>('/auth/google', { id_token: token })
      await finalizarLogin(res.data.access_token, res.data.refresh_token)
    } catch (e) {
      const detail = (e as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
      console.error('[LOGIN_SOCIAL_DEBUG] google', e)
      setServerError(typeof detail === 'string' ? detail : 'Erro ao entrar com Google. Tente novamente.')
    }
  }

  async function loginApple() {
    setServerError(null)
    setAppleLoading(true)
    try {
      const result = await AppleSignIn.signIn({
        scopes: [SignInScope.Email, SignInScope.FullName],
        redirectUrl: 'https://equili.com.br',
      })
      // A Apple só entrega nome/e-mail na PRIMEIRA autorização do app; enviamos
      // o nome ao backend para preencher `usuarios.nome` no cadastro automático.
      const fullName = [result.givenName, result.familyName].filter(Boolean).join(' ').trim()
      const res = await api.post<{ access_token: string; refresh_token?: string | null }>('/auth/apple', {
        identity_token: result.idToken,
        full_name: fullName || null,
      })
      await finalizarLogin(res.data.access_token, res.data.refresh_token)
    } catch (e) {
      const detail = (e as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
      console.error('[LOGIN_SOCIAL_DEBUG] apple', e)
      setServerError(typeof detail === 'string' ? detail : 'Erro ao entrar com Apple. Tente novamente.')
    } finally {
      setAppleLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src={logo} alt="Equili" className="h-24 w-auto mx-auto" />
          <p className="text-gray-500 mt-1 text-sm">Equilíbrio financeiro para sua família e empresa</p>
        </div>

        <div className="card p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Entrar na conta</h2>

          {isNative && bioDisponivel && bioHabilitado && (
            <button
              onClick={loginComBiometria}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-lg border-2 border-primary-500 text-primary-600 font-semibold hover:bg-primary-50 transition-colors"
            >
              <ScanFace size={20} />
              Entrar com Face ID
            </button>
          )}

          {isNative && (
            <div className="space-y-2">
              <button
                onClick={loginGoogle}
                disabled={googleLoading || appleLoading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                {googleLoading ? <Loader2 size={16} className="animate-spin" /> : <IconGoogle />}
                Continuar com Google
              </button>
              <button
                onClick={loginApple}
                disabled={googleLoading || appleLoading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                {appleLoading ? <Loader2 size={16} className="animate-spin" /> : <IconApple />}
                Continuar com Apple
              </button>
            </div>
          )}

          {isNative && (
            <div className="flex items-center gap-2">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-xs text-gray-400">ou com e-mail</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">E-mail</label>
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

            <div>
              <label htmlFor="senha" className="block text-sm font-medium text-gray-700 mb-1">Senha</label>
              <div className="relative">
                <input
                  id="senha"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={`input-field pr-10 ${errors.senha ? 'border-danger-500 focus:ring-danger-500' : ''}`}
                  placeholder="••••••••"
                  {...register('senha')}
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
              {errors.senha && <p className="mt-1 text-xs text-danger-500">{errors.senha.message}</p>}
              <p className="mt-2 text-right">
                <Link to="/esqueci-senha" className="text-xs text-primary-500 font-medium hover:underline">
                  Esqueci minha senha
                </Link>
              </p>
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
              {isSubmitting ? 'Entrando...' : 'Entrar'}
            </button>
            {biometricReady && (
              <button type="button" onClick={handleBiometricLogin} disabled={biometricLoading}
                className="btn-primary w-full flex items-center justify-center gap-2">
                {biometricLoading ? 'Verificando...' : '🔓 Entrar com biometria'}
              </button>
            )}
          </form>
        </div>

        <p className="text-center text-sm text-gray-500 mt-4">
          Ainda não tem conta?{' '}
          <Link to="/cadastro" className="text-primary-500 font-medium hover:underline">
            Criar conta gratuita
          </Link>
        </p>
        <p className="text-center text-xs text-gray-500 mt-3">
          Ao continuar, você concorda com a{' '}
          <Link to="/privacidade" className="text-primary-500 font-medium hover:underline">
            Política de Privacidade
          </Link>
          .
        </p>
      </div>
    </div>
  )
}
