"""Resume el corpus cargado en la demo (usa una cuenta de profesor o administrador)."""

import json
import sys
from collections import Counter
from getpass import getpass
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BASE = "https://ateneo-web.onrender.com/api/v1"


def call(path, body=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode() if body is not None else None
    try:
        with urlopen(Request(BASE + path, data=data, headers=headers), timeout=150) as r:
            raw = r.read()
            return r.status, json.loads(raw) if raw else None
    except HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except ValueError:  # Render devuelve HTML (502/503) mientras despierta la API
            return e.code, {"error": {"code": "?", "message": raw[:200].decode("utf-8", "replace")}}


email = input("Correo (profe o admin): ").strip()
status, body = call("/auth/login", {"email": email, "password": getpass("Contraseña: ")})
if status != 200:
    sys.exit(f"Login falló ({status}): {body['error']['message']}")
token, role = body["access_token"], body["user"]["role"]

status, docs = call("/documents?include_retired=true", token=token)
if status != 200:
    sys.exit(f"No se pudo listar ({status}): {docs['error']['message']}")
print(f"\nDocumentos: {len(docs)}")
print("Por estado:", dict(Counter(d["status"] for d in docs)))
print("Por año:", dict(sorted(Counter(d["year"] for d in docs).items())))
subjects = Counter((d["year"], d["subject"]) for d in docs)
print(f"Asignaturas: {len(subjects)}")
for (year, subject), n in sorted(subjects.items()):
    print(f"  {year}.º  {subject}: {n}")
if docs:
    last = max(docs, key=lambda d: d["updated_at"])
    print("Última actualización:", last["updated_at"], "-", last["title"][:60])

if role == "admin":
    status, stats = call("/admin/stats", token=token)
    if status == 200:
        d = stats["documents"]
        print(f"\nPáginas: {d['pages']} (sin texto: {d['pages_without_text']})")
call("/auth/logout", {}, token)
