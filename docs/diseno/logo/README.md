# Logo de LexIA · conceptos (ronda 1)

Rediseño a partir de `Lexia/logo_base.jpg` (cinta en T/L con corte dorado, «Lex» marino + «IA» verde azulado, balanza y filetes dorados). Proceso de la skill *logo-design* (kaankiziltug), vía rápida sin preguntas. **Estamos en el checkpoint de la fase 6**: falta elegir dirección; el kit completo (favicons, presentación, guía de uso) no está hecho.

Vista general: `concepts.png`.

## Conceptos

| | Nombre | Tipo | Idea en una línea |
|---|---|---|---|
| A | Cinta plegada | Evolución del símbolo base | La cinta reducida a una T/L de tres piezas planas; el corte dorado en diagonal es el punto exacto de la cita (en negro se vuelve hueco). |
| B | Corchete **(recomendado)** | Letterform / monograma | Un corchete de cita «[» con el brazo inferior largo forma la L; a su lado, un cursor menta: la IA trayendo la cita literal. |
| C | Parágrafo con aviso | Símbolo en loseta + wordmark serif | El signo § calado en una loseta violeta con un punto menta en la esquina: el artículo y el aviso de que cambió. |

**Recomendación: B.** Es el más propio, el más limpio a 16 px y el que encaja con la web (violeta, menta, tipografía mono); cuenta lo que hace LexIA, citar, sin dibujar una balanza. A sirve si se quiere conservar el reconocimiento del logo base. La balanza se descartó en los tres: no encontramos una forma nueva que aguante 16 px.

## Paleta

- A (paleta del logo base): marino `#14304F`, verde azulado `#127C70`, oro `#C89B3C` (solo en el corte).
- B y C (paleta de la web): casi negro `#0B0A12`, violeta `#6E4EE0` (sobre claro) / `#8B6CF2` (sobre oscuro), lila `#E3DDF2`, menta `#3DDBB0`.

## Archivos

- `{a,b,c}-simbolo-{color,negro}.svg`: símbolo, viewBox 0 0 256 256.
- `{a,b,c}-horizontal-{color,negro}.svg`: lockup horizontal, alto 256.
- `png/*-512.png` (512 px de alto) y `png/*-simbolo-*-{16,32}.png`.
- Todo son paths: sin `<text>`, rasters, filtros, máscaras ni clipPath. El color de B lleva fondo `#0B0A12` incluido (símbolo y lockup); el resto es transparente.

Tipografías de los wordmarks, pasadas a contornos con Inkscape: A Inter Bold, B JetBrains Mono Bold, C Charis SIL Bold (también el § de C). DM Sans / DM Mono / Source Serif 4 no estaban instaladas. Todas son OFL, pero hay que revisar la licencia antes de usarlas en el logo final.

## Tests hechos de verdad

- Render con Inkscape 1.4.3 a 512, 32 y 16 px de todos los símbolos, revisados a ojo (también ampliados en modo nearest-neighbor).
- Versión a una tinta (negro) de cada símbolo y lockup.
- `grep` en los SVG finales: ningún `<text>`, `<image>`, `filter`, `mask` ni `clipPath`.
- Lectura en pequeño: A se lee como T/L, pero el corte dorado desaparece a 16 px. B se mantiene nítido a 16 px. En C el § se empasta a 16 px; solo se distinguen la loseta y el punto.

**No hechos:** los scripts de la skill (`svg_audit.py`, `preview_sheet.py`, `concept_sheet.py`), porque dependen de `svglib.py` y de datos de la librería que no se descargaron; la hoja se hizo con HTML y Chrome headless. Tampoco el *shelf test* contra la competencia, la prueba con espejo o rotación, la medición de contraste ni la prueba en impresión.

## Riesgos

- **Hace falta búsqueda de marca registrada** (OCPI en Cuba, EUIPO/WIPO, búsqueda inversa de imagen) antes de adoptar cualquiera.
- A: el oro casi no se ve en pequeño y la T/L puede leerse como «TL».
- B: el conjunto corchete + cursor puede leerse como «Li» o como un icono de editor de código. Las formas son tan geométricas que conviene comprobar que no haya parecidos.
- C: el § viene sin modificar de una fuente y el punto de notificación es un recurso genérico, así que es poco propio. El menta sobre blanco tiene poco contraste.
- La ronda se presenta en color, no en gris como pide la skill, porque la paleta ya estaba decidida.

## Siguiente paso

Elegir una dirección (o mezclar rasgos). Con el sí, el kit incluiría: refinamiento óptico, versión reducida para tamaños pequeños, versiones invertidas y monocolor, lockup apilado, favicon + iconos de app y web, presentación con mockups y una guía de uso de una página.
