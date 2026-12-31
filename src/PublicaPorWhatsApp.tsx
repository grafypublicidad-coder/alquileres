import {fuentesListas} from './fuentes';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, TEXTO, TITULO, alfa, mezcla} from './marca';
import {ANCHO, Camara, DG, LngLat, Toma, Vuelo, crearRecorrido, proyectar} from './camara';
import {MESA, Pin, SOMBRA, fijo} from './AlquileresMuestra';
import {Mapa, Titulo} from './PorQueNace';
import {Encabezado, Final, PinesPueblos} from './ParaNegocios';
import {Foto, RUBROS, Rubro} from './avisos';
import {Escena3D, Estado, Pieza} from './Escena3D';
import {fichaRubro, lotes} from './piezasCampo';
import {MAQUETAS_VENTA, interesado} from './piezasVenta';

void fuentesListas;

export const DURACION_WHATSAPP = 900; // 30 s a 30 fps

// Guion, en cuadros. Los textos de los títulos son los de Ivan.
const RELOJ = 44;
const MANO = 100;
const FOTO = 150;
const CHAT = 198; // "nos mandás por WhatsApp"
const QUE = 232;
const CUANTO = 258;
const DONDE = 286;
const PERMISO = 324;
const AVISO = 384; // el aviso, con precio, medidas y datos
const MEDIDAS = 406;
const DATOS = 428;
const PUBLICA = 466;
const AVISAMOS = 504;
const VENDE = 572;
const MOTO = 618; // "Sirve para una moto,"
const TERRENO = 656;
const CASA = 688;
const GALPON = 724;
const ESCRIBI = 774;
const CIERRE = 832;

// Punto a tantos metros al este y al norte de otro.
const mover = (c: LngLat, este: number, norte: number): LngLat => [
	c[0] + este / (111320 * Math.cos((c[1] * Math.PI) / 180)),
	c[1] + norte / 110540,
];
// Todo pasa en Du Graty: la cámara cruza el pueblo hacia el este hasta el terreno y después vuelve.
const LOTE = mover(DG, 2050, -250);
const SUDOESTE: LngLat = [-60.982, -27.46];
const ESCENAS: {id: keyof typeof MAQUETAS_VENTA; c: LngLat; a: number; b: number}[] = [
	{id: 'vender', c: mover(DG, -600, -250), a: -20, b: RELOJ + 12},
	{id: 'reloj', c: mover(DG, 350, -250), a: RELOJ - 8, b: MANO + 12},
	{id: 'mano', c: mover(DG, 1200, -250), a: MANO - 8, b: FOTO + 12},
	{id: 'foto', c: LOTE, a: FOTO - 8, b: CHAT + 16},
	{id: 'vendido', c: LOTE, a: VENDE - 6, b: MOTO + 12},
	{id: 'moto', c: mover(DG, 1100, -250), a: MOTO - 8, b: TERRENO + 12},
	{id: 'terreno', c: mover(DG, 150, -250), a: TERRENO - 8, b: CASA + 12},
	{id: 'casa', c: mover(DG, -800, -250), a: CASA - 8, b: GALPON + 12},
	{id: 'galpon', c: mover(DG, -1750, -250), a: GALPON - 8, b: ESCRIBI + 12},
];
const de = (id: string) => ESCENAS.find((e) => e.id === id)!.c;
const toma = (f: number, id: string, b: number, gb: number): Toma => ({f, c: de(id), z: 16.74, p: 57, b, gb, gz: 0.0016, cy: 1200});
const TOMAS: Toma[] = [
	toma(22, 'vender', -10, 0.22),
	toma(74, 'reloj', 8, 0.22),
	toma(126, 'mano', -8, 0.22),
	toma(176, 'foto', -16, 0.22),
	{f: 510, c: DG, z: 15.1, p: 57, b: -14, gb: 0.16, gz: 0.0022, cy: 1080},
	toma(598, 'vendido', 10, -0.22),
	toma(638, 'moto', -8, 0.22),
	toma(673, 'terreno', 10, -0.22),
	toma(707, 'casa', -10, 0.22),
	toma(750, 'galpon', 8, -0.22),
	{f: 840, c: SUDOESTE, z: 9.06, p: 42, b: 0, gb: 0.04, gz: 0.0006, cy: 980},
];
const VUELOS: Vuelo[] = [
	[RELOJ - 8, RELOJ + 8, 16.3],
	[MANO - 8, MANO + 8, 16.3],
	[FOTO - 8, FOTO + 8, 16.3],
	[CHAT + 14, CHAT + 50, 99],
	[VENDE - 8, VENDE + 12, 99],
	[MOTO - 8, MOTO + 8, 16.3],
	[TERRENO - 8, TERRENO + 8, 16.3],
	[CASA - 8, CASA + 8, 16.3],
	[GALPON - 8, GALPON + 8, 16.3],
	[ESCRIBI - 8, ESCRIBI + 22, 99],
];
const {camara} = crearRecorrido(TOMAS, VUELOS);

const mez = (a: number, b: number, t: number) => a + (b - a) * t;
const suave = Easing.bezier(0.45, 0, 0.2, 1);
const rebote = (t: number) => interpolate(t, [0, 11], [0, 1], {...fijo, easing: Easing.out(Easing.back(1.7))});

// ---- Du Graty con avisos: el nuevo en el medio. Orden ilustrativo ----
const enPantalla = (x: number, y: number) => {
	const g = (-14 * Math.PI) / 180;
	return mover(DG, x * Math.cos(g) + y * Math.sin(g), -x * Math.sin(g) + y * Math.cos(g));
};
const NUEVO = enPantalla(0, -170);
const FICHAS: {cat: Rubro; c: LngLat}[] = (
	[
		[-620, 370, 0],
		[20, 540, 1],
		[640, 350, 4],
		[-700, -130, 1],
		[700, -170, 0],
		[-560, -660, 5],
		[640, -700, 3],
	] as [number, number, Rubro][]
).map(([x, y, cat]) => ({cat, c: enPantalla(x, y)}));
const CAE = PUBLICA + 16; // el aviso toca el mapa

const PIEZAS: Pieza[] = [
	{id: 'lotes', crear: () => lotes(5600, 4800, [2050, 3150, 4150, 5150].map((x) => [x - 4450, -250 - 1250])), c: mover(DG, 4450, 1250), escala: 1, giro: 0},
	...ESCENAS.map((e) => ({id: e.id, crear: MAQUETAS_VENTA[e.id], c: e.c, escala: 5.5, giro: 0})),
	...FICHAS.map((f, i) => ({id: `ficha${i}`, crear: () => fichaRubro(f.cat, i), c: f.c, escala: 6.6, giro: 14})),
	{id: 'nuevo', crear: () => fichaRubro(2, 0), c: NUEVO, escala: 11.5, giro: 14},
	{id: 'interesado', crear: interesado, c: enPantalla(350, -430), escala: 19, giro: 14},
];

export const PublicaPorWhatsApp: React.FC = () => {
	const frame = useCurrentFrame();
	const cam = camara(frame);
	const estado = (p: Pieza): Estado => {
		if (p.id === 'lotes') return frame < TERRENO - 8 ? {crece: 1, sube: 0} : null;
		const e = ESCENAS.find((x) => x.id === p.id);
		if (e) {
			if (frame < e.a || frame > e.b) return null;
			// El frente siempre mira a cámara, con un giro lento.
			return {crece: e.a < 0 ? 1 : rebote(frame - e.a - 2), sube: 0, giro: -cam.bearing + interpolate(frame, [e.a, e.b], [-13, 11]), t: frame - Math.max(0, e.a)};
		}
		if (frame < CHAT + 50 || frame > VENDE + 8) return null;
		const chau = interpolate(frame, [VENDE - 6, VENDE + 5], [1, 0], fijo);
		if (p.id === 'nuevo') return frame < CAE ? null : {crece: rebote(frame - CAE) * chau, sube: 0};
		if (p.id === 'interesado') return frame < AVISAMOS ? null : {crece: rebote(frame - AVISAMOS) * chau, sube: 0, t: frame - AVISAMOS};
		return {crece: chau, sube: 0};
	};
	return (
		<AbsoluteFill style={{backgroundColor: MESA, fontFamily: TEXTO}}>
			<Mapa frame={frame} cam={cam} mover={camara} />
			<Escena3D cam={cam} piezas={PIEZAS} estado={estado} />
			{/* Los lotes van por encima del mapa: llevan su propia neblina hacia el horizonte. */}
			<AbsoluteFill
				style={{
					background: alfa(C.arena, 0.94),
					maskImage: 'linear-gradient(180deg, #000 0%, #000 22%, transparent 36%)',
					opacity: interpolate(frame, [MANO - 6, MANO + 4, CHAT + 10, CHAT + 16, VENDE - 2, VENDE + 8, TERRENO - 8, TERRENO + 4], [0, 1, 1, 0, 0, 1, 1, 0], fijo),
				}}
			/>
			<PinesFichas frame={frame} cam={cam} />
			<PinesPueblos frame={frame} cam={cam} region={ESCRIBI} />
			<Visor frame={frame} />
			<Velo frame={frame} />
			<Chat frame={frame} />
			<AvisoGrande frame={frame} cam={cam} />
			<Notificacion frame={frame} />
			<Encabezado frame={frame} cierre={CIERRE} />

			<Titulo frame={frame} desde={-20} hasta={RELOJ + 2} letra={124}>
				¿Querés
				<br />
				<span style={{color: C.hondo}}>vender algo</span>
			</Titulo>
			<Titulo frame={frame} desde={RELOJ + 1} hasta={MANO + 2} letra={96}>
				y <span style={{color: C.hondo}}>no tenés tiempo</span>
				<br />
				de armar el aviso?
			</Titulo>
			<Titulo frame={frame} desde={MANO + 1} hasta={FOTO + 2} letra={92}>
				<span style={{color: C.hondo}}>Tranqui,</span> nosotros
				<br />
				te damos una mano.
			</Titulo>
			<Titulo frame={frame} desde={FOTO + 1} hasta={CHAT + 2} letra={118}>
				Le sacás
				<br />
				<span style={{color: C.hondo}}>unas fotos,</span>
			</Titulo>
			<Titulo frame={frame} desde={CHAT + 3} hasta={PERMISO + 2} letra={74}>
				nos mandás por <span style={{color: C.monte}}>WhatsApp</span>
			</Titulo>
			<Renglon frame={frame} desde={QUE} hasta={CUANTO}>
				qué es,
			</Renglon>
			<Renglon frame={frame} desde={CUANTO} hasta={DONDE}>
				cuánto pedís
			</Renglon>
			<Renglon frame={frame} desde={DONDE} hasta={PERMISO + 2}>
				y en qué pueblo está.
			</Renglon>
			<Titulo frame={frame} desde={PERMISO + 3} hasta={AVISO + 2} letra={88}>
				<span style={{color: C.hondo}}>Con tu permiso,</span>
				<br />
				armamos el aviso
				<br />
				tal cual lo querés:
			</Titulo>
			<Titulo frame={frame} desde={AVISO + 3} hasta={PUBLICA + 2} letra={82}>
				con <span style={{color: C.hondo}}>el precio,</span>{' '}
				<Entra frame={frame} desde={MEDIDAS}>
					<span style={{color: C.hondo}}>las medidas</span>
				</Entra>
				<br />
				<Entra frame={frame} desde={DATOS}>
					y <span style={{color: C.hondo}}>los datos</span> bien a la vista.
				</Entra>
			</Titulo>
			<Titulo frame={frame} desde={PUBLICA + 3} hasta={AVISAMOS + 2} letra={132}>
				Lo <span style={{color: C.hondo}}>publicamos,</span>
			</Titulo>
			<Titulo frame={frame} desde={AVISAMOS + 3} hasta={VENDE + 2} letra={88}>
				y cuando aparece
				<br />
				alguien interesado,
				<br />
				<span style={{color: C.hondo}}>te avisamos.</span>
			</Titulo>
			<Titulo frame={frame} desde={VENDE + 3} hasta={MOTO + 2} letra={108}>
				Vos solo te
				<br />
				<span style={{color: C.hondo}}>ocupás de vender.</span>
			</Titulo>
			<Titulo frame={frame} desde={MOTO + 1} hasta={TERRENO + 2} letra={124}>
				Sirve para
				<br />
				<span style={{color: C.hondo}}>una moto,</span>
			</Titulo>
			<Titulo frame={frame} desde={TERRENO + 1} hasta={CASA + 2} letra={140}>
				<span style={{color: C.hondo}}>un terreno,</span>
			</Titulo>
			<Titulo frame={frame} desde={CASA + 1} hasta={GALPON + 2} letra={124}>
				<span style={{color: C.hondo}}>una casa</span>
				<br />
				para alquilar
			</Titulo>
			<Titulo frame={frame} desde={GALPON + 1} hasta={ESCRIBI + 2} letra={108}>
				o lo que tengas
				<br />
				<span style={{color: C.hondo}}>en el galpón.</span>
			</Titulo>
			<Final frame={frame} escribi={ESCRIBI} cierre={CIERRE} />
			<div
				style={{
					position: 'absolute',
					right: 60,
					bottom: 200,
					fontSize: 24,
					lineHeight: 1,
					color: C.tinta,
					fontWeight: 500,
					background: alfa(C.blanco, 0.8),
					borderRadius: 10,
					padding: '8px 14px',
				}}
			>
				© OpenStreetMap
			</div>
		</AbsoluteFill>
	);
};

const Entra: React.FC<{frame: number; desde: number; children: React.ReactNode}> = ({frame, desde, children}) => {
	const e = interpolate(frame, [desde, desde + 10], [0, 1], {...fijo, easing: Easing.out(Easing.back(1.5))});
	return <span style={{display: 'inline-block', opacity: Math.min(1, e * 1.4), translate: `0px ${(1 - e) * 60}px`}}>{children}</span>;
};

// Segundo renglón del título, en una placa naranja.
const Renglon: React.FC<{frame: number; desde: number; hasta: number; children: React.ReactNode}> = ({frame, desde, hasta, children}) => {
	const {fps} = useVideoConfig();
	if (frame < desde || frame > hasta) return null;
	const e = spring({frame: frame - desde, fps, config: {damping: 14, mass: 0.6}});
	const s = interpolate(frame, [hasta - 4, hasta], [0, 1], fijo);
	return (
		<div style={{position: 'absolute', top: 376, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: Math.min(1, e * 1.5) * (1 - s), transform: `perspective(1200px) translateY(${(1 - e) * 60 - s * 30}px) rotateX(${(1 - e) * -50}deg)`}}>
			<div
				style={{
					background: `linear-gradient(180deg, ${mezcla(C.naranja, C.sol, 0.45)}, ${C.naranja})`,
					color: C.tinta,
					fontFamily: TITULO,
					fontWeight: 800,
					fontSize: 84,
					lineHeight: 1.1,
					letterSpacing: -2,
					padding: '10px 44px 18px',
					borderRadius: 34,
					whiteSpace: 'nowrap',
					boxShadow: `0 10px 0 ${C.hondo}, 0 34px 56px ${alfa(SOMBRA, 0.36)}`,
				}}
			>
				{children}
			</div>
		</div>
	);
};

// ---- Fotos: el visor de la cámara, dos disparos y las copias ----
const DISPAROS = [FOTO + 17, FOTO + 31];
const Visor: React.FC<{frame: number}> = ({frame}) => {
	const op = interpolate(frame, [FOTO + 4, FOTO + 12, CHAT - 2, CHAT + 6], [0, 1, 1, 0], fijo);
	if (op <= 0) return null;
	const luz = Math.max(...DISPAROS.map((d) => interpolate(frame, [d - 1, d, d + 7], [0, 0.85, 0], fijo)));
	const cierra = Math.max(...DISPAROS.map((d) => interpolate(frame, [d - 5, d, d + 5], [0, 1, 0], fijo)));
	const x0 = 70 + cierra * 26;
	const y0 = 640 + cierra * 26;
	const x1 = ANCHO - x0;
	const y1 = 1470 - cierra * 26;
	const L = 110;
	return (
		<>
			<svg width={ANCHO} height={1920} style={{position: 'absolute', opacity: op, filter: `drop-shadow(0 4px 8px ${alfa(SOMBRA, 0.5)})`}}>
				<path
					d={`M${x0} ${y0 + L} V${y0} H${x0 + L} M${x1 - L} ${y0} H${x1} V${y0 + L} M${x1} ${y1 - L} V${y1} H${x1 - L} M${x0 + L} ${y1} H${x0} V${y1 - L}`}
					fill="none"
					stroke={C.blanco}
					strokeWidth={14}
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
				<circle cx={ANCHO / 2} cy={1580} r={66} fill="none" stroke={C.blanco} strokeWidth={12} />
				<circle cx={ANCHO / 2} cy={1580} r={48 - cierra * 10} fill={C.naranja} />
			</svg>
			<AbsoluteFill style={{background: C.blanco, opacity: luz}} />
			{DISPAROS.map((d, i) => {
				const e = interpolate(frame, [d + 1, d + 14], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)});
				if (e <= 0) return null;
				return (
					<div key={d} style={{position: 'absolute', left: mez(ANCHO / 2, 210 + i * 34, e) - 130, top: mez(1050, 1590 - i * 10, e) - 100, scale: String(mez(2.6, 1, e)), rotate: `${mez(0, [-9, 5][i], e)}deg`, opacity: Math.min(1, e * 3) * op}}>
						<Copia v={i + 1} ancho={260} />
					</div>
				);
			})}
		</>
	);
};
const Copia: React.FC<{v: number; ancho: number}> = ({v, ancho}) => (
	<div style={{width: ancho, height: ancho * 0.74, borderRadius: 22, overflow: 'hidden', border: `10px solid ${C.blanco}`, boxSizing: 'border-box', background: C.blanco, boxShadow: `0 16px 30px ${alfa(SOMBRA, 0.36)}`}}>
		<div style={{width: '100%', height: '100%', borderRadius: 12, overflow: 'hidden'}}>
			<Foto cat={2} v={v} />
		</div>
	</div>
);

const Velo: React.FC<{frame: number}> = ({frame}) => {
	const velo = interpolate(frame, [CHAT - 2, CHAT + 12, PUBLICA - 2, PUBLICA + 14], [0, 1, 1, 0], fijo);
	if (velo <= 0) return null;
	return <AbsoluteFill style={{backdropFilter: `blur(${velo * 10}px)`, background: `radial-gradient(1200px 1500px at 30% 20%, ${alfa(C.arena, 0.8)}, ${alfa(mezcla(C.arena, C.naranja, 0.42), 0.72)})`, opacity: velo}} />;
};

// ---- La charla ----
const TW = 680;
const TH = 1090;
const TX = (ANCHO - TW) / 2;
const TY = 566;
const BORDE = 18;
const CABEZA = 168;
const Globo: React.FC<{frame: number; desde: number; y: number; mio?: boolean; children: React.ReactNode}> = ({frame, desde, y, mio, children}) => {
	const {fps} = useVideoConfig();
	if (frame < desde) return null;
	const e = spring({frame: frame - desde, fps, config: {damping: 13, mass: 0.5}});
	return (
		<div
			style={{
				position: 'absolute',
				top: y,
				[mio ? 'right' : 'left']: 22,
				background: mio ? mezcla(C.monte, C.blanco, 0.76) : C.blanco,
				borderRadius: mio ? '32px 32px 8px 32px' : '32px 32px 32px 8px',
				padding: '18px 28px 20px 20px',
				display: 'flex',
				alignItems: 'center',
				gap: 20,
				opacity: Math.min(1, e * 1.6),
				scale: String(0.6 + 0.4 * e),
				transformOrigin: mio ? '100% 100%' : '0% 100%',
				boxShadow: `0 8px 18px ${alfa(SOMBRA, 0.18)}`,
				whiteSpace: 'nowrap',
			}}
		>
			{children}
		</div>
	);
};
const DIBUJOS = {
	pin: <path d="M20 4 C12 4 7 10 7 17 C7 26 20 37 20 37 C20 37 33 26 33 17 C33 10 28 4 20 4 Z M20 12 A5 5 0 1 1 20 22 A5 5 0 1 1 20 12 Z" fill={C.hondo} fillRule="evenodd" />,
	plata: <text x="20" y="32" textAnchor="middle" fontFamily={TITULO} fontWeight={800} fontSize="34" fill={C.hondo}>$</text>,
	lote: <path d="M5 32 L11 10 H29 L35 32 Z M8 21 H32 M20 10 V32" fill="none" stroke={C.hondo} strokeWidth="3.6" strokeLinejoin="round" />,
	regla: <path d="M4 14 H36 V27 H4 Z M10 14 V20 M16 14 V22 M22 14 V20 M28 14 V22" fill="none" stroke={C.hondo} strokeWidth="3.4" strokeLinejoin="round" />,
	lista: <path d="M6 11 H9 M15 11 H34 M6 20 H9 M15 20 H34 M6 29 H9 M15 29 H28" fill="none" stroke={C.hondo} strokeWidth="4" strokeLinecap="round" />,
};
const Dibujo: React.FC<{cual: keyof typeof DIBUJOS; lado?: number}> = ({cual, lado = 84}) => (
	<div style={{width: lado, height: lado, borderRadius: lado * 0.3, background: mezcla(C.naranja, C.blanco, 0.78), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
		<svg width={lado * 0.68} height={lado * 0.68} viewBox="0 0 40 40">
			{DIBUJOS[cual]}
		</svg>
	</div>
);
const Dato: React.FC<{cual: keyof typeof DIBUJOS; arriba: string; abajo: string}> = ({cual, arriba, abajo}) => (
	<>
		<Dibujo cual={cual} />
		<div>
			<div style={{fontSize: 30, fontWeight: 500, lineHeight: 1.2, color: C.gris}}>{arriba}</div>
			<div style={{fontSize: 46, fontWeight: 700, lineHeight: 1.15, letterSpacing: -0.5, color: C.tinta}}>{abajo}</div>
		</div>
	</>
);
const Chat: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	const seVa = AVISO - 24;
	if (frame < CHAT || frame > AVISO) return null;
	const e = spring({frame: frame - CHAT, fps, config: {damping: 17, mass: 0.7}});
	const s = interpolate(frame, [seVa, seVa + 16], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	const giro = interpolate(frame, [CHAT, CHAT + 60, PERMISO + 20], [-10, 5, -5], {...fijo, easing: Easing.inOut(Easing.quad)});
	const sube = interpolate(frame, [PERMISO + 2, PERMISO + 12], [0, 270], {...fijo, easing: suave});
	return (
		<div
			style={{
				position: 'absolute',
				left: TX,
				top: TY,
				width: TW,
				height: TH,
				opacity: Math.min(1, e * 1.5) * (1 - s),
				transform: `perspective(2200px) translateY(${(1 - e) * 500}px) scale(${mez(0.9, 1, e) - s * 0.3}) rotateX(${(1 - e) * 30}deg) rotateY(${giro + s * 60}deg)`,
			}}
		>
			<div style={{position: 'absolute', inset: 0, borderRadius: 78, background: C.tinta, boxShadow: `${-giro * 1.6}px 12px 0 ${mezcla(C.tinta, C.ladrillo, 0.35)}, 0 60px 90px ${alfa(C.tinta, 0.42)}`}} />
			<div style={{position: 'absolute', inset: BORDE, borderRadius: 60, overflow: 'hidden', background: mezcla(C.arena, C.solClaro, 0.25)}}>
				<div style={{position: 'absolute', left: 0, right: 0, top: CABEZA, bottom: 0}}>
					<div style={{position: 'absolute', inset: 0, translate: `0px ${-sube}px`}}>
						{[0, 1].map((i) => {
							const p = spring({frame: frame - CHAT - 10 - i * 7, fps, config: {damping: 14, mass: 0.6}});
							return (
								<div key={i} style={{position: 'absolute', top: 24, right: 22 + (1 - i) * 296, opacity: Math.min(1, p * 1.5), translate: `0px ${(1 - p) * 300}px`, rotate: `${(1 - p) * 12}deg`}}>
									<Copia v={i + 1} ancho={284} />
								</div>
							);
						})}
						<Globo frame={frame} desde={QUE + 3} y={262} mio>
							<Dato cual="lote" arriba="Qué es" abajo="Un terreno" />
						</Globo>
						<Globo frame={frame} desde={CUANTO + 3} y={410} mio>
							<Dato cual="plata" arriba="Cuánto pido" abajo="Mi precio" />
						</Globo>
						<Globo frame={frame} desde={DONDE + 3} y={558} mio>
							<Dato cual="pin" arriba="En qué pueblo está" abajo="Du Graty" />
						</Globo>
						<Globo frame={frame} desde={PERMISO + 4} y={724}>
							<div style={{fontSize: 46, fontWeight: 700, lineHeight: 1.2, color: C.tinta, padding: '10px 6px 10px 12px'}}>¿Armamos el aviso?</div>
						</Globo>
						<Globo frame={frame} desde={PERMISO + 17} y={850} mio>
							<div style={{fontSize: 46, fontWeight: 700, lineHeight: 1.2, color: C.tinta, padding: '10px 6px 10px 12px'}}>¡Dale!</div>
						</Globo>
					</div>
				</div>
				<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: CABEZA, background: `linear-gradient(160deg, ${mezcla(C.monte, C.sol, 0.12)}, ${C.monte})`, display: 'flex', alignItems: 'center', gap: 22, padding: '40px 30px 0', boxSizing: 'border-box'}}>
					<div style={{width: 92, height: 92, borderRadius: 46, background: C.blanco, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
						<Img src={staticFile('logo/chaco-al-toque-simbolo-color.svg')} style={{width: 72, height: 72, display: 'block'}} />
					</div>
					<div style={{fontWeight: 700, fontSize: 46, letterSpacing: -0.5, color: C.blanco}}>Chaco Al Toque</div>
				</div>
				<div style={{position: 'absolute', top: 14, left: '50%', marginLeft: -65, width: 130, height: 28, borderRadius: 14, background: C.tinta}} />
			</div>
		</div>
	);
};

// ---- El aviso armado: después baja al mapa y se convierte en ficha ----
const GW = 780;
const GH = 1030;
const AvisoGrande: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	const {fps} = useVideoConfig();
	const nace = AVISO - 18;
	if (frame < nace || frame > CAE + 6) return null;
	const e = spring({frame: frame - nace, fps, config: {damping: 15, mass: 0.7}});
	const v = interpolate(frame, [PUBLICA - 2, CAE + 3], [0, 1], {...fijo, easing: Easing.bezier(0.5, 0, 0.7, 1)});
	const q = proyectar(cam, NUEVO, 90);
	const x = mez(ANCHO / 2, q.x, v);
	const y = mez(TY + 20 + GH / 2, q.y, v) - Math.sin(Math.PI * v) * 110;
	const pop = (d: number) => spring({frame: frame - d, fps, config: {damping: 11, mass: 0.5}});
	const precio = pop(AVISO + 3);
	const med = interpolate(frame, [MEDIDAS + 2, MEDIDAS + 14], [0, 1], {...fijo, easing: suave});
	const giro = interpolate(frame, [nace, AVISO + 10, PUBLICA], [0, -5, 5], fijo);
	const fila = (i: number, cual: keyof typeof DIBUJOS, texto: string, desde: number) => {
		const p = pop(desde);
		return (
			<div style={{position: 'absolute', left: 40, top: 610 + i * 130, display: 'flex', alignItems: 'center', gap: 26}}>
				<div style={{scale: String(0.75 + 0.25 * p), opacity: 0.35 + 0.65 * Math.min(1, p)}}>
					<Dibujo cual={cual} lado={98} />
				</div>
				<div style={{position: 'relative', width: 560, height: 98}}>
					<div style={{position: 'absolute', left: 0, top: 36, height: 28, width: [430, 340, 380][i], borderRadius: 14, background: mezcla(C.arena, C.gris, 0.2), opacity: 1 - Math.min(1, p * 1.5)}} />
					<div style={{position: 'absolute', left: 0, top: 18, fontSize: 52, lineHeight: 1.2, fontWeight: 700, letterSpacing: -0.8, color: C.tinta, whiteSpace: 'nowrap', opacity: Math.min(1, p), translate: `${(1 - p) * 50}px 0px`}}>{texto}</div>
				</div>
			</div>
		);
	};
	const flecha = (x1: number, y1: number, x2: number, y2: number) => {
		const mx = (x1 + x2) / 2;
		const my = (y1 + y2) / 2;
		const [ax, ay, bx, by] = [mez(mx, x1, med), mez(my, y1, med), mez(mx, x2, med), mez(my, y2, med)];
		const L = Math.hypot(x2 - x1, y2 - y1);
		const [ux, uy] = [(x2 - x1) / L, (y2 - y1) / L];
		const punta = (px: number, py: number, s: number) => `M${px + s * (ux * 7 - uy * 5)} ${py + s * (uy * 7 + ux * 5)} L${px} ${py} L${px + s * (ux * 7 + uy * 5)} ${py + s * (uy * 7 - ux * 5)}`;
		const d = `M${ax} ${ay} L${bx} ${by} ${punta(ax, ay, 1)} ${punta(bx, by, -1)}`;
		return (
			<>
				<path d={d} fill="none" stroke={C.blanco} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
				<path d={d} fill="none" stroke={C.monte} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
			</>
		);
	};
	const medida = (texto: string, left: number, top: number) => (
		<div style={{position: 'absolute', left, top, translate: '-50% -50%', scale: String(pop(MEDIDAS + 7)), background: C.monte, color: C.blanco, fontWeight: 700, fontSize: 36, lineHeight: 1, padding: '12px 22px 14px', borderRadius: 40, border: `4px solid ${C.blanco}`}}>{texto}</div>
	);
	return (
		<div
			style={{
				position: 'absolute',
				left: x - GW / 2,
				top: y - GH / 2,
				width: GW,
				height: GH,
				background: C.blanco,
				borderRadius: 48,
				opacity: Math.min(1, e * 1.6) * interpolate(v, [0.85, 1], [1, 0], fijo),
				transform: `perspective(2000px) scale(${mez(mez(0.6, 1, e), 0.16, v)}) rotateX(${Math.sin(Math.PI * v) * 40}deg) rotateY(${(1 - e) * -80 + giro}deg)`,
				boxShadow: `0 12px 0 ${C.hondo}, 0 54px 80px ${alfa(SOMBRA, 0.4)}`,
			}}
		>
			<div style={{position: 'absolute', left: 26, right: 26, top: 26, height: 546}}>
				<div style={{position: 'absolute', inset: 0, borderRadius: 30, overflow: 'hidden'}}>
					<Foto cat={2} v={1} />
				</div>
				{med > 0 ? (
					<svg viewBox="0 0 300 210" preserveAspectRatio="xMidYMid slice" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
						{flecha(38, 196, 268, 196)}
						{flecha(236, 126, 284, 186)}
					</svg>
				) : null}
				{medida('Frente', 372, 500)}
				{medida('Fondo', 640, 385)}
				<div
					style={{
						position: 'absolute',
						left: -44,
						top: 26,
						background: C.sol,
						color: C.tinta,
						fontFamily: TITULO,
						fontWeight: 800,
						fontSize: 78,
						lineHeight: 1,
						letterSpacing: -2,
						padding: '18px 34px 24px',
						borderRadius: 22,
						rotate: '-4deg',
						opacity: Math.min(1, precio * 2),
						scale: String(mez(1.9, 1, precio)),
						boxShadow: `0 8px 0 ${C.hondo}, 0 22px 34px ${alfa(C.tinta, 0.32)}`,
						whiteSpace: 'nowrap',
					}}
				>
					$ Tu precio
				</div>
			</div>
			{fila(0, 'lote', 'Terreno en Du Graty', AVISO - 4)}
			{fila(1, 'regla', 'Medidas claras', MEDIDAS + 6)}
			{fila(2, 'lista', 'Todos los datos', DATOS + 4)}
		</div>
	);
};

// ---- En el mapa ----
const ALTURA_PIN = [180, 120, 120, 145, 190, 135];
const PinesFichas: React.FC<{frame: number; cam: Camara}> = ({frame, cam}) => {
	if (frame < CHAT + 50 || frame > VENDE + 2) return null;
	const op = interpolate(frame, [VENDE - 8, VENDE], [1, 0], fijo);
	const t = frame - CAE - 6;
	const base = proyectar(cam, NUEVO, 190);
	const piso = proyectar(cam, NUEVO, 0);
	const cae = interpolate(t, [0, 8], [1, 0], {...fijo, easing: Easing.in(Easing.quad)});
	const brinco = (u: number, alto: number) => (u > 0 ? Math.abs(Math.sin(u * 0.3)) * Math.exp(-u * 0.1) * alto : 0);
	const lista = FICHAS.map((f, i) => ({...f, i, base: proyectar(cam, f.c, ALTURA_PIN[f.cat])})).sort((a, b) => a.base.y - b.base.y);
	return (
		<div style={{opacity: op}}>
			{lista.map((f) => (
				<div key={f.i} style={{opacity: interpolate(f.base.y, [610, 680], [0, 1], fijo)}}>
					<Pin i={200 + f.i} base={f.base} sombra={f.base} pique={0} escala={0.74} destacado tonos={RUBROS[f.cat].tonos} icono={RUBROS[f.cat].icono} />
				</div>
			))}
			{t > 0 ? (
				<>
					{/* Ondas cuando alguien se interesa */}
					<svg width={ANCHO} height={1920} style={{position: 'absolute'}}>
						{[0, 1, 2, 3].map((k) => {
							const u = interpolate(frame - AVISAMOS - 6 - k * 13, [0, 34], [0.25, 1], fijo);
							return u > 0.25 && u < 1 ? <ellipse key={k} cx={piso.x} cy={piso.y} rx={90 + u * 330} ry={(90 + u * 330) * 0.55} fill="none" stroke={C.hondo} strokeWidth={12 * (1 - u) + 2} opacity={1 - u} /> : null;
						})}
					</svg>
					<div style={{opacity: Math.min(1, t / 4)}}>
						<Pin i={260} base={base} sombra={base} pique={cae * 220 + brinco(t - 8, 40) + brinco(frame - AVISAMOS - 26, 60)} escala={1.45} destacado tonos={RUBROS[0].tonos} icono={RUBROS[2].icono} />
					</div>
				</>
			) : null}
		</div>
	);
};

const Notificacion: React.FC<{frame: number}> = ({frame}) => {
	const {fps} = useVideoConfig();
	const nace = AVISAMOS + 24;
	if (frame < nace || frame > VENDE + 8) return null;
	const e = spring({frame: frame - nace, fps, config: {damping: 13, mass: 0.6}});
	const s = interpolate(frame, [VENDE - 4, VENDE + 6], [0, 1], {...fijo, easing: Easing.in(Easing.quad)});
	const tiembla = Math.sin((frame - nace) * 1.5) * 1.6 * Math.exp(-(frame - nace) * 0.12);
	return (
		<div
			style={{
				position: 'absolute',
				left: 60,
				right: 60,
				bottom: 290,
				background: C.blanco,
				borderRadius: 44,
				padding: '32px 36px 36px',
				display: 'flex',
				alignItems: 'center',
				gap: 30,
				opacity: Math.min(1, e * 1.5) * (1 - s),
				transform: `perspective(1500px) translateY(${(1 - e) * 240 + s * 120}px) rotateX(${(1 - e) * 30}deg) rotate(${tiembla}deg)`,
				boxShadow: `0 10px 0 ${C.monte}, 0 44px 70px ${alfa(SOMBRA, 0.42)}`,
			}}
		>
			<div style={{width: 128, height: 128, borderRadius: 64, background: mezcla(C.monte, C.blanco, 0.82), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
				<Img src={staticFile('logo/chaco-al-toque-simbolo-color.svg')} style={{width: 98, height: 98, display: 'block'}} />
			</div>
			<div>
				<div style={{fontSize: 34, lineHeight: 1.2, fontWeight: 500, color: C.gris}}>Chaco Al Toque</div>
				<div style={{fontSize: 50, lineHeight: 1.15, fontWeight: 700, letterSpacing: -1, color: C.tinta, whiteSpace: 'nowrap'}}>
					Hay alguien interesado
				</div>
			</div>
		</div>
	);
};
