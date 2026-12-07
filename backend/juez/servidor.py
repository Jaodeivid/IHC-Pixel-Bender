import json
import math
import os
import shutil
import signal
import subprocess
import tempfile
import threading
import time
import uuid
from collections import deque
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

FRONTEND = Path(__file__).resolve().parents[2] / "frontend"
SERVIR_FRONTEND = FRONTEND.is_dir()
IMAGEN = "pixel-bender-juez"
SANDBOX = os.environ.get("JUEZ_SANDBOX", "/opt/juez/sandbox")
EJECUTOR = os.environ.get("JUEZ_EJECUTOR", "docker").strip().lower()
CONCURRENCIA = max(1, int(os.environ.get("JUEZ_CONCURRENCIA", "2")))
COMPILA_SEGUNDOS = max(1, int(os.environ.get("JUEZ_COMPILA_SEGUNDOS", "30")))
UID_SIN_PRIVILEGIOS = 65534
LIMITE_SALIDA = 32768
PUERTO = int(os.environ.get("PORT", "8765"))
HOST = "0.0.0.0" if os.environ.get("PORT") else "127.0.0.1"

ORIGENES = {"http://localhost:5500", "http://127.0.0.1:5500", "http://localhost:8765", "http://127.0.0.1:8765"}
ORIGENES.update(origen.strip() for origen in os.environ.get("JUEZ_ORIGENES", "").split(",") if origen.strip())
SUPABASE_URL = os.environ.get("JUEZ_SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.environ.get("JUEZ_SUPABASE_KEY", "")
USUARIOS = {correo.strip().lower() for correo in os.environ.get("JUEZ_USUARIOS", "").split(",") if correo.strip()}
CUPO = threading.BoundedSemaphore(CONCURRENCIA)
SOLICITUDES = {}
BLOQUEO = threading.Lock()

LENGUAJES = {
    "python": (
        "main.py",
        ["python3", "-m", "py_compile", "main.py"],
        ["python3", "-I", "main.py"],
        512,
    ),
    "cpp": (
        "main.cpp",
        ["g++", "-std=c++17", "-O2", "main.cpp", "-o", "programa"],
        ["./programa"],
        512,
    ),
    "java": (
        "Main.java",
        ["javac", "-J-Xmx96m", "-J-XX:ActiveProcessorCount=1", "-J-XX:MaxMetaspaceSize=128m", "Main.java"],
        ["java", "-Xmx64m", "-XX:ActiveProcessorCount=1", "-XX:MaxMetaspaceSize=64m", "-XX:ReservedCodeCacheSize=32m", "Main"],
        0,
    ),
}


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
    correo = str(usuario.get("email") or "").strip().lower()
    if USUARIOS and correo not in USUARIOS:
        raise PermissionError("Tu cuenta no está autorizada para utilizar el juez.")
    return {"id": usuario["id"], "correo": correo}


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


def _entorno_local(directorio):
    return {
        "PATH": "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
        "HOME": directorio,
        "TMPDIR": directorio,
        "LANG": "C.UTF-8",
        "LC_ALL": "C.UTF-8",
    }


def _terminar(proceso):
    try:
        os.killpg(os.getpgid(proceso.pid), signal.SIGKILL)
    except (ProcessLookupError, PermissionError):
        pass
    try:
        proceso.wait(timeout=5)
    except subprocess.TimeoutExpired:
        pass


def _lanzar_sandbox(comando, directorio, entrada, limite, as_mb):
    salida_ruta = os.path.join(directorio, "stdout.txt")
    error_ruta = os.path.join(directorio, "stderr.txt")
    with open(salida_ruta, "wb") as salida, open(error_ruta, "wb") as errores:
        proceso = subprocess.Popen(
            [
                SANDBOX,
                "--uid", str(UID_SIN_PRIVILEGIOS),
                "--cpu", str(max(1, math.ceil(limite))),
                "--as", str(as_mb),
                "--fsize", "8",
                "--nproc", "128",
                "--", *comando,
            ],
            cwd=directorio,
            env=_entorno_local(directorio),
            stdin=subprocess.PIPE,
            stdout=salida,
            stderr=errores,
            start_new_session=True,
        )
        excedido = False
        try:
            proceso.communicate(entrada, timeout=limite)
        except subprocess.TimeoutExpired:
            excedido = True
        finally:
            if proceso.poll() is None:
                _terminar(proceso)
    with open(salida_ruta, "rb") as salida:
        stdout = salida.read(LIMITE_SALIDA + 1)
    with open(error_ruta, "rb") as errores:
        stderr = errores.read(LIMITE_SALIDA + 1)
    exceso = len(stdout) > LIMITE_SALIDA or len(stderr) > LIMITE_SALIDA
    return (
        proceso.returncode,
        excedido,
        exceso,
        stdout[:LIMITE_SALIDA].decode(errors="replace"),
        stderr[:LIMITE_SALIDA].decode(errors="replace"),
    )


def ejecutar_local(solicitud):
    archivo, compilacion, comando, as_mb = LENGUAJES[solicitud["lenguaje"]]
    directorio = tempfile.mkdtemp(prefix="juez-")
    try:
        os.chown(directorio, UID_SIN_PRIVILEGIOS, UID_SIN_PRIVILEGIOS)
        os.chmod(directorio, 0o700)
        fuente = Path(directorio, archivo)
        fuente.write_text(solicitud["codigo"], encoding="utf-8")
        os.chown(fuente, UID_SIN_PRIVILEGIOS, UID_SIN_PRIVILEGIOS)
        estado, excedido, exceso, _, error = _lanzar_sandbox(
            compilacion, directorio, b"", COMPILA_SEGUNDOS, as_mb
        )
        if estado or excedido or exceso:
            detalle = error or ("La compilación excedió el tiempo." if excedido else "La compilación no terminó correctamente.")
            return {"estado": "compilation_error", "salida": "", "detalle": detalle, "tiempo": None}
        entrada = solicitud["entrada"]
        if entrada and not entrada.endswith("\n"):
            entrada += "\n"
        inicio = time.monotonic()
        estado, excedido, exceso, salida, error = _lanzar_sandbox(
            comando, directorio, entrada.encode(), solicitud["limite"] / 1000, as_mb
        )
        duracion = round((time.monotonic() - inicio) * 1000)
        if excedido:
            veredicto = "time_limit"
        elif exceso or estado:
            veredicto = "runtime_error"
        else:
            veredicto = "completed"
        return {
            "estado": veredicto,
            "salida": salida,
            "detalle": "Límite de salida excedido." if exceso else error,
            "tiempo": duracion,
        }
    finally:
        shutil.rmtree(directorio, ignore_errors=True)


def evaluar(solicitud, ejecutar=None):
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
    if ejecutar is None:
        ejecutar = ejecutar_contenedor if EJECUTOR == "docker" else ejecutar_local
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
        directorio = str(FRONTEND) if SERVIR_FRONTEND else str(Path.cwd())
        super().__init__(*args, directory=directorio, **kwargs)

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
        if not SERVIR_FRONTEND or self.headers.get("Host", "") not in {f"localhost:{PUERTO}", f"127.0.0.1:{PUERTO}"}:
            return self.responder(404, {"error": "Ruta no encontrada."})
        super().do_GET()

    def do_HEAD(self):
        if not SERVIR_FRONTEND or self.headers.get("Host", "") not in {f"localhost:{PUERTO}", f"127.0.0.1:{PUERTO}"}:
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
            if not permitir_solicitud(usuario["id"]):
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
            self.responder(503, {"error": "No se pudo ejecutar el código. Comprueba la configuración del juez."})
        finally:
            CUPO.release()


if __name__ == "__main__":
    if (urlsplit(SUPABASE_URL).scheme != "https" or not urlsplit(SUPABASE_URL).hostname
            or not SUPABASE_KEY or SUPABASE_KEY.startswith("sb_secret_")):
        raise SystemExit("Configura JUEZ_SUPABASE_URL y JUEZ_SUPABASE_KEY antes de iniciar el juez.")
    if EJECUTOR not in ("docker", "local"):
        raise SystemExit("JUEZ_EJECUTOR debe ser 'docker' o 'local'.")
    if EJECUTOR == "local" and not Path(SANDBOX).is_file():
        raise SystemExit("No se encontró el sandbox en " + SANDBOX + ".")

    print(f"Juez escuchando en http://{HOST}:{PUERTO} (ejecutor: {EJECUTOR})", flush=True)
    ThreadingHTTPServer((HOST, PUERTO), Servidor).serve_forever()
