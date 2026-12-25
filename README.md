# Lobos y Aldeanos 🐺📺📱

Juego de roles secretos para 4 a 12: la tele es la plaza y narra, y cada móvil guarda la carta de su dueño.

- **Todos tocan a la vez.** De noche cada móvil pregunta algo, también a los aldeanos, para que nadie delate su papel.
- **Personajes:** lobo, aldeano, vidente, curandera, cazador, bruja, bufón y flechazo (dos enamorados).
- **Bots** de tres niveles que acusan, mienten y votan solo con lo que saben.
- Pausa, reconexión, recarga de la tele sin perder la partida, copia sin conexión y resumen final de lo que pasó de verdad.

## Archivos
| Archivo | Qué hace |
|---|---|
| `src/juego/reglas.js` | Reglas, fases y bots. No toca la pantalla. |
| `src/juego/tele.js` | Menú, plaza, narración y anfitrión de los móviles. |
| `src/juego/movil.js` | Pantallas del móvil. |
| `src/juego/escena.js`, `figuras.js` | Dibujo de la aldea y de los vecinos. |
| `src/juego/audio.js`, `frases.json` | Sonido y frases del narrador (`herramientas/voz.py` las graba). |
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
Publicar: **Settings → Pages**, rama `main`, carpeta `/docs`.
