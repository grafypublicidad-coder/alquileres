import {fuentesListas} from './fuentes';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, TEXTO, TITULO, alfa, mezcla} from './marca';
import {ANCHO, CH, Camara, DG, LngLat, SS, Toma, VA, Vuelo, alturaProvincia, crearRecorrido, proyectar} from './camara';
import {MESA, Pin, SOMBRA, fijo, tituloGrande} from './AlquileresMuestra';
import {Mapa, Titulo, sombraPin} from './PorQueNace';
import {AH, AW, Aviso, Icono, RUBROS, Rubro} from './avisos';
import {Escena3D, Estado, Pieza} from './Escena3D';
import {MAQUETAS_LARGO, fichaRubro, lotes} from './piezasCampo';
import {ALTURA_PIN, Entra, EstadoRedondo, FONDO, LUGAR, Mensaje, Nombre, ORDEN, PRINCIPALES, Persona, REGIONALES, SITIOS, SUDOESTE, TARJETAS, mez, mover, rebote, suave} from './TodoEnUnLugar';

void fuentesListas;

export const DURACION_TODO_LARGO = 1290; // 43 s a 30 fps

// Guion, en cuadros. Los textos son los de Ivan.
const CASA = 96;
const AUTO = 148;
const TERRENO = 194;
const CAMPO = 246; // "o algo para el campo: una sembradora,"
const TERNEROS = 322;
const CONTRA = 370;
const HOY = 426; // todo desparramado
const DONDE = [478, 516, 554, 594]; // grupo, estado, Marketplace, boca a boca
const PIERDE = 636; // "y si no lo viste a tiempo, se te pasó"
const JUNTO = 704;
const ORDENADO = 790; // por pueblo
const MAS = 976; // los otros tres pueblos, sobre la región
const ENTRAS = 1076;
const PREGUNTA = 1178;
const CIERRE = 1232;

const TOMAS: Toma[] = [
	{f: 40, c: DG, z: 15.02, p: 57, b: -10, gb: 0.2, gz: 0.003, cy: 1130},
	{f: 122, c: LUGAR[0], z: 16.74, p: 57, b: -12, gb: 0.22, gz: 0.0016, cy: 1200},
	{f: 172, c: LUGAR[1], z: 16.74, p: 57, b: 8, gb: 0.22, gz: 0.0016, cy: 1200},
	{f: 222, c: LUGAR[2], z: 16.74, p: 57, b: -24, gb: 0.22, gz: 0.0016, cy: 1200},
	{f: 286, c: LUGAR[3], z: 16.74, p: 56, b: 10, gb: -0.2, gz: 0.0016, cy: 1220},
	{f: 348, c: LUGAR[4], z: 16.74, p: 56, b: -10, gb: 0.22, gz: 0.0016, cy: 1200},
	{f: 400, c: LUGAR[5], z: 16.74, p: 56, b: 8, gb: -0.22, gz: 0.0016, cy: 1200},
	{f: 818, c: DG, z: 15.0, p: 57, b: -14, gb: 0.3, gz: 0.004, cy: 1130},
	{f: 866, c: SS, z: 15.0, p: 57, b: 18, gb: -0.3, gz: 0.004, cy: 1130},
	{f: 912, c: CH, z: 14.95, p: 57, b: -16, gb: 0.3, gz: 0.004, cy: 1130},
	{f: 958, c: VA, z: 14.95, p: 57, b: 16, gb: -0.3, gz: 0.004, cy: 1130},
	{f: 1130, c: SUDOESTE, z: 9.06, p: 42, b: 0, gb: 0.015, gz: 0.0002, cy: 980},
];
const VUELOS: Vuelo[] = [
	[84, 104, 99],
	[140, 156, 16.3],
	[186, 203, 16.1],
	[238, 255, 16.1],
	[315, 330, 16.3],
	[363, 378, 16.3],
	[HOY + 16, HOY + 60, 99],
	[832, 855, 11],
	[878, 901, 10.4],
	[924, 947, 10.6],
	[968, 994, 99],
];
const {camara} = crearRecorrido(TOMAS, VUELOS);

const PUEBLOS: {nombre: string; c: LngLat; b: number; desde: number; hasta: number; llega: number}[] = [
	{nombre: 'Du Graty', c: DG, b: -14, desde: ORDENADO + 6, hasta: 843, llega: 0},
	{nombre: 'Santa Sylvina', c: SS, b: 18, desde: 844, hasta: 889, llega: 845},
	{nombre: 'Charata', c: CH, b: -16, desde: 890, hasta: 935, llega: 891},
	{nombre: 'Villa Ángela', c: VA, b: 16, desde: 936, hasta: MAS, llega: 937},
];
// Estos tres se nombran sobre el mapa de la región.
const OTROS = ['Las Breñas', 'General Pinedo', 'Hermoso Campo'].map((nombre, i) => ({nombre, desde: MAS + 10 + i * 30, hasta: MAS + 39 + i * 30 + (i === 2 ? 1 : 0)}));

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
	[CASA - 8, AUTO + 12],
	[AUTO - 8, TERRENO + 14],
	[TERRENO - 8, CAMPO + 14],
	[CAMPO - 8, TERNEROS + 12],
	[TERNEROS - 8, CONTRA + 12],
	[CONTRA - 8, HOY + 30],
];
const PIEZAS: Pieza[] = [
	{id: 'lotes', crear: () => lotes(5600, 4800, [2050, 3150, 4150, 5150].map((x) => [x - 4450, -250 - 1250])), c: mover(DG, 4450, 1250), escala: 1, giro: 0},
	...MAQUETAS_LARGO.map((crear, i) => ({id: `maqueta${i}`, crear, c: LUGAR[i], escala: 5.5, giro: 0})),
	...FICHAS.map((f) => ({id: f.id, crear: () => fichaRubro(f.cat, f.i + f.n), c: f.c, escala: 7.4, giro: -PUEBLOS[f.n].b})),
];

export const TodoEnUnLugarLargo: React.FC = () => {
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
		const chau = frame < CASA + 8 ? interpolate(frame, [CASA - 12, CASA + 2], [1, 0], fijo) : 1;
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
			<Telefono frame={frame} />
			<Lupa frame={frame} />
			<Encabezado frame={frame} />

			<Titulo frame={frame} desde={-20} hasta={CASA + 2} letra={88}>
				¿Te pasó de buscar
				<br />
				algo en tu pueblo
				<br />
				<span style={{color: C.hondo}}>y no saber dónde?</span>
			</Titulo>
			<Titulo frame={frame} desde={CASA + 1} hasta={AUTO + 2} letra={112}>
				Una <span style={{color: C.hondo}}>casa</span>
				<br />
				para alquilar,
			</Titulo>
			<Titulo frame={frame} desde={AUTO + 1} hasta={TERRENO + 2} letra={134}>
				un <span style={{color: C.hondo}}>auto usado,</span>
			</Titulo>
			<Titulo frame={frame} desde={TERRENO + 1} hasta={CAMPO + 2} letra={112}>
				un <span style={{color: C.hondo}}>terreno</span>
				<br />
				para construir…
			</Titulo>
			<Titulo frame={frame} desde={CAMPO + 1} hasta={TERNEROS + 2} letra={88}>
				o algo para el campo:
				<br />
				<Entra frame={frame} desde={CAMPO + 18}>
					<span style={{color: C.hondo, fontSize: 112}}>una sembradora,</span>
				</Entra>
			</Titulo>
			<Titulo frame={frame} desde={TERNEROS + 1} hasta={CONTRA + 2} letra={134}>
				unos <span style={{color: C.hondo}}>terneros,</span>
			</Titulo>
			<Titulo frame={frame} desde={CONTRA + 1} hasta={HOY + 2} letra={112}>
				un <span style={{color: C.hondo}}>contratista</span>
				<br />
				para la cosecha.
			</Titulo>
			<Titulo frame={frame} desde={HOY + 4} hasta={PIERDE + 2} letra={88}>
				Hoy está todo
				<br />
				<span style={{color: C.hondo}}>desparramado:</span>
			</Titulo>
			{['en un grupo,', 'en un estado,', 'en el Marketplace,', 'en el boca a boca.'].map((x, i) => (
				<Donde key={x} frame={frame} desde={DONDE[i]} hasta={i < 3 ? DONDE[i + 1] - 1 : PIERDE}>
					{x}
				</Donde>
			))}
			<Titulo frame={frame} desde={PIERDE + 1} hasta={JUNTO + 2} letra={92}>
				Y si no lo viste
				<br />
				a tiempo,
				<br />
				<Entra frame={frame} desde={PIERDE + 20}>
					<span style={{color: C.hondo, fontSize: 118}}>se te pasó.</span>
				</Entra>
			</Titulo>
			<Titulo frame={frame} desde={JUNTO + 3} hasta={ORDENADO + 1} letra={88}>
				En Chaco Al Toque
				<br />
				juntamos todo eso
				<br />
				<span style={{color: C.hondo}}>en un solo lugar,</span>
			</Titulo>
			<Titulo frame={frame} desde={ORDENADO + 3} hasta={ENTRAS} letra={88}>
				ordenado por pueblo:
			</Titulo>
			{[...PUEBLOS, ...OTROS].map((p) => (
				<Nombre key={p.nombre} frame={frame} nombre={p.nombre} desde={p.desde} hasta={p.hasta} />
			))}
			<Titulo frame={frame} desde={ENTRAS + 1} hasta={PREGUNTA + 2} letra={88}>
				Entrás,
				<br />
				<Entra frame={frame} desde={ENTRAS + 18}>
					<span style={{color: C.hondo}}>elegís tu pueblo</span>
				</Entra>
				<br />
				<Entra frame={frame} desde={ENTRAS + 58}>y listo.</Entra>
			</Titulo>
			<Titulo frame={frame} desde={PREGUNTA + 3} hasta={CIERRE + 2} letra={98}>
				¿Y vos,
				<br />
				<span style={{color: C.hondo, whiteSpace: 'nowrap', fontSize: 92}}>qué estás buscando?</span>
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
	const cerca = interpolate(cam.zoom, [12.6, 13.8], [0, 1], fijo) * (frame < CASA + 8 ? interpolate(frame, [CASA - 14, CASA - 4], [1, 0], fijo) : 1);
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
		const otro = OTROS.find((x) => x.nombre === p.nombre);
		const u = frame >= PREGUNTA ? frame - PREGUNTA - 4 - i * 3 : otro ? frame - otro.desde : -1;
		const salto = (x: number) => (x > 0 ? Math.abs(Math.sin(x * 0.24)) * Math.exp(-x * 0.1) * 40 : 0);
		return {
			...p,
			i,
			destacado,
			nombrado: otro !== undefined && frame >= otro.desde && frame <= otro.hasta,
			e: escala * (destacado ? 1 : 0.8) * (otro ? 1 + 0.06 * interpolate(frame, [otro.desde, otro.desde + 6, otro.hasta - 4, otro.hasta + 4], [0, 1, 1, 0], fijo) : 1),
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
							background: p.nombrado ? C.naranja : C.blanco,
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

const Tarjetas: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	if (frame < HOY - 2 || frame > ORDENADO + 30) return null;
	const velo = interpolate(frame, [HOY - 2, HOY + 12, VUELA, VUELA + 18], [0, 1, 1, 0], fijo);
	// Todo pasa de largo, como en un grupo: despacio al principio y a las corridas cuando "se pierde".
	const corre = interpolate(frame, [HOY, PIERDE - 4], [0, 300], fijo) + interpolate(frame, [PIERDE + 4, JUNTO + 2], [0, 2350], {...fijo, easing: Easing.in(Easing.quad)});
	const rapido = interpolate(frame, [PIERDE + 10, PIERDE + 34, JUNTO, JUNTO + 8], [0, 1, 1, 0], fijo);
	const chat = interpolate(frame, [HOY + 2, HOY + 12, DONDE[0] - 4, DONDE[0] + 4, PIERDE - 4, PIERDE + 5, JUNTO, JUNTO + 12], [0, 1, 1, 0, 0, 1, 1, 0], fijo);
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
			<Lugares frame={frame} />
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

// Segunda línea que va cambiando: "en un grupo, en un estado…"
const Donde: React.FC<{frame: number; desde: number; hasta: number; children: React.ReactNode}> = ({frame, desde, hasta, children}) => {
	if (frame < desde || frame > hasta) return null;
	const e = interpolate(frame, [desde, desde + 9], [0, 1], {...fijo, easing: Easing.out(Easing.back(1.4))});
	const s = interpolate(frame, [hasta - 4, hasta], [0, 1], fijo);
	return <div style={{...tituloGrande, fontSize: 100, top: 456, whiteSpace: 'nowrap', opacity: Math.min(1, e * 1.4) * (1 - s), translate: `${(1 - e) * 120 - s * 90}px 0px`}}>{children}</div>;
};

// ---- Los cuatro lugares donde hoy está todo: pasan de costado, uno detrás del otro ----
const P_ALTO = 1010;
const P_TOP = 610;
const marco: React.CSSProperties = {position: 'absolute', left: 90, top: P_TOP, width: 900, height: P_ALTO, borderRadius: 56, overflow: 'hidden', boxShadow: `0 10px 0 ${C.hondo}, 0 44px 80px ${alfa(SOMBRA, 0.36)}`};
const Lugares: React.FC<{frame: number}> = ({frame}) => {
	if (frame < DONDE[0] - 6 || frame > PIERDE + 8) return null;
	const pos = [0, 1, 2, 3].reduce((a, i) => a + (i ? interpolate(frame, [DONDE[i] - 5, DONDE[i] + 8], [0, 1], {...fijo, easing: suave}) : 0), 0);
	const entra = interpolate(frame, [DONDE[0] - 6, DONDE[0] + 8], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
	const chau = interpolate(frame, [PIERDE - 5, PIERDE + 7], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	const t = (i: number) => frame - DONDE[i];
	const chico = (cat: Rubro, v: number, e: number, est: React.CSSProperties) => (
		<div style={{position: 'absolute', width: AW, height: AH, transformOrigin: '0 0', scale: String(e), ...est}}>
			<Aviso cat={cat} v={v} sombra={`0 10px 26px ${alfa(SOMBRA, 0.22)}`} />
		</div>
	);
	const paneles = [
		// Un grupo: mensajes que suben y empujan los avisos
		<div key="g" style={{...marco, background: mezcla(C.arena, C.solClaro, 0.35)}}>
			<div style={{position: 'absolute', inset: 0, translate: `0px ${-t(0) * 5}px`}}>
				{[0, 1, 2, 3, 4].map((i) => (
					<div key={i} style={{position: 'absolute', left: i % 3 === 1 ? 300 : 40, top: [190, 720, 830, 1240, 1350][i]}}>
						<Mensaje i={i} />
					</div>
				))}
				{chico(0, 0, 1, {left: 128, top: 330})}
				{chico(4, 0, 1, {left: 480, top: 370})}
				{chico(1, 4, 0.95, {left: 128, top: 960})}
			</div>
			<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 150, background: C.monte, display: 'flex', alignItems: 'center', padding: '0 40px', gap: 26}}>
				<div style={{display: 'flex'}}>
					{[C.hondo, C.ladrillo, C.monte].map((c, i) => (
						<div key={c} style={{marginLeft: i ? -34 : 0, borderRadius: 60, border: `5px solid ${C.monte}`}}>
							<Persona lado={92} tono={c} />
						</div>
					))}
				</div>
				<div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
					<div style={{width: 380, height: 24, borderRadius: 12, background: alfa(C.blanco, 0.9)}} />
					<div style={{width: 240, height: 16, borderRadius: 8, background: alfa(C.blanco, 0.5)}} />
				</div>
			</div>
		</div>,
		// Un estado: se va solo
		<div key="e" style={{...marco, left: 210, width: 660, background: `linear-gradient(160deg, ${mezcla(C.monte, C.tinta, 0.25)}, ${mezcla(C.monte, C.sol, 0.3)})`}}>
			<div style={{position: 'absolute', left: 30, right: 30, top: 32, display: 'flex', gap: 12}}>
				{[0, 1, 2, 3].map((i) => (
					<div key={i} style={{flex: 1, height: 10, borderRadius: 5, background: alfa(C.blanco, 0.35), overflow: 'hidden'}}>
						<div style={{height: '100%', borderRadius: 5, background: C.blanco, width: `${i === 0 ? 100 : i === 1 ? interpolate(t(1), [-4, 34], [0, 100], fijo) : 0}%`}} />
					</div>
				))}
			</div>
			<div style={{position: 'absolute', left: 34, top: 72, scale: '0.62', transformOrigin: '0 0'}}>
				<EstadoRedondo i={1} />
			</div>
			<div style={{position: 'absolute', left: 176, top: 112, width: 270, height: 24, borderRadius: 12, background: alfa(C.blanco, 0.85)}} />
			{chico(5, 0, 1.62, {left: 87, top: 270, rotate: `${interpolate(t(1), [0, 40], [-5, -1])}deg`})}
		</div>,
		// El Marketplace: una grilla que no termina nunca
		<div key="m" style={{...marco, background: C.blanco}}>
			<div style={{position: 'absolute', inset: 0, translate: `0px ${-Math.max(0, t(2)) * 9}px`}}>
				{([[1, 0], [0, 1], [2, 1], [4, 1], [3, 2], [1, 1], [0, 3], [5, 1], [2, 0], [1, 2]] as [Rubro, number][]).map(([c, v], i) => (
					<div key={i}>{chico(c, v, 1.32, {left: 36 + (i % 2) * 432, top: 170 + Math.floor(i / 2) * 486})}</div>
				))}
			</div>
			<div style={{position: 'absolute', left: 0, right: 0, top: 0, padding: '32px 36px 26px', background: C.blanco, boxShadow: `0 8px 20px ${alfa(SOMBRA, 0.14)}`}}>
				<div style={{height: 88, borderRadius: 44, background: C.arena, display: 'flex', alignItems: 'center', gap: 22, paddingLeft: 32}}>
					<svg width={44} height={44} viewBox="0 0 44 44">
						<circle cx="18" cy="18" r="13" fill="none" stroke={C.gris} strokeWidth="6" />
						<path d="M28 28 L40 40" stroke={C.gris} strokeWidth="6" strokeLinecap="round" />
					</svg>
					<div style={{width: 300, height: 20, borderRadius: 10, background: mezcla(C.arena, C.gris, 0.3)}} />
				</div>
			</div>
		</div>,
		// Boca a boca: dos vecinos que se cuentan
		<div key="b" style={{...marco, background: `linear-gradient(180deg, ${mezcla(C.solClaro, C.blanco, 0.35)}, ${mezcla(C.naranja, C.arena, 0.45)})`}}>
			{[0, 1].map((i) => (
				<div key={i} style={{position: 'absolute', left: i ? 480 : 20, top: 530, translate: `0px ${Math.sin(t(3) * 0.35 + i * 3) * 8}px`}}>
					<svg width={400} height={520} viewBox="0 0 200 260">
						<path d="M12 260 V212 Q14 156 70 150 H130 Q186 156 188 212 V260 Z" fill={i ? C.monte : C.hondo} />
						<rect x="82" y="118" width="36" height="44" rx="16" fill={mezcla(C.ladrillo, C.solClaro, 0.42)} />
						<circle cx="100" cy="84" r="48" fill={mezcla(C.ladrillo, C.solClaro, 0.5)} />
						{i ? <path d="M50 80 Q50 28 100 28 Q150 28 150 80 L172 84 Q176 92 164 92 H36 Q26 90 30 84 Z" fill={C.ladrillo} /> : <path d="M50 92 Q40 26 104 28 Q160 32 150 94 Q142 62 116 60 Q76 66 50 92 Z" fill={C.tinta} />}
						<circle cx={i ? 76 : 106} cy="100" r="5" fill={C.tinta} />
						<circle cx={i ? 102 : 132} cy="100" r="5" fill={C.tinta} />
						<path d={i ? 'M80 114 Q88 122 98 114' : 'M110 114 Q120 122 128 114'} fill="none" stroke={C.tinta} strokeWidth="5" strokeLinecap="round" />
					</svg>
				</div>
			))}
			{([[0, 60, 90, -2], [4, 460, 230, 12]] as [Rubro, number, number, number][]).map(([c, x, y, d], i) => {
				const e = rebote(t(3) - d);
				return (
					<div key={i} style={{position: 'absolute', left: x, top: y, scale: String(e), transformOrigin: i ? '60% 120%' : '40% 160%'}}>
						<div style={{background: C.blanco, borderRadius: 60, padding: '30px 46px', display: 'flex', alignItems: 'center', gap: 26, boxShadow: `0 18px 36px ${alfa(SOMBRA, 0.25)}`}}>
							<Icono cat={c} lado={140} />
							<div style={{display: 'flex', gap: 14}}>
								{[0, 1, 2].map((k) => (
									<div key={k} style={{width: 24, height: 24, borderRadius: 12, background: C.naranja, translate: `0px ${Math.sin(t(3) * 0.5 - k) * 8}px`}} />
								))}
							</div>
						</div>
						<div style={{position: 'absolute', left: i ? 210 : 130, bottom: -34, width: 0, height: 0, borderLeft: '26px solid transparent', borderRight: '26px solid transparent', borderTop: `44px solid ${C.blanco}`}} />
					</div>
				);
			})}
		</div>,
	];
	return (
		<>
			{paneles.map((p, i) => {
				const d = i - pos;
				if (Math.abs(d) >= 1) return null;
				return (
					<div key={i} style={{position: 'absolute', inset: 0, opacity: entra * (1 - chau), transform: `perspective(2200px) translateX(${d * 1120}px) translateY(${(1 - entra) * 160 - chau * 240}px) rotateY(${d * -28}deg)`}}>
						{p}
					</div>
				);
			})}
		</>
	);
};

// Lupa del comienzo: busca sobre el pueblo y no se decide.
const Lupa: React.FC<{frame: number}> = ({frame}) => {
	const op = interpolate(frame, [CASA - 16, CASA - 6], [1, 0], fijo);
	if (op <= 0) return null;
	const x = 560 + Math.sin(frame * 0.075 + 0.4) * 270;
	const y = 1130 + Math.sin(frame * 0.125) * 150;
	return (
		<svg width={420} height={420} viewBox="0 0 115 115" style={{position: 'absolute', left: x - 168, top: y - 168, overflow: 'visible', opacity: op, rotate: `${Math.sin(frame * 0.07) * 7}deg`, filter: `drop-shadow(0 34px 26px ${alfa(SOMBRA, 0.42)})`}}>
			<path d="M73 73 L102 102" stroke={C.hondo} strokeWidth="12" strokeLinecap="round" />
			<circle cx="46" cy="46" r="38" fill={alfa(C.solClaro, 0.2)} stroke={C.tinta} strokeWidth="6" />
			<path d="M20 42 A27 27 0 0 1 40 20" fill="none" stroke={alfa(C.blanco, 0.85)} strokeWidth="5" strokeLinecap="round" />
		</svg>
	);
};

// ---- Entrás, elegís tu pueblo y listo: dibujo ilustrativo del sitio ----
const LISTA = ['Du Graty', 'Santa Sylvina', 'Charata', 'Villa Ángela', 'Las Breñas', 'General Pinedo', 'Hermoso Campo'];
const ELIGE = 2;
const Telefono: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < ENTRAS - 4 || frame > PREGUNTA + 14) return null;
	const e = spring({frame: frame - ENTRAS, fps, config: {damping: 17, mass: 0.7}});
	const s = interpolate(frame, [PREGUNTA - 4, PREGUNTA + 10], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	const velo = interpolate(frame, [ENTRAS - 4, ENTRAS + 10, PREGUNTA - 2, PREGUNTA + 12], [0, 1, 1, 0], fijo);
	const TOCA = ENTRAS + 44;
	const pasa = interpolate(frame, [TOCA + 8, TOCA + 20], [0, 1], {...fijo, easing: suave});
	const dedo = interpolate(frame, [ENTRAS + 22, TOCA - 2], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
	const onda = interpolate(frame, [TOCA, TOCA + 14], [0, 1], fijo);
	const inclina = interpolate(frame, [ENTRAS, PREGUNTA], [9, -9]);
	const W = 620;
	const FILA = 112;
	const EP = 0.88;
	const cab: React.CSSProperties = {height: 216, boxSizing: 'border-box', paddingTop: 56, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `linear-gradient(160deg, ${mezcla(C.naranja, C.sol, 0.45)}, ${C.naranja})`};
	return (
		<>
			<AbsoluteFill style={{backdropFilter: `blur(${velo * 9}px)`, background: `radial-gradient(1200px 1500px at 30% 20%, ${alfa(C.arena, 0.72)}, ${alfa(mezcla(C.arena, C.naranja, 0.42), 0.6)})`, opacity: velo}} />
			<div style={{position: 'absolute', left: (ANCHO - W) / 2, top: 590, width: W, height: 1070, opacity: Math.min(1, e * 1.5) * (1 - s), transform: `perspective(2200px) translateY(${(1 - e) * 420 + s * 300}px) rotateY(${inclina}deg)`}}>
				<div style={{position: 'absolute', inset: 0, borderRadius: 74, background: C.tinta, boxShadow: `${-inclina * 1.6}px 12px 0 ${mezcla(C.tinta, C.ladrillo, 0.35)}, 0 60px 90px ${alfa(C.tinta, 0.42)}`}} />
				<div style={{position: 'absolute', inset: 18, borderRadius: 58, overflow: 'hidden', background: C.arena}}>
					<div style={{position: 'absolute', inset: 0, translate: `${-pasa * 100}% 0px`}}>
						<div style={cab}>
							<div style={{background: C.blanco, borderRadius: 60, padding: '16px 30px'}}>
								<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 74, display: 'block'}} />
							</div>
						</div>
						{LISTA.map((n, i) => {
							const r = rebote(frame - ENTRAS - 6 - i * 2);
							const on = i === ELIGE && frame >= TOCA;
							return (
								<div key={n} style={{position: 'absolute', left: 22, right: 22, top: 234 + i * FILA, height: FILA - 14, borderRadius: 28, background: on ? C.naranja : C.blanco, display: 'flex', alignItems: 'center', gap: 20, padding: '0 26px', fontFamily: TITULO, fontWeight: 800, fontSize: 46, letterSpacing: -1, color: C.tinta, scale: String(Math.min(r, on ? 1 - 0.05 * Math.sin(Math.PI * onda) : r)), boxShadow: `0 8px 18px ${alfa(SOMBRA, 0.14)}`}}>
									<svg width={40} height={56} viewBox="0 0 100 140">
										<path d="M50 138 C46 118 6 88 6 48 A44 44 0 0 1 94 48 C94 88 54 118 50 138 Z" fill={on ? C.tinta : C.hondo} />
										<circle cx="50" cy="48" r="20" fill={C.blanco} />
									</svg>
									{n}
								</div>
							);
						})}
					</div>
					<div style={{position: 'absolute', inset: 0, translate: `${(1 - pasa) * 100}% 0px`}}>
						<div style={{...cab, fontFamily: TITULO, fontWeight: 800, fontSize: 72, letterSpacing: -1.5, color: C.tinta}}>{LISTA[ELIGE]}</div>
						{([[0, 0], [1, 4], [4, 0], [5, 0], [2, 1], [3, 2]] as [Rubro, number][]).map(([c, v], i) => (
							<div key={i} style={{position: 'absolute', left: 20 + (i % 2) * (AW * EP + 16), top: 236 + Math.floor(i / 2) * (AH * EP + 16), width: AW, height: AH, transformOrigin: '0 0', scale: String(EP)}}>
								<Aviso cat={c} v={v} sombra={`0 8px 18px ${alfa(SOMBRA, 0.18)}`} />
							</div>
						))}
					</div>
					<div style={{position: 'absolute', top: 14, left: '50%', marginLeft: -65, width: 130, height: 28, borderRadius: 14, background: C.tinta}} />
				</div>
				{/* Toque */}
				<div style={{position: 'absolute', left: mez(W + 60, 430, dedo) - 60, top: mez(1000, 18 + 234 + ELIGE * FILA + 49, dedo) - 60, width: 120, height: 120, opacity: dedo * (1 - pasa)}}>
					<div style={{position: 'absolute', inset: 0, borderRadius: 60, border: `8px solid ${C.hondo}`, boxSizing: 'border-box', scale: String(0.5 + onda * 1.3), opacity: onda > 0 ? 1 - onda : 0}} />
					<div style={{position: 'absolute', inset: 22, borderRadius: 40, background: alfa(C.tinta, 0.72), border: `6px solid ${C.blanco}`, scale: String(frame >= TOCA && frame < TOCA + 6 ? 0.8 : 1), boxShadow: `0 14px 24px ${alfa(SOMBRA, 0.4)}`}} />
				</div>
			</div>
		</>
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
