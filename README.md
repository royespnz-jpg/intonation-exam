# Intonation Exam

El examen de entonación con los **14 patrones** del inventario del manual (*Inventory of Intonation Patterns Having
Grammatical Meanings*, Lessons 6 & 7). Son tres lecturas en voz alta, con reloj, y cada una se graba. Cada grabación va
a tu Google Drive y a una planilla donde marcás, oración por oración, las que se dijeron con su patrón. La nota se suma
sola.

## El examen

| Parte | Qué hacen | Tiempo | Puntos |
| --- | --- | --- | --- |
| **Reading 1** | Leen en voz alta 15 oraciones; cada una muestra el nombre de su patrón | 50 s para preparar, 50 s para leer | 15 |
| **Reading 2** | Otras 15 oraciones, con el mismo formato | 50 s y 50 s | 15 |
| **Reading 3** | Otras 15 oraciones, con el mismo formato | 50 s y 50 s | 15 |

En total son **45 puntos**, y el examen vale **5 %** del curso. Dura unos 8 minutos. Las consignas se oyen (voz del
navegador) y se leen en pantalla. Las oraciones aparecen cuando empieza el reloj de preparación.

- **Los 14 patrones en cada lectura, más uno.** Las Readings 1 y 3 tienen dos clases de *nonfinal intonation*. La
  Reading 2 tiene una oración con dos patrones juntos (*Command + direct address*). Entre las tres lecturas aparecen las
  tres clases de *nonfinal* y las dos de *tag question*.
- **Oraciones cortas y nuevas.** Las 15 oraciones de cada lectura se leen con calma en unos 37 segundos, así que sobra
  tiempo en los 50. Ninguna sale de la práctica, del manual ni del *Recording VI*.
- **La negrita.** Cuando el patrón es solo una parte de la oración (la *tag*, el nombre, el primer grupo de palabras, la
  palabra en *focus*), esas palabras van en **negrita**. Si no hay negrita, el patrón es toda la oración.
- **Los números nunca aparecen en la página.** Los estudiantes ven solo la oración y el nombre del patrón. Los números
  están en **tu copia** del script (en los encabezados de cada lectura y en la hoja *Patterns*), que no está en este
  repositorio.
- **El reloj** corre solo: 50 s para preparar y 50 s para leer cada lectura (`PREP` y `RESPONSE` en
  [`js/format.js`](js/format.js); con `CLOCK = false` se apaga, como en la práctica). Es un anillo que se vacía: azul
  mientras preparan y rojo mientras graba. Se pone ámbar en los últimos 10 segundos, y en los últimos 5 se pone rojo y
  parpadea. Suena un pitido justo antes de grabar.
- **El micrófono** se pide una vez, en la prueba antes de empezar. Después graba solo durante cada lectura y se cierra
  al terminar la Reading 3.
- **No se pierde nada.** Cada grabación se guarda en el navegador y se envía enseguida. Si se corta internet, se
  reintenta el envío. Al final el estudiante ve “✓ Sent” en cada lectura.
- **Si se recarga la página**, el examen sigue desde la lectura que estaba grabando. La planilla lo cuenta en
  *Restarts*, y también cuenta cuántas veces el estudiante salió de la página.
- **Es otro sitio que la práctica**, aunque los dos están en `royespnz-jpg.github.io`: el examen guarda su propio script,
  sus grabaciones y su sesión, así que nada de la práctica se mezcla con el examen.

## Instalación

1. **La planilla y el script.**
   1. Creá una planilla **nueva** (<https://sheets.new>), no la de la práctica, y abrí **Extensiones → Apps Script**.
   2. Borrá lo que haya y pegá **tu copia** del script, la que tiene los números de los patrones. Te la paso aparte,
      porque no está en el repositorio. Son 6 partes cortas:
      - La **parte 1** va en `Código.gs`, reemplazando todo.
      - Cada una de las otras va en un archivo nuevo (**＋ → Secuencia de comandos**, llamalo `parte2`, `parte3`…).
      - Cada parte empieza con `/* ── Intonation Exam · parte N de 6 ── */` y termina con
        `/* ── fin de la parte N de 6 ── */`. Si no ves esa última línea, se cortó al pegar.
   3. Guardá, elegí **`setup`**, **▶ Ejecutar** y aceptá los permisos.

   `setup` crea las hojas *Exams*, *Reading 1*, *Reading 2*, *Reading 3*, *Patterns* y *Rubric*, y la carpeta
   *Intonation Exam — Recordings* en tu Drive.

   > El [`Code.gs`](google-apps-script/Code.gs) y las [partes](google-apps-script/partes/) de este repositorio también
   > funcionan, pero no tienen los números de los patrones. La página **Teacher** te avisa si conectaste esa copia.
2. **Implementar → Nueva implementación → Aplicación web.** Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier
   persona**. Copiá la URL que termina en `/exec`.
3. **En el examen, abrí la página Teacher** (`…/#teacher`, código **1234**). Pegá la URL, tocá *Test* y después *Save*.
   *Save* no guarda la URL del script de la práctica (las grabaciones del examen irían a la planilla de la práctica).
   - Ahí está el link para los estudiantes. Si escribís el grupo (por ejemplo *3B*), el link lo lleva y los audios de ese
     grupo quedan en su propia carpeta.
   - También están todas las oraciones con el nombre de su patrón, una **vista previa** de cada paso (sin grabar nada) y
     un link para probar el examen completo (queda marcado *demo* en la planilla).
   - Para no tener que pegar la URL en cada computadora, también podés ponerla en [`js/config.js`](js/config.js)
     (`SCRIPT_URL`).

> **¿Cambiaste el script?** Guardar no alcanza: la URL `/exec` sigue usando la versión anterior hasta que la publiques.
> Andá a **Implementar → Administrar implementaciones → ✏️ (la implementación de siempre) → Versión: Nueva versión →
> Implementar.** Así la URL no cambia.

### Cómo se pone la nota

Cada lectura tiene su hoja (*Reading 1*, *Reading 2*, *Reading 3*), con **una fila por estudiante**:

1. Tocá **▶ Listen** para oír la grabación (se abre en tu Drive).
2. Marcá la **casilla** de cada oración que dijo con la entonación de su patrón. Cada columna tiene en el encabezado la
   oración, su patrón y sus números.
3. **Score** cuenta las casillas marcadas (de 15). Queda en blanco hasta que marcás la primera; si ninguna oración está
   bien, escribí 0 en *Score*.

La hoja **Exams** junta todo solo: la nota de cada lectura, el **total (de 45)** y el **porcentaje (de 5 %)**, que es
puntos × 5 ÷ 45 con dos decimales. Un “—” quiere decir que esa lectura no se grabó; en blanco, que todavía no la
calificaste.

| Hoja | Qué tiene |
| --- | --- |
| **Exams** | Una fila por estudiante: inicio, nombre, grupo, estado, la nota de cada lectura, total, porcentaje, fin, veces que salió de la página, reinicios y la carpeta de sus audios |
| **Reading 1, 2 y 3** | Una fila por estudiante: **▶ Listen**, segundos, una casilla por oración, **Score**, *Comments* y la hora de la grabación |
| **Patterns** | Todas las oraciones con su patrón, sus números y una nota para calificar (las palabras en negrita van en MAYÚSCULAS) |
| **Rubric** | Cómo se califica |

Los audios quedan en *Intonation Exam — Recordings / grupo / nombre · código* (sin grupo en el link, van a *No group*).

## Cambiar el examen

Las oraciones, los nombres de los patrones, el reloj y el valor del examen están en [`js/format.js`](js/format.js). Las
consignas cambian solas con el reloj y sus tiempos. Los números de cada oración están en un archivo privado
(`key/key.mjs`) que nunca se sube al repositorio. Después de cambiar algo:

```bash
npm run gs        # copia las oraciones al script y lo vuelve a partir en partes cortas
                  # (con key/key.mjs presente, escribe también tu copia con los números en google-apps-script/private/)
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

*Material de clase basado en el inventario de patrones de entonación del* Manual of American English Pronunciation
*(Lessons 6 & 7).*
