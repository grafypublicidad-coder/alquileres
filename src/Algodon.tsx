import {AbsoluteFill, Audio, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cine3D, TomaCine} from './Cine3D';
import {C, TEXTO, TITULO, alfa, mezcla} from './marca';
import {aAbuelo, aCapullo, aCierre, aComentarios, aCultivos, aDesmotadora, aFamilia, aFoto, aMano, aMaquinas, aMural, aPueblos, aSiembra, aSomos} from './piezasAlgodon';

// "Algodón: lo que fuimos y lo que somos" (texto de Ivan, número 17). Lo de antes con luz de tarde, lo de hoy con sol alto.
// Los tiempos siguen a la voz (herramientas/acomodar-voz.py; los cuadros están en ESTUDIO.md).
const T = {desmotadora: 101, mano: 153, familia: 207, siembra: 290, maquinas: 348, cultivos: 385, somos: 434, pueblos: 555, historia: 838, abuelo: 921, foto: 997, comentarios: 1062, mural: 1119, cierre: 1225};
export const DURACION_ALGODON = 1395;

const TOMAS: TomaCine[] = [
	{f: 0, id: 'capullo', crear: aCapullo},
	{f: T.desmotadora, id: 'desmotadora', crear: aDesmotadora},
	{f: T.mano, id: 'mano', crear: aMano},
	{f: T.familia, id: 'familia', crear: aFamilia},
	{f: T.siembra, id: 'siembra', crear: aSiembra},
	{f: T.maquinas, id: 'maquinas', crear: aMaquinas},
	{f: T.cultivos, id: 'cultivos', crear: aCultivos},
	{f: T.somos, id: 'somos', crear: aSomos},
	{f: T.pueblos, id: 'pueblos', crear: aPueblos},
	{f: T.abuelo, id: 'abuelo', crear: aAbuelo},
	{f: T.foto, id: 'foto', crear: aFoto},
	{f: T.comentarios, id: 'comentarios', crear: aComentarios},
	{f: T.mural, id: 'mural', crear: aMural},
	{f: T.cierre, id: 'cierre', crear: aCierre},
];

type Renglon = {t: string; l: number; r?: boolean; d?: number}; // l = letra, r = resaltado, d = demora
type Placa = {a: number; b: number; chico: string; r: Renglon[]};
const ANTES = 'Lo que fuimos';
const HOY = 'Lo que somos';
const PUEBLO = 'Cada pueblo';
const VOS = 'Contanos';
const PLACAS: Placa[] = [
	{a: -24, b: T.desmotadora, chico: ANTES, r: [{t: 'El sudoeste chaqueño', l: 86}, {t: 'se hizo con', l: 104, d: 60}, {t: 'algodón.', l: 224, r: true, d: 80}]},
	{a: T.desmotadora + 2, b: T.mano, chico: ANTES, r: [{t: 'Desmotadoras,', l: 136, r: true}]},
	{a: T.mano + 2, b: T.familia, chico: ANTES, r: [{t: 'cosechas', l: 120, d: 4}, {t: 'a mano,', l: 224, r: true, d: 18}]},
	{a: T.familia + 2, b: T.siembra, chico: ANTES, r: [{t: 'familias', l: 214, r: true, d: 3}, {t: 'enteras en el campo.', l: 92, d: 22}]},
	{a: T.siembra + 2, b: T.maquinas, chico: HOY, r: [{t: 'Hoy se siembra', l: 112, d: 3}, {t: 'distinto,', l: 224, r: true, d: 26}]},
	{a: T.maquinas + 1, b: T.cultivos, chico: HOY, r: [{t: 'con otras', l: 120, d: 2}, {t: 'máquinas', l: 190, r: true, d: 14}]},
	{a: T.cultivos + 1, b: T.somos, chico: HOY, r: [{t: 'y otros', l: 120, d: 0}, {t: 'cultivos,', l: 216, r: true, d: 11}]},
	{a: T.somos + 2, b: 474, chico: HOY, r: [{t: 'pero el', l: 120, d: 3}, {t: 'algodón', l: 224, r: true, d: 12}]},
	{a: 475, b: T.pueblos, chico: HOY, r: [{t: 'sigue siendo parte de', l: 88}, {t: 'quiénes', l: 176, r: true, d: 30}, {t: 'somos.', l: 224, r: true, d: 40}]},
	{a: 558, b: 595, chico: PUEBLO, r: [{t: 'Charata,', l: 220, r: true}]},
	{a: 596, b: 637, chico: PUEBLO, r: [{t: 'Villa', l: 150, r: true}, {t: 'Ángela,', l: 220, r: true, d: 10}]},
	{a: 638, b: 675, chico: PUEBLO, r: [{t: 'Du Graty,', l: 200, r: true}]},
	{a: 676, b: 718, chico: PUEBLO, r: [{t: 'Santa', l: 150, r: true}, {t: 'Sylvina,', l: 220, r: true, d: 10}]},
	{a: 719, b: 758, chico: PUEBLO, r: [{t: 'Sáenz', l: 150, r: true}, {t: 'Peña,', l: 230, r: true, d: 12}]},
	{a: 759, b: 797, chico: PUEBLO, r: [{t: 'Quitilipi,', l: 220, r: true}]},
	{a: 798, b: T.historia, chico: PUEBLO, r: [{t: 'Villa', l: 150, r: true}, {t: 'Berthet:', l: 220, r: true, d: 10}]},
	{a: T.historia + 2, b: T.abuelo, chico: 'Todos con lo suyo', r: [{t: 'cada pueblo', l: 112, d: 4}, {t: 'tiene su', l: 112, d: 30}, {t: 'historia.', l: 224, r: true, d: 46}]},
	{a: T.abuelo + 2, b: T.foto, chico: VOS, r: [{t: '¿Tu familia cosechó', l: 94, d: 6}, {t: 'algodón?', l: 214, r: true, d: 38}]},
	{a: T.foto + 2, b: T.comentarios, chico: VOS, r: [{t: '¿Tenés alguna', l: 112, d: 4}, {t: 'foto vieja?', l: 178, r: true, d: 22}]},
	{a: T.comentarios + 2, b: T.mural, chico: 'Sumate', r: [{t: 'Compartila en los', l: 104, d: 5}, {t: 'comentarios', l: 154, r: true, d: 26}]},
	{a: T.mural + 1, b: 1163, chico: 'Sumate', r: [{t: 'y armamos', l: 112, d: 5}, {t: 'la memoria', l: 172, r: true, d: 20}]},
	{a: 1164, b: T.cierre, chico: 'Sumate', r: [{t: 'de la zona', l: 112}, {t: 'entre todos.', l: 156, r: true, d: 12}]},
];
const fijo = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LUZ = mezcla(C.solClaro, C.blanco, 0.62);

export const Algodon: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{backgroundColor: C.arena, fontFamily: TEXTO, overflow: 'hidden'}}>
			<Audio src={staticFile('voz/algodon.wav')} />
			<Cine3D frame={frame} tomas={TOMAS} fin={DURACION_ALGODON} />
			<AbsoluteFill style={{background: `linear-gradient(${alfa(LUZ, 0.92)} 0px, ${alfa(LUZ, 0.76)} 470px, ${alfa(LUZ, 0.3)} 740px, transparent 900px)`}} />
			{frame >= T.pueblos && frame < T.abuelo && <AbsoluteFill style={{background: `linear-gradient(${alfa(LUZ, 0.6)} 0px, ${alfa(LUZ, 0.6)} 620px, transparent 960px)`}} />}
			<Encabezado frame={frame} />
			{PLACAS.map((p) => (
				<Letras key={p.a} frame={frame} p={p} />
			))}
			<Final frame={frame} />
			{frame >= T.pueblos && frame < T.abuelo && <div style={{position: 'absolute', right: 40, top: 1490, padding: '6px 14px', borderRadius: 12, background: alfa(C.blanco, 0.75), fontSize: 24, fontWeight: 500, color: C.gris}}>© OpenStreetMap</div>}
		</AbsoluteFill>
	);
};

const Encabezado: React.FC<{frame: number}> = ({frame}) => {
	const op = interpolate(frame, [T.cierre - 6, T.cierre], [1, 0], fijo);
	if (op <= 0) return null;
	return (
		<div style={{position: 'absolute', top: 118, left: 80, right: 80, display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: op}}>
			<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 74, display: 'block'}} />
			<div style={{fontSize: 27, fontWeight: 700, color: C.gris, textAlign: 'right', lineHeight: 1.25}}>Algodón: lo que<br />fuimos y somos</div>
		</div>
	);
};

const Letras: React.FC<{frame: number; p: Placa}> = ({frame, p}) => {
	const {fps} = useVideoConfig();
	if (frame < p.a || frame >= p.b) return null;
	const sale = interpolate(frame, [p.b - 4, p.b], [1, 0], fijo);
	const hilo = interpolate(frame - p.a, [0, p.b - p.a < 60 ? 9 : 20], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
	return (
		<div style={{position: 'absolute', left: 80, right: 40, top: 246, opacity: sale}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 18, marginBottom: 14}}>
				{/* Un hilo que se desenrolla */}
				<svg width={104} height={36} viewBox="0 0 104 36" style={{overflow: 'visible'}}>
					<path d="M2 24 C20 24 26 8 40 8 C54 8 54 28 42 28 C30 28 34 10 54 12 C74 14 80 24 102 18" fill="none" stroke={C.naranja} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - hilo} />
				</svg>
				<div style={{fontSize: 33, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: C.ladrillo, opacity: hilo}}>{p.chico}</div>
			</div>
			{p.r.map((r, i) => {
				const e = spring({frame: frame - p.a - (r.d ?? i * 4), fps, config: {damping: 17, mass: 0.6, stiffness: 170}});
				return (
					<div key={i} style={{overflow: 'hidden', padding: '0.05em 0 0.2em 0.04em', marginTop: '-0.05em', marginBottom: '-0.06em', marginLeft: '-0.04em', fontSize: r.l, lineHeight: 1.04}}>
						<div style={{fontFamily: TITULO, fontWeight: 800, letterSpacing: '-0.045em', whiteSpace: 'nowrap', color: r.r ? C.hondo : C.tinta, transform: `translateY(${(1 - e) * 126}%)`, width: 'max-content'}}>{r.t}</div>
					</div>
				);
			})}
		</div>
	);
};

const Final: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < T.cierre) return null;
	const e = (d: number) => spring({frame: frame - T.cierre - d, fps, config: {damping: 16, mass: 0.6, stiffness: 140}});
	return (
		<AbsoluteFill style={{alignItems: 'center', fontFamily: TITULO, fontWeight: 800, letterSpacing: '-0.045em', lineHeight: 1.05, whiteSpace: 'nowrap'}}>
			<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{position: 'absolute', top: 262, width: 900, opacity: Math.min(1, e(5) * 1.4), transform: `scale(${0.8 + 0.2 * e(5)})`}} />
			<div style={{position: 'absolute', top: 560, overflow: 'hidden', fontSize: 108, paddingBottom: 16, color: C.tinta}}>
				<div style={{transform: `translateY(${(1 - e(48)) * 120}%)`}}>Lo encontrás</div>
			</div>
			<div style={{position: 'absolute', top: 668, overflow: 'hidden', fontSize: 180, padding: '0 20px 36px', color: C.hondo}}>
				<div style={{transform: `translateY(${(1 - e(70)) * 120}%)`}}>al toque.</div>
			</div>
		</AbsoluteFill>
	);
};
