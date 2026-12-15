import asyncio
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from app import main as main_module
from app.core import dependencies as dependencies_module
from app.core.security import create_password_reset_token, get_password_hash, verify_password
from app.models.usuario import Usuario


@pytest.fixture()
def auth_client():
    engine = create_async_engine(
        "sqlite+aiosqlite://",
        poolclass=StaticPool,
        connect_args={"check_same_thread": False},
    )
    session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async def setup_db() -> None:
        async with engine.begin() as conn:
            await conn.exec_driver_sql(
                """
                CREATE TABLE IF NOT EXISTS usuarios (
                    id TEXT PRIMARY KEY,
                    nome TEXT NOT NULL,
                    email TEXT NOT NULL UNIQUE,
                    senha_hash TEXT NOT NULL,
                    google_id TEXT,
                    apple_id TEXT,
                    telefone TEXT,
                    plano TEXT NOT NULL DEFAULT 'gratuito',
                    consentimento_ia_em TEXT,
                    consentimento_ia_versao TEXT,
                    is_admin INTEGER NOT NULL DEFAULT 0,
                    email_verificado INTEGER NOT NULL DEFAULT 0,
                    ativo INTEGER NOT NULL DEFAULT 1,
                    criado_em TEXT,
                    atualizado_em TEXT
                )
                """
            )
            await conn.exec_driver_sql(
                """
                CREATE TABLE IF NOT EXISTS sessoes (
                    id TEXT PRIMARY KEY,
                    usuario_id TEXT NOT NULL,
                    jti TEXT NOT NULL UNIQUE,
                    criado_em TEXT NOT NULL,
                    expira_em TEXT NOT NULL,
                    revogada_em TEXT,
                    user_agent TEXT,
                    ip TEXT,
                    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
                )
                """
            )
            await conn.exec_driver_sql(
                """
                CREATE TABLE IF NOT EXISTS categorias (
                    id TEXT PRIMARY KEY,
                    usuario_id TEXT NOT NULL,
                    nome TEXT NOT NULL,
                    tipo TEXT NOT NULL,
                    cor TEXT,
                    icone TEXT,
                    ativo INTEGER NOT NULL DEFAULT 1,
                    created_at TEXT,
                    updated_at TEXT,
                    UNIQUE (usuario_id, tipo, nome)
                )
                """
            )

    asyncio.run(setup_db())

    async def override_get_session():
        async with session_factory() as session:
            yield session

    main_module.app.dependency_overrides[dependencies_module.get_session] = override_get_session

    with TestClient(main_module.app) as client:
        yield client, session_factory

    main_module.app.dependency_overrides.clear()
    asyncio.run(engine.dispose())


def _seed_user(session_factory, email: str, senha: str = "Senha123") -> str:
    async def seed() -> str:
        async with session_factory() as session:
            user = Usuario(
                nome="Teste",
                email=email,
                senha_hash=get_password_hash(senha),
                email_verificado=True,
                ativo=True,
            )
            session.add(user)
            await session.commit()
            await session.refresh(user)
            return str(user.id)

    return asyncio.run(seed())


def _senha_hash(session_factory, email: str) -> str:
    async def fetch() -> str:
        async with session_factory() as session:
            user = await session.scalar(select(Usuario).where(Usuario.email == email))
            return user.senha_hash

    return asyncio.run(fetch())


def test_solicitacao_resposta_generica_para_email_existente_e_inexistente(auth_client, monkeypatch):
    client, session_factory = auth_client
    sent = []

    def fake_send(email: str, token: str) -> dict:
        sent.append((email, token))
        return {"id": "mail_reset"}

    import app.api.v1.routes.auth as auth_module

    monkeypatch.setattr(auth_module, "_send_password_reset_email", fake_send, raising=False)

    _seed_user(session_factory, "existe@example.com")

    existente = client.post(
        "/api/v1/auth/solicitar-redefinicao-senha",
        json={"email": "existe@example.com"},
    )
    inexistente = client.post(
        "/api/v1/auth/solicitar-redefinicao-senha",
        json={"email": "naoexiste@example.com"},
    )

    assert existente.status_code == 200, existente.text
    assert inexistente.status_code == 200, inexistente.text
    # Mesma resposta nos dois casos: não revela se o e-mail está cadastrado.
    assert existente.json() == inexistente.json()
    # Mas o e-mail só é enviado para quem tem conta.
    assert [email for email, _ in sent] == ["existe@example.com"]
    assert sent[0][1].startswith("eyJ")


def test_token_valido_troca_senha_e_nao_pode_ser_reusado(auth_client):
    client, session_factory = auth_client
    email = "troca@example.com"
    user_id = _seed_user(session_factory, email)
    token = create_password_reset_token(user_id, email, _senha_hash(session_factory, email))

    response = client.post(
        "/api/v1/auth/redefinir-senha",
        json={"token": token, "nova_senha": "NovaSenha456"},
    )

    assert response.status_code == 200, response.text
    assert verify_password("NovaSenha456", _senha_hash(session_factory, email))

    # Login com a nova senha funciona; com a antiga, não.
    login_nova = client.post(
        "/api/v1/auth/login",
        json={"email": email, "senha": "NovaSenha456"},
    )
    assert login_nova.status_code == 200, login_nova.text
    login_antiga = client.post(
        "/api/v1/auth/login",
        json={"email": email, "senha": "Senha123"},
    )
    assert login_antiga.status_code == 401, login_antiga.text

    # O mesmo token não serve uma segunda vez (vinculado ao hash anterior).
    reuso = client.post(
        "/api/v1/auth/redefinir-senha",
        json={"token": token, "nova_senha": "OutraSenha789"},
    )
    assert reuso.status_code == 401, reuso.text
    assert verify_password("NovaSenha456", _senha_hash(session_factory, email))


def test_token_expirado_e_invalido_falham(auth_client):
    client, session_factory = auth_client
    email = "expirado-reset@example.com"
    user_id = _seed_user(session_factory, email)
    expirado = create_password_reset_token(
        user_id,
        email,
        _senha_hash(session_factory, email),
        expires_delta=timedelta(minutes=-5),
    )

    response = client.post(
        "/api/v1/auth/redefinir-senha",
        json={"token": expirado, "nova_senha": "NovaSenha456"},
    )
    assert response.status_code == 401, response.text

    invalido = client.post(
        "/api/v1/auth/redefinir-senha",
        json={"token": "token-lixo", "nova_senha": "NovaSenha456"},
    )
    assert invalido.status_code == 401, invalido.text
    assert verify_password("Senha123", _senha_hash(session_factory, email))


def test_senha_fraca_e_rejeitada(auth_client):
    client, session_factory = auth_client
    email = "fraca@example.com"
    user_id = _seed_user(session_factory, email)
    token = create_password_reset_token(user_id, email, _senha_hash(session_factory, email))

    for fraca in ("curta1A", "semmaiuscula123", "SemNumero"):
        response = client.post(
            "/api/v1/auth/redefinir-senha",
            json={"token": token, "nova_senha": fraca},
        )
        assert response.status_code == 422, (fraca, response.text)

    assert verify_password("Senha123", _senha_hash(session_factory, email))
