import {fuentesListas} from './fuentes';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, TEXTO, TITULO, alfa, mezcla} from './marca';
import {ANCHO, Camara, DG, LngLat, Toma, VA, Vuelo, alturaProvincia, crearRecorrido, proyectar} from './camara';
import {MESA, Pin, SOMBRA, fijo, tituloGrande} from './AlquileresMuestra';
import {Mapa, Titulo, sombraPin} from './PorQueNace';
import {Escena3D, Estado, Pieza} from './Escena3D';
import {LOTEOS, PAGO} from './piezasLoteos';
import {REGIONALES, SUDOESTE, mover, rebote} from './TodoEnUnLugar';

void fuentesListas;

// Guion, en cuadros. Los textos, los precios y las condiciones son los de Ivan.
const PLATA = 24; // pero no tenés toda la plata junta
const MAPA = 96; // hay loteos que financian
const DUGRATY = 168;
const CUOTAS = DUGRATY + 1 + PAGO; // la mitad de entrega y 18 cuotas
const VILLA = 366;
const BRENAS = 490;
const FIRMAR = 624; // la mensura
const PAPELES = 704;
const PREGUNTA = 776;
const CIERRE = 868;
export const DURACION_TERRENO = CIERRE + 74; // 942 = 31,4 s a 30 fps

const LB: LngLat = [-61.0817, -27.0897];
const ESCALA = 7.8;

type Pueblo = {id: keyof typeof LOTEOS; nombre: string; c: LngLat; b: number; desde: number; hasta: number; que: string; donde: string; antes?: string; precio: string; letra: number; despues?: string; pago: number};
// El lugar en el mapa es ilustrativo: solo dice "acceso sur" (la ruta verde) y "zona norte". De Don Jara no se sabe la ubicación.
const PUEBLOS: Pueblo[] = [
	{id: 'dugraty', nombre: 'Du Graty', c: mover(DG, 430, -1500), b: -12, desde: DUGRATY, hasta: VILLA, que: 'Un terreno', donde: 'Sobre el acceso sur', precio: '$7 millones', letra: 140, pago: CUOTAS},
	{id: 'villa', nombre: 'Villa Ángela', c: mover(VA, 150, 1500), b: 14, desde: VILLA, hasta: BRENAS, que: 'Lotes desde 300 metros', donde: 'Zona norte', antes: 'a', precio: '$6 millones', letra: 140, pago: VILLA + 52},
	{id: 'brenas', nombre: 'Las Breñas', c: mover(LB, 250, 900), b: -14, desde: BRENAS, hasta: FIRMAR, que: 'Lotes de 11 por 20', donde: 'Loteo Don Jara', antes: 'desde', precio: '$6 millones y medio', letra: 88, despues: 'de contado', pago: BRENAS + 62},
];

const SITIO = [mover(DG, -600, 700), mover(DG, -600, -250), mover(DG, 350, -250), mover(DG, 350, 700)];
const TOMAS: Toma[] = [
	{f: 48, c: SITIO[0], z: 16.66, p: 57, b: -10, gb: 0.2, gz: 0.002, cy: 1200},
	{f: 132, c: SUDOESTE, z: 9.04, p: 42, b: -3, gb: 0.1, gz: 0.0012, cy: 1010},
	...PUEBLOS.map((p, i): Toma => ({f: (p.desde + p.hasta) / 2, c: p.c, z: 16.14, p: 53, b: p.b, gb: i % 2 ? -0.2 : 0.16, gz: 0.0012, cy: i ? 905 : 850})),
	...[1, 2, 3].map((i): Toma => ({f: [FIRMAR, PAPELES, PREGUNTA][i - 1] + 40, c: SITIO[i], z: 16.6, p: 57, b: [-10, 9, -9][i - 1], gb: i % 2 ? 0.2 : -0.2, gz: 0.002, cy: 1230})),
	{f: CIERRE + 36, c: SUDOESTE, z: 9.06, p: 42, b: 0, gb: 0.03, gz: 0.0005, cy: 990},
];
const VUELOS: Vuelo[] = [
	[MAPA - 14, MAPA + 14, 99],
	[DUGRATY - 16, DUGRATY + 14, 99],
	[VILLA - 14, VILLA + 14, 11],
	[BRENAS - 14, BRENAS + 14, 10.2],
	[FIRMAR - 14, FIRMAR + 14, 10.2],
	[PAPELES - 9, PAPELES + 9, 16.1],
	[PREGUNTA - 9, PREGUNTA + 9, 16.1],
	[CIERRE - 14, CIERRE + 14, 99],
];
const {camara} = crearRecorrido(TOMAS, VUELOS);

// Cada maqueta con su sitio y los cuadros en que está parada.
type Turno = Pieza & {a: number; b: number; vaiven: number};
const PIEZAS: Turno[] = [
	{id: 'quiero', c: SITIO[0], escala: 5.7, a: -20, b: MAPA + 4, vaiven: 10},
	...PUEBLOS.map((p) => ({id: p.id, c: p.c, escala: ESCALA, a: p.desde + 1, b: p.hasta + 2, vaiven: 13})),
	{id: 'mensura', c: SITIO[1], escala: 5.7, a: FIRMAR - 3, b: PAPELES + 5, vaiven: 9},
	{id: 'papeles', c: SITIO[2], escala: 5.7, a: PAPELES - 5, b: PREGUNTA + 5, vaiven: 9},
	{id: 'pregunta', c: SITIO[3], escala: 5.7, a: PREGUNTA - 5, b: CIERRE + 4, vaiven: 12},
].map((p) => ({...p, giro: 0, crear: LOTEOS[p.id as keyof typeof LOTEOS]}));
const PLANOS = ['las-brenas'];

export const TerrenoEnCuotas: React.FC = () => {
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
			<Mapa frame={frame} cam={cam} mover={camara} extra={PLANOS} resalte="resalte-du-graty-sur" />
			<Escena3D cam={cam} piezas={PIEZAS} estado={estado} />
			<PinesPueblos frame={frame} cam={cam} />
			<Encabezado frame={frame} />

			<Titulo frame={frame} desde={-20} hasta={MAPA} letra={106}>
				<span style={{whiteSpace: 'nowrap'}}>¿Querés {naranja('tu terreno')}</span>
			</Titulo>
			<Titulo frame={frame} desde={PLATA} hasta={MAPA} letra={84}>
				<span style={{display: 'block', paddingTop: 142}}>
					pero no tenés
					<br />
					{naranja('toda la plata junta?')}
				</span>
			</Titulo>
			<Titulo frame={frame} desde={MAPA + 2} hasta={DUGRATY} letra={118}>
				Hay loteos
				<br />
				{naranja('que financian.')}
			</Titulo>
			{PUEBLOS.map((p) => (
				<Nombre key={p.nombre} frame={frame} p={p} />
			))}
			{PUEBLOS.map((p) => (
				<Tarjeta key={p.nombre} frame={frame} p={p} />
			))}
			<Titulo frame={frame} desde={FIRMAR + 2} hasta={PREGUNTA + 1} letra={80}>
				<span style={{whiteSpace: 'nowrap'}}>Antes de firmar, pedí ver</span>
			</Titulo>
			<Titulo frame={frame} desde={FIRMAR + 12} hasta={PAPELES + 1} letra={136}>
				<span style={{display: 'block', paddingTop: 108}}>{naranja('la mensura')}</span>
			</Titulo>
			<Titulo frame={frame} desde={PAPELES + 2} hasta={PREGUNTA + 1} letra={136}>
				<span style={{display: 'block', paddingTop: 108}}>{naranja('y los papeles.')}</span>
			</Titulo>
			<Titulo frame={frame} desde={PREGUNTA + 2} hasta={CIERRE} letra={100}>
				¿En tu pueblo
				<br />
				{naranja('hay loteos nuevos?')}
			</Titulo>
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

// Precio y condiciones, tal cual los escribió Ivan. No se muestra ningún total calculado.
const Tarjeta: React.FC<{frame: number; p: Pueblo}> = ({frame, p}) => {
	const {fps} = useVideoConfig();
	const desde = p.desde + 14;
	if (frame < desde || frame > p.hasta) return null;
	const e = spring({frame: frame - desde, fps, config: {damping: 16, mass: 0.7}});
	const s = interpolate(frame, [p.hasta - 9, p.hasta - 1], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	const salta = spring({frame: frame - desde - 6, fps, config: {damping: 11, mass: 0.6}});
	const abre = spring({frame: frame - p.pago, fps, config: {damping: 18, mass: 0.6}});
	const cuotas = p.id === 'dugraty';
	const alto = cuotas ? 216 : 112;
	const chico: React.CSSProperties = {fontSize: 54, letterSpacing: -1, color: C.tinta, whiteSpace: 'nowrap'};
	return (
		<div style={{position: 'absolute', left: 60, right: 60, bottom: 268, opacity: Math.min(1, e * 1.4) * (1 - s), transform: `perspective(1500px) translateY(${(1 - e) * 180 + s * 90}px) rotateX(${(1 - e) * 28 - s * 10}deg) rotateY(${interpolate(frame, [desde, p.hasta], [2.2, -2.2])}deg)`, transformOrigin: '50% 100%'}}>
			<div style={{background: C.blanco, borderRadius: 44, padding: '30px 44px 34px', boxShadow: `0 10px 0 ${C.hondo}, 0 44px 70px ${alfa(SOMBRA, 0.42)}`}}>
				<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, minHeight: 72}}>
					<div style={{fontFamily: TITULO, fontWeight: 800, fontSize: 50, lineHeight: 1.12, letterSpacing: -1.4, color: C.tinta, whiteSpace: 'nowrap'}}>{p.que}</div>
					<div style={{display: 'flex', alignItems: 'center', gap: 12, background: mezcla(C.monte, C.blanco, 0.84), borderRadius: 22, padding: '12px 20px', fontWeight: 700, fontSize: 34, lineHeight: 1.15, color: C.monte, whiteSpace: 'nowrap'}}>
						<Chinche lado={24} color={C.monte} />
						{p.donde}
					</div>
				</div>
				<div style={{marginTop: 6, color: C.hondo, fontFamily: TITULO, fontWeight: 800, scale: String(Math.max(0, salta)), transformOrigin: '0% 70%'}}>
					{p.despues ? <div style={{...chico, lineHeight: 1.1, marginTop: 8}}>{p.antes}</div> : null}
					<div style={{display: 'flex', alignItems: 'baseline', gap: 22}}>
						{p.antes && !p.despues ? <span style={chico}>{p.antes}</span> : null}
						<span style={{fontSize: p.letra, lineHeight: 1.1, letterSpacing: -p.letra / 32, whiteSpace: 'nowrap'}}>{p.precio}</span>
					</div>
					{p.despues ? <div style={{...chico, lineHeight: 1.2, marginBottom: 6}}>{p.despues}</div> : null}
				</div>
				<div style={{height: Math.min(1.04, abre) * alto, overflow: 'hidden', opacity: Math.min(1, abre * 1.3)}}>
					{cuotas ? (
						<Pago frame={frame} />
					) : (
						<div style={{marginTop: 20, height: 92, borderRadius: 26, background: C.naranja, color: C.tinta, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITULO, fontWeight: 800, fontSize: 52, letterSpacing: -1.2, whiteSpace: 'nowrap'}}>
							{p.id === 'villa' ? 'Con financiación en pesos' : 'Y también financia'}
						</div>
					)}
				</div>
			</div>
		</div>
	);
};

// La mitad de entrega y 18 cuotas de 200 mil: los casilleros se llenan junto con las baldosas del lote.
const Pago: React.FC<{frame: number}> = ({frame}) => {
	const otra = interpolate(frame, [CUOTAS + 16, CUOTAS + 26], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
	const bloque: React.CSSProperties = {height: 196, borderRadius: 26, boxSizing: 'border-box', fontFamily: TITULO, fontWeight: 800, letterSpacing: -1.2, whiteSpace: 'nowrap', display: 'flex', flexDirection: 'column', justifyContent: 'center'};
	return (
		<div style={{display: 'flex', gap: 18, marginTop: 20}}>
			<div style={{...bloque, width: 300, background: C.hondo, color: C.blanco, alignItems: 'center', fontSize: 50, lineHeight: 1.12}}>
				<span style={{fontSize: 66}}>La mitad</span>
				<span>de entrega</span>
			</div>
			<div style={{...bloque, flex: 1, background: mezcla(C.solClaro, C.blanco, 0.35), color: C.tinta, padding: '0 30px', opacity: otra, translate: `${(1 - otra) * 60}px 0px`}}>
				<span style={{fontSize: 50, lineHeight: 1.1}}>
					y <span style={{fontSize: 66, color: C.hondo}}>18 cuotas</span>
				</span>
				<span style={{fontSize: 50, lineHeight: 1.1}}>de $200 mil</span>
				<div style={{display: 'flex', gap: 6, marginTop: 14}}>
					{Array.from({length: 18}, (_, i) => (
						<div key={i} style={{flex: 1, height: 22, borderRadius: 6, background: frame >= CUOTAS + 25 + i * 2.2 ? C.hondo : mezcla(C.solClaro, C.naranja, 0.35)}} />
					))}
				</div>
			</div>
		</div>
	);
};

const PinesPueblos: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	const lejos = interpolate(cam.zoom, [10.4, 11.4], [1, 0], fijo);
	if (lejos <= 0 || (frame > DUGRATY + 10 && frame < CIERRE - 10)) return null;
	const etapa = frame < DUGRATY + 11 ? MAPA : CIERRE;
	const escala = interpolate(cam.zoom, [9, 14], [0.8, 1.45], fijo);
	const piso = alturaProvincia(cam.zoom);
	const salto = (x: number) => (x > 0 ? Math.abs(Math.sin(x * 0.24)) * Math.exp(-x * 0.1) * 40 : 0);
	const lista = REGIONALES.map((p, i) => {
		const c: LngLat = [p.lng, p.lat];
		const destacado = PUEBLOS.some((x) => p.nombre.endsWith(x.nombre));
		const t = frame - etapa - 6 - i * 2;
		return {...p, i, destacado, e: escala * (destacado ? 1 : 0.72), crece: rebote(t), base: proyectar(cam, c, piso), sombra: sombraPin(cam, c, escala, piso), pique: salto(t)};
	})
		.filter((p) => p.crece > 0)
		.sort((a, b) => a.base.y - b.base.y);
	return (
		<div style={{opacity: lejos}}>
			{lista.map((p) => (
				<Pin key={p.nombre} i={p.i} base={p.base} sombra={p.sombra} pique={p.pique} escala={p.e * p.crece} destacado={p.destacado} />
			))}
			{lista.map((p) => {
				const letra = p.destacado ? 36 : 28;
				const largo = p.nombre.length * letra * 0.58 + 30;
				const alto = letra * 1.25 + 12;
				const x = p.lado === 2 ? p.base.x - largo / 2 : p.lado === 1 ? p.base.x + 44 * p.e : p.lado === -1 ? p.base.x - 44 * p.e - largo : p.base.x - 24;
				const y = p.lado === 0 ? p.base.y + 14 : p.lado === 2 ? p.base.y - 140 * p.e - alto - 4 : p.base.y - 84 * p.e - alto / 2;
				return (
					<div key={p.nombre} style={{position: 'absolute', left: x, top: y, width: largo, height: alto, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, p.crece), whiteSpace: 'nowrap', background: C.blanco, borderRadius: 14, fontFamily: TITULO, fontWeight: 800, fontSize: letra, lineHeight: 1.15, color: C.tinta, boxShadow: `0 3px 0 ${mezcla(C.arena, C.ladrillo, 0.25)}, 0 14px 26px ${alfa(SOMBRA, 0.3)}`}}>
						{p.nombre}
					</div>
				);
			})}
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
