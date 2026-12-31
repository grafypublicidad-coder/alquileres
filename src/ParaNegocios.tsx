import {fuentesListas} from './fuentes';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, TEXTO, TITULO, alfa, mezcla} from './marca';
import {ANCHO, CH, Camara, DG, LngLat, SS, Toma, VA, Vuelo, alturaProvincia, crearRecorrido, proyectar} from './camara';
import {MESA, Pin, SOMBRA, fijo, tituloGrande} from './AlquileresMuestra';
import {Mapa, Titulo, sombraPin} from './PorQueNace';
import {AH, AW, Aviso, CATEGORIAS, Categoria, Icono} from './avisos';
import {Escena3D, Estado, Pieza} from './Escena3D';
import {LOCALES, ficha} from './piezas';
import todos from '../public/data/pueblos.json';

void fuentesListas;

export const DURACION_NEGOCIOS = 810; // 27 s a 30 fps

// Guion, en cuadros. Los textos son los de Ivan.
const CONCE = 54; // toma 2: la concesionaria
const AUTOS = 106; // toma 3: el que vende autos
const JUNTA = 160; // toma 4: todos los avisos en un solo lugar
const PAGINA = 246; // toma 5: la página propia
const MARCA = 336; // toma 6: cada aviso en el mapa
const PUEBLO = 420; // tomas 7 a 10: los cuatro pueblos
const REGION = 626; // toma 11: todo el sudoeste
const ESCRIBI = 688; // toma 12: el teléfono
const CIERRE = 744; // toma 13

const TELEFONO = '3735 66 24 66';

// Punto a tantos metros al este y al norte de otro.
const mover = (c: LngLat, este: number, norte: number): LngLat => [
	c[0] + este / (111320 * Math.cos((c[1] * Math.PI) / 180)),
	c[1] + norte / 110540,
];
const SEP = 950;
const LUGAR = [mover(VA, -SEP, 0), VA, mover(VA, SEP, 0)];
const SUDOESTE: LngLat = [-60.982, -27.46];

const TOMAS: Toma[] = [
	{f: 26, c: LUGAR[0], z: 16.74, p: 57, b: -12, gb: 0.22, gz: 0.0016, cy: 1200},
	{f: 80, c: LUGAR[1], z: 16.74, p: 57, b: 8, gb: 0.22, gz: 0.0016, cy: 1200},
	{f: 134, c: LUGAR[2], z: 16.74, p: 57, b: -8, gb: 0.22, gz: 0.0016, cy: 1200},
	{f: 375, c: VA, z: 14.95, p: 57, b: 16, gb: -0.12, gz: 0.0012, cy: 1130},
	{f: 490, c: CH, z: 14.95, p: 57, b: -16, gb: 0.3, gz: 0.004, cy: 1130},
	{f: 546, c: SS, z: 15.0, p: 57, b: 18, gb: -0.3, gz: 0.004, cy: 1130},
	{f: 602, c: DG, z: 15.0, p: 57, b: -14, gb: 0.3, gz: 0.004, cy: 1130},
	{f: 720, c: SUDOESTE, z: 9.06, p: 42, b: 0, gb: 0.04, gz: 0.0006, cy: 980},
];
const VUELOS: Vuelo[] = [
	[46, 62, 16.3],
	[98, 114, 16.3],
	[152, 184, 99],
	[450, 478, 10.6],
	[506, 534, 10.4],
	[562, 590, 11],
	[620, 650, 99],
];
const {camara} = crearRecorrido(TOMAS, VUELOS);

const PUEBLOS: {nombre: string; c: LngLat; b: number; desde: number; hasta: number; llega: number}[] = [
	{nombre: 'Villa Ángela', c: VA, b: 16, desde: PUEBLO + 4, hasta: 464, llega: MARCA + 6},
	{nombre: 'Charata', c: CH, b: -16, desde: 465, hasta: 520, llega: 466},
	{nombre: 'Santa Sylvina', c: SS, b: 18, desde: 521, hasta: 576, llega: 522},
	{nombre: 'Du Graty', c: DG, b: -14, desde: 577, hasta: 626, llega: 578},
];

const mez = (a: number, b: number, t: number) => a + (b - a) * t;
const suave = Easing.bezier(0.45, 0, 0.2, 1);
const rebote = (t: number) => interpolate(t, [0, 11], [0, 1], {...fijo, easing: Easing.out(Easing.back(1.7))});

// Dónde se paran las fichas en cada pueblo, en metros sobre la pantalla (derecha, fondo). Orden ilustrativo.
const SITIOS: {x: number; y: number; cat: Categoria}[] = [
	{x: -620, y: 370, cat: 0},
	{x: 20, y: 510, cat: 1},
	{x: 650, y: 330, cat: 0},
	{x: -340, y: -150, cat: 1},
	{x: 360, y: -210, cat: 0},
	{x: -700, y: -670, cat: 0},
	{x: 10, y: -750, cat: 1},
	{x: 720, y: -710, cat: 1},
];
const FICHAS = PUEBLOS.flatMap((p, n) =>
	SITIOS.map((s, i) => {
		const g = (p.b * Math.PI) / 180;
		return {
			id: `${n}-${i}`,
			n,
			i,
			cat: s.cat,
			nace: p.llega + (n === 0 ? i * 4 : i * 1.5),
			c: mover(p.c, s.x * Math.cos(g) + s.y * Math.sin(g), -s.x * Math.sin(g) + s.y * Math.cos(g)),
		};
	}),
);

const PIEZAS: Pieza[] = [
	...LOCALES.map((crear, i) => ({id: `local${i}`, crear, c: LUGAR[i], escala: 5.5, giro: [0, 0, 0][i]})),
	...FICHAS.map((f) => ({id: f.id, crear: () => ficha(f.i + f.n, f.cat === 1), c: f.c, escala: 7.4, giro: -PUEBLOS[f.n].b})),
];

export const ParaNegocios: React.FC = () => {
	const frame = useCurrentFrame();
	const cam = camara(frame);
	const estado = (p: Pieza): Estado => {
		if (p.id.startsWith('local')) {
			const i = Number(p.id.slice(5));
			const [a, b] = [[-20, 66], [44, 118], [96, 186]][i];
			if (frame < a || frame > b) return null;
			const e = i === 0 ? 1 : rebote(frame - a - 4);
			const s = i === 2 ? interpolate(frame, [JUNTA + 2, JUNTA + 16], [1, 0], {...fijo, easing: Easing.in(Easing.quad)}) : 1;
			// El frente siempre mira a cámara, con un giro lento.
			return {crece: e * s, sube: 0, giro: -cam.bearing + interpolate(frame, [a, b], [-15, 13])};
		}
		const f = FICHAS.find((x) => x.id === p.id)!;
		if (frame < f.nace || cam.zoom < 12.4 || Math.hypot(f.c[0] - cam.center[0], f.c[1] - cam.center[1]) > 0.06) return null;
		return {crece: rebote(frame - f.nace), sube: 0};
	};
	return (
		<AbsoluteFill style={{backgroundColor: MESA, fontFamily: TEXTO}}>
			<Mapa frame={frame} cam={cam} mover={camara} />
			<Escena3D cam={cam} piezas={PIEZAS} estado={estado} />
			<PinesFichas frame={frame} cam={cam} />
			<PinesPueblos frame={frame} cam={cam} />
			<Avisos frame={frame} />
			<Encabezado frame={frame} />

			<Titulo frame={frame} desde={-20} hasta={CONCE + 2} letra={112}>
				¿Tenés una
				<br />
				<span style={{color: C.hondo}}>inmobiliaria,</span>
			</Titulo>
			<Titulo frame={frame} desde={CONCE + 1} hasta={AUTOS + 2} letra={112}>
				una
				<br />
				<span style={{color: C.hondo}}>concesionaria</span>
			</Titulo>
			<Titulo frame={frame} desde={AUTOS + 1} hasta={JUNTA + 2} letra={112}>
				o vendés
				<br />
				<span style={{color: C.hondo}}>autos?</span>
			</Titulo>
			<Titulo frame={frame} desde={JUNTA + 4} hasta={PAGINA + 2} letra={82}>
				En Chaco Al Toque tenés
				<br />
				todos tus avisos
				<br />
				<span style={{color: C.hondo}}>en un solo lugar,</span>
			</Titulo>
			<Titulo frame={frame} desde={PAGINA + 4} hasta={MARCA}>
				con tu
				<br />
				<span style={{color: C.hondo}}>página propia</span>
			</Titulo>
			<Titulo frame={frame} desde={MARCA + 3} hasta={PUEBLO + 2} letra={88}>
				y cada propiedad
				<br />
				o vehículo
				<br />
				<span style={{color: C.hondo}}>marcado en el mapa.</span>
			</Titulo>
			<Titulo frame={frame} desde={PUEBLO + 4} hasta={REGION} letra={88}>
				Que te encuentren en
			</Titulo>
			{PUEBLOS.map((p) => (
				<Nombre key={p.nombre} frame={frame} {...p} />
			))}
			<Titulo frame={frame} desde={REGION + 4} hasta={ESCRIBI + 2} letra={94}>
				y todo el
				<br />
				<span style={{color: C.hondo}}>sudoeste del Chaco.</span>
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

// Un pin arriba de cada ficha.
const PinesFichas: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	const cerca = interpolate(cam.zoom, [12.6, 13.8], [0, 1], fijo);
	if (cerca <= 0 || frame < MARCA) return null;
	const escala = interpolate(cam.zoom, [12.6, 15], [0.3, 0.92], fijo);
	const lista = FICHAS.filter((f) => Math.hypot(f.c[0] - cam.center[0], f.c[1] - cam.center[1]) < 0.06)
		.map((f) => {
			const t = frame - f.nace - 7;
			const base = proyectar(cam, f.c, f.cat === 1 ? 150 : 200);
			const cae = interpolate(t, [0, 8], [1, 0], {...fijo, easing: Easing.in(Easing.quad)});
			const salto = t > 8 ? Math.abs(Math.sin((t - 8) * 0.3)) * Math.exp(-(t - 8) * 0.16) * 34 : 0;
			return {...f, t, base, pique: cae * 200 + salto};
		})
		.filter((f) => f.t > 0 && f.base.visible)
		.sort((a, b) => a.base.y - b.base.y);
	return (
		<div style={{opacity: cerca}}>
			{lista.map((f) => (
				<div key={f.id} style={{opacity: Math.min(1, f.t / 4) * interpolate(f.base.y - 130 * escala, [600, 650], [0, 1], fijo)}}>
					<Pin i={200 + f.n * 10 + f.i} base={f.base} sombra={f.base} pique={f.pique} escala={escala} destacado tonos={CATEGORIAS[f.cat].tonos} icono={CATEGORIAS[f.cat].icono} />
				</div>
			))}
		</div>
	);
};

// Sáenz Peña queda afuera: no es del sudoeste.
const REGIONALES = todos.filter((p) => p.nombre !== 'Sáenz Peña');
const PRINCIPALES = ['Coronel Du Graty', 'Villa Ángela', 'Santa Sylvina', 'Charata'];

export const PinesPueblos: React.FC<{frame: number; cam: Camara; region?: number}> = ({frame, cam, region = REGION}) => {
	const lejos = interpolate(cam.zoom, [10.4, 11.4], [1, 0], fijo);
	if (lejos <= 0 || frame < region) return null;
	const escala = interpolate(cam.zoom, [9, 14], [0.8, 1.45], fijo);
	const piso = alturaProvincia(cam.zoom);
	const lista = REGIONALES.map((p, i) => {
		const c: LngLat = [p.lng, p.lat];
		const destacado = PRINCIPALES.includes(p.nombre);
		const t = frame - region - 10 - i * 2;
		return {
			...p,
			i,
			destacado,
			e: escala * (destacado ? 1 : 0.8),
			crece: rebote(t),
			base: proyectar(cam, c, piso),
			sombra: sombraPin(cam, c, escala, piso),
			pique: t > 0 ? Math.abs(Math.sin(t * 0.24)) * Math.exp(-t * 0.1) * 40 : 0,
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

// ---- Tomas 4 y 5: los avisos se juntan y arman la página del negocio ----
// Tarjetas de muestra, sin precios ni datos: los primeros seis van a la página.
const TARJETAS: {cat: Categoria; v: number; g: number}[] = [
	{cat: 0, v: 0, g: 0},
	{cat: 0, v: 1, g: 2},
	{cat: 2, v: 1, g: 4},
	{cat: 0, v: 5, g: 6},
	{cat: 0, v: 3, g: 8},
	{cat: 2, v: 2, g: 5},
	{cat: 1, v: 0, g: 1},
	{cat: 1, v: 4, g: 3},
	{cat: 1, v: 2, g: 7},
];
const VEHICULOS = [4, 0, 2, 2, 4, 0];
const TW = 590; // teléfono
const TH = 1080;
const TX = (ANCHO - TW) / 2;
const TY = 566;
const BORDE = 18;
const CABEZA = 232;
const EP = 0.84;
const casillero = (i: number) => ({
	x: BORDE + 18 + (AW * EP) / 2 + (i % 2) * (AW * EP + 14),
	y: BORDE + CABEZA + 18 + (AH * EP) / 2 + Math.floor(i / 2) * (AH * EP + 14),
});

const Avisos: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < JUNTA - 2 || frame > MARCA + 16) return null;
	const velo = interpolate(frame, [JUNTA - 2, JUNTA + 14, MARCA - 2, MARCA + 12], [0, 1, 1, 0], fijo);
	const arma = PAGINA - 14; // las tarjetas viajan al teléfono
	const llega = arma + 20;
	const tel = spring({frame: frame - arma, fps, config: {damping: 18, mass: 0.7}});
	const cambia = interpolate(frame, [PAGINA + 44, PAGINA + 56], [0, 1], {...fijo, easing: suave});
	const sale = interpolate(frame, [MARCA - 4, MARCA + 12], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	const inclina = interpolate(frame, [llega, llega + 30, MARCA], [0, -9, 8], {...fijo, easing: Easing.inOut(Easing.quad)});
	const pagina = (nombre: string, cat: Categoria, contenido: React.ReactNode, x: number) => (
		<div style={{position: 'absolute', inset: 0, translate: `${x * 100}% 0px`}}>
			<div style={{height: CABEZA, background: `linear-gradient(160deg, ${mezcla(C.naranja, C.sol, 0.45)}, ${C.naranja})`, display: 'flex', alignItems: 'center', gap: 22, padding: '34px 26px 0', boxSizing: 'border-box'}}>
				<div style={{width: 116, height: 116, borderRadius: 58, background: C.blanco, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: `0 8px 18px ${alfa(SOMBRA, 0.28)}`}}>
					<Icono cat={cat} lado={82} />
				</div>
				<div style={{fontFamily: TITULO, fontWeight: 800, fontSize: 48, lineHeight: 1.05, letterSpacing: -1, color: C.tinta}}>
					Tu
					<br />
					{nombre}
				</div>
			</div>
			{contenido}
		</div>
	);
	const enPagina = (i: number, cat: Categoria, v: number) => {
		const l = casillero(i);
		return (
			<div key={i} style={{position: 'absolute', left: l.x - BORDE - AW / 2, top: l.y - BORDE - AH / 2, scale: String(EP)}}>
				<Aviso cat={cat} v={v} sombra={`0 4px 0 ${mezcla(C.arena, C.ladrillo, 0.25)}, 0 10px 18px ${alfa(SOMBRA, 0.18)}`} />
			</div>
		);
	};
	return (
		<>
			<AbsoluteFill style={{backdropFilter: `blur(${velo * 10}px)`, background: `radial-gradient(1200px 1500px at 30% 20%, ${alfa(C.arena, 0.78)}, ${alfa(mezcla(C.arena, C.naranja, 0.42), 0.7)})`, opacity: velo}} />
			{/* Bandeja donde se ordenan */}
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
					opacity: interpolate(frame, [JUNTA + 24, JUNTA + 38, arma, arma + 10], [0, 1, 1, 0], fijo),
					scale: String(interpolate(frame, [JUNTA + 24, JUNTA + 40], [0.9, 1], {...fijo, easing: Easing.out(Easing.cubic)})),
				}}
			/>
			{frame >= arma ? (
				<div
					style={{
						position: 'absolute',
						left: TX,
						top: TY,
						width: TW,
						height: TH,
						opacity: Math.min(1, tel * 1.5) * (1 - sale),
						transform: `perspective(2200px) translateY(${sale * 260}px) scale(${mez(0.9, 1, tel) - sale * 0.45}) rotateX(${sale * 58}deg) rotateY(${inclina}deg)`,
					}}
				>
					<div style={{position: 'absolute', inset: 0, borderRadius: 74, background: C.tinta, boxShadow: `${-inclina * 1.6}px 12px 0 ${mezcla(C.tinta, C.ladrillo, 0.35)}, 0 60px 90px ${alfa(C.tinta, 0.42)}`}} />
					<div style={{position: 'absolute', inset: BORDE, borderRadius: 58, overflow: 'hidden', background: C.arena}}>
						{pagina('inmobiliaria', 0, frame >= llega ? TARJETAS.slice(0, 6).map((t, i) => enPagina(i, t.cat, t.v)) : null, -cambia)}
						{cambia > 0 ? pagina('concesionaria', 1, VEHICULOS.map((v, i) => enPagina(i, 1, v)), 1 - cambia) : null}
						<div style={{position: 'absolute', top: 14, left: '50%', marginLeft: -65, width: 130, height: 28, borderRadius: 14, background: C.tinta}} />
					</div>
				</div>
			) : null}
			{frame < llega
				? TARJETAS.map((t, i) => {
						// Entran flotando desde los costados, cada una por su lado, y se acomodan en la bandeja.
						const lado = i % 2 ? 1 : -1;
						const e = interpolate(frame, [JUNTA + i * 1.5, JUNTA + 16 + i * 1.5], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
						const o = interpolate(frame, [JUNTA + 24 + i * 1.6, JUNTA + 44 + i * 1.6], [0, 1], {...fijo, easing: suave});
						const v = interpolate(frame, [arma, llega], [0, 1], {...fijo, easing: suave});
						const sx = ANCHO / 2 + [-290, 280, 10][i % 3] + ((i * 53) % 70) - 35;
						const sy = 800 + Math.floor(i / 3) * 330 + [0, 70, -40][i % 3];
						const gx = ANCHO / 2 + ((t.g % 3) - 1) * 306;
						const gy = 566 + 185 + Math.floor(t.g / 3) * 360;
						const l = casillero(i);
						const arco = Math.sin(Math.PI * o);
						const enTel = i < 6;
						const x = mez(mez(mez(ANCHO / 2 + lado * 900, sx, e), gx, o), enTel ? TX + l.x : ANCHO / 2, v);
						const y = mez(mez(mez(sy + 300, sy, e), gy, o), enTel ? TY + l.y : TY + TH / 2, v);
						const giro = mez(mez(lado * 60, lado * (8 + ((i * 7) % 16)), e), 0, o);
						const z = mez(mez(1, 0.95, o) + arco * 0.12, enTel ? EP : 0.3, v);
						const op = enTel ? (i > 3 ? interpolate(v, [0.6, 1], [1, i > 3 ? 0.0 : 1], fijo) : 1) : interpolate(v, [0.1, 0.6], [1, 0], fijo);
						if (e <= 0 || op <= 0) return null;
						return (
							<div
								key={i}
								style={{
									position: 'absolute',
									left: x - AW / 2,
									top: y - AH / 2,
									opacity: op,
									transform: `perspective(1400px) scale(${z}) rotateY(${mez(lado * -50, 0, e) + arco * 24 * lado}deg) rotate(${giro}deg)`,
								}}
							>
								<Aviso cat={t.cat} v={t.v} sombra={`0 5px 0 ${mezcla(C.arena, C.ladrillo, 0.3)}, 10px ${mez(40, 18, o)}px ${mez(56, 26, o)}px ${alfa(SOMBRA, 0.32)}`} />
							</div>
						);
					})
				: null}
		</>
	);
};

const Nombre: React.FC<{frame: number; nombre: string; desde: number; hasta: number}> = ({frame, nombre, desde, hasta}) => {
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

export const Encabezado: React.FC<{frame: number; cierre?: number}> = ({frame, cierre = CIERRE}) => {
	const op = interpolate(frame, [cierre - 6, cierre + 4], [1, 0], fijo);
	if (op <= 0) return null;
	return (
		<div style={{position: 'absolute', top: 104, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: op}}>
			<div style={{background: C.blanco, borderRadius: 999, padding: '16px 36px', boxShadow: `0 14px 34px ${alfa(SOMBRA, 0.2)}`}}>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 66, display: 'block'}} />
			</div>
		</div>
	);
};

// Teléfono y cierre: el número queda en pantalla hasta el final.
export const Final: React.FC<{frame: number; escribi?: number; cierre?: number}> = ({frame, escribi = ESCRIBI, cierre = CIERRE}) => {
	const {fps} = useVideoConfig();
	if (frame < escribi) return null;
	const pie = spring({frame: frame - escribi, fps, config: {damping: 16, mass: 0.7}});
	const logo = spring({frame: frame - cierre, fps, config: {damping: 18, mass: 0.7}});
	const texto = spring({frame: frame - cierre - 5, fps, config: {damping: 16, mass: 0.7}});
	return (
		<AbsoluteFill>
			<Titulo frame={frame} desde={escribi + 3} hasta={cierre + 2} letra={132}>
				Escribinos al
			</Titulo>
			{frame >= cierre + 3 ? (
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
					background: C.blanco,
					borderRadius: 40,
					padding: '34px 30px 38px',
					opacity: Math.min(1, pie * 1.4),
					transform: `perspective(1500px) translateY(${(1 - pie) * 160}px) rotateX(${(1 - pie) * 28}deg)`,
					transformOrigin: '50% 100%',
					boxShadow: `0 10px 0 ${C.hondo}, 0 44px 70px ${alfa(SOMBRA, 0.42)}`,
					textAlign: 'center',
				}}
			>
				<div style={{height: logo * 168, opacity: logo, overflow: 'hidden'}}>
					<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 140, display: 'block', margin: '0 auto'}} />
				</div>
				<div style={{display: 'flex', justifyContent: 'center', gap: 30, fontFamily: TITULO, fontWeight: 800, fontSize: 122, lineHeight: 1.1, letterSpacing: -3, color: C.hondo}}>
					{TELEFONO.split(' ').map((n, i) => {
						const s = spring({frame: frame - escribi - 6 - i * 4, fps, config: {damping: 12, mass: 0.6}});
						return (
							<span key={i} style={{display: 'inline-block', opacity: Math.min(1, s * 1.5), translate: `0px ${(1 - s) * 50}px`}}>
								{n}
							</span>
						);
					})}
				</div>
			</div>
		</AbsoluteFill>
	);
};
