import json
import os
import subprocess
import threading
import time
import uuid
from collections import deque
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

FRONTEND = Path(__file__).resolve().parents[2] / "frontend"
IMAGEN = "pixel-bender-juez"
ORIGENES = {"http://localhost:5500", "http://127.0.0.1:5500", "http://localhost:8765", "http://127.0.0.1:8765"}
ORIGENES.update(origen.strip() for origen in os.environ.get("JUEZ_ORIGENES", "").split(",") if origen.strip())
USUARIOS = {correo.strip().lower() for correo in os.environ.get("JUEZ_USUARIOS", "").split(",") if correo.strip()}
SUPABASE_URL = os.environ.get("JUEZ_SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.environ.get("JUEZ_SUPABASE_KEY", "")
CUPO = threading.BoundedSemaphore(2)
SOLICITUDES = {}
BLOQUEO = threading.Lock()


def verificar_usuario(autorizacion):
    if not autorizacion.startswith("Bearer ") or len(autorizacion) > 8192:
        raise PermissionError("Inicia sesión para utilizar el juez.")
    solicitud = Request(
        SUPABASE_URL + "/auth/v1/user",
        headers={"apikey": SUPABASE_KEY, "Authorization": autorizacion}
    )
    try:
        with urlopen(solicitud, timeout=8) as respuesta:
            usuario = json.loads(respuesta.read(65536))
    except HTTPError as error:
        if error.code in (401, 403):
            raise PermissionError("La sesión no es válida. Vuelve a iniciar sesión.") from error
        raise RuntimeError("No se pudo verificar la sesión.") from error
    if not isinstance(usuario, dict) or not usuario.get("id"):
        raise PermissionError("La sesión no es válida.")
    correo = str(usuario.get("email") or "").lower()
    if correo not in USUARIOS:
        raise PermissionError("Esta cuenta todavía no tiene permiso para utilizar el juez.")
    return correo


def permitir_solicitud(usuario):
    ahora = time.monotonic()
    with BLOQUEO:
        historial = SOLICITUDES.setdefault(usuario, deque())
        while historial and ahora - historial[0] >= 60:
            historial.popleft()
        if len(historial) >= 8:
            return False
        historial.append(ahora)
        return True


def ejecutar_contenedor(solicitud):
    nombre = "pixel-juez-" + uuid.uuid4().hex
    comando = [
        "docker", "run", "--rm", "-i", "--name", nombre, "--pull", "never",
        "--network", "none", "--read-only", "--cap-drop", "ALL",
        "--security-opt", "no-new-privileges", "--pids-limit", "64",
        "--memory", "512m", "--memory-swap", "512m", "--cpus", "1",
        "--log-driver", "none", "--user", "65534:65534",
        "--tmpfs", "/work:rw,exec,nosuid,nodev,size=32m,mode=1777",
        "--tmpfs", "/tmp:rw,nosuid,nodev,size=16m,mode=1777", IMAGEN
    ]
    proceso = subprocess.Popen(comando, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    salida = bytearray()
    errores = bytearray()
    exceso = threading.Event()

    def leer(stream, destino):
        while True:
            bloque = stream.read(4096)
            if not bloque:
                break
            if len(destino) + len(bloque) > 150000:
                exceso.set()
                proceso.kill()
                break
            destino.extend(bloque)

    lectores = [threading.Thread(target=leer, args=(proceso.stdout, salida), daemon=True),
                threading.Thread(target=leer, args=(proceso.stderr, errores), daemon=True)]
    for lector in lectores:
        lector.start()
    try:
        proceso.stdin.write(json.dumps(solicitud).encode())
        proceso.stdin.close()
        proceso.wait(timeout=30)
        for lector in lectores:
            lector.join(timeout=2)
        if exceso.is_set() or proceso.returncode:
            raise RuntimeError("El contenedor del juez no pudo completar la ejecución.")
        resultado = json.loads(salida)
        if resultado.get("estado") not in {"completed", "compilation_error", "runtime_error", "time_limit"}:
            raise RuntimeError("Respuesta inválida del juez.")
        return resultado
    except subprocess.TimeoutExpired:
        proceso.kill()
        proceso.wait()
        raise RuntimeError("El juez excedió su tiempo de respuesta.")
    finally:
        if proceso.poll() is None:
            proceso.kill()
            proceso.wait()
        subprocess.run(["docker", "rm", "-f", nombre], capture_output=True, timeout=5, check=False)


def evaluar(solicitud, ejecutar=ejecutar_contenedor):
    lenguaje = solicitud.get("lenguaje")
    codigo = solicitud.get("codigo")
    casos = solicitud.get("casos")
    limite = solicitud.get("limite")
    if lenguaje not in ("python", "cpp", "java") or not isinstance(codigo, str) or not codigo.strip() or len(codigo) > 30000:
        raise ValueError("Selecciona un lenguaje y escribe código válido (máximo 30000 caracteres).")
    if type(limite) is not int or not 1 <= limite <= 5000:
        raise ValueError("Límite de tiempo no válido (1–5000 ms).")
    if not isinstance(casos, list) or not 1 <= len(casos) <= 12:
        raise ValueError("Se necesitan entre 1 y 12 casos de prueba.")
    if any(not isinstance(caso, dict) or any(not isinstance(caso.get(campo), str) or len(caso[campo]) > 30000 for campo in ("input", "output")) for caso in casos):
        raise ValueError("Casos de prueba inválidos.")
    resultados = []
    for caso in casos:
        resultado = ejecutar({"lenguaje": lenguaje, "codigo": codigo, "entrada": caso["input"], "limite": limite})
        estado = resultado["estado"]
        if estado == "completed":
            estado = "accepted" if resultado["salida"].split() == caso["output"].split() else "wrong_answer"
        resultados.append({**resultado, "estado": estado, "entrada": caso["input"], "esperada": caso["output"]})
        if estado == "compilation_error":
            break
    veredicto = next((r["estado"] for r in resultados if r["estado"] != "accepted"), "accepted")
    return {"estado": veredicto, "pruebas": resultados, "total": len(casos)}


class Servidor(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(FRONTEND), **kwargs)

    def responder(self, estado, datos):
        cuerpo = json.dumps(datos, ensure_ascii=False).encode()
        self.send_response(estado)
        origen = self.headers.get("Origin")
        if origen in ORIGENES:
            self.send_header("Access-Control-Allow-Origin", origen)
            self.send_header("Vary", "Origin")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def do_GET(self):
        if self.path == "/api/salud":
            return self.responder(200, {"estado": "servidor_activo"})
        if self.headers.get("Host", "") not in {"localhost:8765", "127.0.0.1:8765"}:
            return self.responder(404, {"error": "Ruta no encontrada."})
        super().do_GET()

    def do_HEAD(self):
        if self.headers.get("Host", "") not in {"localhost:8765", "127.0.0.1:8765"}:
            self.send_error(404)
            return
        super().do_HEAD()

    def do_OPTIONS(self):
        if self.path != "/api/juez" or self.headers.get("Origin") not in ORIGENES:
            return self.responder(403, {"error": "Origen no permitido."})
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", self.headers["Origin"])
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, ngrok-skip-browser-warning")
        self.send_header("Vary", "Origin")
        self.end_headers()

    def do_POST(self):
        if self.path != "/api/juez":
            return self.responder(404, {"error": "Ruta no encontrada."})
        if self.headers.get("Origin") not in ORIGENES or self.headers.get("Content-Type", "").split(";")[0] != "application/json":
            return self.responder(403, {"error": "Origen o formato no permitido."})
        if not CUPO.acquire(blocking=False):
            return self.responder(503, {"error": "El juez está ocupado. Intenta nuevamente."})
        try:
            self.connection.settimeout(10)
            usuario = verificar_usuario(self.headers.get("Authorization", ""))
            if not permitir_solicitud(usuario):
                return self.responder(429, {"error": "Demasiadas solicitudes. Espera un minuto."})
            longitud = int(self.headers.get("Content-Length", "0"))
            if not 0 < longitud <= 800000:
                raise ValueError("Solicitud demasiado grande o vacía.")
            self.connection.settimeout(10)
            solicitud = json.loads(self.rfile.read(longitud))
            if not isinstance(solicitud, dict):
                raise ValueError("Solicitud inválida.")
            self.responder(200, evaluar(solicitud))
        except PermissionError as error:
            self.responder(403, {"error": str(error)})
        except (ValueError, UnicodeError) as error:
            self.responder(400, {"error": str(error)})
        except (OSError, RuntimeError, subprocess.SubprocessError):
            self.responder(503, {"error": "No se pudo ejecutar el código. Comprueba que Docker esté iniciado y la imagen del juez esté creada."})
        finally:
            CUPO.release()


if __name__ == "__main__":
    if (urlsplit(SUPABASE_URL).scheme != "https" or not urlsplit(SUPABASE_URL).hostname
            or not SUPABASE_KEY or SUPABASE_KEY.startswith("sb_secret_") or not USUARIOS):
        raise SystemExit("Configura JUEZ_SUPABASE_URL, JUEZ_SUPABASE_KEY (publicable) y JUEZ_USUARIOS antes de iniciar el juez.")
    print("Aplicación y juez local: http://localhost:8765", flush=True)
    ThreadingHTTPServer(("127.0.0.1", 8765), Servidor).serve_forever()