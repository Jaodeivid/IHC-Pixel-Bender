# Juez de problemas

Este servicio ejecuta Python 3, C++17 y Java 17 para los pasos 4 y 5 de cada problema.
No requiere migraciones nuevas de Supabase ni modifica las tablas, los rankings ni el despliegue de GitHub Pages.

El juez ya no depende de una laptop ni de ngrok: se despliega en Render usando un `Dockerfile`
y compila/ejecuta el código en el mismo contenedor, sin daemon de Docker.

## Arquitectura

```
GitHub Pages (frontend)  →  Render (HTTPS)  →  servidor.py  →  sandbox  →  compilador/intérprete
```

- El frontend sigue en GitHub Pages.
- El juez corre como un Web Service de Render en un contenedor Linux.
- `sandbox` es un pequeño ejecutable en C que limita recursos, quita privilegios y aplica seccomp.
- La autenticación la valida el juez contra Supabase; no se usa ninguna clave secreta en el navegador.

## Desplegar en Render

### Opción A: Blueprint (recomendada)

El repositorio incluye `render.yaml` en la raíz.

1. Crear una cuenta gratuita en https://render.com y conectar el repositorio de GitHub.
2. En Render elegir **New → Blueprint** y seleccionar el repositorio. Render detecta `render.yaml`.
3. Completar las variables que Render pedirá (`sync: false`):
   - `JUEZ_SUPABASE_URL`: la misma `SUPABASE_URL` de `frontend/js/config.js`.
   - `JUEZ_SUPABASE_KEY`: la misma `SUPABASE_PUBLISHABLE_KEY` de `frontend/js/config.js` (nunca una `sb_secret_...`).
   - `JUEZ_USUARIOS`: correos autorizados, separados por comas (tu cuenta, compañeros y profesor). No subir esta lista a GitHub.
4. Confirmar el deploy y esperar el build. La primera vez tarda varios minutos.
5. Copiar la URL pública asignada, por ejemplo `https://pixel-bender-juez.onrender.com`.

### Opción B: manual

1. **New → Web Service** y conectar el repositorio.
2. **Language:** Docker.
3. **Dockerfile Path:** `backend/juez/Dockerfile.render`.
4. **Plan:** Free.
5. **Health Check Path:** `/api/salud`.
6. Agregar las variables `JUEZ_EJECUTOR=local`, `JUEZ_CONCURRENCIA=1`, `JUEZ_COMPILA_SEGUNDOS=30`,
   `JUEZ_ORIGENES`, `JUEZ_SUPABASE_URL`, `JUEZ_SUPABASE_KEY` y `JUEZ_USUARIOS`.
7. Desplegar.

### Conectar el frontend

En `frontend/js/config.js`, reemplazar `URL_JUEZ_PUBLICA` por la URL de Render terminada en `/api/juez`:

```javascript
export const URL_JUEZ_PUBLICA = 'https://pixel-bender-juez.onrender.com/api/juez'
```

Hacer commit y push: el workflow de GitHub Pages vuelve a desplegar el frontend.

### Variables de entorno

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `JUEZ_SUPABASE_URL` | Sí | URL del proyecto Supabase, solo HTTPS. |
| `JUEZ_SUPABASE_KEY` | Sí | Clave publicable (`sb_publishable_...`). Nunca una secreta. |
| `JUEZ_ORIGENES` | Sí en producción | Origen exacto de GitHub Pages, sin ruta ni barra final. Ej.: `https://jaodeivid.github.io`. |
| `JUEZ_USUARIOS` | Recomendada | Correos autorizados separados por comas. Si queda vacía, cualquier usuario autenticado de Supabase puede ejecutar. |
| `JUEZ_EJECUTOR` | No | `local` en Render (por defecto en la imagen) o `docker` para el flujo antiguo. |
| `JUEZ_CONCURRENCIA` | No | Evaluaciones simultáneas. Usar `1` en el plan free. |
| `JUEZ_COMPILA_SEGUNDOS` | No | Tiempo máximo de compilación por caso (30 por defecto). |
| `PORT` | La inyecta Render | El servidor la usa para escuchar en `0.0.0.0`. |

## Plan free de Render

- El servicio se suspende tras 15 minutos sin tráfico y tarda alrededor de un minuto en despertar.
- La instancia free tiene 0.1 CPU y 512 MB de RAM; por eso la concurrencia se fija en 1 y los heaps de Java son pequeños.
- Render puede reiniciar el servicio en cualquier momento; los borradores del editor viven en `sessionStorage`, así que no se pierden.
- El plan free da 750 horas de instancia al mes por workspace; alcanza para un servicio.

## Verificar

1. Abrir Problemas → Sandía (4A) → Solución explicada → Implementar.
2. En Python, escribir:

   ```python
   w = int(input())
   print("YES" if w > 2 and w % 2 == 0 else "NO")
   ```

3. Ejecutar ejemplo: debe aparecer Resultado correcto, con entrada 8 y salida YES.
4. Enviar al juez y confirmar: debe mostrar Aceptado y 7 de 7 pruebas.
5. Volver al paso 4 y escribir `print("YES")`. El ejemplo seguirá pasando, pero el envío completo debe dar Respuesta incorrecta.
6. Probar `if` (error de compilación), `1/0` (error de ejecución) y `while True: pass` (tiempo excedido).
7. Cambiar el selector a C++ o Java. Para Java usar `public class Main`; para C++ se usa C++17.

Comprobar el servicio desde una terminal (la primera respuesta puede tardar por el arranque en frío):

```powershell
curl.exe https://pixel-bender-juez.onrender.com/api/salud
```

Debe devolver `{"estado":"servidor_activo"}`. Esto verifica el servidor y el HTTPS, no la compilación.
Después hay que probar un programa real desde la interfaz.

## Flujo local con Docker (opcional)

El modo `docker` anterior sigue disponible para desarrollo en Windows con Docker Desktop:

```powershell
docker build -t pixel-bender-juez backend/juez
$env:JUEZ_EJECUTOR = "docker"
$env:JUEZ_SUPABASE_URL = "TU_URL_SUPABASE"
$env:JUEZ_SUPABASE_KEY = "TU_CLAVE_PUBLICABLE"
$env:JUEZ_ORIGENES = "http://localhost:5500"
$env:JUEZ_USUARIOS = "tu-correo@example.com"
python backend/juez/servidor.py
```

El modo `local` solo funciona en Linux (o en la imagen de Render), porque necesita `setuid`, `chown` y el sandbox compilado.

## Incorporar problemas

El editor no contiene lógica específica por problema. Para un problema nuevo, registrarlo en la
base de datos habitual y agregar sus casos en `problem_examples` (position, input, output).
El servicio de problemas existente los carga automáticamente; el editor usa esos casos sin modificar
el juez ni el frontend. Debe existir por lo menos un ejemplo.

Para los ocho problemas que ya tenían contenido estático se usan sus ejemplos estáticos, coherentes
con el enunciado visible, más casos adicionales definidos en `frontend/js/data/casosJuez.js`.

El juez compara los tokens de salida respetando mayúsculas y minúsculas, ignorando espacios y saltos
de línea adicionales. Se admiten hasta 12 casos por envío, hasta 30 000 caracteres por código y por
entrada/salida esperada, y un límite de tiempo por caso de 1 a 5000 ms. Cada caso se compila y ejecuta
en un directorio temporal independiente. La salida se limita a 32 KB (archivos de 8 MB) y no se
muestra una medición ficticia de memoria. No se incorpora un ranking nuevo ni se persisten envíos en
Supabase; el veredicto y el borrador se conservan en sessionStorage.

## Seguridad y alcance

- Solo usuarios autenticados en Supabase pueden ejecutar código. Si `JUEZ_USUARIOS` está configurada,
  además se exige que el correo esté en la lista.
- Límite de 8 solicitudes por minuto por cuenta y `JUEZ_CONCURRENCIA` evaluaciones simultáneas.
- El código del estudiante nunca se ejecuta directamente en Windows ni en el proceso principal.
- Cada compilación/ejecución corre en un directorio temporal como usuario `65534` (sin privilegios),
  con límites de CPU, memoria, procesos, archivos y descriptores.
- Seccomp bloquea la creación de sockets `AF_INET`/`AF_INET6` y llamadas peligrosas como `ptrace`,
  `mount`, `unshare` y `bpf`. Aun así el aislamiento es más débil que un contenedor por caso: no hay
  namespace de red ni sistema de archivos de solo lectura.
- Usar el juez solo con personas de confianza y durante prácticas/presentaciones. No es un servicio
  público de competencias endurecido.

Los casos provienen del frontend y no son casos secretos. Si el juez está desconectado o dormido,
la interfaz advierte del error sin inventar un veredicto y conserva el borrador. Los visitantes pueden
seguir navegando por el sistema; se les pide iniciar sesión solo cuando quieren ejecutar código.

## Pruebas

Con Docker iniciado y la imagen construida en modo `docker`, se pueden ejecutar las ocho pruebas
automatizadas del juez:

```powershell
python backend/juez/pruebaJuez.py
```

En la imagen de Render, el modo `local` se prueba dentro del contenedor con `JUEZ_EJECUTOR=local`.
