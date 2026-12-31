// Un solo campo en 3D con horizonte y cielo: la cámara viaja de una parada a la otra sin cortar.
import {useLayoutEffect, useRef, useState} from 'react';
import {Easing, interpolate, useDelayRender} from 'remotion';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {ALTO, ANCHO} from './camara';
import {fuentesListas} from './fuentes';
import {C, mezcla} from './marca';
import {LUGAR, Lugar, pampa, viento} from './piezasPampa';

export type Par = [number, number];
// Toma: cada valor va de [entrada] a [salida]. x, y, z = punto que mira, medido desde la parada.
export type Toma = {f: number; en: Lugar; x?: Par; y?: Par; z?: Par; az: Par; el: Par; d: Par; cy: number; mm?: Par; rol?: Par; paso?: number; salto?: number; corte?: boolean};
export type Luz = {cenit: string; horizonte: string; sol: number; relleno: number; tono: string};

const fijo = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const MM = 18 / Math.tan((36 / 2) * (Math.PI / 180));
const RAD = Math.PI / 180;
const mez = (a: number, b: number, t: number) => a + (b - a) * t;
type Pose = {x: number; y: number; z: number; az: number; el: number; d: number; cy: number; mm: number; rol: number};

const una = (tomas: Toma[], i: number, frame: number): Pose => {
	const p = tomas[i];
	const fin = tomas[i + 1]?.f ?? p.f + 90;
	const t = frame - p.f;
	const k = 0.6 * interpolate(t, [0, 30], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)}) + 0.4 * (t / (fin - p.f));
	const v = ([a, b]: Par) => mez(a, b, k);
	const [X, Y] = LUGAR[p.en];
	return {x: X + v(p.x ?? [0, 0]), y: Y + v(p.y ?? [0, 0]), z: v(p.z ?? [20, 20]), az: v(p.az), el: v(p.el), d: v(p.d), cy: p.cy, mm: v(p.mm ?? [MM, MM]), rol: v(p.rol ?? [0, 0])};
};
export const poseEn = (tomas: Toma[], frame: number) => {
	const i = Math.max(0, tomas.findLastIndex((p) => frame >= p.f));
	const p = tomas[i];
	const ahora = una(tomas, i, frame);
	const t = frame - p.f;
	const paso = p.paso ?? 16;
	if (!i || p.corte || t >= paso) return {pose: ahora, barrido: 0};
	const antes = una(tomas, i - 1, frame);
	const k = Easing.inOut(Easing.cubic)((t + 1) / (paso + 1));
	const pose = Object.fromEntries((Object.keys(ahora) as (keyof Pose)[]).map((c) => [c, mez(antes[c], ahora[c], k)])) as Pose;
	const arco = Math.sin(Math.PI * k);
	pose.z += arco * (p.salto ?? 0);
	return {pose, barrido: tomas[i - 1].en === p.en ? 0 : arco};
};
// Altura del horizonte en la pantalla, para apoyar el cielo y el sol.
export const horizonteEn = (p: Pose) => ALTO * p.cy - ((ALTO / 2) * p.mm * Math.tan(p.el * RAD)) / 18;

export const Pampa3D: React.FC<{frame: number; tomas: Toma[]; desde: Record<Lugar, number>; luz: Luz}> = ({frame, tomas, desde, luz}) => {
	const ref = useRef<HTMLCanvasElement>(null);
	const {delayRender, continueRender, cancelRender} = useDelayRender();
	const [carga] = useState(() => delayRender('Armando el campo'));
	const [m, setM] = useState<{r: THREE.WebGLRenderer; escena: THREE.Scene; sol: THREE.DirectionalLight; contra: THREE.DirectionalLight; hemi: THREE.HemisphereLight; lente: THREE.PerspectiveCamera; paradas: ReturnType<typeof pampa>['paradas']} | null>(null);
	const {pose, barrido} = poseEn(tomas, frame);

	useLayoutEffect(() => {
		fuentesListas
			.then(() => {
				const r = new THREE.WebGLRenderer({canvas: ref.current!, alpha: true, antialias: true, preserveDrawingBuffer: true});
				r.setPixelRatio(1);
				r.setSize(ANCHO, ALTO, false);
				r.shadowMap.enabled = true;
				r.shadowMap.type = THREE.PCFSoftShadowMap;
				r.toneMapping = THREE.NeutralToneMapping;
				const escena = new THREE.Scene();
				const pm = new THREE.PMREMGenerator(r);
				escena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
				escena.environmentRotation.x = Math.PI / 2;
				pm.dispose();
				escena.fog = new THREE.Fog(C.arena, 420, 1500);
				const hemi = new THREE.HemisphereLight(C.blanco, mezcla(C.arena, C.naranja, 0.35), 0.5);
				const sol = new THREE.DirectionalLight(C.blanco, 2.7);
				const contra = new THREE.DirectionalLight(C.blanco, 1.2);
				sol.castShadow = true;
				sol.shadow.mapSize.set(2048, 2048);
				sol.shadow.radius = 4;
				sol.shadow.bias = -0.0008;
				sol.shadow.normalBias = 0.4;
				escena.add(hemi, sol, sol.target, contra, contra.target);
				const {g, paradas} = pampa();
				escena.add(g);
				const lente = new THREE.PerspectiveCamera(36, ANCHO / ALTO, 8, 4000);
				lente.up.set(0, 0, 1);
				setM({r, escena, sol, contra, hemi, lente, paradas});
				continueRender(carga);
			})
			.catch(cancelRender);
	}, [cancelRender, carga, continueRender]);

	useLayoutEffect(() => {
		if (!m) return;
		const {r, escena, sol, contra, hemi, lente, paradas} = m;
		viento.value = frame;
		for (const k of Object.keys(paradas) as Lugar[]) {
			const o = paradas[k];
			o.visible = Math.abs(LUGAR[k][0] - pose.x) < 520;
			if (o.visible) o.userData.mover(frame - desde[k]);
		}
		const mira = new THREE.Vector3(pose.x, pose.y, pose.z);
		lente.position.set(Math.sin(pose.az * RAD) * Math.cos(pose.el * RAD), -Math.cos(pose.az * RAD) * Math.cos(pose.el * RAD), Math.sin(pose.el * RAD)).multiplyScalar((pose.d * pose.mm) / MM).add(mira);
		lente.position.z = Math.max(5, lente.position.z);
		lente.fov = (2 * Math.atan(18 / pose.mm)) / RAD;
		lente.lookAt(mira);
		lente.rotateZ(pose.rol * RAD);
		lente.setViewOffset(ANCHO, ALTO, 0, ALTO * (0.5 - pose.cy), ANCHO, ALTO);
		const niebla = escena.fog as THREE.Fog;
		niebla.color.set(luz.horizonte);
		niebla.near = 300 + pose.d;
		niebla.far = 1300 + pose.d;
		escena.environmentIntensity = 0.3 * luz.relleno;
		hemi.intensity = 0.55 * luz.relleno;
		sol.intensity = 2.8 * luz.sol;
		sol.color.set(luz.tono);
		contra.intensity = 1.1 * Math.max(luz.sol, 0.35);
		const lado = Math.max(130, pose.d * 0.62); // la sombra cubre lo que se ve
		Object.assign(sol.shadow.camera, {left: -lado, right: lado, top: lado, bottom: -lado, near: 10, far: 1400});
		sol.shadow.camera.updateProjectionMatrix();
		sol.position.set(pose.x - 330, pose.y - 270, 470);
		sol.target.position.set(pose.x, pose.y + lado * 0.3, 0);
		contra.position.set(pose.x - Math.sin((pose.az + 25) * RAD) * 200, pose.y + Math.cos((pose.az + 25) * RAD) * 200, 130);
		contra.target.position.set(pose.x, pose.y, 20);
		r.render(escena, lente);
	});

	return (
		<>
			<svg width="0" height="0" style={{position: 'absolute'}}>
				<filter id="viaje" x="0" y="0" width="1" height="1">
					<feGaussianBlur stdDeviation={`${barrido * 30} ${barrido * 2}`} />
				</filter>
			</svg>
			<canvas ref={ref} width={ANCHO} height={ALTO} style={{position: 'absolute', left: 0, top: 0, width: ANCHO, height: ALTO, transform: `scaleX(${1 + 0.12 * barrido})`, filter: barrido > 0.05 ? 'url(#viaje)' : undefined}} />
		</>
	);
};
