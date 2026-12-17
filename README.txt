RADAR DE MERCADO 1.4 — PAQUETE COMPLETO PARA CLOUDFLARE WORKERS

ESTA VERSION CORRIGE LA ARQUITECTURA DE CONSULTAS
- El navegador ya no consulta directamente Senta, Yahoo Finance ni CoinGecko.
- worker.js consulta esos proveedores desde Cloudflare y expone rutas propias /api/*.
- Esto evita los bloqueos CORS del navegador.
- La aplicación mantiene la lista de especies, filtros, alta/baja, logos, gráficos y PWA.
- No se inventan precios: cuando el proveedor no entrega un dato, se informa.

CONTENIDO
- worker.js: intermediario seguro de consultas públicas y entrega de la web.
- wrangler.jsonc: configuración Cloudflare Workers + activos estáticos.
- package.json: herramienta Wrangler para publicar.
- public/index.html: aplicación web Radar 1.4.
- public/sw.js: caché PWA, con versión nueva para evitar conservar el código anterior.
- public/manifest.webmanifest e public/icons/: instalación en PC/celular.

IMPORTANTE SOBRE LA PUBLICACION
El paquete anterior se publicó como archivos estáticos. Esa modalidad sola no puede ejecutar el intermediario servidor.
Esta versión necesita desplegar también worker.js con Wrangler. El nombre configurado es
radar-de-maercado para actualizar el Worker existente y conservar, si Cloudflare lo permite,
la dirección actual:
https://radar-de-maercado.marcelovidal.workers.dev

PASOS (UNA SOLA VEZ EN LA PC)
1. Instalar Node.js LTS desde https://nodejs.org/ (si todavía no está instalado).
2. Descomprimir este ZIP en una carpeta, por ejemplo Escritorio\Radar14.
3. Abrir esa carpeta en el Explorador de Windows.
4. En la barra de dirección del Explorador escribir cmd y pulsar Enter.
5. En la ventana negra ejecutar, una línea por vez:

   npm install
   npx wrangler login
   npx wrangler deploy

6. Cuando se abra el navegador, autorizar Wrangler en la cuenta de Cloudflare donde está el Worker.
7. Volver a la ventana negra y esperar el mensaje de despliegue exitoso.

NO cambiar el nombre de Worker en wrangler.jsonc: está escrito para actualizar el Worker actual.
Si Wrangler informa que el nombre ya existe en otra cuenta o que no hay permisos, detenerse y compartir el error; no crear otro proyecto ni borrar el anterior.

PRUEBAS DESPUES DEL DESPLIEGUE
Abrir la dirección actual y comprobar:
- La página muestra versión 1.4.
- Pulsar Actualizar cotizaciones: el estado informa cuántas especies recibieron un dato nuevo y cuáles faltan.
- Abrir estos diagnósticos en el navegador:
  https://radar-de-maercado.marcelovidal.workers.dev/api/health
  Debe responder JSON con ok:true y version 1.4.
- Probar gráficos de SPY, MSFT y BTC. Algunos instrumentos pueden no tener cobertura histórica en Yahoo; en ese caso se informa, sin dibujar datos ficticios.

FUENTES Y LIMITACIONES
- Cotizaciones argentinas: página pública de Senta mediante lector público.
- Bitcoin: CoinGecko.
- Gráficos bursátiles: Yahoo Finance Chart consultado desde Cloudflare.
- El intermediario elimina el problema CORS del navegador, pero no puede garantizar que un proveedor externo siempre responda, tenga todos los símbolos o no limite solicitudes.
- No se usan claves privadas, contraseñas ni tokens de proveedores.
- LK01Q conserva los dos cierres manuales comunicados anteriormente y no se presenta como cotización en tiempo real.

PWA Y DATOS
La lista y las cotizaciones guardadas siguen siendo locales a cada navegador/dispositivo; esta versión no sincroniza PC y celular.
Después de desplegar, recargar con Ctrl+F5. Si ya estaba instalada como PWA y siguiera mostrando 1.3, cerrarla completamente y abrirla otra vez para que el service worker nuevo tome la versión 1.4.
