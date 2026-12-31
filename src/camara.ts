import {Easing, interpolate} from 'remotion';

export const DURACION = 450; // 15 s a 30 fps
export const ANCHO = 1080;
export const ALTO = 1920;

export type LngLat = [number, number];
export const DG: LngLat = [-60.909, -27.682];
export const CH: LngLat = [-61.1872, -27.2141];
export const VA: LngLat = [-60.7165, -27.5738];
export const SP: LngLat = [-60.4408, -26.792];
export const SS: LngLat = [-61.1352, -27.8321];
export const GENERAL: LngLat = [-60.93, -27.37];

export type Camara = {center: LngLat; zoom: number; pitch: number; bearing: number; cy: number};

// Tomas: en cada una la cámara gira y se acerca despacio, sin frenar nunca.
// f = cuadro central de la toma; gb y gz = giro y acercamiento por cuadro; cy = altura en pantalla del centro.
export type Toma = {f: number; c: LngLat; z: number; p: number; b: number; gb: number; gz: number; cy: number};
const TOMAS: Toma[] = [
	{f: 20, c: GENERAL, z: 8.66, p: 44, b: -3, gb: 0.16, gz: 0.003, cy: 1090},
	{f: 90, c: DG, z: 14.75, p: 60, b: 22, gb: 0.3, gz: 0.004, cy: 820},
	{f: 170, c: CH, z: 14.6, p: 61, b: -16, gb: 0.3, gz: 0.004, cy: 790},
	{f: 258, c: VA, z: 14.5, p: 61, b: 18, gb: -0.3, gz: 0.004, cy: 790},
	{f: 338, c: SP, z: 14.6, p: 60, b: -20, gb: 0.3, gz: 0.004, cy: 820},
	{f: 415, c: GENERAL, z: 8.62, p: 42, b: 0, gb: 0.06, gz: 0.0015, cy: 990},
];

// Vuelos entre una toma y la siguiente: [desde, hasta, zoom en el punto más alto].
export const VUELOS: [number, number, number][] = [
	[38, 68, 99],
	[112, 143, 10.1],
	[199, 230, 10.1],
	[286, 317, 9.8],
	[358, 388, 99],
];

export type Vuelo = [number, number, number];

const quieta = (t: Toma, frame: number) => ({
	z: t.z + t.gz * (frame - t.f),
	b: t.b + t.gb * (frame - t.f),
});
const mezclar = (a: number, b: number, t: number) => a + (b - a) * t;
const suave = Easing.bezier(0.45, 0, 0.35, 1);

// Zoom durante el vuelo: sube hasta el punto más alto y vuelve a bajar.
const zoomVuelo = (za: number, zb: number, alto: number, t: number) => {
	const recto = mezclar(za, zb, t);
	const salto = Math.max(0, (za + zb) / 2 - alto);
	return recto - salto * Math.sin(Math.PI * t) ** 2;
};

const PASOS = 80;

// Arma el recorrido de un video a partir de sus tomas y sus vuelos.
export const crearRecorrido = (TOMAS: Toma[], VUELOS: Vuelo[]) => {
	// Avance sobre el mapa: más rápido cuanto más alto vuela, así en pantalla la velocidad se siente pareja.
	const AVANCES = VUELOS.map(([, , alto], i) => {
		const acumulado = [0];
		for (let k = 1; k <= PASOS; k++) {
			const z = zoomVuelo(TOMAS[i].z, TOMAS[i + 1].z, alto, (k - 0.5) / PASOS);
			acumulado.push(acumulado[k - 1] + 2 ** -z);
		}
		return acumulado.map((v) => v / acumulado[PASOS]);
	});

	const vueloEn = (frame: number) => {
		const i = VUELOS.findIndex(([a, b]) => frame > a && frame < b);
		if (i < 0) return null;
		const [a, b] = VUELOS[i];
		const t = interpolate(frame, [a, b], [0, 1], {easing: suave});
		const x = t * PASOS;
		const k = Math.min(PASOS - 1, Math.floor(x));
		return {i, t, avance: mezclar(AVANCES[i][k], AVANCES[i][k + 1], x - k), desde: TOMAS[i].c, hasta: TOMAS[i + 1].c};
	};

	const camara = (frame: number): Camara => {
		const v = vueloEn(frame);
		if (!v) {
			const n = VUELOS.filter(([, b]) => frame >= b).length;
			const t = TOMAS[n];
			const q = quieta(t, frame);
			return {center: t.c, zoom: q.z, pitch: t.p, bearing: q.b, cy: t.cy};
		}
		const A = TOMAS[v.i];
		const B = TOMAS[v.i + 1];
		const qa = quieta(A, frame);
		const qb = quieta(B, frame);
		return {
			center: [mezclar(A.c[0], B.c[0], v.avance), mezclar(A.c[1], B.c[1], v.avance)],
			zoom: zoomVuelo(qa.z, qb.z, VUELOS[v.i][2], v.t),
			pitch: mezclar(A.p, B.p, v.t) - (VUELOS[v.i][2] < 50 ? 8 * Math.sin(Math.PI * v.t) ** 2 : 0),
			bearing: mezclar(qa.b, qb.b, v.t),
			cy: mezclar(A.cy, B.cy, v.t),
		};
	};

	return {camara, vueloEn};
};

export const {camara, vueloEn} = crearRecorrido(TOMAS, VUELOS);

// Grosor de la "maqueta" de la provincia, en metros: alta de lejos, cero al acercarse a un pueblo.
export const ZOOM_PLANO = 10.6;
// Con toda la provincia a la vista (zoom menor a 8,5) engorda para que en pantalla se siga viendo el espesor.
export const alturaProvincia = (zoom: number) =>
	interpolate(zoom, [9.2, ZOOM_PLANO], [6500, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) * (zoom < 8.5 ? 2 ** (8.5 - zoom) : 1);

const mercY = (lat: number) => (1 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) / 2;

// Misma perspectiva que MapLibre (campo visual 36,87°), pero también para puntos con altura en metros.
export const proyectar = (cam: Camara, [lng, lat]: LngLat, metros = 0) => {
	const mundo = 512 * 2 ** cam.zoom;
	const mx = ((lng - cam.center[0]) / 360) * mundo;
	const my = (mercY(lat) - mercY(cam.center[1])) * mundo;
	const b = (-cam.bearing * Math.PI) / 180;
	const p = (cam.pitch * Math.PI) / 180;
	const x = mx * Math.cos(b) - my * Math.sin(b);
	const y = mx * Math.sin(b) + my * Math.cos(b);
	const h = (metros * mundo) / (40075016.7 * Math.cos((cam.center[1] * Math.PI) / 180));
	const D = 1.5 * ALTO;
	const prof = D - y * Math.sin(p) - h * Math.cos(p);
	const e = D / prof;
	return {x: ANCHO / 2 + x * e, y: cam.cy + (y * Math.cos(p) - h * Math.sin(p)) * e, visible: prof > D * 0.15};
};
