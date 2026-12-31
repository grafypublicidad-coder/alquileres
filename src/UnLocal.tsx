import {fuentesListas} from './fuentes';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, TEXTO, TITULO, alfa, mezcla} from './marca';
import {ANCHO, CH, Camara, DG, LngLat, Toma, VA, Vuelo, alturaProvincia, crearRecorrido, proyectar} from './camara';
import {MESA, Pin, SOMBRA, fijo, tituloGrande} from './AlquileresMuestra';
import {Mapa, Titulo, sombraPin} from './PorQueNace';
import {Escena3D, Estado, Pieza} from './Escena3D';
import {LOCALES_VIDEO} from './piezasLocales';
import {REGIONALES, SUDOESTE, mover, rebote} from './TodoEnUnLugar';

void fuentesListas;

// Guion, en cuadros. Los textos y los precios son los de Ivan.
const MIRA = 70; // mirá lo que se pide
const HERMOSO = 144;
const BRENAS = 250;
const CHARATA = 356;
const VILLA = 480;
const SUMA = 586; // con eso ya sabés
const RUBROS_ = [680, 722, 764]; // peluquería, kiosco, verdulería
const FALTA = 814;
const CONTANOS = FALTA + 42;
const CIERRE = 906;
export const DURACION_LOCAL = CIERRE + 72; // 978 = 32,6 s a 30 fps

const HC: LngLat = [-61.3442, -27.6083];
const LB: LngLat = [-61.0817, -27.0897];
const ESCALA = 7.8;

// General Vedia corre con rumbo 37,5°. El local se apoya sobre la calle, con el frente hacia ella.
// El lugar sobre la calle es ilustrativo: el texto no dice a qué altura queda.
const RUMBO = -52.5;
const enVedia = mover(LB, -593, 421);
const haciaAtras = (m: number) => mover(enVedia, Math.sin((RUMBO * Math.PI) / 180) * m, Math.cos((RUMBO * Math.PI) / 180) * m);

type Pueblo = {id: keyof typeof LOCALES_VIDEO; nombre: string; precio: number; c: LngLat; b: number; desde: number; hasta: number; que: React.ReactNode; donde?: string};
const PUEBLOS: Pueblo[] = [
	{id: 'hermoso', nombre: 'Hermoso Campo', precio: 200, c: HC, b: -14, desde: HERMOSO, hasta: BRENAS, que: 'Un local comercial'},
	{id: 'brenas', nombre: 'Las Breñas', precio: 350, c: haciaAtras(39 * ESCALA + 22), b: RUMBO, desde: BRENAS, hasta: CHARATA, que: 'Un local', donde: 'Sobre calle Vedia'},
	{id: 'charata', nombre: 'Charata', precio: 400, c: CH, b: 14, desde: CHARATA, hasta: VILLA, que: <>Un salón de 4 por 10<br />con habitación y baño</>, donde: 'Barrio Arrudi'},
	{id: 'villa', nombre: 'Villa Ángela', precio: 450, c: VA, b: -16, desde: VILLA, hasta: SUMA, que: 'Un local comercial'},
];

const SITIO = [mover(DG, -600, 700), mover(DG, -600, -250), mover(DG, 350, -250), mover(DG, 350, 700), mover(DG, -600, 700)];
const TOMAS: Toma[] = [
	{f: 36, c: SITIO[0], z: 16.66, p: 57, b: -10, gb: 0.2, gz: 0.002, cy: 1200},
	{f: 112, c: SUDOESTE, z: 9.04, p: 42, b: -3, gb: 0.1, gz: 0.0012, cy: 1010},
	...PUEBLOS.map((p, i): Toma => ({f: (p.desde + p.hasta) / 2 + 6, c: p.c, z: 16.16, p: 56, b: p.b, gb: i === 1 ? 0.08 : i % 2 ? -0.2 : 0.2, gz: 0.0022, cy: 980})),
	{f: SUMA + 50, c: [-61.03, -27.4], z: 9.36, p: 42, b: 2, gb: -0.08, gz: 0.0012, cy: 1140},
	...[1, 2, 3].map((i): Toma => ({f: RUBROS_[i - 1] + 22, c: SITIO[i], z: 16.66, p: 57, b: [-10, 9, -9][i - 1], gb: i % 2 ? 0.2 : -0.2, gz: 0.002, cy: 1180})),
	{f: FALTA + 46, c: SITIO[4], z: 16.5, p: 57, b: 8, gb: -0.16, gz: 0.0012, cy: 1175},
	{f: CIERRE + 36, c: SUDOESTE, z: 9.06, p: 42, b: 0, gb: 0.03, gz: 0.0005, cy: 990},
];
const VUELOS: Vuelo[] = [
	[MIRA - 14, MIRA + 14, 99],
	[HERMOSO - 16, HERMOSO + 14, 99],
	[BRENAS - 14, BRENAS + 14, 10.2],
	[CHARATA - 14, CHARATA + 13, 11.2],
	[VILLA - 14, VILLA + 14, 10.2],
	[SUMA - 14, SUMA + 15, 99],
	[RUBROS_[0] - 16, RUBROS_[0] + 9, 99],
	[RUBROS_[1] - 8, RUBROS_[1] + 8, 16.2],
	[RUBROS_[2] - 8, RUBROS_[2] + 8, 16.2],
	[FALTA - 8, FALTA + 9, 16.1],
	[CIERRE - 14, CIERRE + 14, 99],
];
const {camara} = crearRecorrido(TOMAS, VUELOS);

// Cada maqueta con su sitio y los cuadros en que está parada.
type Turno = Pieza & {a: number; b: number; vaiven: number};
const PIEZAS: Turno[] = [
	{id: 'abrir', c: SITIO[0], escala: 5.7, a: -20, b: MIRA + 4, vaiven: 10},
	...PUEBLOS.map((p) => ({id: p.id, c: p.c, escala: ESCALA, a: p.desde + 1, b: p.hasta + 2, vaiven: p.id === 'brenas' ? 4 : 10})),
	...(['peluqueria', 'kiosco', 'verduleria'] as const).map((id, i) => ({id, c: SITIO[i + 1], escala: 5.7, a: RUBROS_[i] - 5, b: (RUBROS_[i + 1] ?? FALTA) + 5, vaiven: 9})),
	{id: 'falta', c: SITIO[4], escala: 5.7, a: FALTA - 5, b: CIERRE + 4, vaiven: 10},
].map((p) => ({...p, giro: 0, crear: LOCALES_VIDEO[p.id as keyof typeof LOCALES_VIDEO]}));
const PLANOS = ['las-brenas', 'hermoso-campo'];

export const UnLocal: React.FC = () => {
	const frame = useCurrentFrame();
	const cam = camara(frame);
	const estado = (q: Pieza): Estado => {
		const p = q as Turno;
		if (frame < p.a || frame > p.b) return null;
		const chau = interpolate(frame, [p.b - 11, p.b - 3], [1, 0], fijo);
		const signo = PIEZAS.indexOf(p) % 2 ? 1 : -1;
		return {crece: rebote(frame - p.a) * chau, sube: 0, giro: -cam.bearing + interpolate(frame, [Math.max(0, p.a), p.b], [signo * p.vaiven, -signo * p.vaiven]), t: frame - Math.max(0, p.a)};
	};
	const naranja = (t: React.ReactNode) => <span style={{color: C.hondo, whiteSpace: 'nowrap'}}>{t}</span>;
	return (
		<AbsoluteFill style={{backgroundColor: MESA, fontFamily: TEXTO}}>
			<Mapa frame={frame} cam={cam} mover={camara} extra={PLANOS} resalte="resalte-las-brenas" />
			<Escena3D cam={cam} piezas={PIEZAS} estado={estado} />
			<PinesPueblos frame={frame} cam={cam} />
			<Encabezado frame={frame} />

			<Titulo frame={frame} desde={-20} hasta={MIRA} letra={128}>
				¿Querés abrir
				<br />
				{naranja('tu negocio?')}
			</Titulo>
			<Titulo frame={frame} desde={MIRA + 2} hasta={HERMOSO} letra={84}>
				Mirá {naranja('lo que se pide')}
				<br />
				por un local en la zona.
			</Titulo>
			{PUEBLOS.map((p) => (
				<Nombre key={p.nombre} frame={frame} p={p} />
			))}
			{PUEBLOS.map((p) => (
				<Tarjeta key={p.nombre} frame={frame} p={p} />
			))}
			<Titulo frame={frame} desde={SUMA + 2} hasta={RUBROS_[0] - 1} letra={88}>
				Con eso ya sabés
				<br />
				más o menos
				<br />
				{naranja('con cuánto arrancar.')}
			</Titulo>
			<Titulo frame={frame} desde={RUBROS_[0] + 1} hasta={RUBROS_[1] + 1} letra={124}>
				{naranja('Una peluquería,')}
			</Titulo>
			<Titulo frame={frame} desde={RUBROS_[1] + 2} hasta={RUBROS_[2] + 1} letra={140}>
				{naranja('un kiosco,')}
			</Titulo>
			<Titulo frame={frame} desde={RUBROS_[2] + 2} hasta={FALTA + 1} letra={124}>
				{naranja('una verdulería…')}
			</Titulo>
			<Titulo frame={frame} desde={FALTA + 2} hasta={CIERRE} letra={128}>
				¿Qué falta
				<br />
				{naranja('en tu pueblo?')}
			</Titulo>
			<Contanos frame={frame} />
			<Final frame={frame} />
			<div style={{position: 'absolute', right: 60, bottom: 200, fontSize: 24, lineHeight: 1, color: C.tinta, fontWeight: 500, background: alfa(C.blanco, 0.8), borderRadius: 10, padding: '8px 14px'}}>© OpenStreetMap</div>
		</AbsoluteFill>
	);
};

const Chinche: React.FC<{lado: number; color?: string}> = ({lado, color = C.tinta}) => (
	<svg width={lado} height={lado * 1.4} viewBox="0 0 100 140" style={{flexShrink: 0}}>
		<path d="M50 138 C46 118 6 88 6 48 A44 44 0 0 1 94 48 C94 88 54 118 50 138 Z" fill={color} />
		<circle cx="50" cy="48" r="20" fill={C.blanco} />
	</svg>
);

const Nombre: React.FC<{frame: number; p: Pueblo}> = ({frame, p}) => {
	const {fps} = useVideoConfig();
	const desde = p.desde + 1;
	if (frame < desde || frame > p.hasta) return null;
	const e = spring({frame: frame - desde, fps, config: {damping: 14, mass: 0.6}});
	const s = interpolate(frame, [p.hasta - 6, p.hasta], [0, 1], fijo);
	return (
		<div style={{position: 'absolute', top: 246, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: Math.min(1, e * 1.5) * (1 - s), transform: `perspective(1200px) translateY(${(1 - e) * 60 - s * 30}px) rotateX(${(1 - e) * -50}deg)`}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 26, background: `linear-gradient(180deg, ${mezcla(C.naranja, C.sol, 0.45)}, ${C.naranja})`, color: C.tinta, fontFamily: TITULO, fontWeight: 800, fontSize: 100, lineHeight: 1.1, letterSpacing: -2, padding: '14px 48px 22px 40px', borderRadius: 40, whiteSpace: 'nowrap', boxShadow: `0 10px 0 ${C.hondo}, 0 34px 56px ${alfa(SOMBRA, 0.36)}`}}>
				<Chinche lado={58} />
				{p.nombre}
			</div>
		</div>
	);
};

// El precio, tal cual lo escribió Ivan: "200 mil por mes".
const Tarjeta: React.FC<{frame: number; p: Pueblo}> = ({frame, p}) => {
	const {fps} = useVideoConfig();
	const desde = p.desde + 15;
	if (frame < desde || frame > p.hasta) return null;
	const e = spring({frame: frame - desde, fps, config: {damping: 16, mass: 0.7}});
	const s = interpolate(frame, [p.hasta - 9, p.hasta - 1], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	const cuenta = interpolate(frame, [desde + 8, desde + 24], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
	const salta = spring({frame: frame - desde - 6, fps, config: {damping: 11, mass: 0.6}});
	const g = frame - desde - 24;
	const golpe = g > 0 ? Math.exp(-g * 0.2) * Math.sin(g * 0.6) * 0.07 : 0;
	return (
		<div style={{position: 'absolute', left: 60, right: 60, bottom: 268, opacity: Math.min(1, e * 1.4) * (1 - s), transform: `perspective(1500px) translateY(${(1 - e) * 180 + s * 90}px) rotateX(${(1 - e) * 28 - s * 10}deg) rotateY(${interpolate(frame, [desde, p.hasta], [2.2, -2.2])}deg)`, transformOrigin: '50% 100%'}}>
			<div style={{background: C.blanco, borderRadius: 44, padding: '30px 44px 34px', boxShadow: `0 10px 0 ${C.hondo}, 0 44px 70px ${alfa(SOMBRA, 0.42)}`}}>
				<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, minHeight: 72}}>
					<div style={{fontFamily: TITULO, fontWeight: 800, fontSize: 54, lineHeight: 1.12, letterSpacing: -1.2, color: C.tinta, whiteSpace: 'nowrap'}}>{p.que}</div>
					{p.donde ? (
						<div style={{display: 'flex', alignItems: 'center', gap: 14, background: mezcla(C.monte, C.blanco, 0.84), borderRadius: 22, padding: '12px 22px', fontWeight: 700, fontSize: 36, lineHeight: 1.15, color: C.monte, whiteSpace: 'nowrap'}}>
							<Chinche lado={24} color={C.monte} />
							{p.donde === 'Barrio Arrudi' ? <span>Barrio<br />Arrudi</span> : p.donde}
						</div>
					) : null}
				</div>
				<div style={{display: 'flex', alignItems: 'baseline', gap: 24, marginTop: 6, color: C.hondo, fontFamily: TITULO, fontWeight: 800, scale: String(Math.max(0, salta) + golpe), transformOrigin: '0% 70%'}}>
					<span style={{fontSize: 156, lineHeight: 1.08, letterSpacing: -5, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>${Math.round(p.precio * cuenta)} mil</span>
					<span style={{fontSize: 56, whiteSpace: 'nowrap', letterSpacing: -1, color: C.tinta}}>por mes</span>
				</div>
			</div>
		</div>
	);
};

const PinesPueblos: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	const lejos = interpolate(cam.zoom, [10.4, 11.4], [1, 0], fijo);
	const etapa = frame < HERMOSO + 10 ? MIRA : frame >= CIERRE - 10 ? CIERRE : SUMA;
	if (lejos <= 0 || (frame > HERMOSO + 10 && frame < SUMA)) return null;
	const suma = etapa === SUMA;
	const escala = interpolate(cam.zoom, [9, 14], [0.8, 1.45], fijo);
	const piso = alturaProvincia(cam.zoom);
	const salto = (x: number) => (x > 0 ? Math.abs(Math.sin(x * 0.24)) * Math.exp(-x * 0.1) * 40 : 0);
	const lista = REGIONALES.map((p, i) => {
		const c: LngLat = [p.lng, p.lat];
		const n = PUEBLOS.findIndex((x) => x.nombre === p.nombre);
		// Al sumar, los cuatro precios aparecen en el orden en que se contaron.
		const t = frame - etapa - (suma ? 8 + n * 8 : 6 + i * 2);
		return {...p, n, i, destacado: n >= 0, e: escala * (n >= 0 ? 1 : 0.72), crece: rebote(t), base: proyectar(cam, c, piso), sombra: sombraPin(cam, c, escala, piso), pique: salto(t)};
	})
		// Con los precios a la vista quedan solo los cuatro pueblos: así no se cruzan carteles.
		.filter((p) => p.crece > 0 && (!suma || p.destacado))
		.sort((a, b) => a.base.y - b.base.y);
	return (
		<div style={{opacity: lejos}}>
			{lista.map((p) => (
				<Pin key={p.nombre} i={p.i} base={p.base} sombra={p.sombra} pique={p.pique} escala={p.e * p.crece} destacado={p.destacado} />
			))}
			{lista.map((p) => {
				const precio = suma && p.destacado;
				const letra = p.destacado ? 34 : 28;
				const largo = Math.max(p.nombre.length * letra * 0.58 + 30, precio ? 296 : 0);
				const alto = letra * 1.25 + 12 + (precio ? 66 : 0);
				const lado = precio && p.nombre === 'Villa Ángela' ? 2 : p.lado;
				const x = lado === 2 ? p.base.x - largo / 2 : lado === 1 ? p.base.x + (precio ? 58 : 44) * p.e : lado === -1 ? p.base.x - (precio ? 58 : 44) * p.e - largo : p.base.x - 24;
				const y = lado === 0 ? p.base.y + 14 : lado === 2 ? p.base.y - 140 * p.e - alto - 4 : p.base.y - 84 * p.e - alto / 2;
				return (
					<div key={p.nombre} style={{position: 'absolute', left: x, top: y, width: largo, height: alto, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, p.crece), scale: precio ? String(p.crece) : undefined, whiteSpace: 'nowrap', background: C.blanco, borderRadius: precio ? 22 : 14, fontFamily: TITULO, fontWeight: 800, fontSize: letra, lineHeight: 1.15, color: C.tinta, boxShadow: `0 ${precio ? 6 : 3}px 0 ${precio ? C.hondo : mezcla(C.arena, C.ladrillo, 0.25)}, 0 14px 26px ${alfa(SOMBRA, 0.3)}`}}>
						{p.nombre}
						{precio ? <span style={{fontSize: 62, lineHeight: 1.05, letterSpacing: -2, color: C.hondo}}>${PUEBLOS[p.n].precio} mil</span> : null}
					</div>
				);
			})}
		</div>
	);
};

// Contanos: un comentario que se está escribiendo.
const COMENTARIO = 'En mi pueblo falta…';
const Contanos: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < CONTANOS || frame > CIERRE) return null;
	const e = spring({frame: frame - CONTANOS, fps, config: {damping: 14, mass: 0.6}});
	const s = interpolate(frame, [CIERRE - 8, CIERRE], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	const n = Math.round(interpolate(frame, [CONTANOS + 9, CONTANOS + 27], [0, COMENTARIO.length], fijo));
	return (
		<div style={{position: 'absolute', left: 90, right: 90, bottom: 276, opacity: Math.min(1, e * 1.4) * (1 - s), transform: `perspective(1500px) translateY(${(1 - e) * 160 + s * 80}px) rotateX(${(1 - e) * 28}deg) rotateY(${interpolate(frame, [CONTANOS, CIERRE], [2, -2])}deg)`, transformOrigin: '50% 100%'}}>
			<div style={{background: C.blanco, borderRadius: 48, padding: '26px 40px 38px', boxShadow: `0 10px 0 ${C.hondo}, 0 44px 70px ${alfa(SOMBRA, 0.42)}`}}>
				<div style={{fontFamily: TITULO, fontWeight: 800, fontSize: 124, lineHeight: 1.1, letterSpacing: -3, color: C.hondo, textAlign: 'center'}}>Contanos.</div>
				<div style={{marginTop: 20, height: 92, borderRadius: 46, background: C.arena, display: 'flex', alignItems: 'center', padding: '0 14px 0 36px', fontWeight: 500, fontSize: 42, color: C.gris}}>
					<span style={{whiteSpace: 'pre'}}>{COMENTARIO.slice(0, n)}</span>
					<span style={{width: 4, height: 46, marginLeft: 5, borderRadius: 2, background: C.hondo, opacity: Math.floor(frame / 8) % 2 ? 0.15 : 1}} />
					<span style={{flex: 1}} />
					<div style={{width: 66, height: 66, borderRadius: 33, background: C.naranja, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
						<svg width={36} height={36} viewBox="0 0 36 36">
							<path d="M4 6 L33 18 L4 30 L9 18 Z" fill={C.tinta} />
						</svg>
					</div>
				</div>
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

const Final: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < CIERRE) return null;
	const pie = spring({frame: frame - CIERRE - 2, fps, config: {damping: 16, mass: 0.7}});
	const texto = spring({frame: frame - CIERRE - 6, fps, config: {damping: 16, mass: 0.7}});
	return (
		<AbsoluteFill>
			<div style={{...tituloGrande, fontSize: 92, top: 190, opacity: Math.min(1, texto), translate: `0px ${(1 - texto) * 70}px`}}>
				Chaco Al Toque.
				<br />
				<span style={{color: C.hondo}}>Lo encontrás al toque.</span>
			</div>
			<div style={{position: 'absolute', bottom: 276, left: 60, right: 60, height: 292, background: C.blanco, borderRadius: 40, opacity: Math.min(1, pie * 1.4), transform: `perspective(1500px) translateY(${(1 - pie) * 160}px) rotateX(${(1 - pie) * 28}deg)`, transformOrigin: '50% 100%', boxShadow: `0 10px 0 ${C.hondo}, 0 44px 70px ${alfa(SOMBRA, 0.42)}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 184, maxWidth: ANCHO - 200, display: 'block'}} />
			</div>
			<div style={{position: 'absolute', left: 60, bottom: 200, fontSize: 24, lineHeight: 1, color: C.tinta, fontWeight: 500, background: alfa(C.blanco, 0.8), borderRadius: 10, padding: '8px 14px', opacity: Math.min(1, texto)}}>Fuente: avisos publicados</div>
		</AbsoluteFill>
	);
};
