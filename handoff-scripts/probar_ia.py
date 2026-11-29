"""Hace una consulta real en la demo: python3 probar_ia.py [breve|desarrollada] ["pregunta"]."""

import json
import sys
import time
from getpass import getpass
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BASE = "https://ateneo-web.onrender.com/api/v1"
MODE = sys.argv[1] if len(sys.argv) > 1 else "breve"
QUESTION = sys.argv[2] if len(sys.argv) > 2 else "¿Dónde aparece azafrán y qué dice el catálogo?"


def call(path, body=None, token=None, timeout=150):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode() if body is not None else None
    try:
        with urlopen(Request(BASE + path, data=data, headers=headers), timeout=timeout) as r:
            raw = r.read()
            return r.status, json.loads(raw) if raw else None
    except HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except ValueError:  # Render devuelve HTML (502/503) mientras despierta la API
            return e.code, {"error": {"code": "?", "message": raw[:200].decode("utf-8", "replace")}}


email = input("Correo (profe o estudiante): ").strip()
status, body = call("/auth/login", {"email": email, "password": getpass("Contraseña: ")})
if status != 200:
    sys.exit(f"Login falló ({status}): {body['error']['message']}")
token = body["access_token"]

print(f"\nModo {MODE}: {QUESTION}")
start = time.time()
status, body = call("/queries", {"question": QUESTION, "mode": MODE}, token)
print(f"HTTP {status} en {time.time() - start:.1f} s")
if status >= 400:
    print("Error:", body["error"]["code"], "-", body["error"]["message"])
else:
    print("Estado:", body["status"], "\n")
    print(body["content"], "\n")
    for c in body.get("citations", []):
        print(f"  [{c['position']}] {c['document_id']} p. {c['page_number']}: «{c['quote']}»")
call("/auth/logout", {}, token)
