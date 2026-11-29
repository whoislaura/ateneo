# LexIA — Diseño (maqueta)

Fecha: 2026-11-25 · Estado: **borrador para revisión de UX/UI (Laura, tareas G1/G2)**. Todo es HTML estático de referencia; todavía no es código del frontend.

## Cómo verlo

Abra los HTML en un navegador con internet (fuentes y GSAP se cargan por CDN), o sirva la carpeta:

```bash
cd docs/diseno && python3 -m http.server 8765
```

Luego entre en `http://127.0.0.1:8765/landing/index.html` o en `…/app/inicio.html`. Hay capturas a 1440 px y a 390 px (2×) en [`capturas/`](capturas/).

## Vistas

| Vista | Archivo | Qué muestra |
|---|---|---|
| Landing (interactiva) | [landing/index.html](landing/index.html) | Hero, demo de consulta que se escribe sola, «Anatomía de una respuesta» con GSAP ScrollTrigger, pasos, funciones en pestañas, con/sin sustento, confianza, planes sin precio, CTA |
| Inicio de la app | [app/inicio.html](app/inicio.html) | Saludo + fecha de referencia, caja de pregunta y sugerencias, guía en curso, aviso de vigencia (cita modificada), consultas recientes, normas cargadas |
| Consulta respondida | [app/consulta.html](app/consulta.html) | Párrafos con marcadores `[n]` (al pasar el ratón por un marcador se resalta su cita), fuentes desplegables (vigente, modificado y un ejemplo de derogado), aviso legal, segunda pregunta en espera de ~1 min |
| Sin sustento | [app/sin-sustento.html](app/sin-sustento.html) | Mensaje fijo, normas cargadas y 4 salidas útiles |
| Guía | [app/guia.html](app/guia.html) | «Importar mercancías como MIPYME»: pasos con entidad, documentos, cita y casilla de 44 px; progreso guardado en el dispositivo |
| Perfil del negocio | [app/perfil.html](app/perfil.html) | Tipo de actor, nombre, provincia/municipio, actividad, importa/exporta |
| Iniciar sesión | [app/login.html](app/login.html) | Pantalla dividida: marca y garantías a la izquierda, formulario a la derecha |
| Crear cuenta | [app/registro.html](app/registro.html) | Datos de acceso + negocio en un paso, indicador de pasos, medidor de contraseña |
| Error 404 | [app/404.html](app/404.html) | «Este artículo no está en nuestra Gaceta.» con accesos rápidos |
| Error 503 | [app/503.html](app/503.html) | `modelo_no_disponible`: qué sigue funcionando sin el modelo y cuenta atrás para reintentar |
| Logo | [logo/](logo/) ([concepts.png](logo/concepts.png)) | **Elegido: A · Cinta plegada** (evolución del logo base). En las vistas se usa `logo/a-horizontal-oscuro.svg` (versión para fondo oscuro: marino → `#F1EFF5`, verde azulado → `#1FA391`, oro `#C89B3C`); favicon `logo/a-simbolo-color.svg`. B y C quedan como alternativas descartadas |

Todas las vistas de la app son **responsive** y comparten [`app/lexia.css`](app/lexia.css). En escritorio usan una barra lateral oscura y en móvil una barra inferior de 5 pestañas (Inicio · Consultar · Guías · Historial · Perfil); las dos las inyecta [`app/shell.js`](app/shell.js).

## Sistema de diseño

**Colores** (en la línea de Postura, sin copiar su marca):

| Token | Valor | Uso |
|---|---|---|
| Tinta | `#0B0A12` / `#14121D` | Fondos oscuros (hero, barra lateral, CTA, errores); texto principal sobre claro |
| Violeta | `#6E4EE0` | Botón primario, enlaces, paso actual (5,4:1 sobre blanco) |
| Violeta claro | `#8B6CF2` / `#C1B0FF` | Acentos y etiquetas sobre fondo oscuro |
| Menta | `#3DDBB0` | Solo para «comprobado», pasos hechos y «Para usted»; nunca en botones |
| Papel / líneas | `#FAF9FC` / `#E3DDF2` | Zona de lectura de la app y bordes |
| Vigente / Modificado / Derogado | `#1E6B3A` sobre `#E6F4EC` · `#8A5A00` sobre `#FDF2DC` · `#A12B2B` sobre `#FBEAEA` | Insignias, siempre con la palabra escrita |

**Tipografía:**
- DM Sans para títulos (600, interletrado −0,025 em) y para el texto.
- DM Mono en MAYÚSCULAS para etiquetas `/ …`, identificadores de cita y fechas.
- Source Serif 4 solo para el texto literal de la ley.

**Forma:**
- Botones en píldora de 48 px.
- Tarjetas con radio de 12 a 20 px y borde de 1 px.
- Resplandor violeta y retícula fina solo en las superficies oscuras.

## Decisiones tomadas

1. **Oscuro para la marca, claro para leer.** La landing, los errores, el acceso y la barra lateral son oscuros, con resplandor violeta. Todo lo que se lee con atención (respuestas, citas, guías, formularios) va sobre fondo claro.
2. **Un violeta con un segundo color con significado.** La menta solo dice «comprobado o hecho». Ámbar y rojo quedan para la vigencia y nunca decoran.
3. **«Anatomía de una respuesta»** explica el funcionamiento sin tecnicismos. Son 5 capas (pregunta + perfil → normas vigentes → artículos → respuesta con cita → comprobación) y cada una lleva una línea «Para usted: …».
4. **«Sin sustento» no es un error.** Se muestra en gris, con el mensaje fijo, la lista de normas cargadas y salidas útiles.
5. **Espera visible:** `POST /consultas` puede tardar alrededor de 1 minuto en CPU, así que se muestra una barra y el texto «Buscando en las normas vigentes…».
6. **El 503 dice qué sigue funcionando** (guías, historial, texto de normas) en lugar de solo «error». Esto es coherente con «todo funciona sin internet».
7. **Registro en un solo paso:** los datos del negocio se piden al crear la cuenta, porque son los que ajustan las respuestas («una sola vez»).
8. **Planes sin precio** hasta que termine el estudio de mercado (CONTEXTO §9.8). No hay testimonios, cifras ni logotipos de clientes.
9. **Accesibilidad:**
   - Objetivos táctiles de 44 px o más.
   - Foco visible en violeta.
   - Las citas usan `<details>`.
   - El estado nunca depende solo del color.
   - Se respeta `prefers-reduced-motion`.
10. **Stitch se abandonó** tras dos rondas. Agotaba el tiempo en las pantallas de escritorio, inventaba contenido (marca «NORMI IP», normas «DEC 326» y «LEY 149», «Universidad de Pinar del Río», «© 2024») y algunas ediciones no se guardaban. Las capturas de Stitch quedan como histórico en [`stitch/`](stitch/) y en [`stitch/v2/`](stitch/v2/). **La referencia válida son las vistas HTML de esta carpeta.**

## Textos ilustrativos (no son citas reales)

- Los artículos aparecen como **X, Y, Z** y la Gaceta como «Gaceta Oficial (ejemplo)». Los textos literales entre comillas son de ejemplo.
- El estado «MODIFICADO» de la Res. 166/2024, art. X, y la cita derogada son inventados, solo para mostrar los componentes.
- Los pasos, entidades y documentos de la guía de importación son un borrador sin revisar por Osvell. La guía real se redactará en `corpus/guias/importacion-mipyme.yaml`.
- «Dulcería La Ceiba S.R.L.» y «María» son ficticios.

## Pendiente de revisar con Laura (G1/G2)

1. **Logo A elegido.** Falta el kit (fase 7 de la skill):
   - Ajuste óptico.
   - Versión para tamaños pequeños, porque el corte dorado desaparece a 16 px.
   - Versión apilada.
   - Favicons e iconos de app.
   - Guía de uso.
   - Pasar el wordmark (Inter Bold en contornos) a la tipografía definitiva.
   - Decidir si el marino, el verde azulado y el oro del logo conviven con el violeta de la interfaz o si se ajusta uno de los dos.
   - Búsqueda de marca registrada antes de usarlo en público.
2. **Estados que faltan:**
   - Historial (lista y vacío).
   - Lista de guías.
   - Sin conexión dentro de la consulta.
   - Recuperar contraseña.
   - Paso 2 del registro (si se separa).
   - Aviso de cita derogada a una fecha pasada.
3. **Fecha de referencia:** decidir si se puede editar desde el chip y cómo se elige.
4. **Textos de la landing y de los planes:** validar con el estudio de mercado.
5. **Al pasar a código:**
   - Empaquetar fuentes y GSAP, porque la app tiene que funcionar sin internet.
   - Convertir `shell.js` en un componente.
   - Medir el contraste real de las etiquetas mono de 11 px.
6. **Las capturas móviles a página completa** muestran la barra inferior a media altura. Es un efecto de la captura: en el navegador la barra va fija abajo.
