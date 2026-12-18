"""Verify one synthetic quote. No mailbox writes or message deletion."""
import hashlib
import imaplib
import json
import re
import smtplib
import ssl
import sys
import time
from email import policy
from email.parser import BytesParser
from email.utils import getaddresses


def require(condition):
    if not condition:
        raise ValueError("Check failed")


def verify(raw, probe):
    message = BytesParser(policy=policy.default).parsebytes(raw)
    marker = probe["marker"]
    for field, key in [("To", "recipient"), ("From", "sender")]:
        addresses = getaddresses(message.get_all(field, []))
        require([addr for _, addr in addresses] == [probe[key]])
    require(not any(message.get_all(k) for k in ("Cc", "Bcc", "Resent-To", "Resent-Cc", "Resent-Bcc")))
    require(marker in str(message["Subject"]))
    html = message.get_body(preferencelist=("html",)).get_content()
    require(marker in html and "cid:design-screenshot" in html)
    parts = {part.get_content_type(): part for part in message.walk()}
    pdf = parts["application/pdf"].get_payload(decode=True)
    require(pdf.startswith(b"%PDF-") and b"%%EOF" in pdf and marker.encode() in pdf)
    cents = probe["totalCents"]
    require(isinstance(cents, int) and cents > 0)
    amount = f"{cents // 100}.{cents % 100:02d}"
    require(("$" + amount).encode() in pdf and amount in html.replace(",", ""))
    image = parts["image/jpeg"].get_payload(decode=True)
    require(image.startswith(b"\xff\xd8") and str(parts["image/jpeg"]["Content-ID"]) == "<design-screenshot>")
    return [hashlib.sha256(blob).digest() for blob in (pdf, image)]


def main():
    probe = json.load(sys.stdin)
    raw = probe["source"].encode("utf-8")
    expected = verify(raw, probe)
    if sys.argv[1:] == ["--dry-run"]:
        print("PASS: local SMTP, recipient, HTML, quote PDF and inline JPEG. No external delivery.")
        return
    require(sys.argv[1:] in (["--send"], ["--smtp-only"]))
    cfg = probe["config"]
    address = probe["recipient"]
    port = int(cfg["port"])
    require(port in (465, 587))
    tls = ssl.create_default_context()

    def submit():
        client = (smtplib.SMTP_SSL(cfg["host"], port, context=tls, timeout=12)
                  if port == 465 else smtplib.SMTP(cfg["host"], port, timeout=12))
        with client:
            if port == 587:
                client.starttls(context=tls)
            client.login(cfg["user"], cfg["password"])
            client.sendmail(probe["sender"], [address], raw)
            print("SMTP accepted:", probe["marker"], flush=True)

    if sys.argv[1:] == ["--smtp-only"]:
        submit()
        return
    print("Checking read-only IMAP access.", flush=True)
    with imaplib.IMAP4_SSL(cfg["inbox"], 993, ssl_context=tls, timeout=12) as inbox:
        inbox.login(address, cfg["inboxPassword"])
        require(inbox.select("INBOX", readonly=True)[0] == "OK")

        def search():
            status, data = inbox.uid("search", None, "HEADER", "Subject", probe["marker"])
            require(status == "OK")
            return data[0].split()

        require(not search())
        print("IMAP ready. Sending one test quote.", flush=True)
        started = time.monotonic()
        submit()
        print("Waiting for the matching message in INBOX.", flush=True)
        while time.monotonic() - started < 60:
            matches = search()
            if matches:
                require(len(matches) == 1)
                status, data = inbox.uid("fetch", matches[0], "(BODY.PEEK[])")
                require(status == "OK" and verify(data[0][1], probe) == expected)
                elapsed = time.monotonic() - started
                print(f"PASS: received matching quote, PDF and JPEG in {elapsed:.1f}s.")
                return
            time.sleep(3)
        raise TimeoutError("Missing quote")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Delivery check failed ({type(error).__name__}). No automatic resend.", file=sys.stderr)
        sys.exit(1)
