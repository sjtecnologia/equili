# Equili 🌿

> Controle financeiro familiar com IA — liberdade financeira ao alcance de todos.

Aplicação web (PWA) e apps iOS/Android a partir da mesma base de código, em produção em
[equili.com.br](https://equili.com.br).

---

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Backend | Python 3.12+ · FastAPI · SQLAlchemy 2 async · Alembic |
| Frontend | React 18 · Vite 7 · TypeScript · Tailwind CSS 4 |
| Mobile | Capacitor 8 (iOS e Android) a partir do frontend web |
| Banco | PostgreSQL 16 |
| IA | OpenRouter (modelos gratuitos `:free`), com consentimento explícito do usuário |
| Auth | JWT (access token em memória + refresh em httpOnly cookie; no app nativo, refresh no Keychain/Keystore) · login social Google/Apple · biometria |
| E-mail | Resend (verificação de e-mail, recuperação de senha, convites) |
| Assinaturas | RevenueCat + IAP no iOS; checkout web via gateway configurável (`PAYMENT_GATEWAY`) |

---

## Pré-requisitos

- Python 3.12+
- Node.js 22 (o Vite 7 exige Node 20.19+ ou 22.12+)
- PostgreSQL 16 rodando localmente
- Conta no [OpenRouter](https://openrouter.ai) (para gerar a API key — modelos `:free` são gratuitos)

---

## Setup rápido

### 1 · Variáveis de ambiente

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edite `backend/.env` com seus valores reais (especialmente `DATABASE_URL`, `SECRET_KEY` e
`OPENROUTER_API_KEY`). No frontend, mantenha apenas variáveis `VITE_` (públicas por definição
do Vite). Se usar login social, configure também `GOOGLE_CLIENT_ID` e
`APPLE_ALLOWED_AUDIENCES` no backend. Para rate limiting distribuído (multi-instância),
configure também `REDIS_URL`. O link de recuperação de senha usa `FRONTEND_URL` como base,
assim como o de verificação de e-mail.

### 2 · Criar o banco de dados

```bash
psql -U postgres -c "CREATE DATABASE equili;"
```

### 3 · Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt   # produção + testes/lint (só produção: requirements.txt)

# Rodar migrações
alembic upgrade head

# Iniciar servidor
uvicorn app.main:app --reload --port 8000
```

### 4 · Frontend

```bash
cd frontend
npm ci
npm run dev
```

### Ou tudo de uma vez (macOS / Linux)

```bash
chmod +x run_dev.sh
./run_dev.sh
```

### Apps iOS/Android (Capacitor)

```bash
cd frontend
npm run cap:sync      # build web + sincroniza os projetos nativos
npm run cap:ios       # abre no Xcode
npm run cap:android   # abre no Android Studio
```

---

## Acessos locais

| Serviço | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:8000 |
| Docs API | http://localhost:8000/docs |

---

## Testes e CI

```bash
# Backend (pytest, banco SQLite em memória — não precisa do PostgreSQL)
cd backend && pip install -r requirements-dev.txt
python -m pytest -q tests

# Frontend
cd frontend
npm run lint
npm test          # vitest em modo run
npm run build     # tsc -b && vite build
```

Workflows do GitHub Actions (`.github/workflows/`):

- `backend-tests.yml` — pytest em Python 3.12 e 3.13
- `frontend-ci.yml` — lint, testes e build do frontend em Node 22
- `secret-scan.yml` — gitleaks

Todos rodam em push na `main` e em pull requests.

---

## Estrutura do projeto

```
equili/
├── backend/
│   ├── app/
│   │   ├── api/v1/routes/   # auth, rendas, dividas, contas_pagar/receber, cartoes,
│   │   │                    # familia, investimentos, chat, voz, nfs, planos, assinaturas…
│   │   ├── core/            # config, security, dependencies, planos
│   │   ├── db/              # base, session
│   │   ├── models/          # SQLAlchemy models
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── services/        # OpenRouter, gateways de pagamento, consentimento IA…
│   │   └── main.py
│   ├── alembic/             # migrações
│   ├── tests/               # pytest
│   ├── requirements.txt     # dependências de produção
│   └── requirements-dev.txt # produção + testes/lint
├── frontend/
│   ├── src/
│   │   ├── components/      # layout (AppLayout, Sidebar, BottomNav), ai, planos, voice…
│   │   ├── pages/           # auth, dashboard, renda, dividas, contas-*, familia,
│   │   │                    # investimentos, plano-de-acao, chat, planos, onboarding…
│   │   ├── services/        # api.ts (Axios), iap.ts (RevenueCat), biometria…
│   │   ├── stores/          # authStore (Zustand)
│   │   └── lib/schemas/     # schemas zod dos formulários
│   ├── android/             # projeto Capacitor Android
│   ├── ios/                 # projeto Capacitor iOS
│   └── capacitor.config.ts
├── docs/                    # prd, architecture, ux-spec, deploy-checklist, dev-guide…
├── .github/workflows/       # CI (backend, frontend, secret scan)
├── .env.example
└── run_dev.sh
```

---

## Planos e assinaturas

| Recurso | Gratuito | Premium (R$ 19,90/mês) | Pro / Família (R$ 34,90/mês) |
|---------|----------|------------------------|------------------------------|
| Dívidas ativas | 3 | Ilimitado | Ilimitado |
| Cartões de crédito | 1 | Ilimitado | Ilimitado |
| Plano de Ação IA | 3/mês | Ilimitado | Ilimitado + prioridade |
| Chat IA | 15 msgs/mês | Ilimitado | Ilimitado |
| Investimentos | ❌ | ✅ | ✅ |
| Contas bancárias | ❌ | ✅ | ✅ |
| Assistente de voz | ❌ | ✅ | ✅ |
| Exportação Excel | ❌ | ✅ | ✅ |
| Relatório detalhado | ❌ | ✅ | ✅ + avançados |
| NFS-e | ❌ | ❌ | ✅ |
| Família (membros) | 1 | 2 | 6 |

Fonte da verdade: `backend/app/core/planos.py`. Endpoints `GET /planos` e `GET /planos/me`.
Recursos pagos respondem `402`; cotas de volume respondem `429`. Detalhes na página `/planos` do app.

> **Assinaturas no iOS** são via RevenueCat + IAP da App Store, com sincronização por webhook.
> **Na web**, o checkout (PIX/cartão) passa pelo gateway configurado em `PAYMENT_GATEWAY`
> (em desenvolvimento, o gateway `mock` simula o checkout — veja `docs/gateway-pagamentos.md`).

---

## Contribuindo

1. Fork + branch (`feat/minha-feature`)
2. Commits semânticos (`feat:`, `fix:`, `chore:`)
3. Rode lint/testes/build (seção acima) antes de abrir o PR
4. Abra um PR descritivo

---

## Licença

MIT
