"""E-mails transacionais do Equili (via Resend).

Centraliza remetente, template HTML/texto e envio para que verificação de
e-mail, recuperação de senha e convite de família tenham a mesma identidade
e as boas práticas de entregabilidade: nome de exibição no remetente,
versão em texto puro, reply-to e rodapé com identificação.
"""

import html
import logging
import re

from app.core.config import settings

logger = logging.getLogger(__name__)

_COR_MARCA = "#2E7D5E"
_COR_TEXTO = "#1f2937"
_COR_TEXTO_SUAVE = "#6b7280"
_COR_FUNDO = "#f3f6f4"
_COR_BORDA = "#e5e7eb"


def extract_email_address(value: str) -> str:
    """Extrai o endereço puro de ``Nome <endereco>`` (ou devolve o valor)."""
    match = re.search(r"<([^<>]+)>", value or "")
    return (match.group(1) if match else (value or "")).strip()


def normalize_email_from(value: str, display_name: str = "Equili") -> str:
    """Garante nome de exibição no remetente sem quebrar valores existentes.

    - ``suporte@equili.com.br`` -> ``Equili <suporte@equili.com.br>``
    - ``Equili <suporte@equili.com.br>`` -> inalterado
    - nome de exibição vazio -> só o endereço
    """
    value = (value or "").strip()
    if not value or "<" in value:
        return value
    nome = (display_name or "").strip()
    return f"{nome} <{value}>" if nome else value


def render_email(
    *,
    title: str,
    paragraphs: list[str],
    cta_label: str,
    cta_url: str,
    support_email: str,
) -> tuple[str, str]:
    """Renderiza (html, texto) do e-mail. Parágrafos são texto puro."""
    titulo = html.escape(title)
    url = html.escape(cta_url, quote=True)
    rotulo = html.escape(cta_label)
    suporte = html.escape(support_email)
    paragrafos_html = "\n".join(
        f'<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:{_COR_TEXTO};">'
        f"{html.escape(paragrafo)}</p>"
        for paragrafo in paragraphs
    )

    html_body = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titulo}</title></head>
<body style="margin:0;padding:0;background-color:{_COR_FUNDO};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:{_COR_FUNDO};padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background-color:#ffffff;border:1px solid {_COR_BORDA};border-radius:12px;">
<tr><td style="padding:28px 32px 8px;">
<p style="margin:0;font-size:22px;font-weight:bold;color:{_COR_MARCA};">Equili</p>
<p style="margin:4px 0 0;font-size:13px;color:{_COR_TEXTO_SUAVE};">Equilíbrio financeiro para sua família</p>
</td></tr>
<tr><td style="padding:16px 32px 8px;">
<h1 style="margin:0 0 16px;font-size:19px;line-height:1.35;color:{_COR_TEXTO};">{titulo}</h1>
{paragrafos_html}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;">
<tr><td style="background-color:{_COR_MARCA};border-radius:8px;">
<a href="{url}" style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">{rotulo}</a>
</td></tr>
</table>
<p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:{_COR_TEXTO_SUAVE};">
Se o botão não funcionar, copie e cole este endereço no navegador:</p>
<p style="margin:0 0 8px;font-size:13px;line-height:1.5;word-break:break-all;">
<a href="{url}" style="color:{_COR_MARCA};">{url}</a></p>
</td></tr>
<tr><td style="padding:16px 32px 28px;border-top:1px solid {_COR_BORDA};">
<p style="margin:0;font-size:12px;line-height:1.6;color:{_COR_TEXTO_SUAVE};">
Equili — <a href="https://equili.com.br" style="color:{_COR_MARCA};">equili.com.br</a>
· Suporte: <a href="mailto:{suporte}" style="color:{_COR_MARCA};">{suporte}</a><br>
Você recebeu este e-mail porque uma ação foi solicitada para a sua conta.
Se você não solicitou, pode ignorar esta mensagem.</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>"""

    linhas_texto = [
        "Equili — Equilíbrio financeiro para sua família",
        "",
        title,
        "",
        *paragraphs,
        "",
        f"{cta_label}: {cta_url}",
        "",
        "—",
        f"Equili · equili.com.br · Suporte: {support_email}",
        "Você recebeu este e-mail porque uma ação foi solicitada para a sua conta.",
        "Se você não solicitou, pode ignorar esta mensagem.",
    ]
    return html_body, "\n".join(linhas_texto)


def send_transactional_email(
    *,
    to: str,
    subject: str,
    title: str,
    paragraphs: list[str],
    cta_label: str,
    cta_url: str,
    log_label: str,
) -> dict:
    """Envia um e-mail transacional; nunca levanta exceção para o chamador."""
    remetente = normalize_email_from(settings.EMAIL_FROM, settings.EMAIL_FROM_NAME)
    suporte = extract_email_address(remetente)
    html_body, text_body = render_email(
        title=title,
        paragraphs=paragraphs,
        cta_label=cta_label,
        cta_url=cta_url,
        support_email=suporte,
    )
    payload = {
        "from": remetente,
        "to": [to],
        "reply_to": suporte,
        "subject": subject,
        "html": html_body,
        "text": text_body,
    }

    if not settings.RESEND_API_KEY:
        logger.info(
            "[email] API key do Resend ausente; envio de %s ignorado para %s", log_label, to
        )
        return {"id": "dev-skip"}

    try:
        import resend

        resend.api_key = settings.RESEND_API_KEY
        return resend.Emails.send(payload)
    except Exception as exc:  # pragma: no cover - depende de serviço externo  # noqa: BLE001
        logger.warning("[email] falha ao enviar e-mail de %s para %s: %s", log_label, to, exc)
        return {"id": "send-failed"}
