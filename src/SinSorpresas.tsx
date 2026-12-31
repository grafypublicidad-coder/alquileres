import {fuentesListas} from './fuentes';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, TEXTO, TITULO, alfa, mezcla} from './marca';
import {Estudio3D, Objeto, Plano} from './Estudio3D';
import {DISTINTO, PASO_TRES, PERFORA, PRENDE, PRIMERA, REVISAR} from './piezasRevisar';

void fuentesListas;

// Guion, en cuadros. Los textos son los de Ivan.
const TRES = 62; // antes de señar, revisá tres cosas
const UNO = 144; // portada "Uno: los papeles"
const TITULO_Y = 188;
const BOLETO = 270;
const DOS = 386; // portada "Dos: las deudas"
const IMPUESTOS = 430;
const QUEDA = 552;
const SERVICIOS = 646; // portada "Tres: los servicios"
const LUZ = 692;
const AGUA = 778;
const CALLE = 888;
const ESCRIBANO = 972;
const COMPARTI = 1096;
const CIERRE = 1170;
export const DURACION_SIN_SORPRESAS = CIERRE + 84; // 1254 = 41,8 s a 30 fps

const ORDEN: [keyof typeof REVISAR, number][] = [
	['comprar', -14], ['tres', TRES], ['papeles', UNO], ['titulo', TITULO_Y], ['boleto', BOLETO], ['deudas', DOS], ['impuestos', IMPUESTOS],
	['queda', QUEDA], ['servicios', SERVICIOS], ['luz', LUZ], ['agua', AGUA], ['calle', CALLE], ['escribano', ESCRIBANO], ['compartir', COMPARTI], ['chaco', CIERRE],
];
const OBJETOS: Objeto[] = ORDEN.map(([id, f], i) => ({id, crear: REVISAR[id], a: f, b: (ORDEN[i + 1]?.[1] ?? 9999) + 8}));

// La cámara: en cada escena entra girando y a mitad de camino cambia de ángulo.
const PLANOS: Plano[] = [
	{f: 0, id: 'comprar', az: [-70, -20], el: [6, 13], d: [420, 285], cy: 0.68, rol: [5, 0]},
	{f: 36, id: 'comprar', az: [24, 32], el: [24, 26], d: [285, 272], x: -4, cy: 0.67, z: 24},
	{f: TRES, id: 'tres', az: [40, 12], el: [8, 14], d: [330, 295], cy: 0.66},
	{f: TRES + PRIMERA + 2 * PASO_TRES + 12, id: 'tres', az: [-16, -24], el: [30, 32], d: [300, 285], cy: 0.66},
	{f: UNO, id: 'papeles', az: [-50, 10], el: [5, 12], d: [260, 298], cy: 0.6, rol: [-4, 0]},
	{f: TITULO_Y, id: 'titulo', az: [38, 14], el: [10, 14], d: [270, 285], cy: 0.64},
	{f: TITULO_Y + 38, id: 'titulo', az: [-14, -22], el: [10, 13], d: [270, 262], cy: 0.64},
	{f: BOLETO, id: 'boleto', az: [-46, -14], el: [4, 9], d: [230, 205], cy: 0.63, rol: [4, 0]},
	{f: BOLETO + DISTINTO - 8, id: 'boleto', az: [16, 4], el: [14, 16], d: [250, 275], cy: 0.63},
	{f: DOS, id: 'deudas', az: [55, -8], el: [28, 14], d: [330, 275], cy: 0.61, rol: [5, 0]},
	{f: IMPUESTOS, id: 'impuestos', az: [-40, -14], el: [6, 12], d: [270, 290], cy: 0.68},
	{f: IMPUESTOS + 46, id: 'impuestos', az: [-24, -20], el: [10, 12], d: [200, 215], x: -19, cy: 0.68, corte: true},
	{f: IMPUESTOS + 63, id: 'impuestos', az: [20, 18], el: [10, 13], d: [200, 265], x: 12, cy: 0.68},
	{f: QUEDA, id: 'queda', az: [44, 20], el: [30, 22], d: [330, 285], cy: 0.66},
	{f: QUEDA + 54, id: 'queda', az: [14, 6], el: [9, 11], d: [215, 200], x: 15, z: 20, cy: 0.66},
	{f: SERVICIOS, id: 'servicios', az: [-50, 6], el: [4, 10], d: [270, 312], cy: 0.61, rol: [-5, 0]},
	{f: LUZ, id: 'luz', az: [-52, -26], el: [7, 11], d: [280, 290], cy: 0.66, z: 30},
	{f: LUZ + PRENDE - 4, id: 'luz', az: [10, 22], el: [14, 20], d: [240, 285], x: 8, z: 30, cy: 0.66},
	{f: AGUA, id: 'agua', az: [30, 12], el: [16, 14], d: [220, 200], x: -24, cy: 0.67},
	{f: AGUA + PERFORA - 4, id: 'agua', az: [-34, -14], el: [8, 14], d: [235, 292], x: 8, z: 27, cy: 0.67, rol: [-3, 0]},
	{f: CALLE, id: 'calle', az: [-58, -30], el: [16, 20], d: [230, 250], x: -14, z: 14, cy: 0.64},
	{f: CALLE + 38, id: 'calle', az: [12, 26], el: [14, 24], d: [245, 285], x: 6, z: 14, cy: 0.64},
	{f: ESCRIBANO, id: 'escribano', az: [48, 14], el: [6, 11], d: [340, 292], cy: 0.7, z: 26},
	{f: ESCRIBANO + 58, id: 'escribano', az: [-14, -20], el: [15, 17], d: [255, 292], x: 0, z: 26, cy: 0.7},
	{f: COMPARTI, id: 'compartir', az: [-60, 8], el: [5, 10], d: [300, 265], cy: 0.66, z: 28, rol: [5, 0]},
	{f: CIERRE, id: 'chaco', az: [-46, -10], el: [72, 46], d: [230, 415], z: 0, cy: 0.5},
];

// Fondos plenos: cada color entra como un círculo que crece desde un punto de la pantalla.
const VERDE_AGUA = mezcla(C.monte, C.blanco, 0.72);
const FONDOS: [number, string, number, number][] = [
	[-99, C.naranja, 50, 60], [TRES, C.solClaro, 100, 70], [UNO, C.hondo, 0, 60], [TITULO_Y, C.arena, 100, 65], [BOLETO, C.sol, 0, 70], [BOLETO + DISTINTO - 6, C.naranja, 50, 62],
	[DOS, C.tinta, 100, 60], [IMPUESTOS, C.solClaro, 0, 70], [QUEDA, C.hondo, 100, 70], [SERVICIOS, C.sol, 0, 60], [LUZ, C.tinta, 100, 60], [LUZ + PRENDE, C.sol, 58, 48],
	[AGUA, VERDE_AGUA, 100, 70], [CALLE, C.naranja, 0, 65], [ESCRIBANO, C.arena, 100, 70], [COMPARTI, C.hondo, 50, 66], [CIERRE, C.solClaro, 50, 55],
];
const fondoEn = (f: number) => FONDOS.findLast(([a]) => f >= a)![1];
const oscuro = (c: string) => c === C.tinta || c === C.hondo;

type Palabra = {t: string; caja?: boolean; l?: number}; // caja = resaltada; l = letra propia
type Frase = {a: number; b: number; top: number; letra: number; lineas: (string | Palabra)[][]; centro?: boolean};
const c = (t: string, l?: number): Palabra => ({t, caja: true, l});
const FRASES: Frase[] = [
	{a: -6, b: TRES, top: 250, letra: 150, lineas: [['¿Vas', 'a'], ['comprar'], [c('un terreno?', 146)]]},
	{a: TRES + 4, b: TRES + 38, top: 260, letra: 164, lineas: [['Antes'], ['de señar,']]},
	{a: TRES + 34, b: UNO, top: 260, letra: 150, lineas: [['revisá'], [c('tres cosas.', 158)]]},
	{a: TITULO_Y + 3, b: BOLETO, top: 260, letra: 130, lineas: [['Si tiene', c('título')], ['y', c('mensura,')]]},
	{a: BOLETO + 3, b: BOLETO + DISTINTO - 6, top: 256, letra: 116, lineas: [['o si es solo un'], [c('boleto', 150)], ['de compraventa,']]},
	{a: BOLETO + DISTINTO - 4, b: DOS, top: 256, letra: 140, lineas: [['que'], [c('no es lo', 168)], [c('mismo.', 168)]]},
	{a: IMPUESTOS + 7, b: QUEDA, top: 236, letra: 92, lineas: [['Pedí', 'que', 'te', 'muestren'], ['que los', 'impuestos'], [c('municipales')], ['y', c('provinciales')], ['estén', 'al día,']]},
	{a: QUEDA + 7, b: SERVICIOS, top: 256, letra: 122, lineas: [['porque la', 'deuda'], ['puede', c('quedar')], [c('con el terreno.')]]},
	{a: LUZ + 7, b: AGUA, top: 260, letra: 190, lineas: [['¿Llega'], [c('la luz?')]]},
	{a: AGUA + 3, b: AGUA + PERFORA - 4, top: 260, letra: 170, lineas: [['¿Hay'], [c('agua de red', 160)]]},
	{a: AGUA + PERFORA - 2, b: CALLE, top: 260, letra: 126, lineas: [['o tenés'], ['que hacer'], [c('perforación?', 144)]]},
	{a: CALLE + 3, b: ESCRIBANO, top: 260, letra: 156, lineas: [['¿Es', c('asfalto')], ['o', c('ripio?')]]},
	{a: ESCRIBANO + 3, b: ESCRIBANO + 40, top: 260, letra: 170, lineas: [['Y siempre,'], [c('siempre,')]]},
	{a: ESCRIBANO + 42, b: COMPARTI, top: 250, letra: 126, lineas: [['consultá con'], [c('un escribano', 140)], ['antes de pagar.']]},
	{a: COMPARTI + 7, b: CIERRE, top: 260, letra: 178, lineas: [['¿Te sirvió?'], [c('Compartilo.', 150)]]},
];

const TEMAS = [
	{n: '1', uno: 'Uno:', que: 'los papeles', a: UNO, b: TITULO_Y, fin: DOS},
	{n: '2', uno: 'Dos:', que: 'las deudas', a: DOS, b: IMPUESTOS, fin: SERVICIOS},
	{n: '3', uno: 'Tres:', que: 'los servicios', a: SERVICIOS, b: LUZ, fin: ESCRIBANO},
];
const fijo = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const SinSorpresas: React.FC = () => {
	const frame = useCurrentFrame();
	const fondo = fondoEn(frame - 4);
	return (
		<AbsoluteFill style={{backgroundColor: C.naranja, fontFamily: TEXTO, overflow: 'hidden'}}>
			{FONDOS.map(([a, color, x, y], i) => {
				if (frame < a || frame > (FONDOS[i + 1]?.[0] ?? 9999) + 16) return null;
				const r = interpolate(frame, [a, a + 14], [0, 135], {...fijo, easing: Easing.inOut(Easing.quad)});
				return <AbsoluteFill key={a} style={{clipPath: `circle(${r}% at ${x}% ${y}%)`, background: `radial-gradient(circle at 50% 62%, ${mezcla(color, C.blanco, color === C.tinta ? 0.14 : 0.24)}, ${color} 62%)`}} />;
			})}
			{TEMAS.map((t) => (
				<Numero key={t.n} frame={frame} t={t} />
			))}
			<Estudio3D frame={frame} planos={PLANOS} objetos={OBJETOS} punto={oscuro(fondo) ? mezcla(fondo, C.blanco, 0.3) : mezcla(fondo, C.ladrillo, 0.38)} />
			{TEMAS.map((t) => (
				<Portada key={t.n} frame={frame} t={t} />
			))}
			{FRASES.map((q) => (
				<Letras key={q.a} frame={frame} q={q} />
			))}
			<Arriba frame={frame} />
			<Final frame={frame} />
		</AbsoluteFill>
	);
};

// Cada palabra salta desde abajo; las resaltadas llegan sobre una placa que se despliega.
const Letras: React.FC<{frame: number; q: Frase}> = ({frame, q}) => {
	const {fps} = useVideoConfig();
	if (frame < q.a || frame >= q.b) return null;
	const fondo = fondoEn(Math.max(q.a, frame - 5));
	const [texto, placa, sobre] = fondo === C.tinta ? [C.blanco, C.sol, C.tinta] : fondo === C.hondo ? [C.blanco, C.tinta, C.sol] : [C.tinta, C.tinta, C.blanco];
	const s = interpolate(frame, [q.b - 5, q.b], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	let n = 0;
	return (
		<div style={{position: 'absolute', top: q.top, left: 60, right: 60, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 26, fontFamily: TITULO, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.02, color: texto, opacity: 1 - s, transform: `translateX(${-s * 260}px) skewX(${s * 12}deg)`}}>
			{q.lineas.map((l, i) => (
				<div key={i} style={{display: 'flex', alignItems: 'center', gap: q.letra * 0.24, whiteSpace: 'nowrap'}}>
					{l.map((w, j) => {
						const p: Palabra = typeof w === 'string' ? {t: w} : w;
						const t = frame - q.a - n++ * 3;
						const e = spring({frame: t, fps, config: {damping: 12, mass: 0.5, stiffness: 160}});
						const abre = interpolate(t, [0, 8], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
						const giro = (i + j) % 2 ? 1.6 : -1.8;
						if (!p.caja) return <span key={j} style={{display: 'inline-block', fontSize: p.l ?? q.letra, opacity: t > 0 ? 1 : 0, transform: `translateY(${(1 - e) * 130}px) rotate(${(1 - e) * 9}deg) scale(${0.7 + 0.3 * e})`, transformOrigin: '0% 100%'}}>{p.t}</span>;
						return (
							<span key={j} style={{position: 'relative', display: 'inline-block', fontSize: p.l ?? q.letra, padding: '0.02em 0.2em 0.12em', opacity: t > 0 ? 1 : 0, transform: `rotate(${giro * e}deg)`}}>
								<span style={{position: 'absolute', inset: 0, background: placa, borderRadius: '0.2em', transform: `scaleX(${abre})`, transformOrigin: '0% 50%', boxShadow: `0 18px 40px ${alfa(C.tinta, 0.25)}`}} />
								<span style={{position: 'relative', display: 'inline-block', color: sobre, opacity: Math.min(1, Math.max(0, (t - 2) / 3)), transform: `translateY(${(1 - e) * 60}px) scale(${1 + 0.02 * Math.sin(t * 0.18)})`}}>{p.t}</span>
							</span>
						);
					})}
				</div>
			))}
		</div>
	);
};

// Número gigante detrás de los objetos.
type Tema = (typeof TEMAS)[number];
const Numero: React.FC<{frame: number; t: Tema}> = ({frame, t}) => {
	const {fps} = useVideoConfig();
	if (frame < t.a + 2 || frame > t.b + 8) return null;
	const e = spring({frame: frame - t.a - 2, fps, config: {damping: 13, mass: 0.7}});
	const s = interpolate(frame, [t.b - 4, t.b + 8], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', fontFamily: TITULO, fontWeight: 800, fontSize: 1250, lineHeight: 1, letterSpacing: '-0.05em', color: t.n === '2' ? C.naranja : t.n === '1' ? C.solClaro : C.blanco, opacity: Math.min(1, e * 2) * (1 - s), transform: `translateX(${s * -700}px) scale(${1.5 - 0.5 * e + (frame - t.a) * 0.0015}) rotate(${(1 - e) * -16}deg)`}}>{t.n}</div>
	);
};
const Portada: React.FC<{frame: number; t: Tema}> = ({frame, t}) => {
	const {fps} = useVideoConfig();
	if (frame < t.a + 6 || frame > t.b + 3) return null;
	const e = (d: number) => spring({frame: frame - t.a - d, fps, config: {damping: 13, mass: 0.6}});
	const s = interpolate(frame, [t.b - 4, t.b + 3], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	return (
		<div style={{position: 'absolute', left: 60, right: 60, bottom: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', fontFamily: TITULO, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.05, whiteSpace: 'nowrap', opacity: 1 - s, translate: `${-s * 400}px 0px`}}>
			<div style={{background: C.blanco, color: C.hondo, fontSize: 92, padding: '6px 40px 16px', borderRadius: 30, transform: `translateY(${(1 - e(6)) * 200}px) rotate(-3deg)`, opacity: Math.min(1, e(6) * 2)}}>{t.uno}</div>
			<div style={{background: t.n === '2' ? C.sol : C.tinta, color: t.n === '2' ? C.tinta : C.blanco, fontSize: 146, padding: '6px 44px 26px', borderRadius: 40, marginTop: -10, transform: `translateY(${(1 - e(10)) * 260}px) rotate(1.5deg)`, opacity: Math.min(1, e(10) * 2), boxShadow: `0 30px 60px ${alfa(C.tinta, 0.35)}`}}>{t.que}</div>
		</div>
	);
};

// Logo y avance: tres casilleros que se llenan con cada tema.
const Arriba: React.FC<{frame: number}> = ({frame}) => {
	const op = interpolate(frame, [CIERRE - 4, CIERRE + 4], [1, 0], fijo);
	if (op <= 0) return null;
	const claro = oscuro(fondoEn(frame - 9));
	const ve = interpolate(frame, [TRES + PRIMERA, TRES + PRIMERA + 10], [0, 1], fijo) * interpolate(frame, [COMPARTI - 6, COMPARTI + 2], [1, 0], fijo);
	return (
		<div style={{position: 'absolute', top: 112, left: 60, right: 60, height: 92, display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: op}}>
			<div style={{background: C.blanco, borderRadius: 99, padding: '15px 32px', boxShadow: `0 10px 28px ${alfa(C.tinta, 0.14)}`}}>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 60, display: 'block'}} />
			</div>
			<div style={{display: 'flex', gap: 12, opacity: ve}}>
				{TEMAS.map((t) => {
					const listo = frame >= t.fin;
					const activo = frame >= t.a && !listo;
					const borde = claro ? C.blanco : C.tinta;
					return (
						<div key={t.n} style={{width: 76, height: 76, borderRadius: 24, boxSizing: 'border-box', border: `5px solid ${listo ? C.monte : borde}`, background: listo ? C.monte : activo ? borde : 'transparent', color: activo ? (claro ? C.hondo : C.blanco) : borde, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITULO, fontWeight: 800, fontSize: 42, lineHeight: 1}}>
							{listo ? (
								<svg width="44" height="44" viewBox="0 0 36 36">
									<path d="M7 19 L15 27 L29 10" fill="none" stroke={C.blanco} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
								</svg>
							) : (
								t.n
							)}
						</div>
					);
				})}
			</div>
		</div>
	);
};

const Final: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < CIERRE + 4) return null;
	const e = (d: number) => spring({frame: frame - CIERRE - d, fps, config: {damping: 13, mass: 0.6}});
	return (
		<AbsoluteFill style={{fontFamily: TITULO, fontWeight: 800}}>
			<div style={{position: 'absolute', top: 190, left: 60, right: 60, height: 330, background: C.blanco, borderRadius: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `translateY(${(1 - e(4)) * -500}px) rotate(${(1 - e(4)) * -8}deg)`, boxShadow: `0 30px 60px ${alfa(C.tinta, 0.2)}`}}>
				<Img src={staticFile('logo/chaco-al-toque-horizontal-color.svg')} style={{height: 208, display: 'block'}} />
			</div>
			<div style={{position: 'absolute', bottom: 300, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 132, letterSpacing: '-0.035em', lineHeight: 1.05, whiteSpace: 'nowrap'}}>
				<div style={{color: C.tinta, transform: `translateY(${(1 - e(14)) * 300}px)`, opacity: Math.min(1, e(14) * 2)}}>Lo encontrás</div>
				<div style={{background: C.tinta, color: C.sol, padding: '4px 44px 24px', borderRadius: 40, marginTop: 14, transform: `translateY(${(1 - e(20)) * 300}px) rotate(-2deg)`, opacity: Math.min(1, e(20) * 2)}}>al toque.</div>
			</div>
		</AbsoluteFill>
	);
};
