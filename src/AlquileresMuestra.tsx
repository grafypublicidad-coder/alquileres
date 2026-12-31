import './fuentes';
import {useEffect, useRef, useState} from 'react';
import {
	AbsoluteFill,
	Easing,
	Img,
	interpolate,
	spring,
	staticFile,
	useCurrentFrame,
	useDelayRender,
	useVideoConfig,
} from 'remotion';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {C, TEXTO, TITULO, alfa, mezcla, pesos} from './marca';
import {ALTO, ANCHO, Camara, LngLat, ZOOM_PLANO, alturaProvincia, camara, proyectar, vueloEn} from './camara';
import {ALTURA, armarCampo, armarManzanas} from './maqueta';
import datos from '../public/data/avisos.json';
import pueblos from '../public/data/pueblos.json';

type Escena = (typeof datos.escenas)[number];
type Expresion = maplibregl.ExpressionSpecification;

// Cuándo aparece cada tarjeta de aviso (en cuadros).
const TARJETAS: {escena: number; desde: number; hasta: number}[] = [
	{escena: 0, desde: 57, hasta: 120},
	{escena: 1, desde: 131, hasta: 207},
	{escena: 2, desde: 218, hasta: 294},
	{escena: 3, desde: 305, hasta: 367},
];
const CIERRE = 370;

export const fijo = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const PLACA = mezcla(C.solClaro, C.arena, 0.55);
export const MESA = mezcla(C.arena, C.ladrillo, 0.14);
export const SOMBRA = mezcla(C.ladrillo, C.tinta, 0.55);

export const estilo: maplibregl.StyleSpecification = {
	version: 8,
	sources: {},
	layers: [{id: 'fondo', type: 'background', paint: {'background-color': MESA}}],
	light: {anchor: 'map', position: [1.4, 300, 42], color: C.blanco, intensity: 0.36},
};

export const opcionesMapa = ({cy, ...cam}: Camara) => ({
	...cam,
	padding: {top: Math.max(0, 2 * cy - ALTO), bottom: Math.max(0, ALTO - 2 * cy), left: 0, right: 0},
});

export const AlquileresMuestra: React.FC = () => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const ref = useRef<HTMLDivElement>(null);
	const {delayRender, continueRender, cancelRender} = useDelayRender();
	const [carga] = useState(() => delayRender('Cargando mapa'));
	const [mapa, setMapa] = useState<maplibregl.Map | null>(null);

	useEffect(() => {
		if (!ref.current) return;
		const worker = new URL(staticFile('maplibre-gl-worker.mjs'), window.location.origin).href;
		maplibregl.setWorkerUrl(
			URL.createObjectURL(new Blob([`import "${worker}";`], {type: 'text/javascript'})),
		);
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
		const leer = (p: string) => fetch(staticFile(p)).then((r) => r.json());
		const listo = new Promise((ok) => m.once('load', ok));
		Promise.all([leer('data/chaco.geojson'), leer('data/calles.geojson'), leer('data/manzanas.geojson'), listo])
			.then(([chaco, calles, manzanas]) => {
				agregarCapas(m, chaco, calles, manzanas);
				m.jumpTo(opcionesMapa(camara(0)));
				m.once('idle', () => {
					setMapa(m);
					continueRender(carga);
				});
			})
			.catch(cancelRender);
	}, [cancelRender, carga, continueRender]);

	// Cada cuadro: mover la cámara y ajustar el grosor de la maqueta.
	useEffect(() => {
		if (!mapa) return;
		const h = delayRender('Cuadro del mapa ' + frame);
		const cam = camara(frame);
		const alto = alturaProvincia(cam.zoom);
		mapa.setPaintProperty('provincia', 'fill-extrusion-height', alto);
		mapa.setPaintProperty('campo', 'fill-extrusion-height', alto + 60);
		mapa.setPaintProperty('campo', 'fill-extrusion-base', alto);
		mapa.jumpTo(opcionesMapa(cam));
		mapa.once('idle', () => continueRender(h));
		mapa.triggerRepaint();
	}, [continueRender, delayRender, frame, mapa]);

	const cam = camara(frame);

	return (
		<AbsoluteFill style={{backgroundColor: MESA, fontFamily: TEXTO}}>
			<div ref={ref} style={{position: 'absolute', width, height}} />
			<Atmosfera cam={cam} />
			<Ruta frame={frame} cam={cam} />
			<Pines frame={frame} cam={cam} />
			<Encabezado frame={frame} />
			<Titulo frame={frame} />
			{TARJETAS.map((t) =>
				frame >= t.desde && frame <= t.hasta ? (
					<Tarjeta key={t.escena} escena={datos.escenas[t.escena]} desde={t.desde} hasta={t.hasta} />
				) : null,
			)}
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
				}}
			>
				© OpenStreetMap
			</div>
		</AbsoluteFill>
	);
};

export const agregarCapas = (
	m: maplibregl.Map,
	chaco: GeoJSON.FeatureCollection<GeoJSON.Polygon>,
	calles: GeoJSON.FeatureCollection,
	manzanas: GeoJSON.FeatureCollection<GeoJSON.Polygon>,
) => {
	const {sombras, cuerpos} = armarManzanas(manzanas);
	const fuente = (id: string, data: GeoJSON.FeatureCollection) => m.addSource(id, {type: 'geojson', data});
	fuente('chaco', chaco);
	fuente('campo', armarCampo(chaco));
	fuente('calles', calles);
	fuente('manzanas', manzanas);
	fuente('sombras', sombras);
	fuente('cuerpos', cuerpos);

	const tonos: Expresion = [
		'match',
		['get', 'tono'],
		0,
		mezcla(PLACA, C.monte, 0.1),
		1,
		mezcla(PLACA, C.sol, 0.2),
		2,
		mezcla(PLACA, C.monte, 0.05),
		3,
		mezcla(PLACA, C.naranja, 0.09),
		mezcla(PLACA, C.solClaro, 0.5),
	];
	const conZoom = (z0: number, v0: unknown, z1: number, v1: unknown) =>
		['interpolate', ['linear'], ['zoom'], z0, v0, z1, v1] as unknown as Expresion;

	// De lejos: la provincia como una placa gruesa. De cerca: el mismo dibujo, plano.
	m.addLayer({
		id: 'provincia-sombra',
		type: 'line',
		source: 'chaco',
		maxzoom: ZOOM_PLANO,
		layout: {'line-join': 'round'},
		paint: {'line-color': SOMBRA, 'line-width': 60, 'line-blur': 60, 'line-opacity': conZoom(8.2, 0, 8.5, 0.35), 'line-translate': [14, 22]},
	});
	// Con toda la provincia a la vista la línea gruesa hace puntas en la costa: ahí la sombra son varias capas corridas.
	for (let i = 1; i <= 7; i++)
		m.addLayer({
			id: `provincia-sombra-${i}`,
			type: 'fill',
			source: 'chaco',
			maxzoom: 8.5,
			paint: {'fill-color': SOMBRA, 'fill-antialias': false, 'fill-opacity': conZoom(8.2, 0.065, 8.5, 0), 'fill-translate': [i * 5, 8 + i * 6]},
		});
	m.addLayer({
		id: 'provincia',
		type: 'fill-extrusion',
		source: 'chaco',
		maxzoom: ZOOM_PLANO,
		paint: {'fill-extrusion-color': mezcla(C.naranja, C.solClaro, 0.45), 'fill-extrusion-height': 0},
	});
	m.addLayer({
		id: 'campo',
		type: 'fill-extrusion',
		source: 'campo',
		maxzoom: ZOOM_PLANO,
		paint: {'fill-extrusion-color': tonos, 'fill-extrusion-height': 0},
	});
	m.addLayer({
		id: 'provincia-plana',
		type: 'fill',
		source: 'chaco',
		minzoom: ZOOM_PLANO,
		paint: {'fill-color': mezcla(C.naranja, C.solClaro, 0.6)},
	});
	m.addLayer({
		id: 'campo-plano',
		type: 'fill',
		source: 'campo',
		minzoom: ZOOM_PLANO,
		paint: {'fill-color': tonos, 'fill-antialias': false},
	});

	// Calles reales (OpenStreetMap)
	const ancho = (base: number) =>
		['interpolate', ['exponential', 2], ['zoom'], 10, base * 0.1, 12, base * 0.24, 15, base * 1.6] as Expresion;
	const calle = (id: string, codigos: string[], color: string, base: number, guiones?: number[]) =>
		m.addLayer({
			id,
			type: 'line',
			source: 'calles',
			minzoom: 9.6,
			filter: ['in', ['get', 'c'], ['literal', codigos]],
			layout: guiones ? {} : {'line-cap': 'round', 'line-join': 'round'},
			paint: {
				'line-color': color,
				'line-width': ancho(base),
				'line-opacity': conZoom(9.8, 0, ZOOM_PLANO, 1),
				...(guiones ? {'line-dasharray': guiones} : {}),
			},
		});
	calle('vias-tren', ['X'], mezcla(C.gris, C.arena, 0.4), 3, [2, 2]);
	calle('verde', ['G'], mezcla(C.monte, C.solClaro, 0.55), 8);
	calle('calles', ['U', 'R', 'E'], C.blanco, 7);
	calle('avenidas-borde', ['S', 'P', 'T', 'M'], C.hondo, 14);
	calle('avenidas', ['S', 'P', 'T', 'M'], C.naranja, 11);

	// Manzanas en relieve, con sombra proyectada sobre la calle. Crecen a medida que la cámara baja.
	m.addLayer({
		id: 'sombras-suaves',
		type: 'line',
		source: 'sombras',
		minzoom: 12,
		paint: {
			'line-color': SOMBRA,
			'line-width': conZoom(13, 2, 15, 9),
			'line-blur': conZoom(13, 2, 15, 9),
			'line-opacity': conZoom(12.6, 0, 14.2, 0.2),
		},
	});
	m.addLayer({
		id: 'sombras',
		type: 'fill',
		source: 'sombras',
		minzoom: 12,
		paint: {'fill-color': SOMBRA, 'fill-opacity': conZoom(12.6, 0, 14.2, 0.34), 'fill-antialias': false},
	});
	m.addLayer({
		id: 'veredas',
		type: 'fill-extrusion',
		source: 'manzanas',
		minzoom: 11,
		paint: {
			'fill-extrusion-color': mezcla(C.arena, C.solClaro, 0.35),
			'fill-extrusion-height': conZoom(12, 0, 14, 2.5),
			'fill-extrusion-vertical-gradient': false,
		},
	});
	m.addLayer({
		id: 'manzanas',
		type: 'fill-extrusion',
		source: 'cuerpos',
		minzoom: 12,
		paint: {
			'fill-extrusion-color': [
				'interpolate',
				['linear'],
				['get', 'h'],
				4,
				mezcla(C.arena, C.solClaro, 0.5),
				8,
				mezcla(C.solClaro, C.naranja, 0.35),
				12,
				mezcla(C.naranja, C.solClaro, 0.2),
			],
			'fill-extrusion-height': conZoom(12, 0, 14, ['*', ['get', 'h'], ALTURA]),
			'fill-extrusion-vertical-gradient': true,
		},
	});
};

// Aire: neblina hacia el horizonte, desenfoque del fondo y sol cálido desde la izquierda.
export const Atmosfera: React.FC<{cam: Camara}> = ({cam}) => {
	const cerca = interpolate(cam.zoom, [10.5, 13.5], [0, 1], fijo);
	const mascara = 'linear-gradient(180deg, #000 0%, #000 12%, transparent 27%)';
	return (
		<>
			<AbsoluteFill
				style={{
					height: '27%',
					opacity: cerca,
					backdropFilter: 'blur(5px)',
					maskImage: 'linear-gradient(180deg, #000 45%, transparent 100%)',
				}}
			/>
			<AbsoluteFill style={{background: alfa(C.arena, 0.94), maskImage: mascara, opacity: 0.55 + 0.45 * cerca}} />
			<AbsoluteFill
				style={{
					background: `radial-gradient(1100px 1300px at 0% 12%, ${alfa(C.sol, 0.3)}, ${alfa(C.sol, 0)})`,
					mixBlendMode: 'soft-light',
				}}
			/>
			<AbsoluteFill
				style={{
					background: `linear-gradient(180deg, ${alfa(SOMBRA, 0)} 62%, ${alfa(SOMBRA, 0.2)} 100%)`,
				}}
			/>
		</>
	);
};

// Arco punteado que salta de un pueblo al siguiente, con su sombra en el piso.
const Ruta: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	const v = vueloEn(frame);
	if (!v || v.i === 0 || v.i === 4) return null;
	const op = interpolate(cam.zoom, [11.2, 12.8], [1, 0], fijo);
	if (op <= 0) return null;
	const piso = alturaProvincia(cam.zoom);
	const punta = interpolate(v.t, [0.1, 0.72], [0, 1], fijo);
	const N = 48;
	const camino = (alto: number) => {
		const pts = [];
		for (let k = 0; k <= N; k++) {
			const s = (k / N) * punta;
			const lugar: LngLat = [
				v.desde[0] + (v.hasta[0] - v.desde[0]) * s,
				v.desde[1] + (v.hasta[1] - v.desde[1]) * s,
			];
			const q = proyectar(cam, lugar, piso + alto * 4 * s * (1 - s));
			if (q.visible) pts.push(q);
		}
		return pts;
	};
	const linea = (pts: {x: number; y: number}[]) => pts.map((q, k) => `${k ? 'L' : 'M'}${q.x} ${q.y}`).join('');
	const arco = camino(12000);
	const fin = arco[arco.length - 1];
	return (
		<svg width={ANCHO} height={ALTO} style={{position: 'absolute', opacity: op}}>
			<path
				d={linea(camino(0))}
				fill="none"
				stroke={alfa(SOMBRA, 0.28)}
				strokeWidth={12}
				strokeLinecap="round"
				style={{filter: 'blur(5px)'}}
			/>
			<path d={linea(arco)} fill="none" stroke={C.blanco} strokeWidth={16} strokeLinecap="round" />
			<path d={linea(arco)} fill="none" stroke={C.hondo} strokeWidth={8} strokeLinecap="round" />
			{fin ? <circle cx={fin.x} cy={fin.y} r={15} fill={C.naranja} stroke={C.blanco} strokeWidth={6} /> : null}
		</svg>
	);
};

const Pines: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	const lejos = interpolate(cam.zoom, [11, 12.4], [1, 0], fijo);
	const escala = interpolate(cam.zoom, [9, 14], [0.68, 1.45], fijo);
	const piso = alturaProvincia(cam.zoom);
	const lista = pueblos
		.map((p, i) => {
			const esc = datos.escenas.findIndex((e) => e.pueblo === p.nombre);
			const base = proyectar(cam, [p.lng, p.lat], piso);
			// Sombra del pin: hacia el mismo lado que las sombras de las manzanas.
			const lado = 0.00034 * 2 ** (14.6 - cam.zoom) * escala;
			const sombra = proyectar(cam, [p.lng + lado * 2.1, p.lat - lado], piso);
			const t = TARJETAS.find((x) => x.escena === esc);
			// Al principio los pines saltan en ola; después, cada uno pica cuando la cámara llega.
			const llega = frame < 45 ? frame - 3 - i * 3 : t ? frame - t.desde - 5 : -1;
			const pique = llega > 0 ? Math.abs(Math.sin(llega * 0.24)) * Math.exp(-llega * 0.1) * (frame < 45 ? 32 : 70) : 0;
			return {...p, i, base, sombra, pique, destacado: esc >= 0};
		})
		.filter((p) => p.base.visible && p.base.x > -150 && p.base.x < ANCHO + 150 && p.base.y > -50 && p.base.y < ALTO + 200)
		.sort((a, b) => a.base.y - b.base.y);
	return (
		<>
			{lista.map((p) => (
				<Pin key={p.nombre} {...p} escala={escala * (p.destacado ? 1 : 0.8)} />
			))}
			{/* Los nombres van encima de todos los pines */}
			{lista.map((p) => {
				const letra = p.destacado ? 32 : 27;
				const largo = p.nombre.length * letra * 0.58 + 30;
				const e = escala * (p.destacado ? 1 : 0.8);
				const alto = letra * 1.25 + 12;
				const x = p.lado === 2 ? p.base.x - largo / 2 : p.lado === 1 ? p.base.x + 40 * e : p.lado === -1 ? p.base.x - 40 * e - largo : p.base.x - 24;
				const y = p.lado === 0 ? p.base.y + 14 : p.lado === 2 ? p.base.y - 140 * e - alto - 4 : p.base.y - 84 * e - alto / 2;
				// Si el cartel no entra entero en pantalla, se desvanece antes de cortarse.
				const margen = Math.min(x, ANCHO - x - largo, y - 210, 1660 - y);
				const op = lejos * interpolate(margen, [12, 60], [0, 1], fijo);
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
							opacity: op,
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
		</>
	);
};

export const Pin: React.FC<{
	i: number;
	base: {x: number; y: number};
	sombra: {x: number; y: number};
	pique: number;
	escala: number;
	destacado: boolean;
	tonos?: [string, string, string];
	icono?: (color: string) => React.ReactNode;
}> = ({i, base, sombra, pique, escala, destacado, tonos, icono}) => {
	const [luz, medio, oscuro] = tonos ? tonos : destacado
		? [C.sol, C.hondo, C.ladrillo]
		: [mezcla(C.monte, C.solClaro, 0.5), C.monte, mezcla(C.monte, C.tinta, 0.6)];
	const sube = pique * escala;
	const aire = 1 / (1 + sube / 60);
	const W = 100 * escala;
	const H = 140 * escala;
	return (
		<div style={{position: 'absolute', left: 0, top: 0}}>
			<svg width={ANCHO} height={ALTO} style={{position: 'absolute', overflow: 'visible', opacity: aire}}>
				<line
					x1={base.x}
					y1={base.y}
					x2={sombra.x}
					y2={sombra.y}
					stroke={alfa(SOMBRA, 0.42)}
					strokeWidth={30 * escala}
					strokeLinecap="round"
					style={{filter: `blur(${9 * escala}px)`}}
				/>
				<ellipse cx={base.x} cy={base.y} rx={15 * escala} ry={7 * escala} fill={alfa(SOMBRA, 0.6)} />
			</svg>
			<svg
				width={W}
				height={H}
				viewBox="0 0 100 140"
				style={{position: 'absolute', left: base.x - W / 2, top: base.y - H + 3 * escala - sube, overflow: 'visible'}}
			>
				<defs>
					<radialGradient id={`cuerpo${i}`} cx="0.32" cy="0.22" r="0.85">
						<stop offset="0" stopColor={luz} />
						<stop offset="0.5" stopColor={medio} />
						<stop offset="1" stopColor={oscuro} />
					</radialGradient>
					<linearGradient id={`hueco${i}`} x1="0" y1="0" x2="0.6" y2="1">
						<stop offset="0" stopColor={mezcla(C.arena, C.ladrillo, 0.3)} />
						<stop offset="0.45" stopColor={C.blanco} />
					</linearGradient>
				</defs>
				<path
					d="M50 138 C46 118 6 88 6 48 A44 44 0 0 1 94 48 C94 88 54 118 50 138 Z"
					fill={`url(#cuerpo${i})`}
				/>
				<path d="M14 44 A37 37 0 0 1 44 12" fill="none" stroke={alfa(C.blanco, 0.6)} strokeWidth="5" strokeLinecap="round" />
				<circle cx="50" cy="49" r="26" fill={oscuro} opacity="0.45" />
				<circle cx="50.5" cy="50" r="24" fill={`url(#hueco${i})`} />
				{icono ? icono(medio) : <path d="M50 36 L65 49 H61 V62 H54 V53 H46 V62 H39 V49 H35 Z" fill={medio} />}
			</svg>
		</div>
	);
};

const Encabezado: React.FC<{frame: number}> = ({frame}) => {
	const op = interpolate(frame, [CIERRE - 8, CIERRE + 2], [1, 0], fijo);
	if (op <= 0) return null;
	return (
		<div style={{position: 'absolute', top: 104, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: op}}>
			<div
				style={{
					background: C.blanco,
					borderRadius: 999,
					padding: '16px 36px',
					boxShadow: `0 14px 34px ${alfa(SOMBRA, 0.2)}`,
				}}
			>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 66, display: 'block'}} />
			</div>
		</div>
	);
};

export const tituloGrande: React.CSSProperties = {
	position: 'absolute',
	top: 262,
	left: 60,
	right: 60,
	textAlign: 'center',
	fontFamily: TITULO,
	fontWeight: 800,
	fontSize: 104,
	lineHeight: 1.04,
	color: C.tinta,
	letterSpacing: -2,
	textShadow: `0 2px 0 ${C.arena}, 0 0 36px ${C.arena}, 0 0 60px ${C.arena}`,
};

const Titulo: React.FC<{frame: number}> = ({frame}) => {
	const sale = interpolate(frame, [38, 50], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	if (sale >= 1) return null;
	// Está desde el primer cuadro, para que la portada del video ya se entienda.
	const crece = interpolate(frame, [0, 14], [0.95, 1], {...fijo, easing: Easing.out(Easing.cubic)});
	return (
		<div style={{...tituloGrande, opacity: 1 - sale, transform: `translateY(${-sale * 70}px) scale(${crece})`}}>
			¿Cuánto sale alquilar
			<br />
			<span style={{color: C.hondo}}>en tu pueblo?</span>
		</div>
	);
};

const Tarjeta: React.FC<{escena: Escena; desde: number; hasta: number}> = ({escena, desde, hasta}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const entra = spring({frame: frame - desde, fps, config: {damping: 16, mass: 0.7}});
	const sale = interpolate(frame, [hasta - 9, hasta], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	const vaiven = interpolate(frame, [desde, hasta], [2.2, -2.2]);
	return (
		<div
			style={{
				position: 'absolute',
				left: 60,
				right: 60,
				bottom: 276,
				opacity: Math.min(1, entra * 1.4) * (1 - sale),
				transform: `perspective(1500px) translateY(${(1 - entra) * 180 + sale * 90}px) rotateX(${(1 - entra) * 28 - sale * 10}deg) rotateY(${vaiven}deg)`,
				transformOrigin: '50% 100%',
			}}
		>
			<div
				style={{
					display: 'inline-block',
					background: `linear-gradient(180deg, ${mezcla(C.naranja, C.sol, 0.45)}, ${C.naranja})`,
					color: C.tinta,
					fontFamily: TITULO,
					fontWeight: 800,
					fontSize: 54,
					lineHeight: 1.2,
					padding: '12px 32px 14px',
					borderRadius: '26px 26px 0 0',
				}}
			>
				{escena.pueblo}
			</div>
			<div
				style={{
					background: C.blanco,
					borderRadius: '0 34px 34px 34px',
					padding: '14px 40px 18px',
					boxShadow: `0 10px 0 ${C.hondo}, 0 44px 70px ${alfa(SOMBRA, 0.42)}`,
				}}
			>
				{escena.avisos.map((a, i) => {
					const inicio = desde + 4 + i * 9;
					const s = spring({frame: frame - inicio, fps, config: {damping: 16, mass: 0.7}});
					return (
						<div
							key={i}
							style={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								gap: 28,
								padding: '20px 0',
								borderTop: i > 0 ? `2px solid ${mezcla(C.arena, C.ladrillo, 0.1)}` : 'none',
							}}
						>
							<div style={{flex: 1, minWidth: 0, opacity: s, transform: `translateX(${(1 - s) * -30}px)`}}>
								<div style={{fontWeight: 700, fontSize: 38, lineHeight: 1.15, color: C.tinta}}>{a.tipo}</div>
								<div style={{fontWeight: 500, fontSize: 30, color: C.gris, marginTop: 6, lineHeight: 1.25}}>
									{a.detalle.replace(/(\d) /g, '$1\u00a0')}
								</div>
							</div>
							<div style={{textAlign: 'right'}}>
								<Precio valor={a.precio} desde={inicio + 2} />
								<div style={{fontWeight: 500, fontSize: 28, color: C.gris, opacity: s}}>por mes</div>
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
};

// El precio sube entero desde atrás de una ranura: nunca se ve un número que no sea el del aviso.
const Precio: React.FC<{valor: number; desde: number}> = ({valor, desde}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const s = spring({frame: frame - desde, fps, config: {damping: 15, mass: 0.6}});
	return (
		<div style={{overflow: 'hidden'}}>
			<div
				style={{
					fontFamily: TITULO,
					fontWeight: 800,
					fontSize: 78,
					lineHeight: 1.15,
					letterSpacing: -1.5,
					color: C.hondo,
					opacity: s,
					transform: `translateY(${(1 - s) * 100}%)`,
				}}
			>
				{pesos(valor)}
			</div>
		</div>
	);
};

const Cierre: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < CIERRE) return null;
	const entra = spring({frame: frame - CIERRE, fps, config: {damping: 16, mass: 0.7}});
	const pie = spring({frame: frame - CIERRE - 12, fps, config: {damping: 16, mass: 0.7}});
	return (
		<AbsoluteFill>
			<div style={{...tituloGrande, top: 170, opacity: entra, transform: `translateY(${(1 - entra) * 70}px)`}}>
				¿Y en <span style={{color: C.hondo}}>tu pueblo</span>,
				<br />
				cuánto sale?
			</div>
			<div
				style={{
					position: 'absolute',
					bottom: 276,
					left: 60,
					right: 60,
					background: C.blanco,
					borderRadius: 40,
					padding: '40px 40px 34px',
					textAlign: 'center',
					opacity: Math.min(1, pie * 1.4),
					transform: `perspective(1500px) translateY(${(1 - pie) * 160}px) rotateX(${(1 - pie) * 28}deg)`,
					transformOrigin: '50% 100%',
					boxShadow: `0 10px 0 ${C.hondo}, 0 44px 70px ${alfa(SOMBRA, 0.42)}`,
				}}
			>
				<Img
					src={staticFile('logo/chaco-al-toque-horizontal-color.svg')}
					style={{height: 128, display: 'block', margin: '0 auto'}}
				/>
				<div style={{fontFamily: TITULO, fontWeight: 800, fontSize: 46, color: C.tinta, marginTop: 18}}>
					Del lado del vecino
				</div>
			</div>
			<div
				style={{
					position: 'absolute',
					bottom: 200,
					left: 60,
					fontSize: 28,
					lineHeight: 1,
					fontWeight: 500,
					color: C.tinta,
					background: alfa(C.blanco, 0.8),
					borderRadius: 10,
					padding: '6px 14px',
					opacity: pie,
				}}
			>
				Fuente: avisos publicados
			</div>
		</AbsoluteFill>
	);
};
