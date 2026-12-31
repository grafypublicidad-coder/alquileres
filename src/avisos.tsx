// Tarjetas de aviso de muestra: sin datos ni precios inventados, solo la forma de un aviso.
import {C, TEXTO, TITULO, alfa, mezcla} from './marca';

export type Categoria = 0 | 1 | 2 | 3;
export const CATEGORIAS: {nombre: string; tonos: [string, string, string]; icono: (color: string) => React.ReactNode}[] = [
	{
		nombre: 'Alquileres',
		tonos: [C.sol, C.hondo, C.ladrillo],
		icono: (c) => <path d="M50 35 L66 49 H61.5 V63 H54 V54 H46 V63 H38.5 V49 H34 Z" fill={c} />,
	},
	{
		nombre: 'Autos y motos',
		tonos: [mezcla(C.monte, C.solClaro, 0.5), C.monte, mezcla(C.monte, C.tinta, 0.6)],
		icono: (c) => (
			<g fill={c}>
				<path d="M34 56 V50 L39 48 L43 40 H57 L62 48 L66 50 V56 Z" />
				<circle cx="42" cy="57" r="4.6" stroke={C.blanco} strokeWidth="1.8" />
				<circle cx="58" cy="57" r="4.6" stroke={C.blanco} strokeWidth="1.8" />
			</g>
		),
	},
	{
		nombre: 'Terrenos',
		tonos: [C.solClaro, C.sol, C.hondo],
		icono: (c) => (
			<g fill="none" stroke={mezcla(c, C.ladrillo, 0.55)} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
				<path d="M36 58 L43 42 H57 L64 58 Z" />
				<path d="M39.5 50 H60.5 M50 42 V58" strokeWidth="2.6" />
			</g>
		),
	},
	{
		nombre: 'Servicios',
		tonos: [mezcla(C.ladrillo, C.solClaro, 0.45), C.ladrillo, mezcla(C.ladrillo, C.tinta, 0.6)],
		icono: (c) => (
			<path
				d="M62.5 39.5 L56.5 45.5 L53.5 42.5 L59.5 36.5 A9.5 9.5 0 0 0 47.5 48 L36 59.5 A3.6 3.6 0 0 0 41 64 L52 52.5 A9.5 9.5 0 0 0 62.5 39.5 Z"
				fill={c}
			/>
		),
	},
];

export const Icono: React.FC<{cat: Categoria; lado: number; color?: string}> = ({cat, lado, color}) => (
	<svg width={lado} height={lado} viewBox="31 31 38 38" style={{display: 'block', flexShrink: 0}}>
		{CATEGORIAS[cat].icono(color ?? CATEGORIAS[cat].tonos[1])}
	</svg>
);

// La "foto" del aviso: un dibujo simple de lo que se ofrece.
export const Foto: React.FC<{cat: Categoria; v: number}> = ({cat, v}) => {
	const id = `f${cat}${v}`;
	const cielo = [mezcla(C.solClaro, C.blanco, 0.35), mezcla(C.sol, C.arena, 0.45), mezcla(C.naranja, C.arena, 0.55)][v % 3];
	const pared = [C.blanco, C.arena, mezcla(C.naranja, C.arena, 0.4)][v % 3];
	const chapa = [C.hondo, C.monte, C.naranja][v % 3];
	const goma = (x: number, r = 23) => (
		<g>
			<circle cx={x} cy={163} r={r} fill={C.tinta} />
			<circle cx={x} cy={163} r={r * 0.45} fill={C.arena} />
		</g>
	);
	return (
		<svg viewBox="0 0 300 210" preserveAspectRatio="xMidYMid slice" style={{display: 'block', width: '100%', height: '100%'}}>
			<defs>
				<linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor={cielo} />
					<stop offset="1" stopColor={C.arena} />
				</linearGradient>
			</defs>
			<rect width="300" height="210" fill={`url(#${id})`} />
			<circle cx={v % 2 ? 242 : 56} cy="46" r="20" fill={C.sol} opacity="0.8" />
			<path d="M0 132 Q80 112 160 128 T300 120 V210 H0 Z" fill={mezcla(C.monte, C.solClaro, 0.6)} />
			<rect y="166" width="300" height="44" fill={mezcla(C.arena, C.ladrillo, 0.3)} />
			{cat === 0 ? (
				<g>
					<ellipse cx="156" cy="178" rx="112" ry="9" fill={alfa(C.tinta, 0.25)} />
					<rect x="66" y="92" width="168" height="84" fill={pared} />
					<rect x="190" y="92" width="44" height="84" fill={alfa(C.tinta, 0.1)} />
					<path d="M50 96 L104 48 H198 L250 96 Z" fill={v % 2 ? C.hondo : C.ladrillo} />
					<path d="M198 48 L250 96 H214 Z" fill={alfa(C.tinta, 0.18)} />
					<rect x="134" y="118" width="32" height="58" rx="3" fill={mezcla(C.ladrillo, C.tinta, 0.35)} />
					<rect x="82" y="114" width="36" height="30" rx="3" fill={mezcla(C.monte, C.blanco, 0.65)} stroke={C.blanco} strokeWidth="4" />
					<rect x="182" y="114" width="36" height="30" rx="3" fill={mezcla(C.monte, C.blanco, 0.65)} stroke={C.blanco} strokeWidth="4" />
				</g>
			) : cat === 1 && v % 2 === 0 ? (
				<g>
					<ellipse cx="150" cy="184" rx="122" ry="9" fill={alfa(C.tinta, 0.28)} />
					<path d="M36 162 V128 Q38 118 58 114 L92 80 Q98 74 110 74 H186 Q196 74 202 82 L226 112 L254 120 Q264 124 264 136 V162 Z" fill={chapa} />
					<path d="M36 142 H264 V162 H36 Z" fill={alfa(C.tinta, 0.16)} />
					<path d="M78 112 L102 86 H142 V112 Z M152 86 H186 L208 112 H152 Z" fill={mezcla(C.tinta, C.arena, 0.25)} />
					<rect x="250" y="126" width="14" height="10" rx="3" fill={C.solClaro} />
					{goma(88)}
					{goma(212)}
				</g>
			) : cat === 1 ? (
				<g>
					<ellipse cx="150" cy="186" rx="112" ry="8" fill={alfa(C.tinta, 0.28)} />
					<path d="M84 160 L120 116 H176 L214 160 M176 116 L196 84 L216 80" fill="none" stroke={C.tinta} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
					<path d="M70 108 H128 L140 118 H186 L170 148 H122 Z" fill={chapa} />
					<rect x="62" y="100" width="66" height="13" rx="6" fill={C.tinta} />
					{goma(84, 27)}
					{goma(216, 27)}
				</g>
			) : cat === 2 ? (
				<g>
					<path d="M20 210 L86 128 H222 L286 210 Z" fill={mezcla(C.sol, C.monte, 0.22)} />
					<path d="M20 210 L86 128 H222 L286 210" fill="none" stroke={C.blanco} strokeWidth="4" strokeDasharray="11 8" />
					{[52, 86, 154, 222, 256].map((x, i) => (
						<rect key={x} x={x - 4} y={[136, 100, 100, 100, 136][i]} width="8" height={[36, 30, 30, 30, 36][i]} fill={C.ladrillo} />
					))}
					<path d="M52 146 L86 108 H222 L256 146" fill="none" stroke={C.ladrillo} strokeWidth="3" />
					{v % 2 ? <path d="M196 128 V92 M196 96 m-24 0 a24 22 0 1 1 48 0 a24 16 0 1 1 -48 0" fill={C.monte} stroke={C.monte} strokeWidth="6" /> : null}
				</g>
			) : (
				<g>
					<ellipse cx="150" cy="182" rx="98" ry="8" fill={alfa(C.tinta, 0.25)} />
					<path d="M116 98 V82 Q116 70 128 70 H172 Q184 70 184 82 V98" fill="none" stroke={C.tinta} strokeWidth="10" />
					<rect x="62" y="96" width="176" height="84" rx="10" fill={chapa} />
					<rect x="62" y="96" width="176" height="28" rx="10" fill={alfa(C.blanco, 0.25)} />
					<rect x="62" y="122" width="176" height="6" fill={alfa(C.tinta, 0.35)} />
					<rect x="136" y="112" width="28" height="26" rx="5" fill={C.solClaro} />
				</g>
			)}
		</svg>
	);
};

const barra = (w: string, alto: number, color: string): React.CSSProperties => ({width: w, height: alto, borderRadius: alto, background: color});
const GRIS = mezcla(C.arena, C.gris, 0.22);
export const AW = 300;
export const AH = 352;

export const Aviso: React.FC<{cat: Categoria; v: number; sombra?: string}> = ({cat, v, sombra}) => (
	<div
		style={{
			width: AW,
			height: AH,
			background: C.blanco,
			borderRadius: 24,
			padding: 12,
			boxSizing: 'border-box',
			boxShadow: sombra,
		}}
	>
		<div style={{height: 206, borderRadius: 15, overflow: 'hidden'}}>
			<Foto cat={cat} v={v} />
		</div>
		<div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '18px 8px 0'}}>
			<Icono cat={cat} lado={64} />
			<div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 13}}>
				<div style={barra(['92%', '78%', '100%'][v % 3], 17, GRIS)} />
				<div style={barra(['62%', '88%', '48%'][v % 3], 17, alfa(GRIS, 0.6))} />
				<div style={barra(['44%', '34%', '56%'][v % 3], 17, alfa(GRIS, 0.6))} />
			</div>
		</div>
	</div>
);

// Aviso grande de la toma 2: el precio está pintado en la foto y el texto no lo dice.
export const FW = 640;
export const FH = 716;
export const AvisoFoto: React.FC<{precio: string; pulso: number; sombra?: string}> = ({precio, pulso, sombra}) => (
	<div style={{width: FW, height: FH, background: C.blanco, borderRadius: 42, padding: 22, boxSizing: 'border-box', boxShadow: sombra}}>
		<div style={{height: 452, borderRadius: 26, overflow: 'hidden', position: 'relative'}}>
			<Foto cat={0} v={0} />
			<div
				style={{
					position: 'absolute',
					right: 22,
					top: 26,
					background: C.sol,
					color: C.tinta,
					fontFamily: TITULO,
					fontWeight: 800,
					fontSize: 74,
					lineHeight: 1,
					letterSpacing: -1.5,
					padding: '16px 26px 20px',
					borderRadius: 18,
					rotate: '4deg',
					scale: String(pulso),
					boxShadow: `0 10px 22px ${alfa(C.tinta, 0.3)}`,
				}}
			>
				{precio}
			</div>
		</div>
		<div style={{padding: '30px 14px 0', fontFamily: TEXTO}}>
			<div style={{fontWeight: 700, fontSize: 44, lineHeight: 1.1, color: C.tinta}}>Info en la foto</div>
			<div style={{...barra('86%', 24, GRIS), marginTop: 26}} />
			<div style={{...barra('58%', 24, alfa(GRIS, 0.6)), marginTop: 20}} />
		</div>
	</div>
);
