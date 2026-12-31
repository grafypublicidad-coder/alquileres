// Prueba del estudio 3D con luz de cine, lentes y despiece. No es un video de la serie: sirve para mirar el look.
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {Estudio3D, Objeto, Plano} from './Estudio3D';
import {C, mezcla} from './marca';
import {REVISAR} from './piezasRevisar';

export const DURACION_MUESTRA = 180;
const armarse = (t: number) => interpolate(t, [4, 30], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.4))});
const OBJETOS: Objeto[] = [
	{id: 'comprar', crear: REVISAR.comprar, a: -40, b: 68, despiece: (t) => armarse(t - 40)},
	{id: 'luz', crear: REVISAR.luz, a: 60, b: 128},
	{id: 'escribano', crear: REVISAR.escribano, a: 120, b: 999},
];
const PLANOS: Plano[] = [
	{f: 0, id: 'comprar', az: [-60, -14], el: [8, 16], d: [330, 280], cy: 0.55, mm: [24, 35]},
	{f: 60, id: 'luz', az: [-40, 14], el: [8, 15], d: [270, 280], cy: 0.55, z: 30, mm: [35, 35]},
	{f: 120, id: 'escribano', az: [44, 4], el: [7, 13], d: [330, 285], cy: 0.55, z: 26, mm: [85, 60]},
];
const FONDOS = [C.naranja, C.sol, C.arena];

export const MuestraEstudio: React.FC<{cine?: boolean}> = ({cine = true}) => {
	const frame = useCurrentFrame();
	const fondo = FONDOS[Math.min(2, Math.floor(frame / 60))];
	return (
		<AbsoluteFill style={{background: `radial-gradient(circle at 50% 55%, ${mezcla(fondo, C.blanco, 0.3)}, ${fondo} 65%)`}}>
			<Estudio3D frame={frame} planos={PLANOS} objetos={OBJETOS} punto={mezcla(fondo, C.ladrillo, 0.38)} cine={cine} />
		</AbsoluteFill>
	);
};
