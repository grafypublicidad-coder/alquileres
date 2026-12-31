import './fuentes';
import {useEffect, useRef, useState} from 'react';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useDelayRender, useVideoConfig} from 'remotion';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {C, TEXTO, TITULO, alfa, mezcla, pesos} from './marca';
import {ANCHO, ALTO, CH, Camara, DG, GENERAL, LngLat, SS, Toma, Vuelo, alturaProvincia, crearRecorrido, proyectar} from './camara';
import {Atmosfera, MESA, Pin, SOMBRA, agregarCapas, estilo, fijo, opcionesMapa, tituloGrande} from './AlquileresMuestra';
import {AH, AW, Aviso, AvisoFoto, CATEGORIAS, Categoria, FH, FW, Icono} from './avisos';
import datos from '../public/data/avisos.json';
import pueblos from '../public/data/pueblos.json';

export const DURACION_NACE = 450; // 15 s a 30 fps

// Guion, en cuadros.
const BUSCA = 68; // toma 2: la lupa no lo encuentra
const ORDENA = 136; // toma 3: las tarjetas se ordenan en filas
const VUELAN = 184; // las tarjetas bajan a la maqueta como pines
const RECORRE = 222; // toma 4: la cámara baja a los pueblos
const CIERRE = 384; // toma 5

const TOMAS: Toma[] = [
	{f: 200, c: GENERAL, z: 8.66, p: 44, b: -3, gb: 0.08, gz: 0.0015, cy: 1090},
	{f: 262, c: DG, z: 14.72, p: 58, b: 20, gb: 0.3, gz: 0.004, cy: 985},
	{f: 313, c: SS, z: 14.8, p: 58, b: -18, gb: 0.3, gz: 0.004, cy: 985},
	{f: 364, c: CH, z: 14.6, p: 58, b: 16, gb: -0.3, gz: 0.004, cy: 985},
	{f: 425, c: GENERAL, z: 8.62, p: 42, b: 0, gb: 0.06, gz: 0.0015, cy: 990},
];
const VUELOS: Vuelo[] = [
	[RECORRE, 248, 99],
	[275, 299, 10.6],
	[326, 350, 10.1],
	[377, 403, 99],
];
const {camara} = crearRecorrido(TOMAS, VUELOS);

const PUEBLOS: {nombre: string; c: LngLat; b: number; desde: number; hasta: number}[] = [
	{nombre: 'Coronel Du Graty', c: DG, b: 20, desde: 238, hasta: 283},
	{nombre: 'Santa Sylvina', c: SS, b: -18, desde: 290, hasta: 334},
	{nombre: 'Charata', c: CH, b: 16, desde: 341, hasta: 384},
];

const azar = (n: number) => Math.abs(Math.sin(n * 91.7 + 13.3) * 43758.5453) % 1;
const mez = (a: number, b: number, t: number) => a + (b - a) * t;
const suave = Easing.bezier(0.45, 0, 0.2, 1);

export const PorQueNace: React.FC = () => {
	const frame = useCurrentFrame();
	const cam = camara(frame);
	return (
		<AbsoluteFill style={{backgroundColor: MESA, fontFamily: TEXTO}}>
			<Mapa frame={frame} cam={cam} />
			<PinesPueblos frame={frame} cam={cam} />
			<PinesCategorias frame={frame} cam={cam} />
			<Monton frame={frame} cam={cam} />
			<Busqueda frame={frame} />
			<Encabezado frame={frame} />
			<Titulo frame={frame} desde={-20} hasta={BUSCA} panel>
				¿Te pasó de <span style={{color: C.hondo, whiteSpace: 'nowrap'}}>no encontrar</span> un aviso que viste ayer?
			</Titulo>
			<Titulo frame={frame} desde={BUSCA + 2} hasta={ORDENA} panel>
				Los avisos <span style={{color: C.hondo, whiteSpace: 'nowrap'}}>se pierden</span> entre publicaciones.
			</Titulo>
			<Titulo frame={frame} desde={ORDENA + 13} hasta={RECORRE + 8}>
				Por eso nace
				<br />
				<span style={{color: C.hondo}}>Chaco Al Toque.</span>
			</Titulo>
			<Titulo frame={frame} desde={RECORRE + 12} hasta={CIERRE} letra={90}>
				Avisos ordenados,
				<br />
				<span style={{color: C.hondo}}>
					por pueblo
					<br />y por categoría.
				</span>
			</Titulo>
			{PUEBLOS.map((p) => (frame >= p.desde && frame <= p.hasta ? <Ficha key={p.nombre} frame={frame} {...p} /> : null))}
			<Cierre frame={frame} />
			<div
				style={{
					position: 'absolute',
					right: 60,
					bottom: 200,
					fontSize: 24,
					lineHeight: 1,
					color: C.tinta,
					fontWeight: 500,
					background: alfa(C.blanco, 0.8),
					borderRadius: 10,
					padding: '8px 14px',
					opacity: interpolate(frame, [VUELAN - 4, VUELAN + 4], [0, 1], fijo), // desde que se ve el mapa
				}}
			>
				© OpenStreetMap
			</div>
		</AbsoluteFill>
	);
};

// `mover` es el recorrido de cámara: cada video pasa el suyo. `extra` suma planos de otros pueblos y
// `resalte`, una calle pintada de verde (los dos son nombres de archivo de public/data; tienen que ser constantes).
const SIN_EXTRA: string[] = [];
export const Mapa: React.FC<{frame: number; cam: Camara; mover?: (frame: number) => Camara; extra?: string[]; resalte?: string}> = ({frame, cam, mover = camara, extra = SIN_EXTRA, resalte}) => {
	const {width, height} = useVideoConfig();
	const ref = useRef<HTMLDivElement>(null);
	const {delayRender, continueRender, cancelRender} = useDelayRender();
	const [carga] = useState(() => delayRender('Cargando mapa'));
	const [mapa, setMapa] = useState<maplibregl.Map | null>(null);

	useEffect(() => {
		if (!ref.current) return;
		const worker = new URL(staticFile('maplibre-gl-worker.mjs'), window.location.origin).href;
		maplibregl.setWorkerUrl(URL.createObjectURL(new Blob([`import "${worker}";`], {type: 'text/javascript'})));
		const m = new maplibregl.Map({
			container: ref.current,
			style: estilo,
			interactive: false,
			attributionControl: false,
			fadeDuration: 0,
			maxPitch: 75,
			pixelRatio: 1,
			canvasContextAttributes: {preserveDrawingBuffer: true, antialias: true},
		});
		const leer = (p: string) => fetch(staticFile(`data/${p}.geojson`)).then((r) => r.json());
		const listo = new Promise((ok) => m.once('load', ok));
		const juntar = <T extends GeoJSON.FeatureCollection>(a: T, b: T): T => ({...a, features: [...a.features, ...b.features]});
		const planos = ['santa-sylvina', ...extra];
		Promise.all([
			leer('chaco'),
			Promise.all(['calles', ...planos.map((p) => `calles-${p}`)].map(leer)),
			Promise.all(['manzanas', ...planos.map((p) => `manzanas-${p}`)].map(leer)),
			resalte ? leer(resalte) : null,
			listo,
		])
			.then(([chaco, calles, manzanas, calle]) => {
				agregarCapas(m, chaco, calles.reduce(juntar), manzanas.reduce(juntar));
				if (calle) {
					m.addSource('resalte', {type: 'geojson', data: calle});
					const ancho = (k: number): maplibregl.ExpressionSpecification => ['interpolate', ['exponential', 2], ['zoom'], 12, 3 * k, 15, 15 * k, 17, 46 * k];
					m.addLayer({id: 'resalte-borde', type: 'line', source: 'resalte', minzoom: 12, layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': C.blanco, 'line-width': ancho(1.45)}});
					m.addLayer({id: 'resalte', type: 'line', source: 'resalte', minzoom: 12, layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': C.monte, 'line-width': ancho(1)}});
				}
				m.jumpTo(opcionesMapa(mover(0)));
				m.once('idle', () => {
					setMapa(m);
					continueRender(carga);
				});
			})
			.catch(cancelRender);
	}, [cancelRender, carga, continueRender, extra, mover, resalte]);

	useEffect(() => {
		if (!mapa) return;
		const h = delayRender('Cuadro del mapa ' + frame);
		const c = mover(frame);
		const alto = alturaProvincia(c.zoom);
		mapa.setPaintProperty('provincia', 'fill-extrusion-height', alto);
		mapa.setPaintProperty('campo', 'fill-extrusion-height', alto + 60);
		mapa.setPaintProperty('campo', 'fill-extrusion-base', alto);
		mapa.jumpTo(opcionesMapa(c));
		// 'idle' puede llegar antes de que estén los mosaicos de la nueva posición: ahí se vuelve a esperar.
		const esperar = () => {
			mapa.once('idle', () => {
				if (mapa.areTilesLoaded() && mapa.isStyleLoaded()) return continueRender(h);
				esperar();
			});
			mapa.triggerRepaint();
		};
		mapa.once('render', esperar);
		mapa.triggerRepaint();
	}, [continueRender, delayRender, frame, mapa, mover]);

	return (
		<>
			<div ref={ref} style={{position: 'absolute', width, height}} />
			<Atmosfera cam={cam} />
		</>
	);
};

export const sombraPin = (cam: Camara, c: LngLat, escala: number, piso: number) => {
	const lado = 0.00034 * 2 ** (14.6 - cam.zoom) * escala;
	return proyectar(cam, [c[0] + lado * 2.1, c[1] - lado], piso);
};

const FILAS = 4;
const COLUMNAS = 5;
const LUGARES = FILAS * COLUMNAS;
const salidaVuelo = (lugar: number) => VUELAN + (lugar % COLUMNAS) * 2 + Math.floor(lugar / COLUMNAS) * 2;
const DURA_VUELO = 20;
const puebloDe = (lugar: number) => (lugar * 3) % pueblos.length;
// Cada pin aparece cuando llega su primera tarjeta.
const LLEGADA = pueblos.map((_, i) =>
	Math.min(...Array.from({length: LUGARES}, (_x, l) => l).filter((l) => puebloDe(l) === i).map((l) => salidaVuelo(l) + DURA_VUELO - 3)),
);

const PinesPueblos: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	const lejos = interpolate(cam.zoom, [10.8, 12], [1, 0], fijo);
	if (lejos <= 0 || frame < VUELAN) return null;
	const escala = interpolate(cam.zoom, [9, 14], [0.68, 1.45], fijo);
	const piso = alturaProvincia(cam.zoom);
	const lista = pueblos
		.map((p, i) => {
			const c: LngLat = [p.lng, p.lat];
			const t = frame - LLEGADA[i];
			const destacado = PUEBLOS.some((x) => x.nombre === p.nombre);
			const e = escala * (destacado ? 1 : 0.8);
			return {
				...p,
				i,
				t,
				e,
				destacado,
				base: proyectar(cam, c, piso),
				sombra: sombraPin(cam, c, escala, piso),
				pique: t > 0 ? Math.abs(Math.sin(t * 0.24)) * Math.exp(-t * 0.1) * 34 : 0,
				crece: interpolate(t, [0, 5], [0, 1], {...fijo, easing: Easing.out(Easing.back(1.6))}),
			};
		})
		// Durante el recorrido, los pines no pasan por encima del título.
		.map((p) => ({...p, tapa: frame > RECORRE && frame < CIERRE + 26 ? interpolate(p.base.y - 140 * p.e, [555, 620], [0, 1], fijo) * (frame >= CIERRE ? interpolate(p.base.y, [1290, 1350], [1, 0], fijo) : 1) : 1}))
		.filter((p) => p.t > 0 && p.tapa > 0 && p.base.visible && p.base.x > -150 && p.base.x < ANCHO + 150 && p.base.y > -50 && p.base.y < ALTO + 200)
		.sort((a, b) => a.base.y - b.base.y);
	return (
		<div style={{opacity: lejos}}>
			{lista.map((p) => (
				<div key={p.nombre} style={{opacity: p.tapa}}>
					<Pin i={p.i} base={p.base} sombra={p.sombra} pique={p.pique} escala={p.e * p.crece} destacado={p.destacado} />
				</div>
			))}
			{lista.map((p) => {
				const letra = p.destacado ? 32 : 27;
				const largo = p.nombre.length * letra * 0.58 + 30;
				const alto = letra * 1.25 + 12;
				const x = p.lado === 2 ? p.base.x - largo / 2 : p.lado === 1 ? p.base.x + 40 * p.e : p.lado === -1 ? p.base.x - 40 * p.e - largo : p.base.x - 24;
				const y = p.lado === 0 ? p.base.y + 14 : p.lado === 2 ? p.base.y - 140 * p.e - alto - 4 : p.base.y - 84 * p.e - alto / 2;
				const margen = Math.min(x, ANCHO - x - largo, y - 540, 1660 - y);
				const op = p.tapa * p.crece * interpolate(margen, [6, 40], [0, 1], fijo);
				if (op <= 0.01) return null;
				return (
					<div
						key={p.nombre}
						style={{
							position: 'absolute',
							left: x,
							top: y,
							width: largo,
							height: alto,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							opacity: Math.min(1, op),
							whiteSpace: 'nowrap',
							background: C.blanco,
							borderRadius: 14,
							fontFamily: TITULO,
							fontWeight: 800,
							fontSize: letra,
							color: C.tinta,
							boxShadow: `0 3px 0 ${mezcla(C.arena, C.ladrillo, 0.25)}, 0 12px 22px ${alfa(SOMBRA, 0.28)}`,
						}}
					>
						{p.nombre}
					</div>
				);
			})}
		</div>
	);
};

// En cada pueblo, una columna de pines por categoría. Es un orden ilustrativo: no marca avisos reales.
const PinesCategorias: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	const cerca = interpolate(cam.zoom, [12.2, 13.4], [0, 1], fijo);
	if (cerca <= 0 || frame < RECORRE) return null;
	const p = PUEBLOS.reduce((a, b) => (Math.hypot(a.c[0] - cam.center[0], a.c[1] - cam.center[1]) < Math.hypot(b.c[0] - cam.center[0], b.c[1] - cam.center[1]) ? a : b));
	const escala = interpolate(cam.zoom, [12.2, 14.7], [0.35, 1.12], fijo);
	const giro = (p.b * Math.PI) / 180;
	const lista = [];
	for (let fila = 0; fila < 2; fila++) {
		for (let cat = 0; cat < 4; cat++) {
			const x = (cat - 1.5) * 540;
			const y = (0.5 - fila) * 900 - 60;
			const c: LngLat = [
				p.c[0] + (x * Math.cos(giro) + y * Math.sin(giro)) / (111320 * Math.cos((p.c[1] * Math.PI) / 180)),
				p.c[1] + (-x * Math.sin(giro) + y * Math.cos(giro)) / 110540,
			];
			const t = frame - p.desde - 1 - cat * 3 - fila * 2;
			if (t <= 0) continue;
			const base = proyectar(cam, c);
			if (!base.visible) continue;
			const cae = interpolate(t, [0, 8], [1, 0], {...fijo, easing: Easing.in(Easing.quad)});
			const rebote = t > 8 ? Math.abs(Math.sin((t - 8) * 0.3)) * Math.exp(-(t - 8) * 0.16) * 34 : 0;
			lista.push({cat, fila, base, sombra: sombraPin(cam, c, escala, 0), pique: cae * 170 + rebote, op: Math.min(1, t / 4)});
		}
	}
	lista.sort((a, b) => a.base.y - b.base.y);
	return (
		<div style={{opacity: cerca}}>
			{lista.map((q) => (
				<div key={`${q.fila}${q.cat}`} style={{opacity: q.op}}>
					<Pin
						i={100 + q.fila * 10 + q.cat}
						base={q.base}
						sombra={q.sombra}
						pique={q.pique}
						escala={escala}
						destacado
						tonos={CATEGORIAS[q.cat].tonos}
						icono={CATEGORIAS[q.cat].icono}
					/>
				</div>
			))}
		</div>
	);
};

// ---- Las tarjetas: montón, filas y vuelo a la maqueta ----
const CANT = 45;
const PRIMERA_FILA = 548;
const PASO_FILA = 286;
const E_FILA = 0.6;
const lugarEn = (l: number) => ({
	x: 60 + 90 + 12 + (l % COLUMNAS) * 189,
	y: PRIMERA_FILA + Math.floor(l / COLUMNAS) * PASO_FILA + 52 + (AH * E_FILA) / 2 + 6,
});

const TARJETAS = Array.from({length: CANT}, (_, i) => {
	const lugar = i % LUGARES;
	// Posición en el montón: grilla mezclada, para tapar toda la pantalla.
	const k = (i * 17 + 5) % CANT;
	const col = k % 5;
	const fila = Math.floor(k / 5);
	const orden = (i * 23 + 7) % CANT; // orden en que caen
	const yaCaidas = 24;
	return {
		i,
		lugar,
		cat: Math.floor(lugar / COLUMNAS) as Categoria,
		v: (i * 7 + Math.floor(i / 3)) % 6,
		x: 70 + col * 235 + (azar(i) - 0.5) * 130,
		y: 90 + fila * 218 + (azar(i + 60) - 0.5) * 130,
		giro: (azar(i + 120) - 0.5) * 66,
		orden,
		cae: orden < yaCaidas ? -60 : -6 + (orden - yaCaidas) * 3.1,
		tx: azar(i + 200) - 0.5,
		ty: azar(i + 260) - 0.5,
	};
}).sort((a, b) => a.orden - b.orden);

const CAIDA = 17;

const Monton: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	if (frame > VUELAN + 45) return null;
	const foco = interpolate(frame, [BUSCA, BUSCA + 9, ORDENA - 2, ORDENA + 10], [0, 1, 1, 0], fijo);
	const velo = interpolate(frame, [VUELAN - 2, VUELAN + 14], [1, 0], fijo);
	const camara2d = interpolate(frame, [0, BUSCA, ORDENA, ORDENA + 26], [1.0, 1.06, 1.14, 1], fijo);
	const piso = alturaProvincia(cam.zoom);
	return (
		<>
			<AbsoluteFill style={{background: `radial-gradient(1200px 1500px at 30% 20%, ${C.arena}, ${mezcla(C.arena, C.ladrillo, 0.2)})`, opacity: 0.86 * velo}} />
			<AbsoluteFill style={{scale: String(camara2d), filter: foco > 0.01 ? `blur(${foco * 9}px)` : undefined}}>
				<Bandejas frame={frame} velo={velo} />
				{TARJETAS.map((t) => {
					// 1. Cae desde arriba, girando, hacia el montón.
					const k = interpolate(frame, [t.cae, t.cae + CAIDA], [0, 1], fijo);
					if (k <= 0) return null;
					const caida = k * k;
					const golpe = frame > t.cae + CAIDA ? Math.exp(-(frame - t.cae - CAIDA) * 0.35) * Math.sin((frame - t.cae - CAIDA) * 0.9) : 0;
					const aire = 1 - caida;
					let x = t.x + t.tx * 420 * aire;
					let y = t.y - 1250 * aire + frame * 0.35;
					let z = 1 + 0.75 * aire + golpe * 0.035;
					let giro = t.giro + t.tx * 150 * aire;
					let rx = t.ty * 150 * aire;
					let ry = t.tx * 170 * aire;
					let alto = aire;
					let op = 1;
					// 2. Se ordena sola en la fila de su categoría.
					const s0 = ORDENA + (t.lugar % COLUMNAS) * 1.6 + Math.floor(t.lugar / COLUMNAS) * 2;
					const o = interpolate(frame, [s0, s0 + 19], [0, 1], {...fijo, easing: suave});
					const L = lugarEn(t.lugar);
					if (o > 0) {
						const arco = Math.sin(Math.PI * o);
						x = mez(x, L.x, o);
						y = mez(y, L.y, o);
						z = mez(z, E_FILA, o) + arco * 0.14;
						giro = mez(giro, 0, o);
						ry += arco * 28 * Math.sign(t.tx);
						alto = arco * 0.5;
						if (t.i >= LUGARES) op = interpolate(o, [0.75, 1], [1, 0], fijo);
					}
					// 3. Vuela a su pueblo y se convierte en pin.
					const v0 = salidaVuelo(t.lugar);
					const v = interpolate(frame, [v0, v0 + DURA_VUELO], [0, 1], {...fijo, easing: Easing.bezier(0.5, 0, 0.6, 1)});
					if (v > 0) {
						const p = pueblos[puebloDe(t.lugar)];
						const q = proyectar(cam, [p.lng, p.lat], piso);
						x = mez(L.x, q.x, v);
						y = mez(L.y, q.y - 50, v) - Math.sin(Math.PI * v) * 170;
						z = mez(E_FILA, 0.1, v) + Math.sin(Math.PI * v) * 0.08;
						rx = Math.sin(Math.PI * v) * 38;
						ry = Math.sin(Math.PI * v) * 30 * Math.sign(t.tx);
						alto = Math.sin(Math.PI * v);
						op *= interpolate(v, [0.85, 1], [1, 0], fijo);
					}
					if (op <= 0.01) return null;
					const luz = Math.min(0.35, (Math.abs(rx) + Math.abs(ry)) / 260);
					return (
						<div
							key={t.i}
							style={{
								position: 'absolute',
								left: x - AW / 2,
								top: y - AH / 2,
								opacity: op,
								transform: `perspective(1400px) scale(${z}) rotateX(${rx}deg) rotateY(${ry}deg) rotate(${giro}deg)`,
								filter: aire > 0.5 && aire < 1 ? `blur(${(aire - 0.5) * 7}px)` : undefined,
							}}
						>
							<Aviso
								cat={t.cat}
								v={t.v}
								sombra={`0 5px 0 ${mezcla(C.arena, C.ladrillo, 0.3)}, ${8 + alto * 40}px ${18 + alto * 90}px ${26 + alto * 60}px ${alfa(SOMBRA, 0.42 - alto * 0.18)}`}
							/>
							<div style={{position: 'absolute', inset: 0, borderRadius: 24, background: SOMBRA, opacity: luz}} />
						</div>
					);
				})}
			</AbsoluteFill>
			{foco > 0 ? <AbsoluteFill style={{background: mezcla(C.ladrillo, C.tinta, 0.6), opacity: 0.3 * foco}} /> : null}
		</>
	);
};

// Una bandeja por categoría, con su nombre.
const Bandejas: React.FC<{frame: number; velo: number}> = ({frame, velo}) => {
	if (frame < ORDENA) return null;
	return (
		<>
			{CATEGORIAS.map((c, i) => {
				const e = interpolate(frame, [ORDENA + 4 + i * 2, ORDENA + 18 + i * 2], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
				return (
					<div key={c.nombre} style={{position: 'absolute', left: 48, right: 48, top: PRIMERA_FILA + i * PASO_FILA, height: PASO_FILA - 14, opacity: e * velo, translate: `${(1 - e) * -120}px 0px`}}>
						<div
							style={{
								position: 'absolute',
								inset: '26px 0 0 0',
								borderRadius: 30,
								background: alfa(C.blanco, 0.62),
								boxShadow: `inset 0 3px 10px ${alfa(SOMBRA, 0.16)}, 0 6px 0 ${c.tonos[1]}, 0 20px 34px ${alfa(SOMBRA, 0.2)}`,
							}}
						/>
						<div style={{position: 'absolute', left: 22, top: 0, display: 'flex', alignItems: 'center', gap: 10, background: C.blanco, borderRadius: 16, padding: '4px 20px 4px 12px', fontFamily: TITULO, fontWeight: 800, fontSize: 32, lineHeight: 1.25, color: C.tinta, boxShadow: `0 6px 14px ${alfa(SOMBRA, 0.2)}`}}>
							<Icono cat={i as Categoria} lado={40} />
							{c.nombre}
						</div>
					</div>
				);
			})}
		</>
	);
};

// ---- Toma 2: la lupa no encuentra el aviso ----
const CONSULTA = 'monoambiente en du graty';
const PRECIO = datos.escenas[0].avisos[0].precio; // aviso real de Du Graty
const RL = 132;

const Busqueda: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < BUSCA || frame > ORDENA + 10) return null;
	const f = frame - BUSCA;
	const entra = spring({frame: f, fps, config: {damping: 17, mass: 0.7}});
	const sale = interpolate(frame, [ORDENA - 4, ORDENA + 9], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	const barra = spring({frame: f - 5, fps, config: {damping: 17, mass: 0.7}});
	const letras = Math.round(interpolate(f, [8, 26], [0, CONSULTA.length], fijo));
	const nada = spring({frame: f - 47, fps, config: {damping: 13, mass: 0.6}});
	const pulso = 1 + 0.07 * Math.sin(Math.PI * interpolate(f, [8, 18], [0, 1], fijo));
	// Recorrido de la lupa, en coordenadas de la tarjeta: pasa por el texto y nunca por el precio.
	const tiempos = [18, 29, 39, 48, 68];
	const o = {...fijo, easing: Easing.inOut(Easing.quad)};
	const lx = interpolate(f, tiempos, [760, 170, 430, 590, 600], o) + (f > 48 ? Math.sin((f - 48) * 0.85) * 26 * Math.exp(-(f - 48) * 0.13) : 0);
	const ly = interpolate(f, tiempos, [900, 585, 620, 640, 640], o);
	const verLupa = interpolate(f, [16, 21], [0, 1], fijo);
	const K = 1.45;
	const tarjeta = <AvisoFoto precio={pesos(PRECIO)} pulso={pulso} />;
	return (
		<AbsoluteFill style={{opacity: 1 - sale}}>
			<div
				style={{
					position: 'absolute',
					left: (ANCHO - FW) / 2,
					top: 610,
					width: FW,
					height: FH,
					opacity: Math.min(1, entra * 1.5),
					transform: `perspective(1700px) scale(${mez(0.55, 1, entra) - sale * 0.4}) rotateY(${mez(-26, interpolate(f, [0, 68], [-5, 5]), entra)}deg) rotateX(${mez(20, 3, entra)}deg)`,
				}}
			>
				<div style={{position: 'absolute', inset: 0, borderRadius: 42, boxShadow: `0 10px 0 ${C.hondo}, 0 50px 80px ${alfa(C.tinta, 0.45)}`}} />
				<div style={{position: 'absolute'}}>{tarjeta}</div>
				<div style={{position: 'absolute', left: lx - RL, top: ly - RL, opacity: verLupa}}>
					<div
						style={{
							position: 'absolute',
							left: RL - 21,
							top: RL + RL - 8,
							width: 42,
							height: 178,
							borderRadius: 21,
							background: `linear-gradient(90deg, ${C.naranja}, ${C.hondo} 55%, ${C.ladrillo})`,
							transformOrigin: `21px ${-RL + 8}px`,
							rotate: '-42deg',
							boxShadow: `0 26px 30px ${alfa(C.tinta, 0.35)}`,
						}}
					/>
					<div style={{position: 'relative', width: RL * 2, height: RL * 2, borderRadius: RL, overflow: 'hidden', background: mezcla(C.arena, C.ladrillo, 0.18), boxShadow: `0 26px 40px ${alfa(C.tinta, 0.4)}`}}>
						<div style={{position: 'absolute', left: RL - lx * K, top: RL - ly * K, transform: `scale(${K})`, transformOrigin: '0 0'}}>{tarjeta}</div>
						<div style={{position: 'absolute', inset: 0, borderRadius: RL, background: `radial-gradient(circle at 32% 24%, ${alfa(C.blanco, 0.6)}, ${alfa(C.blanco, 0)} 42%)`}} />
						<div style={{position: 'absolute', inset: 0, borderRadius: RL, border: `20px solid ${C.hondo}`, boxShadow: `inset 0 10px 22px ${alfa(C.tinta, 0.35)}`}} />
						<div style={{position: 'absolute', inset: 4, borderRadius: RL, border: `6px solid ${alfa(C.solClaro, 0.75)}`}} />
					</div>
				</div>
			</div>
			<div
				style={{
					position: 'absolute',
					left: 90,
					right: 90,
					top: 1416,
					height: 112,
					borderRadius: 56,
					background: C.blanco,
					display: 'flex',
					alignItems: 'center',
					gap: 22,
					padding: '0 38px',
					fontWeight: 500,
					fontSize: 46,
					color: C.tinta,
					opacity: Math.min(1, barra * 1.4),
					translate: `0px ${(1 - barra) * 140 + sale * 120}px`,
					boxShadow: `0 8px 0 ${mezcla(C.arena, C.ladrillo, 0.3)}, 0 30px 50px ${alfa(C.tinta, 0.35)}`,
				}}
			>
				<svg width="50" height="50" viewBox="0 0 50 50" fill="none" stroke={C.hondo} strokeWidth="7" strokeLinecap="round">
					<circle cx="20" cy="20" r="14" />
					<path d="M31 31 L44 44" />
				</svg>
				<span style={{whiteSpace: 'pre'}}>
					{CONSULTA.slice(0, letras)}
					<span style={{color: C.hondo, opacity: Math.floor(f / 8) % 2 && letras === CONSULTA.length ? 0 : 1}}>|</span>
				</span>
			</div>
			<div style={{position: 'absolute', left: 0, right: 0, top: 1560, display: 'flex', justifyContent: 'center', opacity: Math.min(1, nada * 1.4), scale: String(mez(0.7, 1, nada))}}>
				<div style={{background: C.tinta, color: C.blanco, borderRadius: 40, padding: '16px 40px 18px', fontWeight: 700, fontSize: 44, lineHeight: 1.1, boxShadow: `0 20px 36px ${alfa(C.tinta, 0.4)}`}}>0 resultados</div>
			</div>
		</AbsoluteFill>
	);
};

const Encabezado: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	const entra = spring({frame: frame - ORDENA - 4, fps, config: {damping: 14, mass: 0.7}});
	const op = interpolate(frame, [CIERRE - 6, CIERRE + 4], [1, 0], fijo);
	if (op <= 0 || frame < ORDENA + 4) return null;
	return (
		<div style={{position: 'absolute', top: 104, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: op * Math.min(1, entra * 1.4), scale: String(mez(0.6, 1, entra))}}>
			<div style={{background: C.blanco, borderRadius: 999, padding: '16px 36px', boxShadow: `0 14px 34px ${alfa(SOMBRA, 0.2)}`}}>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 66, display: 'block'}} />
			</div>
		</div>
	);
};

export const Titulo: React.FC<{frame: number; desde: number; hasta: number; panel?: boolean; letra?: number; children: React.ReactNode}> = ({frame, desde, hasta, panel, letra, children}) => {
	if (frame < desde || frame > hasta) return null;
	const e = interpolate(frame, [desde, desde + 12], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
	const s = interpolate(frame, [hasta - 7, hasta], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	const mov: React.CSSProperties = {opacity: e * (1 - s), translate: `0px ${(1 - e) * 60 - s * 50}px`};
	if (!panel) return <div style={{...tituloGrande, ...(letra ? {fontSize: letra} : {}), ...mov}}>{children}</div>;
	return (
		<div
			style={{
				position: 'absolute',
				top: 190,
				left: 60,
				right: 60,
				background: C.blanco,
				borderRadius: 44,
				padding: '40px 44px 48px',
				textAlign: 'center',
				textWrap: 'balance',
				fontFamily: TITULO,
				fontWeight: 800,
				fontSize: 88,
				lineHeight: 1.06,
				letterSpacing: -1.8,
				color: C.tinta,
				boxShadow: `0 10px 0 ${C.hondo}, 0 44px 80px ${alfa(C.tinta, 0.45)}`,
				...mov,
			}}
		>
			{children}
		</div>
	);
};

const Ficha: React.FC<{frame: number; nombre: string; desde: number; hasta: number}> = ({frame, nombre, desde, hasta}) => {
	const {fps} = useVideoConfig();
	const entra = spring({frame: frame - desde, fps, config: {damping: 16, mass: 0.6}});
	const sale = interpolate(frame, [hasta - 7, hasta], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	return (
		<div
			style={{
				position: 'absolute',
				left: 60,
				right: 60,
				bottom: 276,
				opacity: Math.min(1, entra * 1.4) * (1 - sale),
				transform: `perspective(1500px) translateY(${(1 - entra) * 180 + sale * 90}px) rotateX(${(1 - entra) * 28 - sale * 10}deg) rotateY(${interpolate(frame, [desde, hasta], [2, -2])}deg)`,
				transformOrigin: '50% 100%',
			}}
		>
			<div style={{display: 'inline-block', background: `linear-gradient(180deg, ${mezcla(C.naranja, C.sol, 0.45)}, ${C.naranja})`, color: C.tinta, fontFamily: TITULO, fontWeight: 800, fontSize: 60, lineHeight: 1.2, padding: '12px 34px 14px', borderRadius: '26px 26px 0 0'}}>{nombre}</div>
			<div style={{background: C.blanco, borderRadius: '0 34px 34px 34px', padding: '30px 36px 34px', display: 'grid', gridTemplateColumns: 'auto auto', justifyContent: 'space-between', gap: '24px 30px', boxShadow: `0 10px 0 ${C.hondo}, 0 44px 70px ${alfa(SOMBRA, 0.42)}`}}>
				{CATEGORIAS.map((c, i) => (
					<div key={c.nombre} style={{display: 'flex', alignItems: 'center', gap: 18, fontWeight: 700, fontSize: 44, color: C.tinta}}>
						<div style={{width: 72, height: 72, borderRadius: 22, background: mezcla(c.tonos[1], C.blanco, 0.8), display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
							<Icono cat={i as Categoria} lado={56} />
						</div>
						{c.nombre}
					</div>
				))}
			</div>
		</div>
	);
};

const Cierre: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < CIERRE) return null;
	const pie = spring({frame: frame - CIERRE, fps, config: {damping: 16, mass: 0.7}});
	const texto = spring({frame: frame - CIERRE - 7, fps, config: {damping: 16, mass: 0.7}});
	return (
		<AbsoluteFill>
			<div style={{...tituloGrande, fontSize: 99, top: 180, opacity: Math.min(1, texto), translate: `0px ${(1 - texto) * 70}px`}}>
				Chaco Al Toque,
				<br />
				<span style={{color: C.hondo}}>del lado del vecino.</span>
			</div>
			<div
				style={{
					position: 'absolute',
					bottom: 276,
					left: 60,
					right: 60,
					background: C.blanco,
					borderRadius: 40,
					padding: '54px 40px',
					opacity: Math.min(1, pie * 1.4),
					transform: `perspective(1500px) translateY(${(1 - pie) * 160}px) rotateX(${(1 - pie) * 28}deg)`,
					transformOrigin: '50% 100%',
					boxShadow: `0 10px 0 ${C.hondo}, 0 44px 70px ${alfa(SOMBRA, 0.42)}`,
				}}
			>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 184, display: 'block', margin: '0 auto'}} />
			</div>
		</AbsoluteFill>
	);
};
