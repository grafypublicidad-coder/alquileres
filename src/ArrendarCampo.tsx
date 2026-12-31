import {AbsoluteFill, Audio, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cine3D, TomaCine} from './Cine3D';
import {C, TEXTO, TITULO, alfa, mezcla} from './marca';
import {BLOQUE, coordenadas, eAlambrado, eBloque, eContrato, eDron, eEncuentran, eMapa, eMonte, eParaje, eTractor, eTranquera} from './piezasCine';

// Guion, en cuadros. Los textos grandes son los de Ivan; los tiempos siguen a la voz (herramientas/acomodar-voz.py).
const BUSCAS = 96;
const ZONA = 208;
const CONOCIDOS = ZONA + 92;
const PUBLICA = 396;
const HECTAREAS = PUBLICA + BLOQUE.hectareas;
const TIENE = PUBLICA + BLOQUE.tiene;
const AGUA = PUBLICA + BLOQUE.agua;
const ALAMBRADO = AGUA + 46;
const MONTE = ALAMBRADO + 42;
const PARAJE = MONTE + 46;
const ENCUENTRAN = PARAJE + 92;
const CONTRATO = ENCUENTRAN + 88;
const PREGUNTA = CONTRATO + 118;
const CIERRE = PREGUNTA + 96;
export const DURACION_ARRENDAR = CIERRE + 132;

const TOMAS: TomaCine[] = [
	{f: 0, id: 'dron', crear: eDron},
	{f: BUSCAS, id: 'tractor', crear: eTractor},
	{f: ZONA, id: 'mapa', crear: eMapa},
	{f: PUBLICA, id: 'bloque', crear: eBloque},
	{f: ALAMBRADO, id: 'alambrado', crear: eAlambrado},
	{f: MONTE, id: 'monte', crear: eMonte},
	{f: PARAJE, id: 'paraje', crear: eParaje},
	{f: ENCUENTRAN, id: 'encuentran', crear: eEncuentran},
	{f: CONTRATO, id: 'contrato', crear: eContrato},
	{f: PREGUNTA, id: 'tranquera', crear: eTranquera},
];

type Renglon = {t: string; l: number; r?: boolean; d?: number}; // l = letra, r = resaltado, d = demora
type Placa = {a: number; b: number; chico: string; r: Renglon[]};
const AVISO = 'Tu aviso dice';
const PLACAS: Placa[] = [
	{a: -20, b: BUSCAS, chico: 'Si tenés campo', r: [{t: '¿Tenés unas', l: 104}, {t: 'hectáreas', l: 186, r: true}, {t: 'que no trabajás?', l: 104, d: 34}]},
	{a: BUSCAS + 2, b: ZONA, chico: 'Si buscás campo', r: [{t: '¿O querés', l: 104}, {t: 'agrandarte', l: 168, r: true}, {t: 'y buscás un campo', l: 84, d: 38}, {t: 'para arrendar?', l: 84, d: 62}]},
	{a: ZONA + 2, b: CONOCIDOS, chico: 'Sudoeste del Chaco', r: [{t: 'En la zona hay', l: 104}, {t: 'de las', l: 104, d: 26}, {t: 'dos cosas,', l: 176, r: true, d: 36}]},
	{a: CONOCIDOS + 2, b: PUBLICA, chico: 'Hoy', r: [{t: 'pero se arregla', l: 104}, {t: 'casi siempre', l: 104, d: 28}, {t: 'por conocidos.', l: 134, r: true, d: 54}]},
	{a: PUBLICA + 2, b: HECTAREAS, chico: 'Ahora', r: [{t: 'En Chaco Al Toque', l: 100}, {t: 'podés publicar', l: 104, d: 34}, {t: 'tu campo', l: 184, r: true, d: 54}, {t: 'para arrendar', l: 92, d: 70}, {t: 'o vender,', l: 92, d: 94}]},
	{a: HECTAREAS + 2, b: TIENE, chico: AVISO, r: [{t: 'con cuántas', l: 104}, {t: 'hectáreas', l: 186, r: true}, {t: 'son,', l: 104, d: 28}]},
	{a: TIENE + 2, b: AGUA, chico: AVISO, r: [{t: 'qué tiene,', l: 172, r: true}]},
	{a: AGUA + 2, b: ALAMBRADO, chico: AVISO, r: [{t: 'si hay', l: 104}, {t: 'agua,', l: 210, r: true}]},
	{a: ALAMBRADO + 1, b: MONTE, chico: AVISO, r: [{t: 'alambrado', l: 176, r: true}]},
	{a: MONTE + 1, b: PARAJE, chico: AVISO, r: [{t: 'o monte,', l: 196, r: true}]},
	{a: PARAJE + 2, b: ENCUENTRAN, chico: AVISO, r: [{t: 'y en qué', l: 104}, {t: 'paraje', l: 200, r: true}, {t: 'está,', l: 104, d: 12}]},
	{a: ENCUENTRAN + 2, b: CONTRATO, chico: 'En Chaco Al Toque', r: [{t: 'y que te', l: 104}, {t: 'encuentren', l: 170, r: true}, {t: 'los que buscan.', l: 104, d: 26}]},
	{a: CONTRATO + 2, b: PREGUNTA, chico: 'Consejo', r: [{t: 'Antes de firmar,', l: 104}, {t: 'siempre un', l: 104, d: 40}, {t: 'contrato', l: 196, r: true, d: 58}, {t: 'por escrito.', l: 104, d: 71}]},
	{a: PREGUNTA + 2, b: CIERRE, chico: 'Contanos', r: [{t: '¿Tenés un', l: 104}, {t: 'campo', l: 200, r: true}, {t: 'o estás buscando uno?', l: 80, d: 34}]},
];
const fijo = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const ArrendarCampo: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{backgroundColor: C.tinta, fontFamily: TEXTO, overflow: 'hidden'}}>
			<Audio src={staticFile('voz/arrendar.wav')} />
			<Cine3D frame={frame} tomas={TOMAS} fin={DURACION_ARRENDAR} />
			<AbsoluteFill style={{background: `linear-gradient(${alfa(mezcla(C.tinta, '#000000', 0.5), 0.78)} 0px, ${alfa(mezcla(C.tinta, '#000000', 0.5), 0.5)} 520px, transparent 960px)`, opacity: interpolate(frame, [CIERRE, CIERRE + 12], [1, 0.9], fijo)}} />
			<Encabezado frame={frame} />
			{PLACAS.map((p) => (
				<Letras key={p.a} frame={frame} p={p} />
			))}
			<Referencias frame={frame} />
			<Coordenadas frame={frame} />
			<Final frame={frame} />
			{((frame >= ZONA && frame < PUBLICA) || (frame >= PARAJE && frame < ENCUENTRAN)) && <div style={{position: 'absolute', ...(frame < PUBLICA ? {right: 40, top: 1482} : {left: 84, top: 1500}), fontSize: 24, fontWeight: 500, color: alfa(C.blanco, 0.65)}}>© OpenStreetMap</div>}
		</AbsoluteFill>
	);
};

// Marca chica y nombre del capítulo, siempre arriba.
const Encabezado: React.FC<{frame: number}> = ({frame}) => {
	const op = interpolate(frame, [CIERRE - 6, CIERRE + 2], [1, 0], fijo);
	if (op <= 0) return null;
	return (
		<div style={{position: 'absolute', top: 118, left: 80, right: 80, display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: op}}>
			<Img src={staticFile('logo/chaco-al-toque-horizontal-oscuro.svg')} style={{height: 74, display: 'block'}} />
			<div style={{fontSize: 27, fontWeight: 700, color: alfa(C.blanco, 0.82), textAlign: 'right', lineHeight: 1.25}}>Alquilar o arrendar<br />un campo</div>
		</div>
	);
};

const Letras: React.FC<{frame: number; p: Placa}> = ({frame, p}) => {
	const {fps} = useVideoConfig();
	if (frame < p.a || frame >= p.b) return null;
	const sale = interpolate(frame, [p.b - 5, p.b], [1, 0], fijo);
	const linea = interpolate(frame - p.a, [0, 14], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
	return (
		<div style={{position: 'absolute', left: 80, right: 40, top: 246, opacity: sale}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 18, marginBottom: 14}}>
				<div style={{width: 64 * linea, height: 6, borderRadius: 3, background: C.naranja}} />
				<div style={{fontSize: 33, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: C.sol, opacity: linea}}>{p.chico}</div>
			</div>
			{p.r.map((r, i) => {
				const e = spring({frame: frame - p.a - (r.d ?? i * 4), fps, config: {damping: 22, mass: 0.7, stiffness: 130}});
				return (
					<div key={i} style={{overflow: 'hidden', padding: '0 0 0.16em 0.04em', marginBottom: '-0.02em', marginLeft: '-0.04em', fontSize: r.l, lineHeight: 1.04}}>
						<div style={{fontFamily: TITULO, fontWeight: 800, letterSpacing: '-0.045em', whiteSpace: 'nowrap', color: r.r ? C.naranja : C.blanco, transform: `translateY(${(1 - e) * 118}%)`, transformOrigin: '0 50%', width: 'max-content', textShadow: `0 4px 30px ${alfa(C.tinta, 0.6)}`}}>{r.t}</div>
					</div>
				);
			})}
		</div>
	);
};

const Referencias: React.FC<{frame: number}> = ({frame}) => {
	if (frame < ZONA + 24 || frame >= PUBLICA) return null;
	const una = (d: number) => interpolate(frame, [ZONA + d, ZONA + d + 10, PUBLICA - 6, PUBLICA], [0, 1, 1, 0], fijo);
	const estilo = {display: 'flex', alignItems: 'center', gap: 16, fontSize: 38, fontWeight: 700, color: C.blanco} as const;
	return (
		<div style={{position: 'absolute', left: 80, top: 1470, display: 'flex', gap: 56}}>
			<div style={{...estilo, opacity: una(28)}}><div style={{width: 28, height: 28, borderRadius: 5, background: C.naranja}} />Tienen campo</div>
			<div style={{...estilo, opacity: una(50)}}><div style={{width: 18, height: 18, borderRadius: 99, border: `6px solid ${C.blanco}`}} />Buscan campo</div>
		</div>
	);
};

const gms = (v: number, a: string, b: string) => {
	const s = Math.round(Math.abs(v) * 3600);
	const n = (x: number) => String(x).padStart(2, '0');
	return `${Math.floor(s / 3600)}° ${n(Math.floor(s / 60) % 60)}' ${n(s % 60)}" ${v < 0 ? a : b}`;
};
const Coordenadas: React.FC<{frame: number}> = ({frame}) => {
	const t = frame - PARAJE;
	if (t < 0 || frame >= ENCUENTRAN) return null;
	const {lat, lng} = coordenadas(t);
	return (
		<div style={{position: 'absolute', left: 56, top: 1366, padding: '18px 28px 20px', borderRadius: 22, background: alfa(C.tinta, 0.72), opacity: interpolate(frame, [PARAJE + 4, PARAJE + 12, ENCUENTRAN - 5, ENCUENTRAN], [0, 1, 1, 0], fijo)}}>
			<div style={{fontSize: 28, fontWeight: 700, letterSpacing: '0.14em', color: C.sol}}>UBICACIÓN</div>
			<div style={{fontFamily: TEXTO, fontSize: 50, fontWeight: 700, color: C.blanco, fontVariantNumeric: 'tabular-nums', marginTop: 8, whiteSpace: 'nowrap'}}>{gms(lat, 'S', 'N')} · {gms(lng, 'O', 'E')}</div>
		</div>
	);
};

const Final: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < CIERRE) return null;
	const e = (d: number) => spring({frame: frame - CIERRE - d, fps, config: {damping: 20, mass: 0.7}});
	const op = Math.min(1, e(2) * 1.4);
	return (
		<AbsoluteFill style={{alignItems: 'center', fontFamily: TITULO, fontWeight: 800, letterSpacing: '-0.045em', lineHeight: 1.05, whiteSpace: 'nowrap'}}>
			<Img src={staticFile('logo/chaco-al-toque-horizontal-oscuro.svg')} style={{position: 'absolute', top: 300, width: 900, opacity: op, transform: `scale(${0.86 + 0.14 * e(2)})`, filter: `drop-shadow(0 6px 34px ${alfa(C.tinta, 0.7)})`}} />
			<div style={{position: 'absolute', top: 640, overflow: 'hidden', fontSize: 108, paddingBottom: 16, color: C.blanco}}>
				<div style={{transform: `translateY(${(1 - e(40)) * 120}%)`}}>Lo encontrás</div>
			</div>
			<div style={{position: 'absolute', top: 752, overflow: 'hidden', fontSize: 172, padding: '0 20px 34px', color: C.naranja, textShadow: `0 4px 30px ${alfa(C.tinta, 0.5)}`}}>
				<div style={{transform: `translateY(${(1 - e(66)) * 120}%)`}}>al toque.</div>
			</div>
		</AbsoluteFill>
	);
};
