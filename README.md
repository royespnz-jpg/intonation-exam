# Intonation Exam

Una página: un texto para leer en voz alta, con reloj. Se califica la **entonación** de los grupos de palabras en
**negrita**: son 25, cada uno con un patrón de entonación del manual. La grabación va a tu Google
Drive y a una planilla donde marcás, palabra por palabra, las que se dijeron bien. La nota se suma sola.

## El examen

| Parte | Qué hacen | Tiempo | Puntos |
| --- | --- | --- | --- |
| **Reading** | Leen en voz alta el texto *There must be another way* | 1 minuto para preparar, 2 minutos para leer | 25 |

El examen vale **5 %** del curso (puntos × 5 ÷ 25) y dura unos 4 minutos. Las consignas se oyen (voz del navegador) y
se leen en pantalla. El texto aparece cuando empieza el reloj de preparación.

- **El texto es el tuyo, acortado.** Son oraciones enteras, en orden y sin cambiar nada: de la primera (“There must be
  another way,” I told myself, discouraged.) a “I kept falling short.”; de “I didn’t want to do impressions…” a “I only
  needed three things: the audio, the printed text, and a pencil.” (sin “In my mind…”); las líneas de “To learn
  words…”, “To learn sounds…” y “For intonation patterns...nothing.”; “That’s why I’ve developed a system…” y el final,
  “Ready? Let’s get started.” Quedan afuera las oraciones sobre leer sin el audio y sentirse un impostor, y la parte
  de las investigaciones y los artículos académicos. Son 173 palabras: se leen con calma en unos 85 segundos, así que
  sobra tiempo en los 2 minutos.
- **Los 25 grupos en negrita**, cada uno con su patrón de entonación:

  | Patrón | Cuántos | Grupos en negrita |
  | --- | --- | --- |
  | **Statement** | 12 | There must be another way · trying to imitate it as closely as possible · I kept falling short · and copy someone else’s voice · just like any natural-born German would · and did lots of research · I finally figured it out · The solution was simple · we have written language and dictionaries · we have romanization and the International Phonetic Alphabet (IPA) · nothing · so it can be studied and learned just like words and sounds are |
  | **Nonfinal: closely connected** | 5 | I could make the sounds · I didn’t want to do impressions · So I practiced hard · To learn words · To learn sounds |
  | **Nonfinal: suspense** | 3 | One day · I only needed three things · For intonation patterns... |
  | **Series with and** | 3 | the rhythm, the pitch, and the musicality · to speak, understand, and be understood · the audio, the printed text, and a pencil |
  | **Yes-no question** | 1 | Ready? |
  | **Command** | 1 | Let’s get started |

- **Los estudiantes ven el texto con los grupos en negrita y subrayados**, sin números ni el nombre del patrón. La
  consigna del principio les dice que la lectura vale 25 puntos y que se evalúan las oraciones y frases subrayadas, un
  punto cada una, por su entonación. Los niveles de tono de cada grupo, y qué escuchar, están en **tu copia** del
  script, en los encabezados de la hoja *Reading* y en la hoja *Items*. No están en este repositorio.
- **No hay límite de estudiantes.** Todos usan el mismo link, al mismo tiempo o no, y si alguien lo hace dos veces,
  quedan los dos intentos (cada uno es una fila).
- **El reloj** corre solo: 1 minuto para preparar y 2 minutos para leer (`PREP` y `RESPONSE` en
  [`js/format.js`](js/format.js); con `CLOCK = false` se apaga, como en la práctica). Es un anillo que se vacía: azul
  mientras preparan y rojo mientras graba. Se pone ámbar en los últimos 10 segundos, y en los últimos 5 se pone rojo y
  parpadea. Suena un pitido justo antes de grabar.
- **El micrófono** se pide una vez, en la prueba antes de empezar. Después graba solo durante la lectura y se cierra al
  terminar.
- **No se pierde nada.** La grabación se guarda en el navegador y se envía enseguida. Si se corta internet, se reintenta
  el envío. Al final el estudiante ve “✓ Sent”.
- **Si se recarga la página**, el examen vuelve a la lectura si no se había grabado. La planilla lo cuenta en
  *Restarts*, y también cuenta cuántas veces el estudiante salió de la página.
- **Es otro sitio que la práctica**, aunque los dos están en `royespnz-jpg.github.io`: el examen guarda su propio script,
  sus grabaciones y su sesión, así que nada de la práctica se mezcla con el examen.

## Instalación

1. **La planilla y el script.**
   1. Creá una planilla **nueva** (<https://sheets.new>), no la de la práctica, y abrí **Extensiones → Apps Script**.
   2. Borrá lo que haya y pegá **tu copia** del script, la que tiene los niveles de tono. Te la paso aparte,
      porque no está en el repositorio. Son 6 partes cortas:
      - La **parte 1** va en `Código.gs`, reemplazando todo.
      - Cada una de las otras va en un archivo nuevo (**＋ → Secuencia de comandos**, llamalo `parte2`, `parte3`…).
      - Cada parte empieza con `/* ── Intonation Exam · parte N de 6 ── */` y termina con
        `/* ── fin de la parte N de 6 ── */`. Si no ves esa última línea, se cortó al pegar.
   3. Guardá, elegí **`setup`**, **▶ Ejecutar** y aceptá los permisos.

   `setup` crea las hojas *Exams*, *Reading*, *Items* y *Rubric*, y la carpeta *Intonation Exam — Recordings* en tu
   Drive.

   > El [`Code.gs`](google-apps-script/Code.gs) y las [partes](google-apps-script/partes/) de este repositorio también
   > funcionan, pero no tienen los niveles de tono. La página **Teacher** te avisa si conectaste esa copia.
2. **Implementar → Nueva implementación → Aplicación web.** Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier
   persona**. Copiá la URL que termina en `/exec`.
3. **En el examen, abrí la página Teacher** (`…/#teacher`, código **1234**). Pegá la URL, tocá *Test* y después *Save*.
   *Save* no guarda la URL del script de la práctica (las grabaciones del examen irían a la planilla de la práctica).
   - Ahí está el link para los estudiantes. Si escribís el grupo (por ejemplo *3B*), el link lo lleva y los audios de ese
     grupo quedan en su propia carpeta.
   - También está el texto con el número de cada negrita y su patrón de entonación, una **vista previa** de cada
     paso (sin grabar nada) y un link para probar el examen completo (queda marcado *demo* en la planilla).
   - Para no tener que pegar la URL en cada computadora, también podés ponerla en [`js/config.js`](js/config.js)
     (`SCRIPT_URL`).

> **¿Cambiaste el script?** Guardar no alcanza: ejecutá **`setup`** otra vez y publicalo, porque la URL `/exec` sigue
> usando la versión anterior hasta que la publiques. Andá a **Implementar → Administrar implementaciones → ✏️ (la
> implementación de siempre) → Versión: Nueva versión → Implementar.** Así la URL no cambia.

### Si ya tenías la planilla del examen de tres lecturas

Usá la misma planilla y la misma URL: pegá tu copia nueva del script (las 6 partes), ejecutá **`setup`** y publicá una
versión nueva (ver arriba). Lo del examen anterior queda como estaba: su hoja *Exams* pasa a llamarse *Exams (old)*
(con las notas de las tres lecturas, que se siguen leyendo de sus hojas), y *Reading 1*, *Reading 2*, *Reading 3* y
*Patterns* no cambian. El examen nuevo usa sus propias hojas: *Exams*, *Reading* e *Items*.

### Cómo se pone la nota

La hoja **Reading** tiene **una fila por estudiante**:

1. Tocá **▶ Listen** para oír la grabación (se abre en tu Drive).
2. Marcá la **casilla** de cada grupo en negrita que dijo con su patrón. Cada columna tiene en el encabezado su número,
   las palabras, el patrón, los niveles de tono y qué escuchar.
3. **Score** cuenta las casillas marcadas (de 25). Queda en blanco hasta que marcás la primera; si ninguna está bien,
   escribí 0 en *Score*.

La hoja **Exams** junta todo sola: la nota (de 25) y el **porcentaje (de 5 %)**, que es puntos × 5 ÷ 25 con dos
decimales. Un “—” quiere decir que la lectura no se grabó; en blanco, que todavía no la calificaste.

| Hoja | Qué tiene |
| --- | --- |
| **Exams** | Una fila por estudiante: inicio, nombre, grupo, estado, la nota, el porcentaje, fin, veces que salió de la página, reinicios y la carpeta de sus audios |
| **Reading** | Una fila por estudiante: **▶ Listen**, segundos, una casilla por grupo en negrita, **Score**, *Comments* y la hora de la grabación |
| **Items** | Los 25 grupos en negrita: su patrón, sus niveles de tono y qué escuchar |
| **Rubric** | Cómo se califica |

Los audios quedan en *Intonation Exam — Recordings / grupo / nombre · código* (sin grupo en el link, van a *No group*).

## Cambiar el examen

El texto, las negritas y el patrón de cada una, el reloj y el valor del examen están en
[`js/format.js`](js/format.js). Las consignas cambian solas con el reloj. Los niveles de tono de cada grupo están en un
archivo privado (`key/key.mjs`) que nunca se sube al repositorio. Después de cambiar algo:

```bash
npm run gs        # copia el texto al script y lo vuelve a partir en partes cortas
                  # (con key/key.mjs presente, escribe también tu copia en google-apps-script/private/)
npm run version   # antes de publicar: pone una versión nueva a los archivos (?v=…)
npm test
```

Si cambiaste el script, pegá de nuevo las partes que cambiaron, corré `setup` y publicá una versión nueva (ver arriba).

## Publicarlo

En el repositorio: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`** → **Save**.
En uno o dos minutos queda en `https://royespnz-jpg.github.io/intonation-exam/`.

## Probarlo

```bash
npm start     # http://localhost:8080 ( …/?demo=1 el examen completo, marcado demo; …/?quick=1 acorta los relojes al 10 %)
npm test
```

No hay dependencias ni build: es HTML, CSS y JavaScript. Funciona en Chrome, Edge, Firefox y Safari, también en el
celular. Conviene usar auriculares.

*Material de clase. El texto es el de la clase, acortado para el examen; los patrones de entonación siguen el*
Manual of American English Pronunciation *(Lessons 6 & 7).*
