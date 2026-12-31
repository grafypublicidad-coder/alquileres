# Chaco Al Toque · Muestra del video de alquileres (15 s)

Proyecto Remotion. Video vertical 1080 x 1920, 30 fps, 15 s, sin sonido.
Mapa 3D con MapLibre (sin claves ni servicios pagos): la provincia del Chaco como maqueta,
y en cada pueblo las manzanas en relieve armadas con las calles reales de OpenStreetMap.

## Hacer el video
    npm install
    npm run render
Sale en `out/alquileres-muestra.mp4`. Para verlo y tocarlo en vivo: `npm run studio`.

Si no puede bajar el Chrome de Remotion (remotion.media), bajar el "chrome-headless-shell" de
Chrome for Testing (storage.googleapis.com/chrome-for-testing-public/<versión>/linux64/chrome-headless-shell-linux64.zip)
y renderizar con `--browser-executable=<ruta>/chrome-headless-shell`.

Si la computadora no tiene placa de video y `--gl=angle` da error de WebGL, usar
`npm run render:sin-placa` (el mismo dibujo, hecho por el procesador; tarda más).

## Qué hay
- `src/AlquileresMuestra.tsx`: el video (mapa, pines, tarjetas, cierre).
- `src/camara.ts`: el recorrido de la cámara, cuadro por cuadro.
- `src/maqueta.ts`: el relieve (lotes, sombras y cuadrícula del campo). La forma de las manzanas y las calles es real; la altura de los lotes y los tonos del campo son decorativos.
- `src/marca.ts`: colores y letras de la marca.
- `public/data/avisos.json`: los avisos reales que muestra (precios pedidos por mes, en pesos).
- `public/data/calles.geojson` y `manzanas.geojson`: calles de OpenStreetMap de Du Graty, Charata, Villa Ángela y Sáenz Peña, y las manzanas armadas a partir de ellas.
- `public/data/chaco.geojson`: contorno de la provincia (Natural Earth, dominio público).
- `public/logo/`: logos de Chaco Al Toque. `public/fonts/`: Manrope ExtraBold e Inter (licencia OFL).

## Reglas de contenido (no cambiar)
- Precios: avisos concretos, tal cual el aviso, en pesos. Nada de promedios, nada de redondear para arriba.
- Nombrar varios pueblos y cerrar con "¿Y en tu pueblo, cuánto sale?".
- "Fuente: avisos publicados" solo al final. Dejar visible "© OpenStreetMap" (lo pide la licencia).
- No mencionar inteligencia artificial.

## Video "Por qué nace" (15 s)
Composición `PorQueNace`. Se hace con `npm run render:nace` (o `npm run render:nace:sin-placa`) y sale en `out/por-que-nace-muestra.mp4`.
- `src/PorQueNace.tsx`: las cinco tomas, con el guion en cuadros arriba de todo. `src/avisos.tsx`: tarjetas, dibujos y categorías.
- Las tarjetas son de muestra y no llevan datos. El único precio ($250.000) es el del monoambiente de Du Graty de `avisos.json`.
- Los pines ordenados dentro de cada pueblo son ilustrativos, no marcan avisos reales.
- `calles-santa-sylvina.geojson` y `manzanas-santa-sylvina.geojson`: calles de OpenStreetMap bajadas de Overture Maps, armadas con `herramientas/sumar-santa-sylvina.py`.

## Video "Para inmobiliarias y concesionarias" (27 s)
Composición `ParaNegocios`. Se hace con `npm run render:negocios` (o `npm run render:negocios:sin-placa`) y sale en `out/para-negocios.mp4`.
- `src/ParaNegocios.tsx`: las tomas, con el guion en cuadros arriba de todo.
- `src/piezas.ts`: locales, casas y vehículos en 3D (three.js). `src/Escena3D.tsx`: los apoya en el mapa con la misma cámara.
- Los avisos, la página del teléfono y las fichas en los pueblos son ilustrativos: no marcan avisos reales ni llevan precios.

## Video "Todo en un lugar" (30 s)

Composición `TodoEnUnLugar`. Se hace con `npm run render:todo` (o `npm run render:todo:sin-placa`) y sale en `out/todo-en-un-lugar.mp4`.
- `src/TodoEnUnLugar.tsx`: las tomas, con el guion en cuadros arriba de todo.
- `src/piezasCampo.ts`: las piezas 3D del campo (cosechadora, tractor, hacienda, contratista y lotes).

## Video "Todo en un lugar", versión larga (43 s)
Composición `TodoEnUnLugarLargo`. Se hace con `npm run render:todo-largo` (o `npm run render:todo-largo:sin-placa`) y sale en `out/todo-en-un-lugar-largo.mp4`.
- `src/TodoEnUnLugarLargo.tsx`: las tomas, con el guion en cuadros arriba de todo. Comparte tarjetas y piezas con la versión de 30 s.
- Los avisos, los pines y el teléfono son ilustrativos: no marcan avisos reales ni llevan precios.

## Video "Publicá por WhatsApp" (30 s)

Composición `PublicaPorWhatsApp`. Se hace con `npm run render:whatsapp` (o `npm run render:whatsapp:sin-placa`) y sale en `out/publica-por-whatsapp.mp4`.
- `src/PublicaPorWhatsApp.tsx`: las tomas, con el guion en cuadros arriba de todo.
- `src/piezasVenta.ts`: las piezas 3D nuevas (vendedor, reloj, teléfono, apretón de manos, vendido, moto y galpón).
- La charla, el aviso y las fichas son ilustrativos: no llevan precios ni marcan avisos reales.

## Video "Más de 2.800 avisos" (45 s)
Composición `MasDe2800`. Se hace con `npm run render:2800` (o `npm run render:2800:sin-placa`) y sale en `out/mas-de-2800-avisos.mp4`.
- `src/MasDe2800.tsx`: las tomas, con el guion en cuadros arriba de todo. `src/piezasAvisos.ts`: departamentos, herramientas y "la tarde mirando el celu".
- El número "más de 2.800" es del texto de Ivan; el repositorio no tiene la fuente.

Segunda versión, de día y con voz (50 s): composición `MasDe2800Cine`, `npm run render:2800:cine` (o `npm run render:2800:cine:sin-placa`), sale en `out/mas-de-2800-avisos-v2.mp4`. Tomas y textos en `src/MasDe2800Cine.tsx`, escenas en `src/piezasDia.ts`. Los 2.800 puntos del mapa y los avisos de papel son de muestra; el de $250.000 es real (`public/data/avisos.json`).
- La ficha con precio es el monoambiente real de Du Graty de `avisos.json`. Los pines y las demás tarjetas son ilustrativos.

## Video "Un local para tu emprendimiento" (33 s)
Composición `UnLocal`. Se hace con `npm run render:local` (o `npm run render:local:sin-placa`) y sale en `out/un-local.mp4`.
- `src/UnLocal.tsx`: las tomas, con el guion y los cuatro precios arriba de todo. `src/piezasLocales.ts`: los locales en 3D.
- Los cuatro alquileres (Hermoso Campo, Las Breñas, Charata y Villa Ángela) salen del texto que mandó Ivan; no están en `avisos.json`.
- Los locales son ilustrativos y su lugar en el mapa no marca la dirección del aviso. La calle verde de Las Breñas sí es General Vedia.
- Planos nuevos de Las Breñas y Hermoso Campo: OpenStreetMap bajado de Overture Maps, armados con `herramientas/sumar-pueblo.py`.

## Video "Terreno en cuotas" (31 s)
Composición `TerrenoEnCuotas`. Se hace con `npm run render:terreno` (o `npm run render:terreno:sin-placa`) y sale en `out/terreno-en-cuotas.mp4`.
- `src/TerrenoEnCuotas.tsx`: las tomas, con el guion, los precios y las condiciones arriba de todo. `src/piezasLoteos.ts`: los terrenos y loteos en 3D.
- Los tres precios y las condiciones (Du Graty, Villa Ángela y Las Breñas) salen del texto que mandó Ivan; no están en `avisos.json`. No se muestra ningún total calculado.
- El lugar de cada maqueta en el mapa es ilustrativo. La ruta verde de Du Graty es la que entra por el sur, según OpenStreetMap (`resalte-du-graty-sur.geojson`).

## Video "Comprar un terreno sin sorpresas" (42 s)
Composición `SinSorpresas`. Se hace con `npm run render:sorpresas` (o `npm run render:sorpresas:sin-placa`) y sale en `out/terreno-sin-sorpresas.mp4`.
- Otra visual, a pedido de Ivan: sin mapa, fondos plenos con los colores de la marca, cámara que va de un objeto a otro y letras que entran palabra por palabra.
- `src/SinSorpresas.tsx`: el guion en cuadros, las tomas de cámara, los fondos y las frases, todo arriba. `src/Estudio3D.tsx`: el estudio 3D, sirve para otros videos. `src/piezasRevisar.ts`: los objetos.
- El texto es el de Ivan. No lleva precios ni avisos. No usa datos de OpenStreetMap: el contorno del cierre es de Natural Earth.

## Video "Alquilar en Charata y Villa Ángela" (43 s)
Composición `AlquilarCharataVilla`. Se hace con `npm run render:alquilar` (o `npm run render:alquilar:sin-placa`) y sale en `out/alquilar-charata-villa-angela.mp4`.
- `src/AlquilarCharataVilla.tsx`: tiempos, textos y precios, arriba de todo. `src/piezasPueblo.ts`: los pueblos y las viviendas en 3D.
- Los seis precios salen del texto de Ivan, que confirmó que son de avisos publicados; no están en `avisos.json`.
- Calles de OpenStreetMap (bajadas de Overture Maps). Las viviendas y su ubicación son ilustrativas.

## Video "Algodón: lo que fuimos y lo que somos" (46 s)
Composición `Algodon`. Se hace con `npm run render:algodon` (o `npm run render:algodon:sin-placa`) y sale en `out/algodon.mp4`.
- `src/Algodon.tsx`: tiempos y textos, arriba de todo. `src/piezasAlgodon.ts`: el algodón, la gente y las 14 escenas.
- El texto es el de Ivan (número 17), sin fechas ni cifras agregadas. Las fotos viejas son dibujos en sepia hechos por código: no son fotos reales de nadie.
- La ubicación de Quitilipi y Villa Berthet sale de Wikipedia; las casitas del mapa son ilustrativas.
