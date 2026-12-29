/* ===== LOBOS Y ALDEANOS ===== Datos del juego. La lógica está en reglas.js; la tele, en tele.js; el móvil, en movil.js. */
const GAME={id:'lobos',title:'Lobos y Aldeanos',sub:'Alguien en esta plaza está mintiendo.',
  ideas:['Más personajes','Más sucesos','Rondas más cortas','Más tiempo para hablar','Bots más listos'],
  rules:[
    '<b>La idea:</b> cada uno recibe en su móvil un personaje secreto. Unos pocos son lobos y se conocen entre ellos. Los demás son vecinos y no saben quién es quién.',
    '<b>Noche:</b> los lobos eligen víctima y los personajes con poder actúan. Todos los móviles preguntan algo a la vez, para que nadie delate su papel por tocar la pantalla. Con lo que contestan los vecinos sale el «rumor del pueblo».',
    '<b>Día:</b> la tele cuenta qué ha pasado y toca discutir en voz alta. Desde el móvil podéis además acusar, defender o proclamaros vidente (sea verdad o no). Eso sale en la tele, y es lo que escuchan los bots.',
    '<b>Votación:</b> en secreto y a la vez. Luego la tele enseña uno a uno quién votó a quién. Si hay empate se vota otra vez entre los empatados; si se repite, no hay condena. Si gana el voto en blanco, tampoco.',
    '<b>Gana el pueblo</b> cuando no queda ningún lobo. <b>Ganan los lobos</b> cuando son tantos como los demás.',
    '<b>Prisa:</b> si dos tercios de los vivos pulsan «Listo para votar», se vota sin esperar. En la tele se puede pausar, dar un minuto más o pasar de fase.',
    '<b>Anfitrión:</b> el primer móvil que entra lleva la corona 👑 y puede manejar la tele desde el sofá: empezar, pausar, pasar de fase o jugar otra. En el menú de la tele se la puedes dar a otra persona pasando el ratón por su vecino.',
    '<b>Fantasmas:</b> si mueres, tu móvil te enseña todas las cartas (se puede quitar en el menú). Disfruta y no digas nada.'],
  credits:'Sonidos: grillos de Lisa Redfern y hoguera de ezwa (dominio público), pájaros de kvgarlic (CC0), golpes de SFX Kit de Wyzowl (CC0), lobo, búho, cuervos, trueno, viento y caldero de la colección Moodist (licencia de Pixabay o CC0). Música: composición propia con instrumentos de VSCO 2 Community Edition, de Versilian Studios (CC0). Narrador: voz sintética Piper «davefx» (datos CC0). Letras: Grenze Gotisch y Alegreya (licencia SIL OFL). Código QR: Kazuhiko Arase (MIT). Dibujos propios.'};
