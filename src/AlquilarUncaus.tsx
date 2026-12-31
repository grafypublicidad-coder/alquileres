import {AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Cine3D, TomaCine} from './Cine3D';
import {C, TEXTO, TITULO, alfa, mezcla} from './marca';
import {ESCENAS as E} from './piezasMaqueta';

// "Alquilar cerca de la UNCAUS". Sáenz Peña como maqueta de arquitectura, con sus plantas y calles verdaderas.
// Texto y precios de Ivan; los tiempos siguen a la voz.
const T = {vivir: 57, avisos: 129, cinco: 222, casa5: 279, tres: 347, casa3: 401, medidor: 446, ensanche: 505, torres: 632, recibo: 780, comentarios: 870, llega: 920, cierre: 1018};
export const DURACION_UNCAUS = 1180;
const TOMAS: TomaCine[] = [
	{f: 0, id: 'facu', crear: E.facu},
	{f: T.vivir, id: 'vivir', crear: E.vivir},
	{f: T.avisos, id: 'avisos', crear: E.avisos},
	{f: T.cinco, id: 'cinco', crear: E.cinco},
	{f: T.casa5, id: 'cincoCasa', crear: E.cincoCasa},
	{f: T.tres, id: 'tres', crear: E.tres},
	{f: T.casa3, id: 'tresCasa', crear: E.tresCasa},
	{f: T.medidor, id: 'medidores', crear: E.medidores},
	{f: T.ensanche, id: 'ensanche', crear: E.ensanche},
	{f: T.torres, id: 'torres', crear: E.torres},
	{f: T.recibo, id: 'recibo', crear: E.recibo},
	{f: T.comentarios, id: 'comentarios', crear: E.comentarios},
	{f: T.llega, id: 'llega', crear: E.llega},
	{f: T.cierre, id: 'cierre', crear: E.cierre},
];
type Renglon = {t: string; l: number; r?: boolean; d?: number}; // l = letra, r = resaltado, d = demora
const PLACAS: {a: number; b: number; r: Renglon[]}[] = [
	{a: -20, b: T.vivir, r: [{t: '¿Te vas a estudiar', l: 92}, {t: 'a la UNCAUS?', l: 132, r: true}]},
	{a: T.vivir, b: T.avisos, r: [{t: 'Lo primero es', l: 92, d: 5}, {t: 'dónde vivir.', l: 146, r: true, d: 30}]},
	{a: T.avisos, b: T.cinco, r: [{t: 'Miramos los avisos', l: 92, d: 7}, {t: 'cerca de la facu.', l: 112, r: true, d: 56}]},
	{a: T.cinco, b: T.tres, r: [{t: 'Hay uno a', l: 92, d: 4}, {t: 'cinco cuadras', l: 134, r: true, d: 18}]},
	{a: T.tres, b: T.medidor, r: [{t: 'Otros a', l: 92, d: 5}, {t: 'tres cuadras', l: 142, r: true, d: 20}]},
	{a: T.medidor, b: T.ensanche, r: [{t: 'Luz y agua,', l: 92, d: 6}, {t: 'aparte.', l: 170, r: true, d: 25}]},
	{a: T.ensanche, b: T.torres, r: [{t: 'En el', l: 92, d: 7}, {t: 'Ensanche Sur', l: 136, r: true, d: 14}, {t: 'hay varios', l: 92, d: 51}]},
	{a: T.torres, b: T.recibo, r: [{t: 'El más caro que vimos', l: 80, d: 8}, {t: 'cerca de la universidad', l: 80, d: 44}]},
	{a: T.recibo, b: T.comentarios, r: [{t: '¿Y vos, cuánto', l: 92, d: 6}, {t: 'pagás de alquiler', l: 104, r: true, d: 34}, {t: 'en Sáenz Peña?', l: 92, d: 58}]},
	{a: T.comentarios, b: T.llega, r: [{t: 'Contalo en los', l: 92, d: 8}, {t: 'comentarios', l: 148, r: true, d: 22}]},
	{a: T.llega, b: T.cierre, r: [{t: 'Para el que llega', l: 92, d: 4}, {t: 'en marzo', l: 170, r: true, d: 26}, {t: 'sepa con qué se encuentra.', l: 68, d: 49}]},
];
const PRECIOS = [
	{a: T.casa5 + 5, b: T.tres, n: 250, pie: 'Departamento a 5 cuadras'},
	{a: T.casa3 + 3, b: T.medidor, n: 300, pie: 'Departamentos a 3 cuadras'},
	{a: 566, b: T.torres, n: 350, pie: 'Departamentos en el Ensanche Sur'},
	{a: 718, b: T.recibo, n: 380, pie: 'El más caro cerca de la UNCAUS'},
];
const fijo = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const sale = {...fijo, easing: Easing.bezier(0.16, 1, 0.3, 1)};
const LUZ = mezcla(C.arena, C.blanco, 0.6);

export const AlquilarUncaus: React.FC = () => {
	const frame = useCurrentFrame();
	const op = interpolate(frame, [T.cierre - 5, T.cierre], [1, 0], fijo);
	const mapa = frame < T.medidor || (frame >= T.ensanche && frame < T.torres) || frame >= T.comentarios;
	const corto = frame >= T.torres && frame < T.recibo;
	return (
		<AbsoluteFill style={{backgroundColor: LUZ, fontFamily: TEXTO, overflow: 'hidden'}}>
			<Audio src={staticFile('voz/uncaus.wav')} />
			<Cine3D frame={frame} tomas={TOMAS} fin={DURACION_UNCAUS} />
			<AbsoluteFill style={{background: `linear-gradient(${alfa(LUZ, 0.96)} 0px, ${alfa(LUZ, 0.88)} ${corto ? 360 : 420}px, ${alfa(LUZ, 0.42)} ${corto ? 450 : 610}px, transparent ${corto ? 540 : 750}px)`}} />
			<div style={{position: 'absolute', top: 122, left: 80, right: 80, display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: op}}>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 66}} />
				<div style={{fontWeight: 700, fontSize: 28, color: C.gris}}>Alquileres en Sáenz Peña</div>
			</div>
			{PLACAS.map((p) => (
				<Letras key={p.a} frame={frame} p={p} />
			))}
			{PRECIOS.map((p) => (
				<Precio key={p.a} frame={frame} p={p} />
			))}
			<Final frame={frame} />
			{mapa && (
				<div style={{position: 'absolute', left: 0, right: 0, top: 1506, textAlign: 'center'}}>
					<span style={{padding: '5px 16px', borderRadius: 10, background: alfa(LUZ, 0.86), fontSize: 22, fontWeight: 500, color: C.gris}}>© OpenStreetMap, Overture Maps · Edificios y recorridos ilustrativos</span>
				</div>
			)}
		</AbsoluteFill>
	);
};

const Letras: React.FC<{frame: number; p: (typeof PLACAS)[number]}> = ({frame, p}) => {
	if (frame < p.a || frame >= p.b) return null;
	const fuera = interpolate(frame, [p.b - 5, p.b], [1, 0], fijo);
	return (
		<div style={{position: 'absolute', left: 80, top: 250, opacity: fuera, transform: `translateY(${(1 - fuera) * -14}px)`}}>
			{p.r.map((r, i) => {
				const e = interpolate(frame - p.a - (r.d ?? i * 4), [0, 16], [0, 1], sale);
				return (
					<div key={i} style={{overflow: 'hidden', padding: '0.05em 0.05em 0.2em 0.04em', margin: '-0.05em 0 -0.1em -0.04em', fontSize: r.l, lineHeight: 1.06, width: 'max-content'}}>
						<div style={{fontFamily: TITULO, fontWeight: 800, letterSpacing: '-0.045em', whiteSpace: 'nowrap', color: r.r ? C.hondo : C.tinta, opacity: Math.min(1, e * 2), transform: `translateY(${(1 - e) * 105}%)`}}>{r.t}</div>
					</div>
				);
			})}
		</div>
	);
};

// Precio: cada cifra corre como un rodillo hasta la suya y frena.
const Precio: React.FC<{frame: number; p: (typeof PRECIOS)[number]}> = ({frame, p}) => {
	if (frame < p.a || frame >= p.b) return null;
	const t = frame - p.a;
	const e = interpolate(t, [0, 14], [0, 1], sale);
	const fuera = interpolate(frame, [p.b - 5, p.b], [1, 0], fijo);
	const letra = {fontFamily: TITULO, fontWeight: 800, fontSize: 150, lineHeight: '168px', letterSpacing: '-0.05em', color: C.blanco} as const;
	return (
		<div style={{position: 'absolute', left: 80, right: 80, top: p.a === 718 ? 1262 : 1222, opacity: fuera * Math.min(1, e * 2), transform: `translateY(${(1 - e) * 90}px)`}}>
			<div style={{borderRadius: 36, background: C.tinta, padding: '26px 44px 30px', boxShadow: `0 24px 60px ${alfa(C.tinta, 0.28)}`}}>
				<div style={{fontWeight: 700, fontSize: 38, color: C.solClaro}}>{p.pie}</div>
				<div style={{display: 'flex', alignItems: 'baseline', height: 168, overflow: 'hidden'}}>
					<span style={letra}>$</span>
					{String(p.n).split('').map((c, i) => {
						const v = interpolate(t, [2, 16 + i * 4], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
						const vueltas = 10 + Number(c);
						return (
							<span key={i} style={{display: 'inline-block', height: 168, overflow: 'hidden', alignSelf: 'flex-start', marginRight: -1, position: 'relative'}}>
								<span style={{display: 'block', transform: `translateY(${-v * vueltas * 168}px)`}}>
									{Array.from({length: vueltas + 1}, (_, n) => (
										<span key={n} style={{...letra, letterSpacing: 0, display: 'block', height: 168, textAlign: 'center'}}>{n % 10}</span>
									))}
								</span>
							</span>
						);
					})}
					<span style={letra}>.000</span>
					<span style={{marginLeft: 12, whiteSpace: 'nowrap', fontWeight: 700, fontSize: 42, color: C.solClaro}}>por mes</span>
				</div>
			</div>
		</div>
	);
};

const Final: React.FC<{frame: number}> = ({frame}) => {
	if (frame < T.cierre) return null;
	const e = (d: number) => interpolate(frame - T.cierre - d, [0, 20], [0, 1], sale);
	return (
		<AbsoluteFill style={{alignItems: 'center', fontFamily: TITULO, fontWeight: 800, letterSpacing: '-0.045em', lineHeight: 1.08, whiteSpace: 'nowrap'}}>
			<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{position: 'absolute', top: 290, width: 880, opacity: e(4), transform: `scale(${0.94 + 0.06 * e(4)})`}} />
			<div style={{position: 'absolute', top: 540, overflow: 'hidden', paddingBottom: 20, fontSize: 92, color: C.tinta}}>
				<div style={{transform: `translateY(${(1 - e(42)) * 110}%)`}}>
					Lo encontrás <span style={{color: C.hondo}}>al toque.</span>
				</div>
			</div>
			<div style={{position: 'absolute', top: 1432, padding: '10px 26px', borderRadius: 14, background: alfa(LUZ, 0.9), fontFamily: TEXTO, fontWeight: 700, fontSize: 32, letterSpacing: 0, color: C.tinta, opacity: e(70)}}>Fuente: avisos publicados</div>
		</AbsoluteFill>
	);
};
