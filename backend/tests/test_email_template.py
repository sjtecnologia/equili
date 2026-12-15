"""Template, remetente e payload dos e-mails transacionais."""

import sys
import types

from app.services import email_template
from app.services.email_template import (
    extract_email_address,
    normalize_email_from,
    render_email,
    send_transactional_email,
)


def test_normalize_email_from_adiciona_nome():
    assert normalize_email_from("suporte@equili.com.br") == "Equili <suporte@equili.com.br>"


def test_normalize_email_from_preserva_nome_existente():
    valor = "Equili Suporte <suporte@equili.com.br>"
    assert normalize_email_from(valor) == valor


def test_normalize_email_from_nome_customizado_e_vazio():
    assert normalize_email_from("a@b.com", "Minha Marca") == "Minha Marca <a@b.com>"
    assert normalize_email_from("a@b.com", "") == "a@b.com"
    assert normalize_email_from("") == ""


def test_extract_email_address():
    assert extract_email_address("Equili <suporte@equili.com.br>") == "suporte@equili.com.br"
    assert extract_email_address("suporte@equili.com.br") == "suporte@equili.com.br"


def test_render_email_html_e_texto():
    html, texto = render_email(
        title="Confirme seu e-mail",
        paragraphs=["Olá, <script>alert(1)</script>!"],
        cta_label="Confirmar e-mail",
        cta_url="https://equili.com.br/verificar-email?token=abc&x=1",
        support_email="suporte@equili.com.br",
    )
    # HTML: botão, link alternativo, rodapé e escape de valores interpolados.
    assert "Confirmar e-mail" in html
    assert "https://equili.com.br/verificar-email?token=abc&amp;x=1" in html
    assert "suporte@equili.com.br" in html
    assert "<script>" not in html
    assert "&lt;script&gt;" in html
    # Texto: equivalente, sem tags.
    assert "Confirmar e-mail: https://equili.com.br/verificar-email?token=abc&x=1" in texto
    assert "<p" not in texto
    assert "Se você não solicitou" in texto


def test_send_transactional_email_payload(monkeypatch):
    capturado = {}
    fake_resend = types.SimpleNamespace(
        api_key=None,
        Emails=types.SimpleNamespace(
            send=lambda payload: capturado.update(payload) or {"id": "email-123"}
        ),
    )
    monkeypatch.setitem(sys.modules, "resend", fake_resend)
    monkeypatch.setattr(email_template.settings, "RESEND_API_KEY", "re_teste")
    monkeypatch.setattr(email_template.settings, "EMAIL_FROM", "suporte@equili.com.br")
    monkeypatch.setattr(email_template.settings, "EMAIL_FROM_NAME", "Equili")

    resultado = send_transactional_email(
        to="usuario@exemplo.com",
        subject="Redefina sua senha do Equili",
        title="Redefina sua senha",
        paragraphs=["Recebemos um pedido para redefinir sua senha."],
        cta_label="Redefinir senha",
        cta_url="https://equili.com.br/redefinir-senha?token=xyz",
        log_label="redefinição de senha",
    )

    assert resultado == {"id": "email-123"}
    assert capturado["from"] == "Equili <suporte@equili.com.br>"
    assert capturado["reply_to"] == "suporte@equili.com.br"
    assert capturado["to"] == ["usuario@exemplo.com"]
    assert capturado["subject"] == "Redefina sua senha do Equili"
    assert "Redefinir senha" in capturado["html"]
    assert "https://equili.com.br/redefinir-senha?token=xyz" in capturado["text"]


def test_send_sem_api_key_pula_envio(monkeypatch):
    monkeypatch.setattr(email_template.settings, "RESEND_API_KEY", "")
    resultado = send_transactional_email(
        to="usuario@exemplo.com",
        subject="Assunto",
        title="Título",
        paragraphs=["Texto."],
        cta_label="Abrir",
        cta_url="https://equili.com.br",
        log_label="teste",
    )
    assert resultado == {"id": "dev-skip"}
