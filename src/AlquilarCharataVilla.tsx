import {AbsoluteFill, Audio, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cine3D, TomaCine} from './Cine3D';
import {C, TEXTO, TITULO, alfa, mezcla} from './marca';
import {CREMA, ESCENAS as E} from './piezasPueblo';

// "Alquilar en Charata y Villa Ángela". Estilo del reel de Rafaela que pasó Ivan (calles que se prenden, carteles verdes,
// números que giran), con los colores de la marca. Texto y precios de Ivan; los tiempos siguen a la voz.
const T = {va: 53, mira: 91, charata: 135, corre: 165, mono: 197, depto: 278, terminal: 333, precio2: 386, mascotas: 440, bichos: 482, precio3: 518, villa: 578, estrenar: 618, san: 712, calle: 766, precio5: 807, duplex: 904, precio6: 956, pueblo: 1020, cierre: 1120};
export const DURACION_ALQUILAR = 1290;

const TOMAS: TomaCine[] = [
	{f: 0, id: 'preguntaCh', crear: E.preguntaCh},
	{f: T.va, id: 'preguntaVa', crear: E.preguntaVa},
	{f: T.mira, id: 'arriba', crear: E.arriba},
	{f: T.charata, id: 'cartelCh', crear: E.cartelCh},
	{f: T.corre, id: 'correMono', crear: E.correMono},
	{f: T.mono, id: 'mono', crear: E.mono},
	{f: T.depto, id: 'depto', crear: E.depto},
	{f: T.terminal, id: 'terminal', crear: E.terminal},
	{f: T.precio2, id: 'deptoPrecio', crear: E.deptoPrecio},
	{f: T.mascotas, id: 'mascotas', crear: E.mascotas},
	{f: T.bichos, id: 'bichos', crear: E.bichos},
	{f: T.precio3, id: 'mascotasPrecio', crear: E.mascotasPrecio},
	{f: T.villa, id: 'cartelVa', crear: E.cartelVa},
	{f: T.estrenar, id: 'estrenar', crear: E.estrenar},
	{f: T.san, id: 'san', crear: E.san},
	{f: T.calle, id: 'correSan', crear: E.correSan},
	{f: T.precio5, id: 'sanPrecio', crear: E.sanPrecio},
	{f: T.duplex, id: 'duplex', crear: E.duplex},
	{f: T.precio6, id: 'duplexPrecio', crear: E.duplexPrecio},
	{f: T.pueblo, id: 'tuPueblo', crear: E.tuPueblo},
	{f: T.cierre, id: 'cierre', crear: E.cierre},
];

type Renglon = {t: string; l: number; r?: boolean; d?: number}; // l = letra, r = resaltado, d = demora
type Placa = {a: number; b: number; pueblo?: string; r: Renglon[]};
const CH = 'Charata', VA = 'Villa Ángela';
const PLACAS: Placa[] = [
	{a: -24, b: T.va, r: [{t: '¿Buscás alquilar', l: 136}, {t: 'en Charata', l: 200, r: true}]},
	{a: T.va, b: T.mira, r: [{t: 'o en', l: 136}, {t: 'Villa Ángela?', l: 180, r: true, d: 3}]},
	{a: T.mira, b: T.charata, r: [{t: 'Mirá lo que', l: 150}, {t: 'se pide.', l: 226, r: true, d: 6}]},
	{a: T.corre, b: T.precio2 - 108, pueblo: CH, r: [{t: 'Monoambiente', l: 154, r: true}, {t: 'para persona sola', l: 112, d: 24}]},
	{a: T.depto, b: T.terminal, pueblo: CH, r: [{t: 'Depto', l: 176, r: true, d: 5}, {t: 'de un dormitorio', l: 122, d: 24}]},
	{a: T.terminal, b: T.mascotas, pueblo: CH, r: [{t: 'A cuatro cuadras', l: 134, r: true}, {t: 'de la terminal', l: 134, d: 16}]},
	{a: T.mascotas, b: T.bichos, pueblo: CH, r: [{t: 'Dos', l: 176, r: true, d: 10}, {t: 'habitaciones', l: 164, r: true, d: 16}]},
	{a: T.bichos, b: T.villa, pueblo: CH, r: [{t: 'Acepta', l: 164}, {t: 'mascotas', l: 200, r: true, d: 11}]},
	{a: T.estrenar, b: T.san, pueblo: VA, r: [{t: 'Monoambiente', l: 154, r: true}, {t: 'a estrenar', l: 150, d: 18}]},
	{a: T.san, b: T.calle, pueblo: VA, r: [{t: 'Depto', l: 176, r: true, d: 6}, {t: 'de una habitación', l: 116, d: 24}]},
	{a: T.calle, b: T.precio5, pueblo: VA, r: [{t: 'Sobre calle', l: 134}, {t: 'San Lorenzo', l: 188, r: true, d: 14}]},
	{a: T.precio5, b: T.duplex, pueblo: VA, r: [{t: 'Bajó', l: 250, r: true}]},
	{a: T.duplex, b: T.pueblo, pueblo: VA, r: [{t: 'Dúplex', l: 220, r: true, d: 6}, {t: 'de dos pisos', l: 136, d: 22}]},
	{a: T.pueblo, b: T.cierre, r: [{t: '¿Y en tu pueblo,', l: 136}, {t: 'cuánto sale', l: 178, r: true, d: 34}, {t: 'alquilar?', l: 178, r: true, d: 48}]},
];
// Precios: a = entra el tablero, giros = [cuadro en que empieza a girar, valor]
const PRECIOS: {a: number; b: number; giros: [number, number][]}[] = [
	{a: 218, b: T.depto, giros: [[221, 150]]},
	{a: T.precio2, b: T.mascotas, giros: [[T.precio2, 190]]},
	{a: T.precio3, b: T.villa, giros: [[T.precio3, 350]]},
	{a: 653, b: T.san, giros: [[657, 170]]},
	{a: T.precio5 + 4, b: T.duplex, giros: [[T.precio5 + 8, 250], [860, 230]]},
	{a: T.precio6, b: T.pueblo, giros: [[T.precio6, 460]]},
];
const fijo = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const FONDO = mezcla(C.monte, C.tinta, 0.62);
const ANGOSTA = 0.84; // la letra de la marca, apenas más angosta y alta, como en la referencia

export const AlquilarCharataVilla: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{backgroundColor: FONDO, fontFamily: TEXTO, overflow: 'hidden'}}>
			<Audio src={staticFile('voz/alquilar.wav')} />
			<Cine3D frame={frame} tomas={TOMAS} fin={DURACION_ALQUILAR} />
			<AbsoluteFill style={{background: `linear-gradient(${alfa(FONDO, 0.92)} 0px, ${alfa(FONDO, 0.72)} 420px, ${alfa(FONDO, 0.3)} 680px, transparent 860px)`}} />
			<Encabezado frame={frame} />
			{PLACAS.map((p) => (
				<Letras key={p.a} frame={frame} p={p} />
			))}
			{PRECIOS.map((p) => (
				<Tablero key={p.a} frame={frame} p={p} />
			))}
			<Final frame={frame} />
			<div style={{position: 'absolute', right: 60, top: 124, textAlign: 'right', lineHeight: 1.3, padding: '5px 14px', borderRadius: 10, fontSize: 23, fontWeight: 500, color: alfa(CREMA, 0.9)}}>© OpenStreetMap{frame >= T.corre && frame < T.pueblo ? <><br />Viviendas y ubicaciones<br />ilustrativas</> : ''}</div>
		</AbsoluteFill>
	);
};

const Encabezado: React.FC<{frame: number}> = ({frame}) => {
	const op = interpolate(frame, [T.cierre - 6, T.cierre], [1, 0], fijo);
	if (op <= 0) return null;
	return <Img src={staticFile('logo/chaco-al-toque-horizontal-oscuro.svg')} style={{position: 'absolute', top: 120, left: 70, height: 70, opacity: op}} />;
};

const Letras: React.FC<{frame: number; p: Placa}> = ({frame, p}) => {
	const {fps} = useVideoConfig();
	if (frame < p.a || frame >= p.b) return null;
	const sale = interpolate(frame, [p.b - 3, p.b], [1, 0], fijo);
	const chapa = interpolate(frame - p.a, [0, 8], [0, 1], {...fijo, easing: Easing.out(Easing.back(1.6))});
	return (
		<div style={{position: 'absolute', left: 70, top: 236, opacity: sale}}>
			{p.pueblo && (
				<div style={{display: 'inline-block', padding: '10px 26px 12px', marginBottom: 14, borderRadius: 14, background: C.monte, border: `4px solid ${C.blanco}`, color: C.blanco, fontFamily: TITULO, fontWeight: 800, fontSize: 42, lineHeight: 1, letterSpacing: '-0.02em', transform: `scale(${chapa})`, transformOrigin: 'left center'}}>{p.pueblo}</div>
			)}
			{p.r.map((r, i) => {
				const e = spring({frame: frame - p.a - (r.d ?? i * 4), fps, config: {damping: 15, mass: 0.5, stiffness: 190}});
				return (
					<div key={i} style={{overflow: 'hidden', padding: '0.04em 0.05em 0.17em 0.04em', margin: '-0.06em 0 -0.06em -0.04em', fontSize: r.l, lineHeight: 1.02, width: 'max-content'}}>
						<div style={{fontFamily: TITULO, fontWeight: 800, letterSpacing: '-0.045em', whiteSpace: 'nowrap', color: r.r ? C.sol : CREMA, transform: `translateY(${(1 - e) * 125}%) scaleX(${ANGOSTA})`, transformOrigin: 'left center', width: 'max-content'}}>{r.t}</div>
					</div>
				);
			})}
		</div>
	);
};

// Una letra del tablero: gira como los carteles de las terminales hasta parar en la suya.
const AN = 122, AL = 178;
const Media: React.FC<{c: string; arriba: boolean; giro?: number}> = ({c, arriba, giro = 0}) => (
	<div style={{position: 'absolute', left: 0, top: arriba ? 0 : AL / 2, width: AN, height: AL / 2, overflow: 'hidden', borderRadius: arriba ? '16px 16px 0 0' : '0 0 16px 16px', background: arriba ? CREMA : mezcla(CREMA, C.sol, 0.16), transform: `perspective(600px) rotateX(${giro}deg)`, transformOrigin: arriba ? 'center bottom' : 'center top'}}>
		<div style={{position: 'absolute', left: 0, top: arriba ? 0 : -AL / 2, width: AN, height: AL, lineHeight: `${AL - 6}px`, textAlign: 'center', fontFamily: TITULO, fontWeight: 800, fontSize: 158, letterSpacing: '-0.04em', color: C.hondo}}>{c}</div>
	</div>
);
const Letra: React.FC<{frame: number; giros: [number, number][]; lugar: number}> = ({frame, giros, lugar}) => {
	const cifra = (n: number) => Math.floor(n / 10 ** (2 - lugar)) % 10;
	const g = giros.findLastIndex(([f]) => frame >= f);
	const fin = cifra(giros[Math.max(0, g)][1]);
	const antes = g > 0 ? cifra(giros[g - 1][1]) : 0;
	// Primera vez: varias vueltas. Cuando baja: de a un número.
	const pasos = g > 0 ? (antes - fin + 10) % 10 : 5 + lugar * 2;
	const ritmo = g > 0 ? 6 : 2.4;
	const v = g < 0 ? 0 : Math.min(pasos, (frame - giros[g][0]) / ritmo);
	const n = Math.floor(v), u = v - n;
	const val = (k: number) => String((((g > 0 ? fin + pasos - k : fin - pasos + k) % 10) + 10) % 10);
	const [a, b] = [val(n), val(Math.min(pasos, n + 1))];
	return (
		<div style={{position: 'relative', width: AN, height: AL}}>
			<Media c={u > 0 ? b : a} arriba />
			<Media c={a} arriba={false} />
			{u > 0 && u < 0.5 && <Media c={a} arriba giro={-u * 180} />}
			{u >= 0.5 && <Media c={b} arriba={false} giro={(1 - u) * 180} />}
			<div style={{position: 'absolute', left: 0, right: 0, top: AL / 2 - 2, height: 4, background: alfa(C.tinta, 0.35)}} />
		</div>
	);
};
const Tablero: React.FC<{frame: number; p: (typeof PRECIOS)[number]}> = ({frame, p}) => {
	const {fps} = useVideoConfig();
	if (frame < p.a || frame >= p.b) return null;
	const e = spring({frame: frame - p.a, fps, config: {damping: 15, mass: 0.6, stiffness: 170}});
	const ult = p.giros[p.giros.length - 1];
	const golpe = 1 + 0.06 * Math.sin(Math.PI * interpolate(frame, [ult[0] + 20, ult[0] + 30], [0, 1], fijo));
	const baja = p.giros.length > 1;
	const sale = interpolate(frame, [p.b - 3, p.b], [1, 0], fijo);
	const signo = {fontFamily: TITULO, fontWeight: 800, color: CREMA, letterSpacing: '-0.05em', lineHeight: 1} as const;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 1262, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: sale, transform: `translateY(${(1 - e) * 420}px) scale(${golpe})`}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 10, padding: '18px 30px', borderRadius: 34, background: alfa(FONDO, 0.94), border: `5px solid ${C.naranja}`, boxShadow: `0 18px 50px ${alfa(C.tinta, 0.5)}`}}>
				<div style={{...signo, fontSize: 128, marginRight: 4}}>$</div>
				{[0, 1, 2].map((i) => (
					<Letra key={i} frame={frame} giros={p.giros} lugar={i} />
				))}
				<div style={{...signo, fontSize: 128, marginLeft: 2}}>.000</div>
			</div>
			<div style={{display: 'flex', alignItems: 'center', gap: 22, marginTop: -4, padding: '8px 28px 11px', borderRadius: '0 0 20px 20px', background: C.naranja, color: C.tinta, fontWeight: 700, fontSize: 38, lineHeight: 1}}>
				por mes
				{baja && frame >= ult[0] && <span>· antes <span style={{textDecoration: 'line-through', textDecorationThickness: 4}}>$250.000</span></span>}
			</div>
		</div>
	);
};

const Final: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	if (frame < T.cierre) return null;
	const e = (d: number) => spring({frame: frame - T.cierre - d, fps, config: {damping: 15, mass: 0.6, stiffness: 150}});
	return (
		<AbsoluteFill style={{alignItems: 'center', fontFamily: TITULO, fontWeight: 800, letterSpacing: '-0.045em', lineHeight: 1.05, whiteSpace: 'nowrap'}}>
			<Img src={staticFile('logo/chaco-al-toque-horizontal-oscuro.svg')} style={{position: 'absolute', top: 270, width: 900, opacity: Math.min(1, e(3) * 1.4), transform: `scale(${0.8 + 0.2 * e(3)})`}} />
			<div style={{position: 'absolute', top: 540, overflow: 'hidden', fontSize: 124, paddingBottom: 18, color: CREMA}}>
				<div style={{transform: `translateY(${(1 - e(40)) * 120}%) scaleX(${ANGOSTA})`}}>Lo encontrás</div>
			</div>
			<div style={{position: 'absolute', top: 656, overflow: 'hidden', fontSize: 216, padding: '0 20px 40px', color: C.sol}}>
				<div style={{transform: `translateY(${(1 - e(62)) * 120}%) scaleX(${ANGOSTA})`}}>al toque.</div>
			</div>
			<div style={{position: 'absolute', top: 1450, padding: '10px 26px', borderRadius: 99, background: alfa(FONDO, 0.85), fontFamily: TEXTO, fontWeight: 500, fontSize: 34, letterSpacing: 0, color: CREMA, opacity: interpolate(frame - T.cierre, [80, 92], [0, 1], fijo)}}>Fuente: avisos publicados</div>
		</AbsoluteFill>
	);
};

