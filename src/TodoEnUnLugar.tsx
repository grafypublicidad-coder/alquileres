import {fuentesListas} from './fuentes';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, TEXTO, TITULO, alfa, mezcla} from './marca';
import {ANCHO, CH, Camara, DG, LngLat, SS, Toma, VA, Vuelo, alturaProvincia, crearRecorrido, proyectar} from './camara';
import {MESA, Pin, SOMBRA, fijo, tituloGrande} from './AlquileresMuestra';
import {Mapa, Titulo, sombraPin} from './PorQueNace';
import {AH, AW, Aviso, Icono, RUBROS, Rubro} from './avisos';
import {Escena3D, Estado, Pieza} from './Escena3D';
import {MAQUETAS, fichaRubro, lotes} from './piezasCampo';
import todos from '../public/data/pueblos.json';

void fuentesListas;

export const DURACION_TODO = 900; // 30 s a 30 fps

// Guion, en cuadros. Los textos son los de Ivan.
const CASA = 52;
const AUTO = 94;
const TERRENO = 134;
const CAMPO = 178; // "o algo para el campo: maquinaria,"
const HACIENDA = 250;
const CONTRA = 296;
const HOY = 346; // todo desparramado en grupos y estados
const PIERDE = 428;
const JUNTO = 470; // las tarjetas se juntan
const ORDENADO = 556; // por pueblo
const MAS = 756; // la región
const PREGUNTA = 794;
const CIERRE = 852;

// Punto a tantos metros al este y al norte de otro.
export const mover = (c: LngLat, este: number, norte: number): LngLat => [
	c[0] + este / (111320 * Math.cos((c[1] * Math.PI) / 180)),
	c[1] + norte / 110540,
];
// La casa y el auto, en Du Graty; el terreno, en el borde; lo del campo, en los lotes de al lado.
export const LUGAR = [mover(DG, -600, -250), mover(DG, 350, -250), mover(DG, 2050, -250), mover(DG, 3150, -250), mover(DG, 4150, -250), mover(DG, 5150, -250)];
export const SUDOESTE: LngLat = [-60.982, -27.46];

const TOMAS: Toma[] = [
	{f: 20, c: DG, z: 15.0, p: 57, b: -8, gb: 0.25, gz: 0.004, cy: 1130},
	{f: 74, c: LUGAR[0], z: 16.74, p: 57, b: -12, gb: 0.22, gz: 0.0016, cy: 1200},
	{f: 116, c: LUGAR[1], z: 16.74, p: 57, b: 8, gb: 0.22, gz: 0.0016, cy: 1200},
	{f: 158, c: LUGAR[2], z: 16.74, p: 57, b: -24, gb: 0.22, gz: 0.0016, cy: 1200},
	{f: 216, c: LUGAR[3], z: 16.74, p: 56, b: 10, gb: -0.2, gz: 0.0016, cy: 1220},
	{f: 274, c: LUGAR[4], z: 16.74, p: 56, b: -10, gb: 0.22, gz: 0.0016, cy: 1200},
	{f: 322, c: LUGAR[5], z: 16.74, p: 56, b: 8, gb: -0.22, gz: 0.0016, cy: 1200},
	{f: 582, c: DG, z: 15.0, p: 57, b: -14, gb: 0.3, gz: 0.004, cy: 1130},
	{f: 632, c: SS, z: 15.0, p: 57, b: 18, gb: -0.3, gz: 0.004, cy: 1130},
	{f: 682, c: CH, z: 14.95, p: 57, b: -16, gb: 0.3, gz: 0.004, cy: 1130},
	{f: 732, c: VA, z: 14.95, p: 57, b: 16, gb: -0.3, gz: 0.004, cy: 1130},
	{f: 820, c: SUDOESTE, z: 9.06, p: 42, b: 0, gb: 0.04, gz: 0.0006, cy: 980},
];
const VUELOS: Vuelo[] = [
	[40, 60, 99],
	[86, 102, 16.3],
	[126, 143, 16.1],
	[170, 187, 16.1],
	[243, 258, 16.3],
	[289, 304, 16.3],
	[HOY + 16, HOY + 60, 99],
	[596, 620, 11],
	[646, 670, 10.4],
	[696, 720, 10.6],
	[748, 776, 99],
];
const {camara} = crearRecorrido(TOMAS, VUELOS);

const PUEBLOS: {nombre: string; c: LngLat; b: number; desde: number; hasta: number; llega: number}[] = [
	{nombre: 'Du Graty', c: DG, b: -14, desde: ORDENADO + 6, hasta: 608, llega: 0},
	{nombre: 'Santa Sylvina', c: SS, b: 18, desde: 609, hasta: 658, llega: 610},
	{nombre: 'Charata', c: CH, b: -16, desde: 659, hasta: 708, llega: 660},
	{nombre: 'Villa Ángela', c: VA, b: 16, desde: 709, hasta: MAS, llega: 710},
];

export const mez = (a: number, b: number, t: number) => a + (b - a) * t;
export const suave = Easing.bezier(0.45, 0, 0.2, 1);
export const rebote = (t: number) => interpolate(t, [0, 11], [0, 1], {...fijo, easing: Easing.out(Easing.back(1.7))});

// ---- Tarjetas de muestra: sin precios ni datos. Las ocho primeras terminan como fichas en Du Graty ----
export const TARJETAS: {cat: Rubro; v: number; g: number; x: number; y: number; r: number}[] = [
	{cat: 0, v: 0, g: 0, x: 250, y: 800, r: -9},
	{cat: 1, v: 4, g: 1, x: 850, y: 900, r: 8},
	{cat: 4, v: 0, g: 3, x: 300, y: 1290, r: 6},
	{cat: 2, v: 1, g: 2, x: 800, y: 1370, r: -7},
	{cat: 3, v: 2, g: 5, x: 540, y: 1690, r: 9},
	{cat: 5, v: 0, g: 4, x: 210, y: 1790, r: -10},
	{cat: 1, v: 1, g: 6, x: 880, y: 1810, r: 7},
	{cat: 0, v: 1, g: 7, x: 560, y: 1050, r: -4},
	{cat: 4, v: 1, g: 8, x: 500, y: 2120, r: 5},
];
// Dónde se paran las fichas en cada pueblo, en metros sobre la pantalla (derecha, fondo). Orden ilustrativo.
export const SITIOS = [
	{x: -620, y: 370},
	{x: 20, y: 510},
	{x: 650, y: 330},
	{x: -340, y: -150},
	{x: 360, y: -210},
	{x: -700, y: -670},
	{x: 10, y: -750},
	{x: 720, y: -710},
];
const VUELA = ORDENADO - 14; // las tarjetas bajan al mapa
const DURA = 20;
const sale = (i: number) => VUELA + i * 1.5;
const FICHAS = PUEBLOS.flatMap((p, n) =>
	SITIOS.map((s, i) => {
		const g = (p.b * Math.PI) / 180;
		return {
			id: `${n}-${i}`,
			n,
			i,
			// En cada pueblo, los mismos rubros en otro orden.
			cat: TARJETAS[(i + n * 3) % 8].cat,
			nace: n === 0 ? sale(i) + DURA - 5 : p.llega + i * 1.5,
			c: mover(p.c, s.x * Math.cos(g) + s.y * Math.sin(g), -s.x * Math.sin(g) + s.y * Math.cos(g)),
		};
	}),
);
const seVe = (f: (typeof FICHAS)[number], frame: number) => (f.n === 0 && frame < CASA + 8) || frame >= f.nace;
const edad = (f: (typeof FICHAS)[number], frame: number) => (f.n === 0 && frame < CASA + 8 ? 99 : frame - f.nace);

const MOMENTOS: [number, number][] = [
	[44, AUTO + 12],
	[AUTO - 8, TERRENO + 14],
	[TERRENO - 8, CAMPO + 14],
	[CAMPO - 8, HACIENDA + 12],
	[HACIENDA - 8, CONTRA + 12],
	[CONTRA - 8, HOY + 30],
];
const PIEZAS: Pieza[] = [
	{id: 'lotes', crear: () => lotes(5600, 4800, [2050, 3150, 4150, 5150].map((x) => [x - 4450, -250 - 1250])), c: mover(DG, 4450, 1250), escala: 1, giro: 0},
	...MAQUETAS.map((crear, i) => ({id: `maqueta${i}`, crear, c: LUGAR[i], escala: 5.5, giro: 0})),
	...FICHAS.map((f) => ({id: f.id, crear: () => fichaRubro(f.cat, f.i + f.n), c: f.c, escala: 7.4, giro: -PUEBLOS[f.n].b})),
];

export const TodoEnUnLugar: React.FC = () => {
	const frame = useCurrentFrame();
	const cam = camara(frame);
	const estado = (p: Pieza): Estado => {
		if (p.id === 'lotes') return frame < HOY + 16 ? {crece: 1, sube: 0} : null;
		if (p.id.startsWith('maqueta')) {
			const [a, b] = MOMENTOS[Number(p.id.slice(7))];
			if (frame < a || frame > b) return null;
			// El frente siempre mira a cámara, con un giro lento.
			return {crece: rebote(frame - a - 2), sube: 0, giro: -cam.bearing + interpolate(frame, [a, b], [-14, 12]), t: frame - a};
		}
		const f = FICHAS.find((x) => x.id === p.id)!;
		if (!seVe(f, frame) || cam.zoom < 12.4 || Math.hypot(f.c[0] - cam.center[0], f.c[1] - cam.center[1]) > 0.06) return null;
		const chau = frame < CASA + 8 ? interpolate(frame, [42, 56], [1, 0], fijo) : 1;
		return {crece: rebote(edad(f, frame)) * chau, sube: 0};
	};
	return (
		<AbsoluteFill style={{backgroundColor: MESA, fontFamily: TEXTO}}>
			<Mapa frame={frame} cam={cam} mover={camara} />
			<Escena3D cam={cam} piezas={PIEZAS} estado={estado} />
			{/* Los lotes van por encima del mapa: llevan su propia neblina hacia el horizonte. */}
			<AbsoluteFill
				style={{
					background: alfa(C.arena, 0.94),
					maskImage: 'linear-gradient(180deg, #000 0%, #000 22%, transparent 36%)',
					opacity: interpolate(frame, [TERRENO + 4, TERRENO + 14, HOY + 14, HOY + 20], [0, 1, 1, 0], fijo),
				}}
			/>
			<PinesFichas frame={frame} cam={cam} />
			<PinesPueblos frame={frame} cam={cam} />
			<Tarjetas frame={frame} cam={cam} />
			<Encabezado frame={frame} />

			<Titulo frame={frame} desde={-20} hasta={CASA + 2} letra={118}>
				¿Buscás algo
				<br />
				<span style={{color: C.hondo}}>en tu pueblo?</span>
			</Titulo>
			<Titulo frame={frame} desde={CASA + 1} hasta={AUTO + 2} letra={150}>
				Una <span style={{color: C.hondo}}>casa,</span>
			</Titulo>
			<Titulo frame={frame} desde={AUTO + 1} hasta={TERRENO + 2} letra={150}>
				un <span style={{color: C.hondo}}>auto,</span>
			</Titulo>
			<Titulo frame={frame} desde={TERRENO + 1} hasta={CAMPO + 2} letra={150}>
				un <span style={{color: C.hondo}}>terreno…</span>
			</Titulo>
			<Titulo frame={frame} desde={CAMPO + 1} hasta={HACIENDA + 2} letra={88}>
				o algo para el campo:
				<br />
				<Entra frame={frame} desde={CAMPO + 18}>
					<span style={{color: C.hondo, fontSize: 134}}>maquinaria,</span>
				</Entra>
			</Titulo>
			<Titulo frame={frame} desde={HACIENDA + 1} hasta={CONTRA + 2} letra={150}>
				<span style={{color: C.hondo}}>hacienda,</span>
			</Titulo>
			<Titulo frame={frame} desde={CONTRA + 1} hasta={HOY + 2} letra={134}>
				un <span style={{color: C.hondo}}>contratista.</span>
			</Titulo>
			<Titulo frame={frame} desde={HOY + 4} hasta={PIERDE + 2} letra={88}>
				Hoy todo eso está
				<br />
				<span style={{color: C.hondo}}>desparramado</span>
				<br />
				en grupos y estados,
			</Titulo>
			<Titulo frame={frame} desde={PIERDE + 1} hasta={JUNTO + 2} letra={150}>
				y <span style={{color: C.hondo}}>se pierde.</span>
			</Titulo>
			<Titulo frame={frame} desde={JUNTO + 3} hasta={ORDENADO + 1} letra={88}>
				En Chaco Al Toque
				<br />
				lo encontrás
				<br />
				<span style={{color: C.hondo}}>todo junto,</span>
			</Titulo>
			<Titulo frame={frame} desde={ORDENADO + 3} hasta={MAS} letra={88}>
				ordenado por pueblo:
			</Titulo>
			{PUEBLOS.map((p) => (
				<Nombre key={p.nombre} frame={frame} {...p} />
			))}
			<Titulo frame={frame} desde={MAS + 2} hasta={PREGUNTA + 2} letra={150}>
				<span style={{color: C.hondo}}>y más.</span>
			</Titulo>
			<Titulo frame={frame} desde={PREGUNTA + 3} hasta={CIERRE + 2} letra={92}>
				¿Y en tu pueblo,
				<br />
				<span style={{color: C.hondo, whiteSpace: 'nowrap'}}>qué estás buscando?</span>
			</Titulo>
			<Final frame={frame} />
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

export const Entra: React.FC<{frame: number; desde: number; children: React.ReactNode}> = ({frame, desde, children}) => {
	const e = interpolate(frame, [desde, desde + 10], [0, 1], {...fijo, easing: Easing.out(Easing.back(1.5))});
	return <span style={{display: 'inline-block', opacity: Math.min(1, e * 1.4), translate: `0px ${(1 - e) * 60}px`}}>{children}</span>;
};

// Un pin arriba de cada ficha.
export const ALTURA_PIN = [200, 130, 130, 160, 215, 150];
const PinesFichas: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	const cerca = interpolate(cam.zoom, [12.6, 13.8], [0, 1], fijo) * (frame < CASA + 8 ? interpolate(frame, [40, 50], [1, 0], fijo) : 1);
	if (cerca <= 0) return null;
	const escala = interpolate(cam.zoom, [12.6, 15], [0.3, 0.92], fijo);
	const lista = FICHAS.filter((f) => seVe(f, frame) && Math.hypot(f.c[0] - cam.center[0], f.c[1] - cam.center[1]) < 0.06)
		.map((f) => {
			const t = edad(f, frame) - 7;
			const base = proyectar(cam, f.c, ALTURA_PIN[f.cat]);
			const cae = interpolate(t, [0, 8], [1, 0], {...fijo, easing: Easing.in(Easing.quad)});
			// En la portada los pines saltan en ola.
			const u = frame < CASA + 8 ? frame - 2 - f.i * 3 : t - 8;
			const salto = u > 0 ? Math.abs(Math.sin(u * 0.3)) * Math.exp(-u * (frame < CASA + 8 ? 0.07 : 0.16)) * 38 : 0;
			return {...f, t, base, pique: cae * 200 + salto};
		})
		.filter((f) => f.t > 0 && f.base.visible)
		.sort((a, b) => a.base.y - b.base.y);
	return (
		<div style={{opacity: cerca}}>
			{lista.map((f) => (
				<div key={f.id} style={{opacity: Math.min(1, f.t / 4) * interpolate(f.base.y - 130 * escala, [600, 650], [0, 1], fijo)}}>
					<Pin i={200 + f.n * 10 + f.i} base={f.base} sombra={f.base} pique={f.pique} escala={escala} destacado tonos={RUBROS[f.cat].tonos} icono={RUBROS[f.cat].icono} />
				</div>
			))}
		</div>
	);
};

// Sáenz Peña queda afuera: es solo referencia de precios.
export const REGIONALES = todos.filter((p) => p.nombre !== 'Sáenz Peña');
export const PRINCIPALES = ['Coronel Du Graty', 'Villa Ángela', 'Santa Sylvina', 'Charata'];

const PinesPueblos: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	const lejos = interpolate(cam.zoom, [10.4, 11.4], [1, 0], fijo);
	if (lejos <= 0 || frame < MAS) return null;
	const escala = interpolate(cam.zoom, [9, 14], [0.8, 1.45], fijo);
	const piso = alturaProvincia(cam.zoom);
	const lista = REGIONALES.map((p, i) => {
		const c: LngLat = [p.lng, p.lat];
		const destacado = PRINCIPALES.includes(p.nombre);
		const t = frame - MAS - 7 - i * 2;
		// Con la pregunta, los pines vuelven a saltar en ola.
		const u = frame - PREGUNTA - 4 - i * 3;
		const salto = (x: number) => (x > 0 ? Math.abs(Math.sin(x * 0.24)) * Math.exp(-x * 0.1) * 40 : 0);
		return {
			...p,
			i,
			destacado,
			e: escala * (destacado ? 1 : 0.8),
			crece: rebote(t),
			base: proyectar(cam, c, piso),
			sombra: sombraPin(cam, c, escala, piso),
			pique: u > 0 ? salto(u) : salto(t),
		};
	})
		.filter((p) => p.crece > 0)
		.sort((a, b) => a.base.y - b.base.y);
	return (
		<div style={{opacity: lejos}}>
			{lista.map((p) => (
				<Pin key={p.nombre} i={p.i} base={p.base} sombra={p.sombra} pique={p.pique} escala={p.e * p.crece} destacado={p.destacado} />
			))}
			{lista.map((p) => {
				const letra = p.destacado ? 34 : 28;
				const largo = p.nombre.length * letra * 0.58 + 30;
				const alto = letra * 1.25 + 12;
				const x = p.lado === 2 ? p.base.x - largo / 2 : p.lado === 1 ? p.base.x + 40 * p.e : p.lado === -1 ? p.base.x - 40 * p.e - largo : p.base.x - 24;
				const y = p.lado === 0 ? p.base.y + 14 : p.lado === 2 ? p.base.y - 140 * p.e - alto - 4 : p.base.y - 84 * p.e - alto / 2;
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
							opacity: Math.min(1, p.crece),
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

// ---- Grupos y estados: mensajes y círculos que pasan de largo, con los avisos en el medio ----
const GRIS = mezcla(C.arena, C.gris, 0.25);
const barra = (w: number, alto = 18): React.CSSProperties => ({width: w, height: alto, borderRadius: alto, background: GRIS});
export const Persona: React.FC<{lado: number; tono: string}> = ({lado, tono}) => (
	<svg width={lado} height={lado} viewBox="0 0 40 40" style={{display: 'block', flexShrink: 0}}>
		<circle cx="20" cy="20" r="20" fill={mezcla(tono, C.blanco, 0.6)} />
		<circle cx="20" cy="15.5" r="6.5" fill={tono} />
		<path d="M7.5 35 A13 12 0 0 1 32.5 35 A20 20 0 0 1 7.5 35 Z" fill={tono} />
	</svg>
);
export const Mensaje: React.FC<{i: number}> = ({i}) => {
	const mio = i % 3 === 1;
	return (
		<div style={{display: 'flex', gap: 16, alignItems: 'flex-end', flexDirection: mio ? 'row-reverse' : 'row'}}>
			<Persona lado={72} tono={[C.hondo, C.monte, C.ladrillo][i % 3]} />
			<div
				style={{
					background: mio ? mezcla(C.monte, C.blanco, 0.78) : C.blanco,
					borderRadius: mio ? '34px 34px 8px 34px' : '34px 34px 34px 8px',
					padding: '28px 32px',
					display: 'flex',
					flexDirection: 'column',
					gap: 16,
					boxShadow: `0 14px 30px ${alfa(SOMBRA, 0.2)}`,
				}}
			>
				<div style={barra([360, 280, 430][i % 3])} />
				<div style={barra([250, 330, 190][i % 3])} />
			</div>
		</div>
	);
};
export const EstadoRedondo: React.FC<{i: number}> = ({i}) => (
	<div style={{position: 'relative', width: 190, height: 190}}>
		<svg width={190} height={190} viewBox="0 0 100 100" style={{position: 'absolute'}}>
			<circle cx="50" cy="50" r="48" fill={C.blanco} />
			<circle cx="50" cy="50" r="45" fill="none" stroke={i % 2 ? C.naranja : C.monte} strokeWidth="5" pathLength={[60, 80][i % 2]} strokeDasharray="17 3" />
		</svg>
		<div style={{position: 'absolute', left: 21, top: 21}}>
			<Persona lado={148} tono={[C.monte, C.hondo, C.ladrillo][i % 3]} />
		</div>
	</div>
);
export const FONDO: {tipo: 'm' | 'e'; x: number; y: number}[] = Array.from({length: 17}, (_, k) => ({
	tipo: k % 3 === 2 ? 'e' : 'm',
	x: k % 3 === 2 ? [90, 800, 440][Math.floor(k / 3) % 3] : [40, 420, 130, 360][k % 4],
	y: 620 + k * 215,
}));

const Tarjetas: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	if (frame < HOY - 2 || frame > ORDENADO + 30) return null;
	const velo = interpolate(frame, [HOY - 2, HOY + 12, VUELA, VUELA + 18], [0, 1, 1, 0], fijo);
	// Todo pasa de largo, como en un grupo: despacio al principio y a las corridas cuando "se pierde".
	const corre = interpolate(frame, [HOY, PIERDE - 4], [0, 230], fijo) + interpolate(frame, [PIERDE - 4, JUNTO + 6], [0, 2350], {...fijo, easing: Easing.in(Easing.quad)});
	const rapido = interpolate(frame, [PIERDE - 2, PIERDE + 18, JUNTO, JUNTO + 8], [0, 1, 1, 0], fijo);
	const chat = interpolate(frame, [HOY + 2, HOY + 12, JUNTO, JUNTO + 12], [0, 1, 1, 0], fijo);
	const recorte = 'linear-gradient(180deg, transparent 540px, #000 660px)';
	const bandeja = interpolate(frame, [JUNTO + 2, JUNTO + 16, VUELA, VUELA + 10], [0, 1, 1, 0], fijo);
	return (
		<>
			<AbsoluteFill style={{backdropFilter: `blur(${velo * 10}px)`, background: `radial-gradient(1200px 1500px at 30% 20%, ${alfa(C.arena, 0.8)}, ${alfa(mezcla(C.arena, C.naranja, 0.42), 0.72)})`, opacity: velo}} />
			{chat > 0 ? (
				<AbsoluteFill style={{maskImage: recorte, opacity: chat, filter: rapido > 0.02 ? `blur(${rapido * 5}px)` : undefined}}>
					{FONDO.map((q, k) => (
						<div key={k} style={{position: 'absolute', left: q.x, top: q.y - corre * 0.9 + interpolate(frame, [HOY + k * 1.5, HOY + 14 + k * 1.5], [160, 0], {...fijo, easing: Easing.out(Easing.cubic)}), opacity: 0.9}}>
							{q.tipo === 'm' ? <Mensaje i={k} /> : <EstadoRedondo i={k} />}
						</div>
					))}
					{TARJETAS.map((t, i) => {
						const e = interpolate(frame, [HOY + 3 + i * 2, HOY + 19 + i * 2], [0, 1], {...fijo, easing: Easing.out(Easing.back(1.2))});
						const lado = i % 2 ? 1 : -1;
						const y = t.y - corre * (1 + (i % 3) * 0.1);
						return (
							<div
								key={i}
								style={{
									position: 'absolute',
									left: t.x - AW / 2 + (1 - e) * lado * 700,
									top: y - AH / 2,
									transform: `perspective(1400px) scale(${0.76 - rapido * 0.08}) rotateY(${(1 - e) * lado * 50}deg) rotate(${t.r + Math.sin(frame * 0.06 + i) * 2 + rapido * lado * 14}deg)`,
									opacity: Math.min(1, e * 1.5) * (1 - rapido * 0.45),
								}}
							>
								<Aviso cat={t.cat} v={t.v} sombra={`0 5px 0 ${mezcla(C.arena, C.ladrillo, 0.3)}, 10px 40px 56px ${alfa(SOMBRA, 0.32)}`} />
							</div>
						);
					})}
				</AbsoluteFill>
			) : null}
			{/* Bandeja donde se juntan */}
			<div
				style={{
					position: 'absolute',
					left: 60,
					right: 60,
					top: 566,
					height: 1090,
					borderRadius: 48,
					background: alfa(C.blanco, 0.66),
					boxShadow: `inset 0 3px 12px ${alfa(SOMBRA, 0.16)}, 0 10px 0 ${C.hondo}, 0 44px 70px ${alfa(SOMBRA, 0.32)}`,
					opacity: bandeja,
					scale: String(0.92 + 0.08 * bandeja),
				}}
			/>
			{frame >= JUNTO
				? TARJETAS.map((t, i) => {
						// Llegan de todos lados y se acomodan.
						const a0 = JUNTO + 4 + t.g * 2.4;
						const e = interpolate(frame, [a0, a0 + 22], [0, 1], {...fijo, easing: Easing.bezier(0.2, 0.8, 0.25, 1)});
						if (e <= 0) return null;
						const ang = (i / 9) * Math.PI * 2 + 0.6;
						const gx = ANCHO / 2 + ((t.g % 3) - 1) * 306;
						const gy = 566 + 185 + Math.floor(t.g / 3) * 360;
						const v = interpolate(frame, [sale(i), sale(i) + DURA], [0, 1], {...fijo, easing: Easing.bezier(0.5, 0, 0.6, 1)});
						const arco = Math.sin(Math.PI * v);
						// Cada una baja a su lugar en el mapa y se convierte en ficha.
						const f = FICHAS[i];
						const q = i < 8 ? proyectar(cam, f.c, 60) : {x: gx, y: gy + 300};
						const x = mez(mez(ANCHO / 2 + Math.cos(ang) * 1100, gx, e), q.x, v);
						const y = mez(mez(1100 + Math.sin(ang) * 1500, gy, e), q.y, v) - arco * 120;
						const z = mez(mez(1.5, 0.95, e), 0.2, v);
						const op = interpolate(v, [0.75, 1], [1, 0], fijo) * Math.min(1, e * 3);
						if (op <= 0) return null;
						return (
							<div
								key={i}
								style={{
									position: 'absolute',
									left: x - AW / 2,
									top: y - AH / 2,
									opacity: op,
									transform: `perspective(1400px) scale(${z}) rotateX(${arco * 40}deg) rotateY(${(1 - e) * 60 * Math.cos(ang)}deg) rotate(${(1 - e) * t.r * 4}deg)`,
								}}
							>
								<Aviso cat={t.cat} v={t.v} sombra={`0 5px 0 ${mezcla(C.arena, C.ladrillo, 0.3)}, 10px ${mez(44, 18, e)}px ${mez(60, 26, e)}px ${alfa(SOMBRA, 0.3)}`} />
							</div>
						);
					})
				: null}
		</>
	);
};

export const Nombre: React.FC<{frame: number; nombre: string; desde: number; hasta: number}> = ({frame, nombre, desde, hasta}) => {
	const {fps} = useVideoConfig();
	if (frame < desde || frame > hasta) return null;
	const e = spring({frame: frame - desde, fps, config: {damping: 14, mass: 0.6}});
	const s = interpolate(frame, [hasta - 5, hasta], [0, 1], fijo);
	return (
		<div style={{position: 'absolute', top: 384, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: Math.min(1, e * 1.5) * (1 - s), transform: `perspective(1200px) translateY(${(1 - e) * 60 - s * 30}px) rotateX(${(1 - e) * -50}deg)`}}>
			<div
				style={{
					background: `linear-gradient(180deg, ${mezcla(C.naranja, C.sol, 0.45)}, ${C.naranja})`,
					color: C.tinta,
					fontFamily: TITULO,
					fontWeight: 800,
					fontSize: 112,
					lineHeight: 1.1,
					letterSpacing: -2,
					padding: '16px 52px 24px',
					borderRadius: 40,
					whiteSpace: 'nowrap',
					boxShadow: `0 10px 0 ${C.hondo}, 0 34px 56px ${alfa(SOMBRA, 0.36)}`,
				}}
			>
				{nombre}
			</div>
		</div>
	);
};

const Encabezado: React.FC<{frame: number}> = ({frame}) => {
	const op = interpolate(frame, [CIERRE - 6, CIERRE + 4], [1, 0], fijo);
	if (op <= 0) return null;
	return (
		<div style={{position: 'absolute', top: 104, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: op}}>
			<div style={{background: C.blanco, borderRadius: 999, padding: '16px 36px', boxShadow: `0 14px 34px ${alfa(SOMBRA, 0.2)}`}}>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 66, display: 'block'}} />
			</div>
		</div>
	);
};

// Pregunta: una lupa recorre los rubros. Cierre: la misma tarjeta se queda con el logo.
export const ORDEN: Rubro[] = [0, 1, 2, 4, 5, 3];
const Final: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < PREGUNTA) return null;
	const pie = spring({frame: frame - PREGUNTA - 4, fps, config: {damping: 16, mass: 0.7}});
	const logo = interpolate(frame, [CIERRE - 2, CIERRE + 10], [0, 1], {...fijo, easing: suave});
	const texto = spring({frame: frame - CIERRE - 4, fps, config: {damping: 16, mass: 0.7}});
	const paso = 142;
	const k = interpolate(frame, [PREGUNTA + 12, PREGUNTA + 20, PREGUNTA + 24, PREGUNTA + 30, PREGUNTA + 34, PREGUNTA + 40, PREGUNTA + 44, PREGUNTA + 50, PREGUNTA + 54], [0, 1, 1, 2, 3, 3, 4, 5, 5], {...fijo, easing: Easing.inOut(Easing.quad)});
	return (
		<AbsoluteFill>
			{frame >= CIERRE + 3 ? (
				<div style={{...tituloGrande, fontSize: 92, top: 190, opacity: Math.min(1, texto), translate: `0px ${(1 - texto) * 70}px`}}>
					Chaco Al Toque.
					<br />
					<span style={{color: C.hondo}}>Lo encontrás al toque.</span>
				</div>
			) : null}
			<div
				style={{
					position: 'absolute',
					bottom: 276,
					left: 60,
					right: 60,
					height: mez(212, 292, logo),
					background: C.blanco,
					borderRadius: 40,
					opacity: Math.min(1, pie * 1.4),
					transform: `perspective(1500px) translateY(${(1 - pie) * 160}px) rotateX(${(1 - pie) * 28}deg)`,
					transformOrigin: '50% 100%',
					boxShadow: `0 10px 0 ${C.hondo}, 0 44px 70px ${alfa(SOMBRA, 0.42)}`,
				}}
			>
				<div style={{position: 'absolute', inset: 0, opacity: 1 - Math.min(1, logo * 2)}}>
					{ORDEN.map((cat, i) => {
						const cerca = Math.max(0, 1 - Math.abs(k - i));
						return (
							<div key={cat} style={{position: 'absolute', left: 480 + (i - 2.5) * paso - 56, top: 50, width: 112, height: 112, borderRadius: 32, background: mezcla(RUBROS[cat].tonos[1], C.blanco, 0.8), display: 'flex', alignItems: 'center', justifyContent: 'center', scale: String(1 + cerca * 0.16)}}>
								<Icono cat={cat} lado={86} />
							</div>
						);
					})}
					<svg width={230} height={230} viewBox="0 0 115 115" style={{position: 'absolute', left: 480 + (k - 2.5) * paso - 92, top: 106 - 92, overflow: 'visible', filter: `drop-shadow(0 12px 12px ${alfa(SOMBRA, 0.4)})`}}>
						<path d="M73 73 L98 98" stroke={C.hondo} strokeWidth="13" strokeLinecap="round" />
						<circle cx="46" cy="46" r="38" fill={alfa(C.solClaro, 0.22)} stroke={C.tinta} strokeWidth="7" />
					</svg>
				</div>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{position: 'absolute', left: 0, right: 0, top: '50%', marginTop: -92, height: 184, width: '100%', objectFit: 'contain', opacity: Math.max(0, logo * 2 - 1), scale: String(0.9 + logo * 0.1)}} />
			</div>
		</AbsoluteFill>
	);
};
