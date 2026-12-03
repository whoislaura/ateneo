"""Sube a la demo cada PDF de una carpeta con su JSON de metadatos homónimo.

Uso: python3 subir_corpus.py CARPETA [URL_API]
Pide correo y contraseña de un profesor o administrador. Si el documento ya existe (409),
lo reemplaza con PUT. Salta los PDF que superan el límite de subida.
"""

import hashlib
import json
import sys
import time
import uuid
from getpass import getpass
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

LIMIT = 20 * 1024 * 1024
folder = Path(sys.argv[1])
base = (sys.argv[2] if len(sys.argv) > 2 else "https://iustitia-api.onrender.com").rstrip("/")
api = base + "/api/v1"


def send(method, path, data=None, headers=None, timeout=600):
    try:
        with urlopen(Request(api + path, data=data, headers=headers or {}, method=method),
                     timeout=timeout) as r:
            raw = r.read()
            return r.status, json.loads(raw) if raw else None
    except HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except ValueError:
            return e.code, {"error": {"message": raw[:200].decode("utf-8", "replace")}}


def multipart(fields, pdf):
    boundary = uuid.uuid4().hex
    parts = []
    for name, value in fields.items():
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n'
                     f"{value}\r\n".encode())
    parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; '
                 f'filename="{pdf.name}"\r\nContent-Type: application/pdf\r\n\r\n'.encode())
    parts += [pdf.read_bytes(), f"\r\n--{boundary}--\r\n".encode()]
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


pairs = [(p, p.with_suffix(".json")) for p in sorted(folder.glob("*.pdf"))]
pairs = [(p, j) for p, j in pairs if j.exists()]
if not pairs:
    sys.exit(f"No hay parejas PDF + JSON en {folder}")
print(f"{len(pairs)} documento(s) en {folder}")

for attempt in range(8):  # despierta la API si estaba dormida
    try:
        if send("GET", "/health", timeout=60)[0] == 200:
            break
    except OSError:
        pass
    time.sleep(10)

body = json.dumps({"email": input("Correo (profe o admin): ").strip(),
                   "password": getpass("Contraseña: ")}).encode()
status, login = send("POST", "/auth/login", body, {"Content-Type": "application/json"})
if status != 200:
    sys.exit(f"Login falló ({status}): {login['error']['message']}")
auth = {"Authorization": f"Bearer {login['access_token']}"}

ok = failed = 0
for pdf, meta_path in pairs:
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    doc_id = meta["document_id"]
    if pdf.stat().st_size > LIMIT:
        print(f"SALTADO  {doc_id}: {pdf.stat().st_size / 2**20:.1f} MB supera 20 MB")
        failed += 1
        continue
    fields = {k: meta[k] for k in ("title", "year", "subject", "topic")}
    start = time.time()
    data, ctype = multipart({"document_id": doc_id, **fields}, pdf)
    status, out = send("POST", "/documents", data, {**auth, "Content-Type": ctype})
    action = "subido"
    if status == 409:
        # La versión es el SHA-256 del PDF: si coincide, ya está cargado tal cual.
        current = send("GET", f"/documents/{doc_id}", headers=auth)[1] or {}
        if current.get("version") == hashlib.sha256(pdf.read_bytes()).hexdigest():
            ok += 1
            print(f"YA ESTÁ  {doc_id}: misma versión, no se vuelve a subir")
            continue
        data, ctype = multipart(fields, pdf)
        status, out = send("PUT", f"/documents/{doc_id}", data, {**auth, "Content-Type": ctype})
        action = "reemplazado"
    took = time.time() - start
    if status in (200, 201):
        ok += 1
        extra = f", páginas sin texto: {len(out.get('no_text_pages') or [])}" if out else ""
        print(f"OK       {doc_id} {action} en {took:.0f} s ({out.get('status') if out else ''}{extra})")
    else:
        failed += 1
        print(f"ERROR    {doc_id}: HTTP {status} - {out['error']['message']}")

send("POST", "/auth/logout", b"{}", {**auth, "Content-Type": "application/json"})
print(f"\nTerminado: {ok} correctos, {failed} con problemas.")
