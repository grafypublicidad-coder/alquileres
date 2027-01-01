import {AbsoluteFill, Audio, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cine3D, TomaCine} from './Cine3D';
import {C, TEXTO, TITULO, alfa} from './marca';
import {ESCENAS as E, NECESITAS, PAGINA} from './piezasContratista';

// "Contratistas: que te encuentren" (texto de Ivan, número 3). Máquinas en primer plano y letras en chapas inclinadas.
// Los tiempos siguen a la voz (herramientas/acomodar-voz.py; los tramos están en ESTUDIO.md).
const T = {siembra: 50, fumigacion: 94, cosecha: 132, enrollado: 167, desmonte: 205, recomienda: 246, suena: 314, nuevos: 408, otro: 462, nosabe: 500, pagina: 558, encuentre: 797, productor: 878, buscar: 920, cerca: 964, pregunta: 1038, fila: 1130, cierre: 1330};
const SERVICIO = T.pagina + PAGINA.servicio, ZONA = T.pagina + PAGINA.zona, MAQUINAS = T.pagina + PAGINA.maquinas, NECESITA = T.pregunta + NECESITAS;
export const DURACION_CONTRATISTAS = 1480;

const TOMAS: TomaCine[] = [
	{f: 0, id: 'hero', crear: E.hero},
	...(Object.keys(T) as (keyof typeof T)[]).map((id) => ({f: T[id], id, crear: E[id]})),
];
// Cortes con barrida de franjas: uno por cambio de tema. Los demás son secos.
const BARRIDAS = [T.siembra, T.recomienda, T.nuevos, T.pagina, T.productor, T.pregunta, T.fila, T.cierre];

type Renglon = {t: string; l: number; c?: 'n' | 't' | 'b'; d?: number}; // l = letra, c = chapa naranja, tinta o blanca, d = demora
type Placa = {a: number; b: number; r: Renglon[]};
const PLACAS: Placa[] = [
	{a: -20, b: T.siembra, r: [{t: '¿Sos', l: 128}, {t: 'contratista?', l: 158, c: 'n', d: 0}]},
	{a: T.siembra + 3, b: T.fumigacion, r: [{t: '¿Hacés', l: 104}, {t: 'siembra,', l: 190, c: 'n', d: 10}]},
	{a: T.fumigacion, b: T.cosecha, r: [{t: 'fumigación,', l: 158, c: 'n', d: 2}]},
	{a: T.cosecha, b: T.enrollado, r: [{t: 'cosecha,', l: 196, c: 'n', d: 2}]},
	{a: T.enrollado, b: T.desmonte, r: [{t: 'enrollado', l: 184, c: 'n', d: 2}]},
	{a: T.desmonte, b: T.recomienda, r: [{t: 'o desmonte?', l: 146, c: 'n', d: 3}]},
	{a: T.recomienda + 4, b: T.suena, r: [{t: 'Seguro trabajás', l: 104}, {t: 'por', l: 104, d: 24}, {t: 'recomendación,', l: 122, c: 'n', d: 29}]},
	{a: T.suena + 2, b: T.nuevos, r: [{t: 'y en temporada', l: 108, d: 3}, {t: 'el teléfono', l: 120, c: 'n', d: 34}, {t: 'no para.', l: 150, c: 'n', d: 60}]},
	{a: T.nuevos + 4, b: T.otro, r: [{t: 'Pero hay', l: 104}, {t: 'productores', l: 146, c: 'n', d: 14}, {t: 'nuevos,', l: 146, c: 'n', d: 26}]},
	{a: T.otro + 1, b: T.nosabe, r: [{t: 'o de otro', l: 120, d: 2}, {t: 'pueblo,', l: 200, c: 'n', d: 15}]},
	{a: T.nosabe + 2, b: T.pagina, r: [{t: 'que no saben', l: 112, d: 2}, {t: 'a quién llamar.', l: 126, c: 'n', d: 21}]},
	{a: T.pagina + 4, b: SERVICIO - 2, r: [{t: 'En Chaco Al Toque', l: 92}, {t: 'podés tener', l: 104, d: 34}, {t: 'tu página,', l: 166, c: 'n', d: 50}]},
	{a: SERVICIO, b: ZONA - 2, r: [{t: 'con qué', l: 104, d: 4}, {t: 'servicio', l: 190, c: 'n', d: 15}, {t: 'hacés,', l: 104, d: 27}]},
	{a: ZONA, b: MAQUINAS - 2, r: [{t: 'en qué', l: 104, d: 4}, {t: 'zona', l: 220, c: 'n', d: 15}, {t: 'trabajás', l: 104, d: 26}]},
	{a: MAQUINAS, b: T.encuentre, r: [{t: 'y con qué', l: 104, d: 4}, {t: 'máquinas,', l: 172, c: 'n', d: 21}]},
	{a: T.encuentre + 2, b: T.productor, r: [{t: 'para que te', l: 104, d: 2}, {t: 'encuentre', l: 180, c: 'n', d: 14}, {t: 'el que te necesita.', l: 96, d: 34}]},
	{a: T.productor + 4, b: T.buscar, r: [{t: 'Y si sos', l: 112}, {t: 'productor,', l: 172, c: 'n', d: 14}]},
	{a: T.buscar + 2, b: T.cerca, r: [{t: 'buscás', l: 112, d: 2}, {t: 'por pueblo', l: 166, c: 'n', d: 12}]},
	{a: T.cerca + 2, b: T.pregunta, r: [{t: 'y ves quién está', l: 104, d: 3}, {t: 'disponible', l: 174, c: 'n', d: 29}, {t: 'cerca.', l: 150, c: 'n', d: 46}]},
	{a: T.pregunta + 4, b: NECESITA - 2, r: [{t: '¿Sos', l: 120}, {t: 'contratista', l: 164, c: 'n', d: 8}]},
	{a: NECESITA, b: T.fila, r: [{t: 'o necesitás', l: 120, d: 4}, {t: 'uno?', l: 230, c: 'n', d: 28}]},
];
const SERVICIOS: [string, number][] = [['Siembra', T.siembra + 12], ['Fumigación', T.fumigacion + 3], ['Cosecha', T.cosecha + 3], ['Enrollado', T.enrollado + 3], ['Desmonte', T.desmonte + 4]];
const fijo = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const SESGO = 7; // grados de inclinación de las chapas

export const Contratistas: React.FC = () => {
	const frame = useCurrentFrame();
	const pie = frame >= T.pagina && frame < T.encuentre ? 'Página de ejemplo' : frame >= T.buscar && frame < T.cerca ? '© OpenStreetMap' : frame >= T.cerca && frame < T.pregunta ? 'Ubicaciones de ejemplo' : '';
	return (
		<AbsoluteFill style={{backgroundColor: C.naranja, fontFamily: TEXTO, overflow: 'hidden'}}>
			<Audio src={staticFile('voz/contratistas.wav')} />
			<Cine3D frame={frame} tomas={TOMAS} fin={DURACION_CONTRATISTAS} />
			{frame >= SERVICIO - 6 && frame < T.encuentre && <AbsoluteFill style={{opacity: interpolate(frame, [SERVICIO - 6, SERVICIO + 6], [0, 1], fijo), background: `linear-gradient(${C.sol} 0px, ${C.sol} ${frame < MAQUINAS ? 730 : 650}px, ${alfa(C.sol, 0)} ${frame < MAQUINAS ? 910 : 850}px)`}} />}
			{frame < T.cierre && (
				<div style={{position: 'absolute', top: 112, left: 64, padding: '14px 30px 14px 24px', transform: `skewX(-${SESGO}deg)`, background: C.blanco, borderRadius: 14}}>
					<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 62, display: 'block', transform: `skewX(${SESGO}deg)`}} />
				</div>
			)}
			{PLACAS.map((p) => (
				<Letras key={p.a} frame={frame} p={p} />
			))}
			<Servicios frame={frame} />
			<Buscador frame={frame} />
			<Numero frame={frame} />
			<Final frame={frame} />
			{pie && <div style={{position: 'absolute', right: 64, top: 134, padding: '9px 18px', borderRadius: 10, background: alfa(C.blanco, 0.86), fontSize: 25, fontWeight: 500, color: C.gris}}>{pie}</div>}
			{BARRIDAS.map((f) => (
				<Barrida key={f} t={frame - f} />
			))}
		</AbsoluteFill>
	);
};

// Renglón sobre una chapa inclinada, como las calcomanías de las máquinas: se abre de izquierda a derecha.
const Chapa: React.FC<{t: number; texto: string; l: number; c?: 'n' | 't' | 'b'; dentro?: boolean}> = ({t, texto, l, c = 't'}) => {
	const {fps} = useVideoConfig();
	const e = spring({frame: t, fps, config: {damping: 15, mass: 0.5, stiffness: 190}});
	const abre = interpolate(t, [0, 7], [0, 100], {...fijo, easing: Easing.out(Easing.cubic)});
	if (t < 0) return null;
	const [f, k] = {n: [C.hondo, C.blanco], t: [C.tinta, C.blanco], b: [C.blanco, C.tinta]}[c];
	return (
		<div style={{width: 'max-content', marginBottom: 10, clipPath: `inset(-20px ${100 - abre}% -20px -20px)`, transform: `translateX(${(1 - e) * -90}px) skewX(-${SESGO}deg)`, transformOrigin: '0 100%', background: f, borderRadius: 16, padding: `${l * 0.06}px ${l * 0.24}px ${l * 0.15}px ${l * 0.2}px`}}>
			<div style={{fontFamily: TITULO, fontWeight: 800, fontSize: l, lineHeight: 1.06, letterSpacing: '-0.045em', whiteSpace: 'nowrap', color: k, transform: `skewX(${SESGO}deg)`}}>{texto}</div>
		</div>
	);
};
const Letras: React.FC<{frame: number; p: Placa}> = ({frame, p}) => {
	if (frame < p.a || frame >= p.b) return null;
	return (
		<div style={{position: 'absolute', left: 76, top: 246}}>
			{p.r.map((r, i) => (
				<Chapa key={i} t={frame - p.a - (r.d ?? i * 4)} texto={r.t} l={r.l} c={r.c} />
			))}
		</div>
	);
};

// Los cinco trabajos se van tildando abajo mientras se nombran.
const Servicios: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < T.siembra + 5 || frame >= T.recomienda) return null;
	return (
		<div style={{position: 'absolute', left: 70, right: 60, top: 1396, display: 'flex', flexWrap: 'wrap', gap: '16px 18px'}}>
			{SERVICIOS.map(([n, a]) => {
				const e = spring({frame: frame - a, fps, config: {damping: 13, mass: 0.5, stiffness: 190}});
				if (frame < a) return null;
				return (
					<div key={n} style={{display: 'flex', alignItems: 'center', gap: 14, padding: '11px 24px 12px 16px', borderRadius: 14, background: C.blanco, fontSize: 37, fontWeight: 700, color: C.tinta, transform: `scale(${0.5 + 0.5 * e})`, transformOrigin: '0 50%'}}>
						<svg width={38} height={38} viewBox="0 0 38 38">
							<circle cx={19} cy={19} r={19} fill={C.monte} />
							<path d="M10 20 L17 27 L29 12" fill="none" stroke={C.blanco} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={interpolate(frame - a, [4, 11], [1, 0], fijo)} />
						</svg>
						{n}
					</div>
				);
			})}
		</div>
	);
};

const Buscador: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	const t = frame - T.buscar;
	if (t < 0 || frame >= T.cerca) return null;
	const e = spring({frame: t - 2, fps, config: {damping: 16, mass: 0.5, stiffness: 180}});
	const texto = 'Villa Ángela'.slice(0, Math.max(0, Math.floor((t - 7) * 0.8)));
	return (
		<div style={{position: 'absolute', left: 76, right: 76, top: 1392, height: 124, borderRadius: 62, background: C.blanco, display: 'flex', alignItems: 'center', padding: '0 20px 0 48px', justifyContent: 'space-between', transform: `translateY(${(1 - e) * 260}px)`, boxShadow: `0 18px 50px ${alfa(C.ladrillo, 0.35)}`}}>
			<div style={{fontSize: 54, fontWeight: 700, color: texto ? C.tinta : C.gris, whiteSpace: 'nowrap'}}>
				{texto || 'Tu pueblo'}
				<span style={{opacity: t % 14 < 8 ? 1 : 0, color: C.hondo, fontWeight: 500}}>|</span>
			</div>
			<div style={{width: 88, height: 88, borderRadius: 44, background: C.hondo, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 + 0.16 * Math.sin(Math.PI * interpolate(t, [25, 33], [0, 1], fijo))})`}}>
				<svg width={46} height={46} viewBox="0 0 46 46"><circle cx={19} cy={19} r={13} fill="none" stroke={C.blanco} strokeWidth={6} /><path d="M29 29 L41 41" stroke={C.blanco} strokeWidth={7} strokeLinecap="round" /></svg>
			</div>
		</div>
	);
};

// El número entra por partes, cuando la voz dice cada una.
const Numero: React.FC<{frame: number}> = ({frame}) => {
	const t = frame - T.fila;
	if (t < 0 || frame >= T.cierre) return null;
	return (
		<div style={{position: 'absolute', left: 76, top: 246}}>
			<Chapa t={t - 6} texto="Escribinos al" l={104} />
			<Chapa t={t - 34} texto="3735" l={270} c="n" />
			<div style={{display: 'flex', gap: 18}}>
				{[['66', 92], ['24', 126], ['66', 158]].map(([n, d], i) => (
					<div key={i} style={{width: 270}}><Chapa t={t - (d as number)} texto={n as string} l={196} c="n" /></div>
				))}
			</div>
		</div>
	);
};

const Barrida: React.FC<{t: number}> = ({t}) => {
	if (t < -7 || t > 8) return null;
	const k = interpolate(t, [-7, 8], [0, 1], fijo);
	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			{[[C.sol, 0, 380], [C.tinta, 330, 120], [C.hondo, 440, 1500], [C.blanco, 1930, 140]].map(([c, x, w], i) => (
				<div key={i} style={{position: 'absolute', top: -40, bottom: -40, left: 1300 - k * 3900 + (x as number), width: w as number, background: c as string, transform: 'skewX(-14deg)'}} />
			))}
		</AbsoluteFill>
	);
};

const Final: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	const t = frame - T.cierre;
	if (t < 0) return null;
	const e = spring({frame: t - 6, fps, config: {damping: 15, mass: 0.6, stiffness: 150}});
	return (
		<AbsoluteFill>
			<div style={{position: 'absolute', top: 262, left: 76, width: 928, height: 236, borderRadius: 26, background: C.blanco, transform: `skewX(-${SESGO}deg) scale(${0.7 + 0.3 * e})`, opacity: Math.min(1, e * 2), display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{width: 800, transform: `skewX(${SESGO}deg)`}} />
			</div>
			<div style={{position: 'absolute', left: 96, top: 528}}>
				<Chapa t={t - 42} texto="Lo encontrás" l={112} />
				<Chapa t={t - 71} texto="al toque." l={186} c="n" />
			</div>
			<div style={{position: 'absolute', left: 0, right: 0, top: 1462, display: 'flex', justifyContent: 'center', opacity: interpolate(t, [84, 94], [0, 1], fijo)}}>
				<div style={{padding: '16px 38px 18px', borderRadius: 16, background: C.blanco, fontSize: 50, fontWeight: 700, color: C.tinta}}>WhatsApp 3735 66 24 66</div>
			</div>
		</AbsoluteFill>
	);
};
