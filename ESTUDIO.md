# Guía del estudio 3D

Lo útil de la habilidad "autonomous-3d-film-studio" que subió Ivan, adaptado a Remotion y three.js. Mandan CLAUDE.md y lo que pida Ivan.

## Del guion a las tomas
1. Gancho en los primeros 2 segundos: una pregunta o algo que se mueve. Nada de presentaciones.
2. Una acción por toma, de 2 a 3 segundos. Una toma más larga solo si algo se transforma en pantalla.
3. Cada frase tiene su cambio en el 3D: algo se arma, aparece, se abre o se compara.
4. Alternar toma abierta, detalle y toma abierta. No repetir el mismo encuadre en dos tomas seguidas.
5. Antes de animar, escribir la lista de tomas: cuadro de inicio, qué se ve, texto, lente y movimiento.
6. Si se puede, que el final enganche con el principio para que se vea en bucle.

## Encuadre (1080x1920)
- Textos y objetos importantes entre y=230 y y=1536. Lo de afuera lo tapan los botones de la app; ahí solo el logo o adornos.

## Qué tiene `src/Estudio3D.tsx`
- `cine`: sol cálido, relleno con reflejos de estudio, contraluz que acompaña a la cámara y color que cuida la marca. Usarlo en los videos nuevos. Los entregados no lo llevan, así salen iguales si se vuelven a renderizar.
- `mm` en cada plano, `[entrada, salida]`: 24 lugar amplio, 35 personas, 50 natural, 85 detalle. Si cambia durante la toma, el fondo se estira y el objeto queda igual.
- `despiece` en cada objeto: función de cuadro propio a 0 (armado) o 1 (separado). Sirve para que la escena se arme sola.
- Barrido entre planos (por defecto) o corte seco (`corte`).
- Ejemplo con todo: composición `MuestraEstudio`.

## Movimiento
- Un anticipo de 4 a 8 cuadros hacia el otro lado antes de un gesto rápido. Nada lineal en personas.
- Quien está quieto igual respira o se mueve apenas.

## Revisión
- `sh herramientas/revisar-video.sh out/video.mp4 lamina.jpg` y mirar la lámina: nada cortado, nada flotando ni atravesado, luz pareja entre tomas.
- Si una toma falla, corregir y volver a renderizar solo sus cuadros.

## Lo que no se usa
- Blender: anda en el contenedor (paquete `bpy`), pero con Cycles una escena simple a 1080x1920 tardó 26 s por cuadro. Un video de 30 s llevaría más de 6 horas. Sirve para una imagen suelta.
- Música, sincronía de labios y render en la nube. Voz solo si Ivan la pide o la sube.

## Campo continuo (`src/Pampa3D.tsx` y `src/piezasPampa.ts`)
Otro look, usado en "El campo también se vende acá" (`ElCampo`): un solo campo con horizonte y cielo, y la cámara viaja de parada en parada sin cortar.
- `LUGAR` ubica cada parada; cada `Toma` dice a cuál mira y desde dónde. `desde` marca el cuadro en que arranca la acción de cada una.
- `Luz` cambia la hora del día. Las letras van en el cielo, detrás del canvas: revisar que ningún objeto alto las tape.
- Cultivos (`cultivo`) y cortinas de árboles son miles de copias de una sola planta, con viento.

## Cine nocturno (`src/Cine3D.tsx` y `src/piezasCine.ts`)
Look de "Alquilar o arrendar un campo" (`ArrendarCampo`), tomado del reel que pasó Ivan: fondo oscuro, contraluz naranja, dron, mapa de noche y primeros planos.
- Cada toma es una escena propia con `mover(t, dur)`. Devuelve el `Aire`: sol, bruma, foco, desenfoque, brillo y exposición.
- `terreno()` dibuja lotes, surcos y caminos por cálculo; `arbolMonte` y `mata` hacen plantas de hojas; `cerco` es el contorno de luz.
- Texto: etiqueta chica, título grande con una palabra en naranja y renglones que entran con la voz.
- Voz: `herramientas/acomodar-voz.py` corta la grabación en los silencios y pone cada frase en su cuadro. Los cuadros tienen que coincidir con los de `ArrendarCampo.tsx`. Para otra voz, medir de nuevo.
- Cuadros usados: 0:6 2.5:101 6:214 8.32:304 11.44:404 15.5:529 17.15:587 18.1:640 19.12:685 20.03:727 21:774 22.56:867 24.48:958 27.76:1074 30.32:1172 31.44:1208 (total 1296).

## Cine de día (`src/piezasDia.ts`)
Es el mismo cine, con el tono alegre que pidió Ivan. Sale en "Más de 2.800 avisos", segunda versión (`MasDe2800Cine`).
- `dia(...)` arma el sol alto de frente y `cielo(...)` devuelve el `Aire` claro: cielo dorado, nubes blancas, casi sin brillo ni viñeta. Los cambios de toma abren con un golpe de luz (`abre` mayor que 1), no desde oscuro.
- `Aire` suma `vineta`, `abre` y `nubes`. Los valores de fábrica son los del cine nocturno, así los videos anteriores salen iguales.
- `brillo` tiene que quedar bajo (0,05): con papeles y paredes blancas, más brillo deja todo lechoso.
- Texto en tinta y naranja hondo sobre un velo claro. `papeles()` hace avisos de muestra sin precio; `dFicha` usa el aviso real de Coronel Du Graty de `avisos.json`.
- Voz en `public/voz/avisos-2800.wav`. Cuadros usados: 0:4 4.96:158 5.76:194 6.4:230 7.28:266 7.92:302 8.88:342 9.84:380 11.2:428 13.6:520 14.48:556 15.52:600 16.88:654 19.2:730 21.76:824 23.12:874 24.48:926 26:974 28.2:1054 30.08:1120 30.8:1146 31.92:1196 32.6:1220 33.5:1272 34.56:1310 36.08:1374 37.08:1412 (total 1500).
- Cada suelo lleva `customProgramCacheKey`: sin esa clave, al renderizar todo seguido los lotes salen lisos, aunque en cuadros sueltos se vean bien.

## Pueblo de noche con calles prendidas (`src/piezasPueblo.ts`)
Look de "Alquilar en Charata y Villa Ángela" (`AlquilarCharataVilla`), tomado del reel de Rafaela que pasó Ivan: calles que se prenden, línea de puntos que se recorre, carteles verdes de ruta y números que giran, con los colores de la marca.
- `pueblo('charata' | 'villaangela')` arma el pueblo una sola vez, con calles, avenidas y manzanas de verdad (`public/data/alquilar.json`, hecho con `herramientas/preparar-alquilar.py`). Todas las tomas del pueblo lo comparten; cada una muestra solo lo suyo con `propio`.
- `enCasa` gira alrededor de una vivienda que se abre (`vivienda`), `corre` sigue la luz por la calle, `conCartel` muestra el nombre del pueblo.
- `Tablero` (en la composición) es el precio que gira. Durante el giro pasan números al azar: tiene que frenar antes de que termine la voz.
- La calle San Lorenzo y la terminal de Charata están en su lugar real; el resto de las ubicaciones es ilustrativo y el video lo dice.
- Voz en `public/voz/alquilar.wav`. Cuadros usados: 0:4 2.95:95 4.2:139 8.9:284 13.85:442 18.1:582 22.3:716 28.65:908 32.2:1024 34.65:1124 35.7:1160 (total 1290).

## Algodonal con luz de tarde (`src/piezasAlgodon.ts`)
Look de "Algodón: lo que fuimos y lo que somos" (`Algodon`): el cine de día con sol bajo (`tarde` y `dorado`) para lo de antes y sol alto (`dia` y `cielo`) para lo de hoy.
- `algodonal(...)` siembra surcos de plantas: con detalle hasta `corte`, livianas atrás. `capullo(r, fino)` se abre con `abrir(k)`; `pelusa` es el algodón que flota.
- `cosechero` junta y carga la bolsa; `zorra` es el acoplado; `fotoVieja(i)` dibuja una foto en sepia (con -1, el marco vacío de "Tu foto").
- En `aPueblos` la cámara va de pueblo en pueblo siguiendo un hilo; los que quedan lejos se guardan para no tapar el título y vuelven todos al final.
- Voz en `public/voz/algodon.wav`. Cuadros usados: 0:6 3.0:108 4.36:160 5.72:214 8.42:296 9.85:352 12.3:440 15.72:562 16.68:600 17.8:642 18.76:680 19.96:723 21.0:763 22.04:802 23.3:844 25.64:930 27.64:1004 29.3:1070 30.92:1124 33.9:1234 35.05:1274 (total 1395).
- `herramientas/cuadros.mjs` saca varios cuadros sueltos en una lámina en unos 10 s: sirve para corregir antes del render largo.

## Maqueta de arquitectura (`src/piezasMaqueta.ts`)
Look de "Alquilar cerca de la UNCAUS" (`AlquilarUncaus`), hecho cuando Ivan pidió "más profesional": ciudad blanca con luz de mañana y solo lo importante en naranja.
- `laCiudad()` arma Sáenz Peña con las plantas de edificios y las calles verdaderas (`public/data/uncaus.json`, hecho con `herramientas/preparar-uncaus.py`). Sirve para cualquier pueblo: cambiar el centro y el giro. La UNCAUS y el Ensanche Sur están en su lugar; alturas, departamentos y recorridos son ilustrativos y el video lo dice.
- `obra(...)` hace un edificio con balcones; con `abre` una unidad amueblada sale como un cajón (`userData.abrir`). `ficha` gira alrededor, `recorrido` pinta las cuadras numeradas, `llamada` es el mástil con rótulo.
- `Aire` suma `ao` y `aoR` (sombra suave en los rincones). Vale 0 de fábrica: los videos anteriores salen iguales.
- `enfocar(x, y, radio)` ajusta la sombra a cada toma: radio chico de cerca, si no la gente parece flotar.
- `torres`: un piso cada $50.000 desde cero, así las alturas son proporcionales a los precios.
- Atribución obligatoria: "© OpenStreetMap, Overture Maps".
- Voz en `public/voz/uncaus.wav`, hecha con tramos exactos (`inicio-fin:cuadro`, medidos con silencedetect): 0-1.353:6 1.723-3.567:62 4.094-6.577:136 6.875-8.366:226 8.584-10.21:283 10.679-12.117:352 12.305-13.348:404 13.719-15.019:450 15.466-16.598:512 16.788-18.646:556 19.174-21.535:640 21.856-23.268:718 23.812-24.188:786 24.429-26.182:806 26.62-27.766:878 28.078-30.743:924 31.263-32.007:1026 32.339-33.93:1062 (total 1180).

## Máquinas en primer plano y chapas (`src/piezasContratista.ts`)
Look de "Contratistas: que te encuentren" (`Contratistas`): mañana naranja (`sol` y `manana`), cámara baja pegada a la máquina y textos en chapas inclinadas, como calcomanías, sin velo claro detrás.
- Máquinas nuevas: `pulverizadora`, `enrolladora` con `rollo` y `topadora` (orugas que corren). Todas miran a +x y tienen `userData.rodar`.
- `chapa(...)` es el cartel que mira a cámara. Lleva `alphaTest` para que el cielo y el desenfoque no lo laven.
- `pagina` es una sola escena con cuatro poses de cámara (`PAGINA`). La página, las ubicaciones y los "Disponible" son de ejemplo y el video lo dice.
- `Barrida` marca los cambios de tema; los demás cortes son secos.
- Voz en `public/voz/contratistas.wav`, tramos exactos: 0-1.05:8 1.49-2.68:56 2.77-3.743:98 3.875-4.617:136 4.822-5.687:172 5.867-6.564:210 7.09-8.868:252 9.172-11.652:320 12.21-13.562:414 13.72-14.591:466 14.76-16.089:506 16.615-18.792:564 19.18-20.348:646 20.681-21.931:698 22.264-23.363:752 23.609-25.675:802 26.206-27.184:884 27.457-28.381:926 28.7-30.503:970 31.048-32.037:1044 32.246-33.234:1086 33.72-36.262:1136 36.519-39.497:1222 40.029-40.773:1336 41.116-41.822:1372 42.091-42.707:1402 (total 1480).
