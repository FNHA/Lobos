# Lobos y Aldeanos 🐺📺📱

Juego de roles secretos para 4 a 12: la tele es la plaza y narra, y cada móvil guarda la carta de su dueño.

- **Todos tocan a la vez.** De noche cada móvil pregunta algo, también a los aldeanos, para que nadie delate su papel.
- **Personajes:** lobo, lobo alfa, aldeano, vidente, curandera, vigía, cazador, bruja, alcalde, gemelos y bufón, más el flechazo (dos enamorados).
- **Barajas** clásica, completa, caos o a mi gusto. Opcionales: sucesos diarios y última defensa.
- **Anfitrión 👑:** el primer móvil maneja la tele desde el sofá.
- **Cuaderno de notas** privado en cada móvil.
- **Bots** de tres niveles que acusan, mienten y votan solo con lo que saben.
- Pausa, reconexión, recarga de la tele sin perder la partida, copia sin conexión y resumen final de lo que pasó de verdad.

## Archivos
| Archivo | Qué hace |
|---|---|
| `src/juego/reglas.js` | Reglas, fases y bots. No toca la pantalla. |
| `src/juego/tele.js` | Menú, plaza, narración y anfitrión de los móviles. |
| `src/juego/movil.js` | Pantallas del móvil. |
| `src/juego/escena.js`, `figuras.js` | Dibujo de la aldea y de los vecinos. |
| `src/juego/audio.js`, `frases.json` | Sonido y frases del narrador (`herramientas/voz.py` las graba). La música la compone `herramientas/musica.py` con muestras CC0. |
| `src/core/` | Conexión, QR y copia sin conexión, de la plantilla común. |

## Compilar y probar
```bash
python3 build.py
cd tests && npm install
node sim.js        # miles de partidas: reglas, secretos y equilibrio
node moviles.mjs   # tele y 5 móviles (URL=https://... para probar en directo)
node sinred.mjs    # copia sin conexión
node capturas.mjs  # imágenes para revisar
```
En la tele, `?diag` enseña los fotogramas por segundo.

Publicar: **Settings → Pages**, rama `main`, carpeta `/docs`.

## Ideas de los jugadores
Al salir de la pantalla final, la tele pregunta si alguien tiene una idea para mejorar el juego; se puede saltar. Los móviles la mandan escrita. Se guardan en el navegador de la tele, con las de los demás juegos, y se leen en la página de inicio (botón 💡). El archivo `ideas.js` es el mismo en todos.
