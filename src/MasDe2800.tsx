import {fuentesListas} from './fuentes';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, TEXTO, TITULO, alfa, mezcla, pesos} from './marca';
import {ANCHO, CH, Camara, DG, LngLat, SS, Toma, VA, Vuelo, alturaProvincia, crearRecorrido, proyectar} from './camara';
import {MESA, Pin, SOMBRA, fijo, tituloGrande} from './AlquileresMuestra';
import {Mapa, Titulo, sombraPin} from './PorQueNace';
import {AH, AW, Aviso, Foto, Icono, RUBROS, Rubro} from './avisos';
import {Escena3D, Estado, Pieza} from './Escena3D';
import {fichaRubro, lotes} from './piezasCampo';
import {MAQUETAS_AVISOS} from './piezasAvisos';
import {ALTURA_PIN, Entra, EstadoRedondo, Mensaje, Nombre, ORDEN, PRINCIPALES, Persona, REGIONALES, SITIOS, SUDOESTE, TARJETAS, mez, mover, rebote, suave} from './TodoEnUnLugar';
import datos from '../public/data/avisos.json';
import chaco from '../public/data/chaco-contorno.json';

void fuentesListas;

// Guion, en cuadros. Los textos son los de Ivan.
const LISTA = 112; // casas, autos, terrenos…
const PASO = 38;
const PROBLEMA = LISTA + PASO * 7 + 8; // 386
const DONDE = [PROBLEMA + 56, PROBLEMA + 94, PROBLEMA + 136]; // grupos, Marketplace, estados
const PIERDE = PROBLEMA + 182; // 568: a los dos días
const ORDENA = PIERDE + 76; // 644: por pueblo
const PRECIO = ORDENA + 78; // 722
const DATOS = PRECIO + 50; // 772
const BUSCA = DATOS + 64; // 836
const TARDE = BUSCA + 50; // 886
const ESO = TARDE + 72; // 958
const PUEBLO = ESO + 52; // 1010
const PASO_P = 46;
const ZONA = PUEBLO + PASO_P * 4; // 1194
const LUGAR = ZONA + 46; // 1240
const CIERRE = LUGAR + 50; // 1290
export const DURACION_2800 = CIERRE + 66; // 1356 = 45 s a 30 fps

const PROVINCIA: LngLat = [-60.78, -26.12];
// Las maquetas, en Du Graty; la última de la lista, en los lotes de al lado.
const SITIO = [mover(DG, -600, 700), mover(DG, -600, -250), mover(DG, 350, -250), mover(DG, 350, 700), mover(DG, 1250, 700), mover(DG, 1250, -250), mover(DG, 3150, -250), mover(DG, 350, -250)];
const GIROS = [-12, 8, -20, 10, -12, 10, -10, 8];

const TOMAS: Toma[] = [
	{f: 50, c: PROVINCIA, z: 7.12, p: 44, b: -4, gb: 0.1, gz: 0.0012, cy: 1250},
	...SITIO.slice(0, 7).map((c, i) => ({f: LISTA + 20 + i * PASO, c, z: 16.74, p: 57, b: GIROS[i], gb: i % 2 ? -0.24 : 0.24, gz: 0.002, cy: 1200})),
	{f: 640, c: DG, z: 15.0, p: 57, b: -14, gb: 0.1, gz: 0.0005, cy: 1130},
	{f: TARDE + 36, c: SITIO[7], z: 16.74, p: 57, b: 8, gb: -0.2, gz: 0.0016, cy: 1200},
	{f: ESO + 26, c: SUDOESTE, z: 9.02, p: 42, b: -3, gb: 0.1, gz: 0.001, cy: 980},
	...[DG, SS, CH, VA].map((c, i) => ({f: PUEBLO + 24 + i * PASO_P, c, z: i < 2 ? 15.0 : 14.95, p: 57, b: [-14, 18, -16, 16][i], gb: i % 2 ? -0.3 : 0.3, gz: 0.004, cy: 1130})),
	{f: 1290, c: SUDOESTE, z: 9.06, p: 42, b: 0, gb: 0.03, gz: 0.0005, cy: 980},
];
const VUELOS: Vuelo[] = [
	[LISTA - 14, LISTA + 7, 99],
	...[1, 2, 3, 4, 5].map((i): Vuelo => [LISTA + i * PASO - 8, LISTA + i * PASO + 8, 16.3]),
	[LISTA + 6 * PASO - 9, LISTA + 6 * PASO + 9, 16.0],
	[PROBLEMA + 16, PROBLEMA + 56, 99],
	[TARDE - 30, TARDE, 99],
	[ESO - 8, ESO + 16, 99],
	[PUEBLO - 10, PUEBLO + 13, 99],
	...[1, 2, 3].map((i): Vuelo => [PUEBLO + i * PASO_P - 12, PUEBLO + i * PASO_P + 11, [11, 10.4, 10.6][i - 1]]),
	[ZONA - 8, ZONA + 18, 99],
];
const {camara} = crearRecorrido(TOMAS, VUELOS);

const PUEBLOS = (['Du Graty', 'Santa Sylvina', 'Charata', 'Villa Ángela'] as const).map((nombre, i) => ({
	nombre,
	c: [DG, SS, CH, VA][i],
	b: [-14, 18, -16, 16][i],
	desde: PUEBLO + i * PASO_P + (i ? 1 : 0),
	hasta: PUEBLO + (i + 1) * PASO_P,
	llega: PUEBLO + i * PASO_P + 2,
}));

const azar = (n: number) => Math.abs(Math.sin(n * 91.7 + 13.3) * 43758.5453) % 1;

// ---- Fichas y pines de cada pueblo: orden ilustrativo, no marcan avisos reales ----
const FICHAS = PUEBLOS.flatMap((p, n) =>
	SITIOS.map((s, i) => {
		const g = (p.b * Math.PI) / 180;
		return {
			id: `${n}-${i}`,
			n,
			i,
			cat: TARJETAS[(i + n * 3) % 8].cat,
			nace: p.llega + i * 1.4,
			c: mover(p.c, s.x * Math.cos(g) + s.y * Math.sin(g), -s.x * Math.sin(g) + s.y * Math.cos(g)),
		};
	}),
);

const PIEZAS: Pieza[] = [
	{id: 'lotes', crear: () => lotes(5600, 4800, [[3150 - 4450, -250 - 1250]]), c: mover(DG, 4450, 1250), escala: 1, giro: 0},
	...MAQUETAS_AVISOS.map((crear, i) => ({id: `maqueta${i}`, crear, c: SITIO[i], escala: 5.5, giro: 0})),
	...FICHAS.map((f) => ({id: f.id, crear: () => fichaRubro(f.cat, f.i + f.n), c: f.c, escala: 7.4, giro: -PUEBLOS[f.n].b})),
];
const MOMENTOS: [number, number][] = [
	...[0, 1, 2, 3, 4, 5].map((i): [number, number] => [LISTA + i * PASO - 7, LISTA + (i + 1) * PASO + 6]),
	[LISTA + 6 * PASO - 7, PROBLEMA + 26],
	[TARDE - 12, ESO + 6],
];

export const MasDe2800: React.FC = () => {
	const frame = useCurrentFrame();
	const cam = camara(frame);
	const estado = (p: Pieza): Estado => {
		if (p.id === 'lotes') return frame > LISTA + 5 * PASO && frame < PROBLEMA + 24 ? {crece: 1, sube: 0} : null;
		if (p.id.startsWith('maqueta')) {
			const i = Number(p.id.slice(7));
			const [a, b] = MOMENTOS[i];
			if (frame < a || frame > b) return null;
			// El frente siempre mira a cámara, con un giro lento.
			// Cuando la cámara baja, la maqueta que queda atrás se achica para no cruzarse con el título.
			const chau = i === 0 || i === 4 ? interpolate(frame, [b - 13, b - 6], [1, 0], fijo) : 1;
			return {crece: rebote(frame - a - 1) * chau, sube: 0, giro: -cam.bearing + interpolate(frame, [a, b], i % 2 ? [13, -11] : [-13, 11]), t: frame - a};
		}
		const f = FICHAS.find((x) => x.id === p.id)!;
		if (frame < f.nace || cam.zoom < 12.4 || Math.hypot(f.c[0] - cam.center[0], f.c[1] - cam.center[1]) > 0.06) return null;
		return {crece: rebote(frame - f.nace), sube: 0};
	};
	const lista = (i: number) => ({frame, desde: LISTA + i * PASO + 1, hasta: LISTA + (i + 1) * PASO + 2});
	const naranja = (t: React.ReactNode, letra?: number) => <span style={{color: C.hondo, whiteSpace: 'nowrap', fontSize: letra}}>{t}</span>;
	return (
		<AbsoluteFill style={{backgroundColor: MESA, fontFamily: TEXTO}}>
			<Mapa frame={frame} cam={cam} mover={camara} />
			<Escena3D cam={cam} piezas={PIEZAS} estado={estado} />
			{/* Los lotes van por encima del mapa: llevan su propia neblina hacia el horizonte. */}
			<AbsoluteFill
				style={{
					background: alfa(C.arena, 0.94),
					maskImage: 'linear-gradient(180deg, #000 0%, #000 22%, transparent 36%)',
					opacity: interpolate(frame, [LISTA + 5 * PASO, LISTA + 6 * PASO, PROBLEMA + 18, PROBLEMA + 26], [0, 1, 1, 0], fijo),
				}}
			/>
			{/* Se hace la tarde */}
			<AbsoluteFill style={{background: `linear-gradient(180deg, ${alfa(C.naranja, 0.5)}, ${alfa(C.ladrillo, 0.5)})`, mixBlendMode: 'multiply', opacity: interpolate(frame, [TARDE + 4, ESO - 14, ESO - 4, ESO + 6], [0, 0.85, 0.85, 0], fijo)}} />
			<PinesProvincia frame={frame} cam={cam} />
			<PinesFichas frame={frame} cam={cam} />
			<PinesPueblos frame={frame} cam={cam} />
			<Velo frame={frame} />
			<Desparramo frame={frame} />
			<Lugares frame={frame} />
			<DosDias frame={frame} />
			<PorPueblo frame={frame} />
			<FichaGrande frame={frame} />
			<EsoEs frame={frame} />
			<Encabezado frame={frame} />

			<Portada frame={frame} />
			<Titulo {...lista(0)} letra={150}>{naranja('Casas,')}</Titulo>
			<Titulo {...lista(1)} letra={150}>{naranja('autos,')}</Titulo>
			<Titulo {...lista(2)} letra={150}>{naranja('terrenos,')}</Titulo>
			<Titulo {...lista(3)} letra={150}>{naranja('motos,')}</Titulo>
			<Titulo {...lista(4)} letra={150}>{naranja('alquileres,')}</Titulo>
			<Titulo {...lista(5)} letra={134}>{naranja('herramientas,')}</Titulo>
			<Titulo frame={frame} desde={LISTA + 6 * PASO + 1} hasta={PROBLEMA + 2} letra={118}>
				cosas
				<br />
				{naranja('del campo.')}
			</Titulo>
			<Titulo frame={frame} desde={PROBLEMA + 3} hasta={PIERDE + 1} letra={88}>
				El problema es que
				<br />
				están {naranja('desparramados:')}
			</Titulo>
			{['en grupos,', 'en Marketplace,', 'en estados de WhatsApp,'].map((x, i) => (
				<Donde key={x} frame={frame} desde={DONDE[i]} hasta={i < 2 ? DONDE[i + 1] - 1 : PIERDE - 1} letra={i === 2 ? 76 : 88}>
					{x}
				</Donde>
			))}
			<Titulo frame={frame} desde={PIERDE + 1} hasta={ORDENA + 1} letra={96}>
				y muchos {naranja('se pierden')}
				<br />
				a los dos días.
			</Titulo>
			<Titulo frame={frame} desde={ORDENA + 2} hasta={PRECIO + 1} letra={88}>
				Imaginate tenerlos
				<br />
				{naranja('ordenados por pueblo,')}
			</Titulo>
			<Titulo frame={frame} desde={PRECIO + 2} hasta={BUSCA + 1} letra={86}>
				con {naranja('el precio a la vista')}
				<br />
				<Entra frame={frame} desde={DATOS}>
					y {naranja('los datos escritos,')}
				</Entra>
			</Titulo>
			<Titulo frame={frame} desde={BUSCA + 2} hasta={TARDE + 1} letra={112}>
				para encontrar
				<br />
				{naranja('lo que buscás')}
			</Titulo>
			<Titulo frame={frame} desde={TARDE + 2} hasta={ESO + 1} letra={96}>
				sin {naranja('pasarte la tarde')}
				<br />
				mirando el celu.
			</Titulo>
			{PUEBLOS.map((p) => (
				<Nombre key={p.nombre} frame={frame} nombre={p.nombre} desde={p.desde} hasta={p.hasta} />
			))}
			<Titulo frame={frame} desde={ZONA + 2} hasta={LUGAR + 1} letra={118}>
				y {naranja('toda la zona,')}
			</Titulo>
			<Titulo frame={frame} desde={LUGAR + 2} hasta={CIERRE + 2} letra={118}>
				en {naranja('un solo lugar.')}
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

// ---- Portada: el número gira como un contador y vuelve a caer en 2.800 ----
const Rueda: React.FC<{frame: number; digito: number; i: number; letra: number}> = ({frame, digito, i, letra}) => {
	const vueltas = [1, 2, 3, 4][i];
	const t = interpolate(frame, [3, 34 + i * 6], [0, 1], {...fijo, easing: Easing.bezier(0.3, 0, 0.15, 1)});
	const pos = digito + vueltas * 10 * t;
	const vel = t > 0 && t < 1 ? Math.min(1, (1 - t) * 2.2) * Math.min(1, t * 8) : 0;
	const n = Math.floor(pos + 1e-6);
	const resto = pos - n;
	const alto = letra * 1.02;
	return (
		<span style={{display: 'inline-block', position: 'relative', width: letra * 0.625, height: alto, overflow: 'hidden', maskImage: t > 0 && t < 1 ? 'linear-gradient(180deg, transparent 2%, #000 24%, #000 78%, transparent 98%)' : undefined, filter: vel > 0.05 ? `blur(${vel * 3}px)` : undefined}}>
			{[0, 1].map((k) => (
				<span key={k} style={{position: 'absolute', left: 0, right: 0, top: (k - resto) * alto, height: alto, lineHeight: `${alto}px`, textAlign: 'center'}}>
					{(n + k) % 10}
				</span>
			))}
		</span>
	);
};
const Portada: React.FC<{frame: number}> = ({frame}) => {
	const s = interpolate(frame, [LISTA - 10, LISTA], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	if (s >= 1) return null;
	const letra = 236;
	const golpe = frame > 52 ? Math.exp(-(frame - 52) * 0.16) * Math.sin((frame - 52) * 0.55) * 0.07 : 0;
	return (
		<div style={{...tituloGrande, top: 254, left: 30, right: 30, fontSize: 68, opacity: 1 - s, translate: `0px ${-s * 60}px`}}>
			¿Sabías que en el Chaco hay
			<div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26, marginTop: 4}}>
				<span style={{fontSize: 84, lineHeight: 0.98, textAlign: 'right'}}>
					más
					<br />
					de
				</span>
				<span style={{fontSize: letra, lineHeight: 1, letterSpacing: 0, textShadow: 'none', color: C.hondo, display: 'flex', scale: String(1 + golpe)}}>
					<Rueda frame={frame} digito={2} i={0} letra={letra} />
					<span style={{width: letra * 0.27, textAlign: 'center'}}>.</span>
					<Rueda frame={frame} digito={8} i={1} letra={letra} />
					<Rueda frame={frame} digito={0} i={2} letra={letra} />
					<Rueda frame={frame} digito={0} i={3} letra={letra} />
				</span>
			</div>
			<span style={{fontSize: 92}}>avisos publicados</span>
			<br />
			ahora mismo?
		</div>
	);
};

// Pines repartidos por toda la provincia: ilustrativos, no marcan avisos reales.
const adentro = ([x, y]: LngLat) => {
	let d = false;
	for (let i = 0, j = chaco.length - 1; i < chaco.length; j = i++) {
		const [xi, yi] = chaco[i];
		const [xj, yj] = chaco[j];
		if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
	}
	return d;
};
const REPARTO: {c: LngLat; cat: Rubro; cae: number}[] = [];
for (let k = 0; k < 4000 && REPARTO.length < 58; k++) {
	const c: LngLat = [-63.4 + azar(k) * 5.1, -28 + azar(k + 5000) * 4];
	const borde = [[0.13, 0], [-0.13, 0], [0, 0.13], [0, -0.13]].every(([a, b]) => adentro([c[0] + a, c[1] + b]));
	if (borde && REPARTO.every((o) => Math.hypot(o.c[0] - c[0], o.c[1] - c[1]) > 0.27)) REPARTO.push({c, cat: (REPARTO.length % 6) as Rubro, cae: REPARTO.length < 22 ? -40 : (REPARTO.length - 22) * 1.35});
}
const PinesProvincia: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	const op = interpolate(cam.zoom, [7.6, 9], [1, 0], fijo);
	if (frame > LISTA + 10 || op <= 0) return null;
	const piso = alturaProvincia(cam.zoom);
	const escala = 0.74;
	return (
		<div style={{opacity: op}}>
			{REPARTO.map((q, i) => {
				const t = frame - q.cae;
				const cae = interpolate(t, [0, 9], [1, 0], {...fijo, easing: Easing.in(Easing.quad)});
				const u = q.cae < 0 ? frame - i * 1.4 : t - 9;
				// Al terminar el contador, todos saltan en ola.
				const ola = frame - 56 - (q.c[0] + 63.4) * 4;
				const salto = (x: number) => (x > 0 ? Math.abs(Math.sin(x * 0.3)) * Math.exp(-x * 0.11) * 46 : 0);
				return {q, i, t, base: proyectar(cam, q.c, piso), sombra: sombraPin(cam, q.c, escala, piso), pique: cae * 260 + salto(ola > 0 ? ola : u)};
			})
				.filter((p) => p.t > 0)
				.sort((a, b) => a.base.y - b.base.y)
				.map((p) => (
					<div key={p.i} style={{opacity: Math.min(1, p.t / 4)}}>
						<Pin i={400 + p.i} base={p.base} sombra={p.sombra} pique={p.pique} escala={escala} destacado tonos={RUBROS[p.q.cat].tonos} icono={RUBROS[p.q.cat].icono} />
					</div>
				))}
		</div>
	);
};

const PinesFichas: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	const cerca = interpolate(cam.zoom, [12.6, 13.8], [0, 1], fijo);
	if (cerca <= 0 || frame < PUEBLO) return null;
	const escala = interpolate(cam.zoom, [12.6, 15], [0.3, 0.92], fijo);
	const lista = FICHAS.filter((f) => Math.hypot(f.c[0] - cam.center[0], f.c[1] - cam.center[1]) < 0.06)
		.map((f) => {
			const t = frame - f.nace - 7;
			const cae = interpolate(t, [0, 8], [1, 0], {...fijo, easing: Easing.in(Easing.quad)});
			const u = t - 8;
			return {...f, t, base: proyectar(cam, f.c, ALTURA_PIN[f.cat]), pique: cae * 200 + (u > 0 ? Math.abs(Math.sin(u * 0.3)) * Math.exp(-u * 0.16) * 38 : 0)};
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

const PinesPueblos: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	const lejos = interpolate(cam.zoom, [10.4, 11.4], [1, 0], fijo);
	if (lejos <= 0 || frame < ZONA) return null;
	const escala = interpolate(cam.zoom, [9, 14], [0.8, 1.45], fijo);
	const piso = alturaProvincia(cam.zoom);
	const lista = REGIONALES.map((p, i) => {
		const c: LngLat = [p.lng, p.lat];
		const destacado = PRINCIPALES.includes(p.nombre);
		const t = frame - ZONA - 6 - i * 2;
		const u = frame - LUGAR - 4 - i * 3;
		const salto = (x: number) => (x > 0 ? Math.abs(Math.sin(x * 0.24)) * Math.exp(-x * 0.1) * 40 : 0);
		return {...p, i, destacado, e: escala * (destacado ? 1 : 0.8), crece: rebote(t), base: proyectar(cam, c, piso), sombra: sombraPin(cam, c, escala, piso), pique: u > 0 ? salto(u) : salto(t)};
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
					<div key={p.nombre} style={{position: 'absolute', left: x, top: y, width: largo, height: alto, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, p.crece), whiteSpace: 'nowrap', background: C.blanco, borderRadius: 14, fontFamily: TITULO, fontWeight: 800, fontSize: letra, color: C.tinta, boxShadow: `0 3px 0 ${mezcla(C.arena, C.ladrillo, 0.25)}, 0 12px 22px ${alfa(SOMBRA, 0.28)}`}}>
						{p.nombre}
					</div>
				);
			})}
		</div>
	);
};

// Fondo de las tomas con tarjetas: el mapa queda desenfocado atrás.
const Velo: React.FC<{frame: number}> = ({frame}) => {
	const v = interpolate(frame, [PROBLEMA - 2, PROBLEMA + 12, TARDE - 6, TARDE + 6], [0, 1, 1, 0], fijo);
	if (v <= 0) return null;
	return <AbsoluteFill style={{backdropFilter: `blur(${v * 10}px)`, background: `radial-gradient(1200px 1500px at 30% 20%, ${alfa(C.arena, 0.8)}, ${alfa(mezcla(C.arena, C.naranja, 0.42), 0.72)})`, opacity: v}} />;
};

const sombraTarjeta = (alto = 0) => `0 5px 0 ${mezcla(C.arena, C.ladrillo, 0.3)}, 10px ${20 + alto * 60}px ${30 + alto * 50}px ${alfa(SOMBRA, 0.32)}`;

// ---- Desparramados: salen del medio para todos lados ----
const Desparramo: React.FC<{frame: number}> = ({frame}) => {
	if (frame < PROBLEMA - 2 || frame > DONDE[0] + 12) return null;
	const chau = interpolate(frame, [DONDE[0] - 8, DONDE[0] + 8], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	return (
		<AbsoluteFill style={{maskImage: 'linear-gradient(180deg, transparent 450px, #000 540px)'}}>
			{Array.from({length: 13}, (_, i) => {
				const t = TARJETAS[i % 9];
				const e = interpolate(frame, [PROBLEMA + i * 0.7, PROBLEMA + 24 + i * 0.7], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
				const ang = i * 2.4 + 0.5;
				const r = 130 + 500 * Math.sqrt((i + 0.5) / 13);
				const d = e * r + chau * 700 + (frame - PROBLEMA) * 0.8;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: 540 + Math.cos(ang) * d * 0.82 - AW / 2,
							top: 1130 + Math.sin(ang) * d * 1.05 - AH / 2,
							opacity: Math.min(1, e * 2) * (1 - chau),
							transform: `perspective(1400px) scale(${0.3 + 0.36 * e}) rotateX(${(1 - e) * 60}deg) rotate(${(azar(i) - 0.5) * 60 * e + (frame - PROBLEMA) * (i % 2 ? 0.15 : -0.15)}deg)`,
						}}
					>
						<Aviso cat={t.cat} v={t.v + (i > 8 ? 1 : 0)} sombra={sombraTarjeta(0.6)} />
					</div>
				);
			})}
		</AbsoluteFill>
	);
};

const Donde: React.FC<{frame: number; desde: number; hasta: number; letra: number; children: React.ReactNode}> = ({frame, desde, hasta, letra, children}) => {
	if (frame < desde || frame > hasta) return null;
	const e = interpolate(frame, [desde, desde + 9], [0, 1], {...fijo, easing: Easing.out(Easing.back(1.4))});
	const s = interpolate(frame, [hasta - 4, hasta], [0, 1], fijo);
	return <div style={{...tituloGrande, left: 30, right: 30, fontSize: letra, top: 462, whiteSpace: 'nowrap', opacity: Math.min(1, e * 1.4) * (1 - s), translate: `${(1 - e) * 120 - s * 90}px 0px`}}>{children}</div>;
};

// ---- Tres pantallas en ronda: la que se nombra pasa al frente ----
const marco: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: 740, height: 980, borderRadius: 56, overflow: 'hidden', boxShadow: `0 10px 0 ${C.hondo}, 0 44px 80px ${alfa(SOMBRA, 0.36)}`};
const Lugares: React.FC<{frame: number}> = ({frame}) => {
	if (frame < DONDE[0] - 8 || frame > PIERDE + 10) return null;
	const pos = [1, 2].reduce((a, i) => a + interpolate(frame, [DONDE[i] - 6, DONDE[i] + 9], [0, 1], {...fijo, easing: suave}), 0);
	const entra = interpolate(frame, [DONDE[0] - 8, DONDE[0] + 8], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
	const chau = interpolate(frame, [PIERDE - 5, PIERDE + 7], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	const t = (i: number) => frame - DONDE[i];
	const chico = (cat: Rubro, v: number, e: number, est: React.CSSProperties) => (
		<div style={{position: 'absolute', width: AW, height: AH, transformOrigin: '0 0', scale: String(e), ...est}}>
			<Aviso cat={cat} v={v} sombra={`0 10px 26px ${alfa(SOMBRA, 0.22)}`} />
		</div>
	);
	const paneles = [
		<div key="g" style={{...marco, background: mezcla(C.arena, C.solClaro, 0.35)}}>
			<div style={{position: 'absolute', inset: 0, translate: `0px ${-(t(0) + 10) * 6}px`}}>
				{[0, 1, 2, 3].map((i) => (
					<div key={i} style={{position: 'absolute', left: i % 3 === 1 ? 200 : 30, top: [210, 760, 880, 1300][i]}}>
						<Mensaje i={i} />
					</div>
				))}
				{chico(1, 0, 1, {left: 120, top: 370})}
				{chico(3, 2, 0.92, {left: 446, top: 400})}
				{chico(0, 1, 1, {left: 120, top: 1040})}
			</div>
			<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 150, background: C.monte, display: 'flex', alignItems: 'center', padding: '0 36px', gap: 26}}>
				<div style={{display: 'flex'}}>
					{[C.hondo, C.ladrillo, C.monte].map((c, i) => (
						<div key={c} style={{marginLeft: i ? -34 : 0, borderRadius: 60, border: `5px solid ${C.monte}`}}>
							<Persona lado={92} tono={c} />
						</div>
					))}
				</div>
				<div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
					<div style={{width: 300, height: 24, borderRadius: 12, background: alfa(C.blanco, 0.9)}} />
					<div style={{width: 200, height: 16, borderRadius: 8, background: alfa(C.blanco, 0.5)}} />
				</div>
			</div>
		</div>,
		<div key="m" style={{...marco, background: C.blanco}}>
			<div style={{position: 'absolute', inset: 0, translate: `0px ${-Math.max(0, t(1) + 6) * 10}px`}}>
				{([[0, 0], [1, 1], [4, 0], [2, 1], [1, 2], [3, 1], [5, 0], [0, 2]] as [Rubro, number][]).map(([c, v], i) => (
					<div key={i}>{chico(c, v, 1.1, {left: 28 + (i % 2) * 354, top: 160 + Math.floor(i / 2) * 410})}</div>
				))}
			</div>
			<div style={{position: 'absolute', left: 0, right: 0, top: 0, padding: '30px 32px 24px', background: C.blanco, boxShadow: `0 8px 20px ${alfa(SOMBRA, 0.14)}`}}>
				<div style={{height: 84, borderRadius: 42, background: C.arena, display: 'flex', alignItems: 'center', gap: 22, paddingLeft: 32}}>
					<svg width={44} height={44} viewBox="0 0 44 44">
						<circle cx="18" cy="18" r="13" fill="none" stroke={C.gris} strokeWidth="6" />
						<path d="M28 28 L40 40" stroke={C.gris} strokeWidth="6" strokeLinecap="round" />
					</svg>
					<div style={{width: 300, height: 20, borderRadius: 10, background: mezcla(C.arena, C.gris, 0.3)}} />
				</div>
			</div>
		</div>,
		<div key="e" style={{...marco, background: `linear-gradient(160deg, ${mezcla(C.monte, C.tinta, 0.25)}, ${mezcla(C.monte, C.sol, 0.3)})`}}>
			<div style={{position: 'absolute', left: 30, right: 30, top: 32, display: 'flex', gap: 12}}>
				{[0, 1, 2, 3].map((i) => (
					<div key={i} style={{flex: 1, height: 10, borderRadius: 5, background: alfa(C.blanco, 0.35), overflow: 'hidden'}}>
						<div style={{height: '100%', borderRadius: 5, background: C.blanco, width: `${i === 0 ? 100 : i === 1 ? interpolate(t(2), [0, 40], [0, 100], fijo) : 0}%`}} />
					</div>
				))}
			</div>
			<div style={{position: 'absolute', left: 34, top: 72, scale: '0.62', transformOrigin: '0 0'}}>
				<EstadoRedondo i={1} />
			</div>
			<div style={{position: 'absolute', left: 176, top: 112, width: 270, height: 24, borderRadius: 12, background: alfa(C.blanco, 0.85)}} />
			{chico(4, 1, 1.75, {left: 107, top: 258, rotate: `${interpolate(t(2), [0, 44], [-5, 0])}deg`})}
		</div>,
	];
	return (
		<>
			{[0, 1, 2]
				.sort((a, b) => Math.abs(b - pos) - Math.abs(a - pos))
				.map((i) => {
					const d = i - pos;
					const a = Math.abs(d);
					return (
						<div key={i} style={{position: 'absolute', left: 170, top: 620, width: 740, height: 980, opacity: entra * (1 - chau) * interpolate(a, [1.1, 2], [1, 0], fijo), transform: `perspective(2200px) translateX(${d * 560}px) translateY(${(1 - entra) * 200 - chau * 200}px) scale(${1 - Math.min(a, 1.5) * 0.24}) rotateY(${d * -34}deg)`}}>
							{paneles[i]}
							<div style={{position: 'absolute', inset: 0, borderRadius: 56, background: SOMBRA, opacity: Math.min(1, a) * 0.32}} />
						</div>
					);
				})}
		</>
	);
};

// ---- Dos días: el almanaque pasa de hoja y los avisos se van cayendo ----
const celda = (g: number) => ({x: ANCHO / 2 + ((g % 3) - 1) * 318, y: 770 + Math.floor(g / 3) * 372});
const SE_CAE = [0, 26, 34, 24, 99, 38, 29, 99, 42]; // 99 = queda
const DosDias: React.FC<{frame: number}> = ({frame}) => {
	if (frame < PIERDE - 2 || frame > ORDENA + 12) return null;
	const f = frame - PIERDE;
	const chau = interpolate(frame, [ORDENA - 4, ORDENA + 10], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	const entra = rebote(f - 2);
	const HOJAS = ['', '1', '2'];
	const pasa = [interpolate(f, [12, 24], [0, 1], fijo), interpolate(f, [32, 44], [0, 1], fijo)];
	const centro = celda(4);
	const hoja = (k: number) => (
		<div style={{position: 'absolute', inset: '74px 0 0 0', background: C.blanco, borderRadius: '0 0 30px 30px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: TITULO, fontWeight: 800, color: C.tinta, boxShadow: `0 6px 0 ${mezcla(C.arena, C.ladrillo, 0.3)}`}}>
			{k ? (
				<>
					<div style={{fontSize: 190, lineHeight: 0.9, color: C.hondo}}>{HOJAS[k]}</div>
					<div style={{fontSize: 50, lineHeight: 1.2}}>{k === 1 ? 'día' : 'días'}</div>
				</>
			) : (
				<div style={{fontSize: 104, color: C.hondo, letterSpacing: -2}}>Hoy</div>
			)}
		</div>
	);
	return (
		<AbsoluteFill style={{opacity: 1 - chau}}>
			{Array.from({length: 9}, (_, g) => {
				if (g === 4) return null;
				const p = celda(g);
				const t = TARJETAS[(g * 4 + 1) % 9];
				const e = interpolate(f, [g * 0.8, 13 + g * 0.8], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
				const c = f - SE_CAE[g] - 2;
				const gris = interpolate(c, [-12, 0], [0, 1], fijo);
				const lado = g % 3 === 0 ? -1 : g % 3 === 2 ? 1 : g < 4 ? -1 : 1;
				const baja = c > 0 ? c * c * 2.3 : 0;
				return (
					<div key={g}>
						<div style={{position: 'absolute', left: p.x - 137, top: p.y - 160, width: 274, height: 320, boxSizing: 'border-box', borderRadius: 24, border: `5px dashed ${alfa(C.ladrillo, 0.45)}`, opacity: c > 2 ? 1 : 0}} />
						<div style={{position: 'absolute', left: p.x - AW / 2 + (1 - e) * lado * 500, top: p.y - AH / 2 + baja, opacity: Math.min(1, e * 1.5) * interpolate(c, [14, 24], [1, 0], fijo), filter: gris > 0 ? `grayscale(${gris}) opacity(${1 - gris * 0.25})` : undefined, transform: `perspective(1400px) scale(0.94) rotate(${Math.max(0, c) * lado * 1.7}deg) rotateX(${Math.max(0, c) * 2}deg)`, zIndex: c > 0 ? 3 : 1}}>
							<Aviso cat={t.cat} v={t.v} sombra={sombraTarjeta()} />
						</div>
					</div>
				);
			})}
			<div style={{position: 'absolute', zIndex: 5, left: centro.x - 160, top: centro.y - 190, width: 320, height: 380, scale: String(entra), filter: `drop-shadow(0 34px 34px ${alfa(SOMBRA, 0.42)})`, transform: 'perspective(1400px) rotateX(6deg)'}}>
				{hoja(2)}
				{[1, 0].map((k) =>
					pasa[k] < 1 ? (
						<div key={k} style={{position: 'absolute', inset: 0, transformOrigin: '50% 74px', transform: `perspective(1200px) rotateX(${pasa[k] * 150}deg)`, opacity: interpolate(pasa[k], [0.6, 1], [1, 0], fijo)}}>
							{hoja(k)}
						</div>
					) : null,
				)}
				<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 84, background: C.hondo, borderRadius: '30px 30px 0 0'}} />
				{[70, 236].map((x) => (
					<div key={x} style={{position: 'absolute', left: x, top: -22, width: 16, height: 60, borderRadius: 8, background: C.tinta}} />
				))}
			</div>
		</AbsoluteFill>
	);
};

// ---- Ordenados por pueblo: una fila para cada uno ----
const F0 = 520;
const PASO_F = 286;
const E_F = 0.6;
const lugarEn = (l: number) => ({x: 162 + (l % 5) * 189, y: F0 + Math.floor(l / 5) * PASO_F + 58 + (AH * E_F) / 2});
// Un tipo de aviso para cada lugar; el primero es el alquiler de Du Graty que después se agranda.
const EN_FILA: [Rubro, number][] = [[0, 0], [1, 1], [2, 1], [4, 0], [3, 2], [4, 1], [0, 1], [1, 0], [5, 0], [2, 0], [1, 4], [5, 1], [3, 0], [0, 2], [4, 3], [2, 3], [3, 1], [0, 4], [1, 3], [5, 2]];
const PorPueblo: React.FC<{frame: number}> = ({frame}) => {
	if (frame < ORDENA - 2 || frame > PRECIO + 18) return null;
	const chau = interpolate(frame, [PRECIO - 2, PRECIO + 14], [0, 1], {...fijo, easing: suave});
	return (
		<AbsoluteFill style={{opacity: 1 - chau, filter: chau > 0 ? `blur(${chau * 12}px)` : undefined}}>
			{PUEBLOS.map((p, i) => {
				const e = interpolate(frame, [ORDENA + 1 + i * 3, ORDENA + 15 + i * 3], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
				return (
					<div key={p.nombre} style={{position: 'absolute', left: 48, right: 48, top: F0 + i * PASO_F, height: PASO_F - 14, opacity: e, translate: `${(1 - e) * (i % 2 ? 160 : -160)}px 0px`}}>
						<div style={{position: 'absolute', inset: '26px 0 0 0', borderRadius: 30, background: alfa(C.blanco, 0.66), boxShadow: `inset 0 3px 10px ${alfa(SOMBRA, 0.16)}, 0 6px 0 ${C.hondo}, 0 20px 34px ${alfa(SOMBRA, 0.2)}`}} />
					</div>
				);
			})}
			<AbsoluteFill style={{maskImage: 'linear-gradient(180deg, transparent 470px, #000 520px)'}}>
			{EN_FILA.map(([cat, v], l) => {
				const a = ORDENA + 5 + Math.floor(l / 5) * 3 + (l % 5) * 2.6;
				const e = interpolate(frame, [a, a + 20], [0, 1], {...fijo, easing: Easing.bezier(0.2, 0.8, 0.25, 1)});
				if (e <= 0) return null;
				const L = lugarEn(l);
				const ang = azar(l + 40) * Math.PI * 2;
				const arco = Math.sin(Math.PI * e);
				return (
					<div key={l} style={{position: 'absolute', left: mez(540 + Math.cos(ang) * 900, L.x, e) - AW / 2, top: mez(1100 + Math.sin(ang) * 1250, L.y, e) - AH / 2, opacity: Math.min(1, e * 3), transform: `perspective(1400px) scale(${mez(1.1, E_F, e) + arco * 0.05}) rotateY(${(1 - e) * 60}deg) rotate(${(1 - e) * (azar(l) - 0.5) * 160}deg)`}}>
						<Aviso cat={cat} v={v} sombra={sombraTarjeta(1 - e)} />
					</div>
				);
			})}
			</AbsoluteFill>
			{PUEBLOS.map((p, i) => {
				const e = rebote(frame - ORDENA - 5 - i * 3);
				return (
					<div key={p.nombre} style={{position: 'absolute', left: 70, top: F0 + i * PASO_F - 8, scale: String(e), transformOrigin: '0 50%', display: 'flex', alignItems: 'center', gap: 12, background: `linear-gradient(180deg, ${mezcla(C.naranja, C.sol, 0.45)}, ${C.naranja})`, borderRadius: 18, padding: '5px 24px 7px 16px', fontFamily: TITULO, fontWeight: 800, fontSize: 42, lineHeight: 1.2, color: C.tinta, boxShadow: `0 5px 0 ${C.hondo}, 0 12px 20px ${alfa(SOMBRA, 0.28)}`}}>
						<Chinche lado={28} />
						{p.nombre}
					</div>
				);
			})}
		</AbsoluteFill>
	);
};
const Chinche: React.FC<{lado: number; color?: string}> = ({lado, color = C.tinta}) => (
	<svg width={lado} height={lado * 1.4} viewBox="0 0 100 140" style={{flexShrink: 0}}>
		<path d="M50 138 C46 118 6 88 6 48 A44 44 0 0 1 94 48 C94 88 54 118 50 138 Z" fill={color} />
		<circle cx="50" cy="48" r="20" fill={C.blanco} />
	</svg>
);

// ---- El precio a la vista y los datos escritos: aviso real de Du Graty (avisos.json) ----
const REAL = datos.escenas[0].avisos[0];
const RENGLONES = ['Cocina-comedor, dormitorio y baño', 'A 2 cuadras de la municipalidad', 'Coronel Du Graty'];
const GW = 860;
const GH = 1040;
const FichaGrande: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < PRECIO - 2 || frame > TARDE + 6) return null;
	const e = interpolate(frame, [PRECIO - 2, PRECIO + 16], [0, 1], {...fijo, easing: suave});
	const chau = interpolate(frame, [TARDE - 8, TARDE + 4], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	const L = lugarEn(0);
	const precio = spring({frame: frame - PRECIO - 12, fps, config: {damping: 11, mass: 0.6}});
	const lupa = interpolate(frame, [BUSCA, BUSCA + 20], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
	const visto = spring({frame: frame - BUSCA - 18, fps, config: {damping: 11, mass: 0.6}});
	const lx = mez(1300, 610, lupa);
	const ly = mez(1500, 760, lupa) + Math.sin(frame * 0.14) * 8;
	return (
		<>
			<div
				style={{
					position: 'absolute',
					left: mez(L.x, 540, e) - GW / 2,
					top: mez(L.y, 1085, e) - GH / 2 - chau * 160,
					width: GW,
					height: GH,
					opacity: Math.min(1, e * 6) * (1 - chau),
					transform: `perspective(2000px) scale(${mez(0.21, 1, e)}) rotateY(${interpolate(frame, [PRECIO, TARDE], [-7, 6]) * e}deg) rotateX(${Math.sin(Math.PI * e) * 16}deg)`,
				}}
			>
				<div style={{position: 'absolute', inset: 0, background: C.blanco, borderRadius: 52, boxShadow: `0 10px 0 ${C.hondo}, 0 54px 90px ${alfa(SOMBRA, 0.42)}`}} />
				<div style={{position: 'absolute', left: 26, right: 26, top: 26, height: 530, borderRadius: 34, overflow: 'hidden'}}>
					<Foto cat={0} v={0} />
				</div>
				<div style={{position: 'absolute', left: 46, top: 486, scale: String(precio), transformOrigin: '20% 60%', rotate: `${-3 * precio}deg`, background: `linear-gradient(180deg, ${mezcla(C.naranja, C.sol, 0.6)}, ${C.naranja})`, borderRadius: 30, padding: '10px 36px 18px', fontFamily: TITULO, fontWeight: 800, fontSize: 116, lineHeight: 1.05, letterSpacing: -3, color: C.tinta, boxShadow: `0 9px 0 ${C.hondo}, 0 28px 40px ${alfa(SOMBRA, 0.36)}`}}>
					{pesos(REAL.precio)}
					<span style={{fontSize: 42, letterSpacing: -0.5}}> por mes</span>
				</div>
				<div style={{position: 'absolute', left: 54, top: 672, fontFamily: TITULO, fontWeight: 800, fontSize: 60, lineHeight: 1.1, whiteSpace: 'nowrap', color: C.tinta, letterSpacing: -1.5}}>{REAL.tipo} en alquiler</div>
				{RENGLONES.map((r, i) => {
					const a = DATOS + 2 + i * 12;
					const n = Math.round(interpolate(frame, [a, a + 15], [0, r.length], fijo));
					const y = 776 + i * 78;
					return (
						<div key={r} style={{position: 'absolute', left: 54, right: 40, top: y, height: 62, display: 'flex', alignItems: 'center', gap: 22}}>
							<div style={{width: 58, height: 58, borderRadius: 18, background: mezcla(C.naranja, C.blanco, 0.75), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
								{i === 2 ? (
									<Chinche lado={26} color={C.hondo} />
								) : (
									<svg width={34} height={34} viewBox="0 0 34 34">
										<path d="M6 18 L14 26 L28 9" fill="none" stroke={C.hondo} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
									</svg>
								)}
							</div>
							{n > 0 ? (
								<div style={{fontWeight: 700, fontSize: 42, color: C.tinta, whiteSpace: 'nowrap', letterSpacing: -0.8}}>{r.slice(0, n)}</div>
							) : (
								<div style={{width: [560, 480, 330][i], height: 24, borderRadius: 12, background: mezcla(C.arena, C.gris, 0.18)}} />
							)}
						</div>
					);
				})}
				<div style={{position: 'absolute', right: -26, top: -30, width: 170, height: 170, borderRadius: 90, background: C.monte, border: `12px solid ${C.blanco}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', scale: String(visto), boxShadow: `0 22px 34px ${alfa(SOMBRA, 0.4)}`}}>
					<svg width={90} height={90} viewBox="0 0 34 34">
						<path d="M6 18 L14 26 L28 9" fill="none" stroke={C.blanco} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
					</svg>
				</div>
			</div>
			{lupa > 0 ? (
				<svg width={560} height={560} viewBox="0 0 115 115" style={{position: 'absolute', left: lx - 224, top: ly - 224, overflow: 'visible', opacity: 1 - chau, filter: `drop-shadow(0 34px 26px ${alfa(SOMBRA, 0.42)})`}}>
					<path d="M73 73 L100 100" stroke={C.hondo} strokeWidth="11" strokeLinecap="round" />
					<circle cx="46" cy="46" r="38" fill={alfa(C.solClaro, 0.16)} stroke={C.tinta} strokeWidth="5.5" />
					<path d="M20 42 A27 27 0 0 1 40 20" fill="none" stroke={alfa(C.blanco, 0.85)} strokeWidth="4.5" strokeLinecap="round" />
				</svg>
			) : null}
		</>
	);
};

// ---- Eso es Chaco Al Toque ----
const EsoEs: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < ESO || frame > PUEBLO + 6) return null;
	const e = spring({frame: frame - ESO - 3, fps, config: {damping: 13, mass: 0.7}});
	const s = interpolate(frame, [PUEBLO - 11, PUEBLO - 2], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	return (
		<AbsoluteFill style={{opacity: Math.min(1, e * 1.5) * (1 - s)}}>
			<div style={{...tituloGrande, fontSize: 150, top: 470, translate: `0px ${(1 - e) * 60}px`}}>Eso es</div>
			<div style={{position: 'absolute', left: 60, right: 60, top: 690, height: 340, borderRadius: 52, background: C.blanco, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `perspective(1500px) scale(${mez(0.6, 1, e) + s * 0.4}) rotateX(${(1 - e) * 50}deg) rotateY(${interpolate(frame, [ESO, PUEBLO], [-6, 6])}deg)`, boxShadow: `0 12px 0 ${C.hondo}, 0 54px 80px ${alfa(SOMBRA, 0.42)}`}}>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 210, display: 'block'}} />
			</div>
		</AbsoluteFill>
	);
};

const Encabezado: React.FC<{frame: number}> = ({frame}) => {
	const op = interpolate(frame, [ESO - 6, ESO + 2, PUEBLO - 2, PUEBLO + 8, CIERRE - 6, CIERRE + 4], [1, 0, 0, 1, 1, 0], fijo);
	if (op <= 0) return null;
	return (
		<div style={{position: 'absolute', top: 104, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: op}}>
			<div style={{background: C.blanco, borderRadius: 999, padding: '16px 36px', boxShadow: `0 14px 34px ${alfa(SOMBRA, 0.2)}`}}>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 66, display: 'block'}} />
			</div>
		</div>
	);
};

// En un solo lugar: los rubros se juntan en el medio y aparece el logo.
const Final: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < LUGAR) return null;
	const pie = spring({frame: frame - LUGAR - 3, fps, config: {damping: 16, mass: 0.7}});
	const junta = interpolate(frame, [CIERRE - 18, CIERRE], [0, 1], {...fijo, easing: Easing.in(Easing.cubic)});
	const logo = interpolate(frame, [CIERRE - 3, CIERRE + 9], [0, 1], {...fijo, easing: Easing.out(Easing.back(1.4))});
	const texto = spring({frame: frame - CIERRE - 4, fps, config: {damping: 16, mass: 0.7}});
	return (
		<AbsoluteFill>
			{frame >= CIERRE + 3 ? (
				<div style={{...tituloGrande, fontSize: 92, top: 190, opacity: Math.min(1, texto), translate: `0px ${(1 - texto) * 70}px`}}>
					Chaco Al Toque.
					<br />
					<span style={{color: C.hondo}}>Lo encontrás al toque.</span>
				</div>
			) : null}
			<div style={{position: 'absolute', bottom: 276, left: 60, right: 60, height: 292, background: C.blanco, borderRadius: 40, opacity: Math.min(1, pie * 1.4), transform: `perspective(1500px) translateY(${(1 - pie) * 160}px) rotateX(${(1 - pie) * 28}deg)`, transformOrigin: '50% 100%', boxShadow: `0 10px 0 ${C.hondo}, 0 44px 70px ${alfa(SOMBRA, 0.42)}`}}>
				{ORDEN.map((cat, i) => {
					const r = rebote(frame - LUGAR - 8 - i * 2.5);
					return (
						<div key={cat} style={{position: 'absolute', left: 480 + (i - 2.5) * 146 * (1 - junta) - 62, top: 84, width: 124, height: 124, borderRadius: 36, background: mezcla(RUBROS[cat].tonos[1], C.blanco, 0.8), display: 'flex', alignItems: 'center', justifyContent: 'center', scale: String(r * (1 - junta * 0.5)), opacity: interpolate(frame, [CIERRE - 3, CIERRE + 2], [1, 0], fijo)}}>
							<Icono cat={cat} lado={96} />
						</div>
					);
				})}
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{position: 'absolute', left: 0, right: 0, top: '50%', marginTop: -92, height: 184, width: '100%', objectFit: 'contain', opacity: Math.min(1, Math.max(0, logo)), scale: String(0.6 + logo * 0.4)}} />
			</div>
			<div style={{position: 'absolute', left: 60, bottom: 200, fontSize: 24, lineHeight: 1, color: C.tinta, fontWeight: 500, background: alfa(C.blanco, 0.8), borderRadius: 10, padding: '8px 14px', opacity: Math.min(1, texto)}}>Fuente: avisos publicados</div>
		</AbsoluteFill>
	);
};
