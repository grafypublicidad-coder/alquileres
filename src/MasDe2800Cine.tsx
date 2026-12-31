import {AbsoluteFill, Audio, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cine3D, TomaCine} from './Cine3D';
import {C, TEXTO, TITULO, alfa, mezcla} from './marca';
import {dAlquiler, dAuto, dCampo, dCasa, dCelulares, dChaco, dCierre, dDesparramo, dEncontrar, dFicha, dHerramientas, dMoto, dOrdenados, dRadar, dRecorrido, dSoga, dTarde, dTerreno} from './piezasDia';

// "Más de 2.800 avisos", segunda versión: el cine de "Alquilar o arrendar un campo", pero de día.
// Los textos grandes son los de Ivan; los tiempos siguen a la voz (herramientas/acomodar-voz.py).
const T = {casa: 154, auto: 190, terreno: 226, moto: 262, alquiler: 298, herramientas: 338, campo: 376, problema: 422, grupos: 514, soga: 648, pueblos: 724, ficha: 818, encontrar: 920, tarde: 968, eso: 1048, recorrido: 1116, cierre: 1368};
export const DURACION_2800_CINE = 1500;

const TOMAS: TomaCine[] = [
	{f: 0, id: 'chaco', crear: dChaco},
	{f: T.casa, id: 'casa', crear: dCasa},
	{f: T.auto, id: 'auto', crear: dAuto},
	{f: T.terreno, id: 'terreno', crear: dTerreno},
	{f: T.moto, id: 'moto', crear: dMoto},
	{f: T.alquiler, id: 'alquiler', crear: dAlquiler},
	{f: T.herramientas, id: 'herramientas', crear: dHerramientas},
	{f: T.campo, id: 'campo', crear: dCampo},
	{f: T.problema, id: 'problema', crear: dDesparramo},
	{f: T.grupos, id: 'grupos', crear: dCelulares},
	{f: T.soga, id: 'soga', crear: dSoga},
	{f: T.pueblos, id: 'pueblos', crear: dOrdenados},
	{f: T.ficha, id: 'ficha', crear: dFicha},
	{f: T.encontrar, id: 'encontrar', crear: dEncontrar},
	{f: T.tarde, id: 'tarde', crear: dTarde},
	{f: T.eso, id: 'eso', crear: dRadar},
	{f: T.recorrido, id: 'recorrido', crear: dRecorrido},
	{f: T.cierre, id: 'cierre', crear: dCierre},
];

type Renglon = {t: string; l: number; r?: boolean; d?: number}; // l = letra, r = resaltado, d = demora
type Placa = {a: number; b: number; chico: string; r: Renglon[]};
const CHACO = 'En el Chaco, ahora mismo';
const DONDE = 'Desparramados';
const ASI = 'Imaginate';
const ZONA = 'Toda la zona';
const PLACAS: Placa[] = [
	{a: -24, b: T.casa, chico: '¿Sabías que...?', r: [{t: 'En el Chaco hay más de', l: 80}, {t: '2.800', l: 320, r: true}, {t: 'avisos publicados', l: 92, d: 84}, {t: 'ahora mismo', l: 92, d: 110}]},
	{a: T.casa + 1, b: T.auto, chico: CHACO, r: [{t: 'Casas,', l: 220, r: true}]},
	{a: T.auto + 1, b: T.terreno, chico: CHACO, r: [{t: 'autos,', l: 220, r: true}]},
	{a: T.terreno + 1, b: T.moto, chico: CHACO, r: [{t: 'terrenos,', l: 200, r: true}]},
	{a: T.moto + 1, b: T.alquiler, chico: CHACO, r: [{t: 'motos,', l: 220, r: true}]},
	{a: T.alquiler + 1, b: T.herramientas, chico: CHACO, r: [{t: 'alquileres,', l: 186, r: true}]},
	{a: T.herramientas + 1, b: T.campo, chico: CHACO, r: [{t: 'herramientas,', l: 146, r: true}]},
	{a: T.campo + 1, b: T.problema, chico: CHACO, r: [{t: 'cosas', l: 130}, {t: 'del campo.', l: 190, r: true, d: 8}]},
	{a: T.problema + 2, b: T.grupos, chico: 'Hoy', r: [{t: 'El problema es que', l: 100}, {t: 'están', l: 100, d: 32}, {t: 'desparramados:', l: 118, r: true, d: 42}]},
	{a: T.grupos + 2, b: 552, chico: DONDE, r: [{t: 'en', l: 104}, {t: 'grupos,', l: 214, r: true}]},
	{a: 553, b: 596, chico: DONDE, r: [{t: 'en', l: 104}, {t: 'Marketplace,', l: 158, r: true}]},
	{a: 597, b: T.soga, chico: DONDE, r: [{t: 'en estados de', l: 104}, {t: 'WhatsApp,', l: 184, r: true, d: 10}]},
	{a: T.soga + 2, b: T.pueblos, chico: 'Y además', r: [{t: 'y muchos se pierden', l: 92}, {t: 'a los dos días.', l: 134, r: true, d: 30}]},
	{a: T.pueblos + 2, b: T.ficha, chico: ASI, r: [{t: 'Tenerlos', l: 104, d: 26}, {t: 'ordenados', l: 180, r: true, d: 36}, {t: 'por pueblo,', l: 104, d: 54}]},
	{a: T.ficha + 2, b: 869, chico: ASI, r: [{t: 'con el', l: 104}, {t: 'precio', l: 230, r: true, d: 8}, {t: 'a la vista', l: 104, d: 18}]},
	{a: 870, b: T.encontrar, chico: ASI, r: [{t: 'y los', l: 104}, {t: 'datos', l: 230, r: true, d: 9}, {t: 'escritos,', l: 104, d: 18}]},
	{a: T.encontrar + 2, b: T.tarde, chico: ASI, r: [{t: 'para encontrar', l: 104}, {t: 'lo que buscás', l: 140, r: true, d: 18}]},
	{a: T.tarde + 2, b: T.eso, chico: 'Y seguís con lo tuyo', r: [{t: 'sin pasarte', l: 104}, {t: 'la tarde', l: 200, r: true, d: 20}, {t: 'mirando el celu.', l: 104, d: 34}]},
	{a: T.recorrido + 1, b: 1141, chico: ZONA, r: [{t: 'Du Graty,', l: 200, r: true}]},
	{a: 1142, b: 1190, chico: ZONA, r: [{t: 'Santa', l: 170, r: true}, {t: 'Sylvina,', l: 200, r: true, d: 9}]},
	{a: 1191, b: 1215, chico: ZONA, r: [{t: 'Charata,', l: 216, r: true}]},
	{a: 1216, b: 1267, chico: ZONA, r: [{t: 'Villa', l: 170, r: true}, {t: 'Ángela', l: 216, r: true, d: 6}]},
	{a: 1268, b: 1306, chico: 'Chaco Al Toque', r: [{t: 'y toda', l: 130}, {t: 'la zona,', l: 216, r: true, d: 8}]},
	{a: 1307, b: T.cierre, chico: 'Chaco Al Toque', r: [{t: 'en un solo', l: 130}, {t: 'lugar.', l: 230, r: true, d: 20}]},
];
const fijo = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LUZ = mezcla(C.solClaro, C.blanco, 0.68);

export const MasDe2800Cine: React.FC = () => {
	const frame = useCurrentFrame();
	const mapa = frame < T.casa || (frame >= T.pueblos && frame < T.ficha) || (frame >= T.recorrido && frame < T.cierre);
	return (
		<AbsoluteFill style={{backgroundColor: C.arena, fontFamily: TEXTO, overflow: 'hidden'}}>
			<Audio src={staticFile('voz/avisos-2800.wav')} />
			<Cine3D frame={frame} tomas={TOMAS} fin={DURACION_2800_CINE} />
			<AbsoluteFill style={{background: `linear-gradient(${alfa(LUZ, 0.94)} 0px, ${alfa(LUZ, 0.8)} 480px, ${alfa(LUZ, 0.35)} 760px, transparent 930px)`}} />
			<Encabezado frame={frame} />
			{PLACAS.map((p) => (
				<Letras key={p.a} frame={frame} p={p} />
			))}
			<EsoEs frame={frame} />
			<Final frame={frame} />
			{mapa && <div style={{position: 'absolute', right: 40, top: 1490, padding: '6px 14px', borderRadius: 12, background: alfa(C.blanco, 0.75), fontSize: 24, fontWeight: 500, color: C.gris}}>© OpenStreetMap</div>}
		</AbsoluteFill>
	);
};

const Encabezado: React.FC<{frame: number}> = ({frame}) => {
	const op = interpolate(frame, [T.eso - 6, T.eso, T.recorrido - 2, T.recorrido + 4, T.cierre - 6, T.cierre], [1, 0, 0, 1, 1, 0], fijo);
	if (op <= 0) return null;
	return (
		<div style={{position: 'absolute', top: 118, left: 80, right: 80, display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: op}}>
			<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 74, display: 'block'}} />
			<div style={{fontSize: 27, fontWeight: 700, color: C.gris, textAlign: 'right', lineHeight: 1.25}}>Más de<br />2.800 avisos</div>
		</div>
	);
};

const Letras: React.FC<{frame: number; p: Placa}> = ({frame, p}) => {
	const {fps} = useVideoConfig();
	if (frame < p.a || frame >= p.b) return null;
	const corta = p.b - p.a < 60;
	const sale = interpolate(frame, [p.b - 4, p.b], [1, 0], fijo);
	const linea = interpolate(frame - p.a, [0, corta ? 6 : 14], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
	return (
		<div style={{position: 'absolute', left: 80, right: 40, top: 246, opacity: sale}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 18, marginBottom: 14}}>
				<div style={{width: 64 * linea, height: 6, borderRadius: 3, background: C.naranja}} />
				<div style={{fontSize: 33, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: C.ladrillo, opacity: linea}}>{p.chico}</div>
			</div>
			{p.r.map((r, i) => {
				const e = spring({frame: frame - p.a - (r.d ?? i * 4), fps, config: {damping: 17, mass: 0.6, stiffness: 170}});
				return (
					<div key={i} style={{overflow: 'hidden', padding: '0.05em 0 0.16em 0.04em', marginTop: '-0.05em', marginBottom: '-0.02em', marginLeft: '-0.04em', fontSize: r.l, lineHeight: 1.04}}>
						<div style={{fontFamily: TITULO, fontWeight: 800, letterSpacing: '-0.045em', whiteSpace: 'nowrap', color: r.r ? C.hondo : C.tinta, transform: `translateY(${(1 - e) * 122}%)`, width: 'max-content'}}>{r.t}</div>
					</div>
				);
			})}
		</div>
	);
};

const EsoEs: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < T.eso || frame >= T.recorrido) return null;
	const e = (d: number) => spring({frame: frame - T.eso - d, fps, config: {damping: 15, mass: 0.6, stiffness: 150}});
	const op = interpolate(frame, [T.recorrido - 4, T.recorrido], [1, 0], fijo);
	return (
		<AbsoluteFill style={{alignItems: 'center', opacity: op}}>
			<div style={{position: 'absolute', top: 290, overflow: 'hidden', paddingBottom: 16, fontFamily: TITULO, fontWeight: 800, letterSpacing: '-0.045em', fontSize: 130, lineHeight: 1.05, color: C.tinta}}>
				<div style={{transform: `translateY(${(1 - e(3)) * 120}%)`}}>Eso es</div>
			</div>
			<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{position: 'absolute', top: 480, width: 900, opacity: Math.min(1, e(20) * 1.6), transform: `scale(${0.7 + 0.3 * e(20)})`}} />
		</AbsoluteFill>
	);
};

const Final: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < T.cierre) return null;
	const e = (d: number) => spring({frame: frame - T.cierre - d, fps, config: {damping: 16, mass: 0.6, stiffness: 140}});
	return (
		<AbsoluteFill style={{alignItems: 'center', fontFamily: TITULO, fontWeight: 800, letterSpacing: '-0.045em', lineHeight: 1.05, whiteSpace: 'nowrap'}}>
			<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{position: 'absolute', top: 262, width: 900, opacity: Math.min(1, e(3) * 1.4), transform: `scale(${0.8 + 0.2 * e(3)})`}} />
			<div style={{position: 'absolute', top: 560, overflow: 'hidden', fontSize: 108, paddingBottom: 16, color: C.tinta}}>
				<div style={{transform: `translateY(${(1 - e(42)) * 120}%)`}}>Lo encontrás</div>
			</div>
			<div style={{position: 'absolute', top: 668, overflow: 'hidden', fontSize: 180, padding: '0 20px 36px', color: C.hondo}}>
				<div style={{transform: `translateY(${(1 - e(66)) * 120}%)`}}>al toque.</div>
			</div>
			<div style={{position: 'absolute', top: 930, padding: '10px 26px', borderRadius: 99, background: alfa(C.blanco, 0.85), fontFamily: TEXTO, fontWeight: 500, fontSize: 32, letterSpacing: 0, color: C.gris, opacity: interpolate(frame - T.cierre, [80, 92], [0, 1], fijo)}}>Fuente: avisos publicados</div>
		</AbsoluteFill>
	);
};
