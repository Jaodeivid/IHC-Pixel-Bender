# Juez local de problemas

Esta implementación agrega ejecución real de Python 3, C++17 y Java 17 a los pasos 4 y 5.
No requiere migraciones nuevas de Supabase. No modifica las tablas, las políticas, los rankings ni el despliegue de GitHub Pages.

## Windows: conectar el juez de tu laptop a GitHub Pages

Requisitos: Python 3, Docker Desktop en modo de contenedores Linux y ngrok.
Solo la laptop que aloja el juez necesita estas herramientas. Los demás entran al enlace de GitHub Pages, como antes.

### Una sola vez

1. Construir la imagen desde la raíz de IHC-Pixel-Bender:

   ```powershell
   docker build -t pixel-bender-juez backend/juez
   ```

2. Crear una cuenta en ngrok e instalar el agente para Windows: https://ngrok.com/download/windows
   Guardar el authtoken de TU cuenta localmente:

   ```powershell
   ngrok config add-authtoken "TU_AUTHTOKEN"
   ```

   No pegar el authtoken en GitHub ni enviarlo a nadie.

3. Abrir PowerShell desde la raíz y configurar el juez. Sustituir los ejemplos por los valores reales:
   - JUEZ_SUPABASE_URL y JUEZ_SUPABASE_KEY: copiar exactamente SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY de frontend/js/config.js. Usar la clave publicable, nunca una secreta.
   - JUEZ_ORIGENES: SOLO el origen del enlace desplegado, sin ruta ni barra final. Por ejemplo, si el enlace es https://jaodeivid.github.io/IHC-Pixel-Bender/, usar https://jaodeivid.github.io. Confirmar con el enlace real.
   - JUEZ_USUARIOS: correos de tu cuenta, compañeros y profesor (separados por comas). Deben ser cuentas registradas en el mismo Supabase. No subir la lista a GitHub.

   ```powershell
   $env:JUEZ_SUPABASE_URL = "TU_URL_SUPABASE"
   $env:JUEZ_SUPABASE_KEY = "TU_CLAVE_PUBLICABLE"
   $env:JUEZ_ORIGENES = "https://jaodeivid.github.io"
   $env:JUEZ_USUARIOS = "tu-correo@example.com,compa@example.com"
   python backend/juez/servidor.py
   ```

4. En otra terminal, iniciar el túnel:

   ```powershell
   ngrok http http://127.0.0.1:8765 --inspect=false
   ```

   Copiar la dirección HTTPS que muestra ngrok (dominio asignado a tu cuenta).
   El túnel deja el servidor en localhost, sin abrir el puerto del router.

5. En `frontend/js/services/juezService.js`, sustituir únicamente la línea:

   ```javascript
   const URL_JUEZ_PUBLICA = ''
   ```

   por la dirección HTTPS asignada a tu cuenta, terminada en /api/juez.
   Ejemplo ficticio (NO copiar el dominio de ejemplo):

   ```javascript
   const URL_JUEZ_PUBLICA = 'https://TU-DOMINIO-NGROK/api/juez'
   ```

   Este valor sí es público; NO incluir una clave ni token en el código.

6. Comprobar desde otra terminal (sustituir el dominio real):

   ```powershell
   curl.exe -H "ngrok-skip-browser-warning: true" https://TU-DOMINIO-NGROK/api/salud
   ```

   Debe devolver {"estado":"servidor_activo"}. Esto verifica solo el servidor y el túnel, no Docker. Después probar un programa real.

7. Subir tus cambios mediante el flujo Git/PR habitual. El despliegue sigue siendo GitHub Pages; no se modifica el workflow. Una vez desplegado, cada compañero autorizado inicia sesión y entra a cualquier problema.

### Cada vez que quieras habilitar la ejecución

1. Encender la laptop y arrancar Docker Desktop.
2. Abrir PowerShell, configurar las cuatro variables del paso 3 (si la terminal es nueva) y arrancar `python backend/juez/servidor.py`.
3. Abrir otra terminal y ejecutar `ngrok http http://127.0.0.1:8765 --inspect=false`.
4. Mantener ambas terminales abiertas y la laptop conectada a Internet, sin suspensión.

Si el dominio asignado a tu cuenta se mantiene, NO necesitas volver a desplegar cada vez. Si cambia, actualizar URL_JUEZ_PUBLICA y volver a desplegar.
Cuando quieras desactivar el juez, cerrar ngrok y el servidor con Ctrl+C. Las demás funcionalidades del sitio siguen independientes.
El desarrollo local también puede abrir http://localhost:8765 o usar el servidor habitual de frontend en el puerto 5500.

Fuentes oficiales:
- https://ngrok.com/docs/pricing-limits/free-plan-limits
- https://ngrok.com/docs/faq/browser-warning
- https://ngrok.com/docs/gateway/agent/cli
- https://supabase.com/docs/reference/javascript/auth-getuser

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
7. Cambiar el selector a C++ o Java y escribir la solución correspondiente. Para Java, utilizar `public class Main`; para C++ se utiliza C++17. Cada lenguaje conserva su borrador mientras dure la sesión de la pestaña.
8. Los otros siete problemas disponen de los mismos cinco pasos y utilizan sus propios datos de entrada y salida.

## Incorporar problemas

El editor no contiene una lógica específica por problema para ejecutar o validar el código.
Para un problema nuevo, registrar el problema en la base de datos habitual y agregar sus casos en `problem_examples` (position, input, output). El servicio de problemas existente los carga automáticamente; el editor utiliza esos casos sin modificar el juez ni el frontend. Debe existir por lo menos un ejemplo.
Para los ocho problemas que ya tenían contenido estático, se usan sus ejemplos estáticos, coherentes con el enunciado visible, más casos adicionales definidos en `frontend/js/data/casosJuez.js`.
El ejemplo de 71A ya no incluye el número de palabras en la salida y el de 339B utiliza ambos enteros de la primera línea, de acuerdo con el formato del problema.

El prototipo compara los tokens de salida respetando distinción entre mayúsculas y minúsculas, ignorando espacios y saltos de línea adicionales. Se admiten hasta 12 casos por envío, hasta 30 000 caracteres por código y por entrada/salida esperada, y un límite de tiempo por caso de 1 a 5000 ms. Cada caso se compila/ejecuta en un contenedor independiente. La memoria total de cada contenedor está limitada a 512 MB y no se muestra una medición ficticia de memoria. No se incorpora un ranking nuevo ni se persisten envíos en Supabase; el veredicto y el borrador se conservan en sessionStorage.

## Seguridad y alcance

El servidor escucha únicamente en 127.0.0.1. El túnel ngrok proporciona el HTTPS externo.
Solo permite ejecutar a usuarios que iniciaron sesión y cuyo correo está en JUEZ_USUARIOS. El servidor comprueba el token con Supabase, restringe los orígenes y limita solicitudes a 8 por minuto por cuenta y 2 evaluaciones simultáneas.

Los contenedores no tienen red ni montajes de archivos de la laptop, utilizan un usuario sin privilegios, el sistema raíz de solo lectura, sin capacidades adicionales, y límites de tiempo, procesos, CPU, memoria y salida.
El código del estudiante no se ejecuta directamente en Windows. Mantener Docker actualizado, usar el túnel únicamente durante prácticas/presentaciones y autorizar únicamente personas de confianza. No es un servicio público de competencias endurecido.

Los casos provienen del frontend y no son casos secretos. No se modifica el ranking ni se guardan envíos oficiales en Supabase. Si el juez está desconectado, la interfaz advierte del error sin inventar un veredicto y conserva el borrador. Los visitantes pueden seguir navegando por el sistema; se les pide iniciar sesión exclusivamente cuando quieren ejecutar código.

Con Docker iniciado y la imagen construida, también puedes ejecutar las ocho pruebas automatizadas del juez:

```powershell
python backend/juez/pruebaJuez.py
```