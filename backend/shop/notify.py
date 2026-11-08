"""Sends a push to the owner's phone. Failures never break the customer's request."""
import logging
import requests
from django.conf import settings

log = logging.getLogger(__name__)


def notify_owner(title, message, click_path="/admin/"):
    url = settings.SITE_URL.rstrip("/") + click_path
    if settings.NTFY_TOPIC:
        try:
            requests.post(
                f"https://ntfy.sh/{settings.NTFY_TOPIC}",
                data=message.encode("utf-8"),
                headers={"Title": title.encode("utf-8"), "Click": url, "Priority": "high", "Tags": "moneybag"},
                timeout=6,
            )
        except requests.RequestException as exc:
            log.warning("ntfy failed: %s", exc)
    if settings.TELEGRAM_BOT_TOKEN and settings.TELEGRAM_CHAT_ID:
        try:
            requests.post(
                f"https://api.telegram.org/bot{settings.TELEGRAM_BOT_TOKEN}/sendMessage",
                json={"chat_id": settings.TELEGRAM_CHAT_ID, "text": f"{title}\n{message}\n{url}"},
                timeout=6,
            )
        except requests.RequestException as exc:
            log.warning("telegram failed: %s", exc)
