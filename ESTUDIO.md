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
- Voz, música, sincronía de labios y render en la nube: los videos van sin sonido salvo que Ivan suba una voz.

## Campo continuo (`src/Pampa3D.tsx` y `src/piezasPampa.ts`)
Otro look, usado en "El campo también se vende acá" (`ElCampo`): un solo campo con horizonte y cielo, y la cámara viaja de parada en parada sin cortar.
- `LUGAR` ubica cada parada; cada `Toma` dice a cuál mira y desde dónde. `desde` marca el cuadro en que arranca la acción de cada una.
- `Luz` cambia la hora del día. Las letras van en el cielo, detrás del canvas: revisar que ningún objeto alto las tape.
- Cultivos (`cultivo`) y cortinas de árboles son miles de copias de una sola planta, con viento.
