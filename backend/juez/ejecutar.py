import json
import os
import resource
import signal
import subprocess
import sys
import time
from pathlib import Path

CONFIG = {
    "python": ("main.py", ["python3", "-m", "py_compile", "main.py"], ["python3", "-I", "main.py"]),
    "cpp": ("main.cpp", ["g++", "-std=c++17", "-O2", "main.cpp", "-o", "programa"], ["./programa"]),
    "java": ("Main.java", ["javac", "-J-Xmx128m", "-J-XX:ActiveProcessorCount=1", "Main.java"], ["java", "-Xmx64m", "-XX:ActiveProcessorCount=1", "Main"]),
}

MAX_SALIDA = 32768


def limitar_archivos():
    resource.setrlimit(resource.RLIMIT_FSIZE, (8 * 1024 * 1024, 8 * 1024 * 1024))


def lanzar(comando, entrada, limite):
    inicio = time.monotonic()
    with open("stdout.txt", "wb") as salida, open("stderr.txt", "wb") as errores:
        proceso = subprocess.Popen(
            comando, stdin=subprocess.PIPE, stdout=salida, stderr=errores,
            start_new_session=True, preexec_fn=limitar_archivos
        )
        excedido = False
        try:
            proceso.communicate(entrada.encode(), timeout=limite)
        except subprocess.TimeoutExpired:
            excedido = True
        finally:
            try:
                os.killpg(proceso.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            proceso.wait()
    duracion = round((time.monotonic() - inicio) * 1000)
    with open("stdout.txt", "rb") as salida, open("stderr.txt", "rb") as errores:
        stdout = salida.read(MAX_SALIDA + 1)
        stderr = errores.read(MAX_SALIDA + 1)
    limite_salida = len(stdout) > MAX_SALIDA or len(stderr) > MAX_SALIDA
    return proceso.returncode, excedido, limite_salida, stdout[:MAX_SALIDA].decode(errors="replace"), stderr[:MAX_SALIDA].decode(errors="replace"), duracion


def ejecutar(solicitud):
    archivo, compilacion, comando = CONFIG[solicitud["lenguaje"]]
    Path(archivo).write_text(solicitud["codigo"], encoding="utf-8")
    estado, excedido, exceso, _, error, _ = lanzar(compilacion, "", 12)
    if estado or excedido or exceso:
        return {"estado": "compilation_error", "salida": "", "detalle": error or "La compilación no terminó correctamente.", "tiempo": None}
    entrada = solicitud["entrada"]
    if entrada and not entrada.endswith("\n"):
        entrada += "\n"
    estado, excedido, exceso, salida, error, tiempo = lanzar(
        comando, entrada, solicitud["limite"] / 1000
    )
    if excedido:
        veredicto = "time_limit"
    elif exceso or estado:
        veredicto = "runtime_error"
    else:
        veredicto = "completed"
    return {"estado": veredicto, "salida": salida, "detalle": "Límite de salida excedido." if exceso else error, "tiempo": tiempo}


if __name__ == "__main__":
    print(json.dumps(ejecutar(json.load(sys.stdin)), ensure_ascii=False))