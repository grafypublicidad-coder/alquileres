import {AbsoluteFill, Easing, Img, interpolate, interpolateColors, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, TEXTO, TITULO, alfa, mezcla} from './marca';
import {Luz, Pampa3D, Toma, horizonteEn, poseEn} from './Pampa3D';
import {ABRE, ENTRE, Lugar, PASA, RUBROS_Y, RUBRO_1, RUBRO_PASO} from './piezasPampa';

// Guion, en cuadros. Los textos son los de Ivan.
const VACAS = 74;
const TRACTOR = 124;
const ALAMBRE = 174;
const MUCHO = 222;
const TELEFONO = 296;
const ACOPIO = 360;
const COOP = 402;
const NADIE = 448;
const LUGARSUYO = NADIE + ABRE; // amanece y se abre la tranquera
const RUBROS = NADIE + RUBRO_1;
const PUEBLOS = RUBROS + 5 * RUBRO_PASO + 4;
const SYLVINA = PUEBLOS + 62;
const GRATY = SYLVINA + 38;
const VILLA = GRATY + 34;
const PREGUNTA = VILLA + 44;
const CIERRE = PREGUNTA + 98;
export const DURACION_EL_CAMPO = CIERRE + 84;

const DESDE: Record<Lugar, number> = {
	galpon: 0, vacas: VACAS, tractor: TRACTOR, alambre: ALAMBRE, mucho: MUCHO, telefono: TELEFONO, acopio: ACOPIO, coop: COOP,
	tranquera: NADIE, ruta1: PUEBLOS, ruta2: GRATY, pregunta: PREGUNTA + 8, cierre: CIERRE,
};

const TOMAS: Toma[] = [
	{f: 0, en: 'galpon', az: [-26, -9], el: [3, 6], d: [330, 262], cy: 0.7, z: [24, 22], mm: [30, 42]},
	{f: 44, en: 'galpon', az: [24, 16], el: [7, 8], d: [225, 212], cy: 0.75, x: [10, 5], y: [-10, -10], z: [17, 17], paso: 12},
	{f: VACAS, en: 'vacas', az: [-34, -8], el: [3, 7], d: [235, 262], cy: 0.68, x: [-14, 12], z: [18, 20], paso: 18},
	{f: TRACTOR, en: 'tractor', az: [-22, 12], el: [3, 5], d: [262, 250], x: [-10, -13], cy: 0.7, z: [22, 23], paso: 18},
	{f: ALAMBRE, en: 'alambre', az: [-36, -8], el: [5, 8], d: [215, 262], cy: 0.68, x: [-70, 4], z: [18, 20], paso: 18},
	{f: MUCHO, en: 'mucho', az: [-20, 16], el: [9, 15], d: [470, 560], cy: 0.7, z: [14, 14], paso: 22, salto: 40},
	{f: TELEFONO, en: 'telefono', az: [30, 6], el: [4, 6], d: [270, 232], cy: 0.7, z: [28, 28], mm: [40, 60], paso: 18, salto: 20},
	{f: ACOPIO, en: 'acopio', az: [-24, -8], el: [4, 6], d: [290, 318], cy: 0.7, z: [28, 30], mm: [36, 44], paso: 13, salto: 30},
	{f: COOP, en: 'coop', az: [22, 8], el: [5, 7], d: [300, 290], cy: 0.7, z: [24, 24], paso: 13, salto: 30},
	{f: NADIE, en: 'tranquera', az: [-26, -10], el: [4, 5], d: [300, 268], cy: 0.7, z: [24, 26], x: [-6, -2], paso: 18, salto: 24},
	{f: NADIE + PASA + 26, en: 'tranquera', az: [9, 14], el: [5, 5], d: [232, 218], cy: 0.7, z: [27, 27], x: [-4, -4], paso: 14},
	{f: LUGARSUYO - 6, en: 'tranquera', az: [0, 0], el: [2, 3], d: [330, 262], cy: 0.68, z: [22, 22], y: [0, 40], paso: 22},
	...RUBROS_Y.map((y, i): Toma => {
		const l = i % 2 ? 1 : -1;
		return {f: RUBROS - 8 + i * RUBRO_PASO, en: 'tranquera', x: [l * 50, l * 52], y: [y - 4, y + 4], az: [-l * 34, -l * 18], el: [11, 9], d: [214, 200], cy: 0.68, z: [18, 18], paso: 18, salto: 8};
	}),
	{f: PUEBLOS - 6, en: 'ruta1', az: [-12, 0], el: [7, 1], d: [330, 215], cy: 0.66, z: [30, 25], y: [40, 6], paso: 20, salto: 60},
	{f: SYLVINA - 6, en: 'ruta1', az: [5, -3], el: [2, 2], d: [235, 200], cy: 0.66, z: [25, 26], y: [ENTRE, ENTRE + 6], paso: 24},
	{f: GRATY - 2, en: 'ruta2', az: [10, 0], el: [1, 1], d: [250, 215], cy: 0.66, z: [25, 25], y: [0, 6], paso: 16, salto: 30},
	{f: VILLA - 6, en: 'ruta2', az: [-5, 3], el: [2, 2], d: [235, 196], cy: 0.66, z: [25, 26], y: [ENTRE, ENTRE + 6], paso: 24},
	{f: PREGUNTA, en: 'pregunta', az: [-24, 10], el: [5, 8], d: [330, 300], x: [-4, -2], cy: 0.7, z: [24, 25], paso: 20, salto: 40},
	{f: CIERRE, en: 'cierre', az: [18, -6], el: [3, 5], d: [260, 318], cy: 0.74, z: [22, 26], paso: 20, salto: 24},
];

// El día corre con el relato: amanece, mediodía, se hace de noche cuando "no te enterás" y vuelve a salir el sol.
const claro = mezcla(C.solClaro, C.blanco, 0.45);
const LUCES: [number, Luz, string, string][] = [
	// cuadro, luz, color del texto, color de lo resaltado
	[0, {cenit: C.sol, horizonte: mezcla(C.solClaro, C.blanco, 0.35), sol: 1.05, relleno: 1, tono: C.solClaro}, C.tinta, C.ladrillo],
	[VACAS, {cenit: C.solClaro, horizonte: mezcla(C.arena, C.blanco, 0.3), sol: 1.1, relleno: 1.05, tono: claro}, C.tinta, C.ladrillo],
	[MUCHO, {cenit: mezcla(C.solClaro, C.arena, 0.4), horizonte: C.arena, sol: 1.15, relleno: 1.1, tono: claro}, C.tinta, C.ladrillo],
	[TELEFONO, {cenit: C.sol, horizonte: C.solClaro, sol: 1, relleno: 0.95, tono: C.solClaro}, C.tinta, C.ladrillo],
	[COOP, {cenit: mezcla(C.sol, C.naranja, 0.45), horizonte: mezcla(C.solClaro, C.naranja, 0.12), sol: 0.95, relleno: 0.85, tono: mezcla(C.solClaro, C.naranja, 0.35)}, C.tinta, C.ladrillo],
	[NADIE, {cenit: C.tinta, horizonte: mezcla(C.tinta, C.ladrillo, 0.45), sol: 0.32, relleno: 0.5, tono: mezcla(C.arena, C.gris, 0.15)}, C.blanco, C.sol],
	[LUGARSUYO, {cenit: C.solClaro, horizonte: mezcla(C.solClaro, C.blanco, 0.55), sol: 1.1, relleno: 1.05, tono: C.solClaro}, C.tinta, C.ladrillo],
	[RUBROS, {cenit: C.solClaro, horizonte: mezcla(C.arena, C.blanco, 0.3), sol: 1.15, relleno: 1.1, tono: claro}, C.tinta, C.ladrillo],
	[PREGUNTA, {cenit: C.sol, horizonte: C.solClaro, sol: 1.05, relleno: 1, tono: C.solClaro}, C.tinta, C.ladrillo],
	[CIERRE, {cenit: C.naranja, horizonte: C.solClaro, sol: 1, relleno: 0.9, tono: mezcla(C.solClaro, C.naranja, 0.3)}, C.tinta, C.ladrillo],
];
const fijo = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const aHex = (c: string) => {
	const n = c.match(/[\d.]+/g)!.map(Number);
	return '#' + n.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
};
const luzEn = (f: number): Luz => {
	const i = Math.max(0, LUCES.findLastIndex(([a]) => f >= a));
	const [a, b] = LUCES[i];
	const previa = LUCES[Math.max(0, i - 1)][1];
	const k = interpolate(f, [a, a + (a === LUGARSUYO ? 13 : 18)], [0, 1], {...fijo, easing: Easing.inOut(Easing.quad)});
	const col = (x: string, y: string) => aHex(interpolateColors(k, [0, 1], [x, y]));
	return {cenit: col(previa.cenit, b.cenit), horizonte: col(previa.horizonte, b.horizonte), tono: col(previa.tono, b.tono), sol: previa.sol + (b.sol - previa.sol) * k, relleno: previa.relleno + (b.relleno - previa.relleno) * k};
};

type Renglon = {t: string; l: number; r?: boolean; d?: number}; // l = letra, r = resaltado, d = cuadros de demora
type Frase = {a: number; b: number; top: number; r: Renglon[]};
const RUBRO = ['maquinaria,', 'hacienda,', 'herramientas,', 'insumos', 'y contratistas,'];
const FRASES: Frase[] = [
	{a: -26, b: VACAS, top: 236, r: [{t: '¿Tenés una', l: 122}, {t: 'sembradora', l: 162, r: true}, {t: 'parada en el galpón?', l: 98, d: 12}]},
	{a: VACAS + 5, b: TRACTOR, top: 250, r: [{t: '¿Unas', l: 122}, {t: 'vaquillonas', l: 172, r: true}, {t: 'para vender?', l: 122}]},
	{a: TRACTOR + 5, b: ALAMBRE, top: 250, r: [{t: '¿Necesitás', l: 122}, {t: 'un tractor', l: 176, r: true}, {t: 'usado', l: 176, r: true}]},
	{a: ALAMBRE + 5, b: MUCHO, top: 270, r: [{t: 'o un rollo', l: 150}, {t: 'de alambre?', l: 156, r: true}]},
	{a: MUCHO + 6, b: TELEFONO, top: 236, r: [{t: 'El campo del', l: 108}, {t: 'sudoeste chaqueño', l: 102}, {t: 'mueve mucho,', l: 138, r: true, d: 14}]},
	{a: TELEFONO + 5, b: ACOPIO, top: 236, r: [{t: 'pero casi todo', l: 116}, {t: 'se arregla', l: 116}, {t: 'por teléfono,', l: 142, r: true, d: 6}]},
	{a: ACOPIO + 4, b: COOP, top: 270, r: [{t: 'en el', l: 130}, {t: 'acopio', l: 216, r: true}]},
	{a: COOP + 4, b: NADIE, top: 270, r: [{t: 'o en la', l: 130}, {t: 'cooperativa,', l: 152, r: true}]},
	{a: NADIE + 8, b: NADIE + 50, top: 260, r: [{t: 'y si no conocés', l: 122}, {t: 'a nadie,', l: 196, r: true}]},
	{a: NADIE + 50, b: LUGARSUYO, top: 260, r: [{t: 'no te', l: 170}, {t: 'enterás.', l: 212, r: true}]},
	{a: LUGARSUYO + 9, b: RUBROS - 4, top: 226, r: [{t: 'En Chaco Al Toque', l: 102, r: true}, {t: 'el campo tiene', l: 108, d: 8}, {t: 'su lugar:', l: 108, d: 8}]},
	...RUBRO.map((t, i): Frase => ({a: RUBROS + i * RUBRO_PASO - 1, b: RUBROS + (i + 1) * RUBRO_PASO - 5 + (i === 4 ? 2 : 0), top: 300, r: [{t, l: [168, 190, 142, 210, 134][i], r: true}]})),
	{a: PUEBLOS + 3, b: PUEBLOS + 34, top: 250, r: [{t: 'ordenados', l: 160}, {t: 'por pueblo,', l: 172, r: true}]},
	{a: PUEBLOS + 34, b: SYLVINA + 4, top: 300, r: [{t: 'de', l: 110}, {t: 'Charata', l: 200, r: true}]},
	{a: SYLVINA + 4, b: GRATY, top: 300, r: [{t: 'a', l: 110}, {t: 'Santa Sylvina,', l: 142, r: true}]},
	{a: GRATY + 4, b: VILLA + 4, top: 300, r: [{t: 'de', l: 110}, {t: 'Du Graty', l: 190, r: true}]},
	{a: VILLA + 4, b: PREGUNTA, top: 300, r: [{t: 'a', l: 110}, {t: 'Villa Ángela.', l: 156, r: true}]},
	{a: PREGUNTA + 5, b: CIERRE, top: 236, r: [{t: '¿Y vos,', l: 150}, {t: 'qué tenés', l: 172, r: true, d: 5}, {t: 'para vender', l: 122, d: 14}, {t: 'del campo?', l: 122, d: 14}]},
];

export const ElCampo: React.FC = () => {
	const frame = useCurrentFrame();
	const luz = luzEn(frame);
	const {pose} = poseEn(TOMAS, frame);
	return (
		<AbsoluteFill style={{backgroundColor: luz.horizonte, fontFamily: TEXTO, overflow: 'hidden'}}>
			<Cielo frame={frame} luz={luz} horizonte={horizonteEn(pose)} az={pose.az} />
			{/* Las letras van en el cielo, detrás del campo: asoman por el horizonte. */}
			{FRASES.map((q) => (
				<Letras key={q.a} frame={frame} q={q} />
			))}
			<Pampa3D frame={frame} tomas={TOMAS} desde={DESDE} luz={luz} />
			<Marca frame={frame} />
			<Final frame={frame} />
		</AbsoluteFill>
	);
};

const NUBES = [[-300, 0.3, 1], [260, 0.52, 0.8], [820, 0.24, 1.2], [1350, 0.6, 0.9]];
const Cielo: React.FC<{frame: number; luz: Luz; horizonte: number; az: number}> = ({frame, luz, horizonte, az}) => {
	const {fps} = useVideoConfig();
	const noche = interpolate(frame, [NADIE, NADIE + 16, LUGARSUYO, LUGARSUYO + 10], [0, 1, 1, 0], fijo);
	// El sol que sale es el símbolo de la marca.
	const sube = spring({frame: frame - LUGARSUYO - 2, fps, config: {damping: 16, mass: 1.1}});
	const seva = interpolate(frame, [RUBROS - 10, RUBROS + 2], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	return (
		<>
			<AbsoluteFill style={{background: `linear-gradient(${luz.cenit} 0px, ${luz.cenit} ${horizonte * 0.18}px, ${luz.horizonte} ${horizonte}px)`}} />
			{noche > 0 && Array.from({length: 46}, (_, i) => (
				<div key={i} style={{position: 'absolute', left: (i * 397) % 1080, top: (i * 211) % 900, width: 4 + (i % 3) * 2, height: 4 + (i % 3) * 2, borderRadius: 9, background: C.solClaro, opacity: noche * (0.35 + 0.35 * Math.sin(frame * 0.2 + i * 2))}} />
			))}
			{NUBES.map(([x, y, e], i) => (
				<svg key={i} width={420 * e} height={150 * e} viewBox="0 0 420 150" style={{position: 'absolute', left: ((((x - az * 14 + frame * 0.7) % 1700) + 1700) % 1700) - 420, top: horizonte * y + 60, opacity: 0.5 * (1 - noche)}}>
					<path d="M60 130 a45 45 0 0 1 8 -88 a70 70 0 0 1 128 -12 a58 58 0 0 1 98 22 a40 40 0 0 1 62 78 z" fill={C.blanco} />
				</svg>
			))}
			{frame >= LUGARSUYO && seva < 1 && (
				<div style={{position: 'absolute', left: 540 - 235, top: horizonte + 40 - sube * 520 - seva * 200, width: 470, height: 470, opacity: 1 - seva, filter: `drop-shadow(0 0 50px ${alfa(C.blanco, 0.9)})`}}>
					<div style={{position: 'absolute', inset: -34, borderRadius: 999, background: C.blanco, opacity: 0.85}} />
					<Img src={staticFile('logo/chaco-al-toque-simbolo-color.svg')} style={{position: 'absolute', inset: 0, width: 470, height: 470, transform: `rotate(${(1 - sube) * -90}deg)`}} />
				</div>
			)}
		</>
	);
};

// Cada renglón sube desde atrás del horizonte, letra por letra.
const Letras: React.FC<{frame: number; q: Frase}> = ({frame, q}) => {
	const {fps} = useVideoConfig();
	if (frame < q.a || frame >= q.b) return null;
	const [, , texto, fuerte] = LUCES.findLast(([a]) => Math.max(q.a, 0) >= a)!;
	const s = interpolate(frame, [q.b - 5, q.b], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	let n = 0;
	return (
		<div style={{position: 'absolute', top: q.top, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, fontFamily: TITULO, fontWeight: 800, letterSpacing: '-0.045em', lineHeight: 1.06, whiteSpace: 'pre', opacity: 1 - s, transform: `translateY(${-s * 90}px) scale(${1 + s * 0.06})`}}>
			{q.r.map((r, i) => (
				<div key={i} style={{fontSize: r.l, color: r.r ? fuerte : texto, display: 'flex'}}>
					{[...r.t].map((c, j) => {
						const e = spring({frame: frame - q.a - (r.d ?? 0) - n++ * 0.45, fps, config: {damping: 13, mass: 0.55, stiffness: 150}});
						return (
							<span key={j} style={{display: 'inline-block', opacity: Math.min(1, e * 2.5), transform: `translateY(${(1 - e) * 420}px) scaleY(${1 + (1 - e) * 0.6})`, transformOrigin: '50% 100%'}}>
								{c}
							</span>
						);
					})}
				</div>
			))}
		</div>
	);
};

const Marca: React.FC<{frame: number}> = ({frame}) => {
	const op = interpolate(frame, [LUGARSUYO - 6, LUGARSUYO + 2, RUBROS - 4, RUBROS + 4, CIERRE - 4, CIERRE + 4], [1, 0, 0, 1, 1, 0], fijo);
	if (op <= 0) return null;
	return (
		<div style={{position: 'absolute', top: 108, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: op}}>
			<div style={{background: C.blanco, borderRadius: 99, padding: '14px 32px', boxShadow: `0 10px 28px ${alfa(C.tinta, 0.14)}`}}>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 58, display: 'block'}} />
			</div>
		</div>
	);
};

const Final: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < CIERRE + 4) return null;
	const e = (d: number) => spring({frame: frame - CIERRE - d, fps, config: {damping: 14, mass: 0.6}});
	return (
		<AbsoluteFill style={{fontFamily: TITULO, fontWeight: 800, alignItems: 'center', letterSpacing: '-0.04em', lineHeight: 1.05, whiteSpace: 'nowrap'}}>
			<div style={{position: 'absolute', top: 236, width: 940, height: 290, background: C.blanco, borderRadius: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `translateY(${(1 - e(5)) * -560}px)`, boxShadow: `0 30px 60px ${alfa(C.tinta, 0.2)}`}}>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 196, display: 'block'}} />
			</div>
			<div style={{position: 'absolute', top: 572, fontSize: 118, color: C.tinta, opacity: Math.min(1, e(16) * 2), transform: `translateY(${(1 - e(16)) * 200}px)`}}>Lo encontrás</div>
			<div style={{position: 'absolute', top: 690, fontSize: 176, color: C.ladrillo, opacity: Math.min(1, e(22) * 2), transform: `translateY(${(1 - e(22)) * 200}px)`}}>al toque.</div>
		</AbsoluteFill>
	);
};
