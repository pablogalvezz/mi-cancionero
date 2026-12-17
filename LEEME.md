# Mi Cancionero — guía rápida

## ¿De qué está hecha?
Es una página web normal (HTML, CSS y JavaScript), sin servidores ni bases de datos externas.
- **Todo se guarda en tu iPad** (en su memoria interna del navegador, llamada IndexedDB).
- **Funciona sin internet**: la primera vez que la abres, el iPad guarda una copia de la app (archivo `sw.js`).
- Para leer Word y PDF usa dos herramientas gratuitas ya incluidas en la carpeta `vendor/` (JSZip y PDF.js), así no depende de internet.

## Carpetas
| Archivo | Qué hace |
|---|---|
| `index.html` | La página principal |
| `css/app.css` | Colores y tamaños |
| `js/app.js` | Pantallas: biblioteca, cuadernos, carga, revisión, ajustes |
| `js/stage.js` | Modo escenario |
| `js/importer.js` | Lee TXT, Word y PDF sin cambiar el texto |
| `js/store.js`, `js/db.js` | Guardar en el iPad, deshacer, respaldo |
| `js/seed.js` | Lista del cuaderno inicial "Pepperonis" (solo títulos) |

## Privacidad
Esta carpeta **no contiene letras**. Tus letras solo viven en tu dispositivo (y más adelante, en tu propia nube).

## Modo escenario: controles
- **Siguiente**: deslizar a la izquierda, flecha → o ↓, AvPág (pedal).
- **Anterior**: deslizar a la derecha, flecha ← o ↑, RePág (pedal).
- **Tocar la pantalla**: muestra/oculta los botones (A−, Auto, A+, tema, desplazar, salir).
- **Espacio**: inicia/pausa el desplazamiento automático (cuando la letra no cabe).
- El tamaño que elijas con A−/A+ queda guardado para esa canción. "Auto" vuelve al ajuste automático.

## Limitaciones conocidas (honestas)
- **Pantalla encendida**: funciona en iPadOS 16.4 o más nuevo. Si no, desactiva el bloqueo automático en Ajustes del iPad → Pantalla y brillo.
- **Pantalla completa**: en Safari normal el iPad deja ver una barra arriba; instalada en la pantalla de inicio (etapa 5) se ve completa.
- **Safari puede borrar datos** de páginas web que no usas en 7 días, salvo que la app esté instalada en la pantalla de inicio. Por eso: instálala y haz respaldos (Ajustes → Exportar respaldo).
- **PDF**: la alineación de acordes en PDF es aproximada (el PDF no guarda espacios, solo posiciones). En Word y TXT se conserva exacta.
- **Word antiguo (.doc)** no se puede leer: hay que guardarlo como .docx.
