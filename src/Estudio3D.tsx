// Estudio 3D sin mapa: objetos grandes sobre un fondo pleno, con cámara propia que va de uno a otro.
import {useLayoutEffect, useRef, useState} from 'react';
import {Easing, interpolate, useDelayRender} from 'remotion';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {ALTO, ANCHO} from './camara';
import {fuentesListas} from './fuentes';
import {C, mezcla} from './marca';

type Par = [number, number];
// Plano de cámara. Cada valor va de [entrada] a [salida]: arranca rápido y después sigue despacio, sin frenar.
export type Plano = {
	f: number; // cuadro en que empieza
	id: string; // objeto que mira
	az: Par; // giro alrededor (grados)
	el: Par; // altura de la cámara (grados)
	d: Par; // distancia
	x?: number; // corrimiento de la mira
	z?: number; // altura de la mira
	cy: number; // en qué alto de la pantalla queda la mira (0 a 1)
	rol?: Par; // inclinación
	corte?: boolean; // entra de golpe, sin barrido
	mm?: Par; // lente: 24 exagera la perspectiva, 85 la aplana. El objeto conserva su tamaño en pantalla.
};
export type Objeto = {id: string; crear: () => THREE.Object3D; a: number; b: number; despiece?: (t: number) => number}; // despiece: 0 = armado, 1 = partes separadas (t = cuadro propio)

const PASO = 12; // cuadros que dura el barrido entre dos planos
const SEPARA = 205;
const fijo = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const MM = 18 / Math.tan((36 / 2) * (Math.PI / 180)); // lente de siempre: 36 grados
const mez = (a: number, b: number, t: number) => a + (b - a) * t;
const lugar = (i: number): [number, number] => [i * SEPARA, (i % 2) * 50];

type Pose = {x: number; y: number; z: number; az: number; el: number; d: number; cy: number; rol: number; mm: number};
const poseEn = (planos: Plano[], objetos: Objeto[], frame: number) => {
	const i = Math.max(0, planos.findLastIndex((p) => frame >= p.f));
	const una = (p: Plano): Pose => {
		const fin = planos[planos.indexOf(p) + 1]?.f ?? p.f + 90;
		const t = frame - p.f;
		const k = 0.72 * interpolate(t, [0, 26], [0, 1], {...fijo, easing: Easing.out(Easing.cubic)}) + 0.28 * (t / (fin - p.f));
		const v = ([a, b]: Par) => mez(a, b, k);
		const [x, y] = lugar(objetos.findIndex((o) => o.id === p.id));
		return {x: x + (p.x ?? 0), y, z: p.z ?? 22, az: v(p.az), el: v(p.el), d: v(p.d), cy: p.cy, rol: v(p.rol ?? [0, 0]), mm: v(p.mm ?? [MM, MM])};
	};
	const p = planos[i];
	const ahora = una(p);
	const t = frame - p.f;
	if (!i || p.corte || t >= PASO) return {pose: ahora, barrido: 0};
	const antes = una(planos[i - 1]);
	const k = interpolate(t + 1, [0, PASO], [0, 1], {...fijo, easing: Easing.inOut(Easing.cubic)});
	const pose = Object.fromEntries((Object.keys(ahora) as (keyof Pose)[]).map((c) => [c, mez(antes[c], ahora[c], k)])) as Pose;
	return {pose, barrido: planos[i - 1].id === p.id ? 0 : Math.sin(Math.PI * k)};
};

// Partes de un objeto. Abre un nivel los grupos centrados (la base de cada escena), así personas y casas quedan enteras.
const partes = (g: THREE.Object3D) => g.children.flatMap((o) => (o instanceof THREE.Group && !o.position.x && !o.position.y && o.children.length > 1 ? o.children : [o]));
// Separa las partes para un solo dibujo y devuelve cómo dejarlas donde estaban.
const separar = (g: THREE.Object3D, k: number) => {
	const ps = partes(g).map((o) => ({o, p: o.position.clone()}));
	for (const {o, p} of ps) {
		const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).sub(g.position);
		o.position.set(p.x + c.x * 0.9 * k, p.y + c.y * 0.9 * k, p.z + (c.z > 6 ? 16 + c.z * 0.7 : 0) * k); // el piso no se levanta
	}
	return () => ps.forEach(({o, p}) => o.position.copy(p));
};

const LADO = 46; // puntos del piso por lado
const TRAMA = 21;

export const Estudio3D: React.FC<{frame: number; planos: Plano[]; objetos: Objeto[]; punto: string; cine?: boolean}> = ({frame, planos, objetos, punto, cine = false}) => {
	const ref = useRef<HTMLCanvasElement>(null);
	const {delayRender, continueRender, cancelRender} = useDelayRender();
	const [carga] = useState(() => delayRender('Armando el estudio 3D'));
	const [m, setM] = useState<{r: THREE.WebGLRenderer; escena: THREE.Scene; sol: THREE.DirectionalLight; lente: THREE.PerspectiveCamera; piso: THREE.Mesh; contra: THREE.DirectionalLight; puntos: THREE.InstancedMesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>; mapa: Map<string, THREE.Object3D>} | null>(null);
	const {pose, barrido} = poseEn(planos, objetos, frame);

	useLayoutEffect(() => {
		fuentesListas
			.then(() => {
				const r = new THREE.WebGLRenderer({canvas: ref.current!, alpha: true, antialias: true, preserveDrawingBuffer: true});
				r.setPixelRatio(1);
				r.setSize(ANCHO, ALTO, false);
				r.shadowMap.enabled = true;
				r.shadowMap.type = THREE.PCFSoftShadowMap;
				const escena = new THREE.Scene();
				escena.add(new THREE.HemisphereLight(C.blanco, mezcla(C.arena, C.naranja, 0.35), cine ? 0.45 : 2));
				const sol = new THREE.DirectionalLight(mezcla(C.blanco, C.solClaro, 0.4), cine ? 2.7 : 2.4);
				// Luz de cine: sol cálido, reflejos de estudio que rellenan las sombras y contraluz que recorta el borde.
				const contra = new THREE.DirectionalLight(C.blanco, 1.3);
				if (cine) {
					r.toneMapping = THREE.NeutralToneMapping; // cuida los colores de la marca
					const pm = new THREE.PMREMGenerator(r);
					escena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
					escena.environmentRotation.x = Math.PI / 2; // acá "arriba" es z
					escena.environmentIntensity = 0.3;
					pm.dispose();
					escena.add(contra, contra.target);
				}
				sol.castShadow = true;
				sol.shadow.mapSize.set(2048, 2048);
				sol.shadow.radius = 5;
				sol.shadow.bias = -0.0006;
				Object.assign(sol.shadow.camera, {left: -120, right: 120, top: 120, bottom: -120, near: 10, far: 700});
				const piso = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.ShadowMaterial({color: mezcla(C.ladrillo, C.tinta, 0.7), opacity: 0.4}));
				piso.receiveShadow = true;
				const puntos = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14), new THREE.MeshBasicMaterial({transparent: true, opacity: 0.55, depthWrite: false}), LADO * LADO);
				puntos.frustumCulled = false;
				puntos.position.z = 0.05;
				escena.add(sol, sol.target, piso, puntos);
				const mapa = new Map(objetos.map((o) => [o.id, Object.assign(o.crear(), {visible: false})] as const));
				objetos.forEach((o, i) => {
					const g = mapa.get(o.id)!;
					g.position.set(...lugar(i), 0);
					escena.add(g);
				});
				const lente = new THREE.PerspectiveCamera(36, ANCHO / ALTO, 5, 1600);
				lente.up.set(0, 0, 1);
				setM({r, escena, sol, contra, lente, piso, puntos, mapa});
				continueRender(carga);
			})
			.catch(cancelRender);
	}, [cancelRender, carga, cine, continueRender, objetos]);

	useLayoutEffect(() => {
		if (!m) return;
		const {r, escena, sol, contra, lente, piso, puntos, mapa} = m;
		const armar: (() => void)[] = [];
		for (const o of objetos) {
			const g = mapa.get(o.id)!;
			g.visible = frame >= o.a && frame <= o.b;
			if (!g.visible) continue;
			g.userData.mover?.(frame - o.a);
			const k = o.despiece?.(frame - o.a) ?? 0;
			if (k) armar.push(separar(g, k));
		}
		const rad = Math.PI / 180;
		const mira = new THREE.Vector3(pose.x, pose.y, pose.z);
		lente.position.set(Math.sin(pose.az * rad) * Math.cos(pose.el * rad), -Math.cos(pose.az * rad) * Math.cos(pose.el * rad), Math.sin(pose.el * rad)).multiplyScalar((pose.d * pose.mm) / MM).add(mira);
		lente.fov = (2 * Math.atan(18 / pose.mm)) / rad;
		lente.lookAt(mira);
		lente.rotateZ(pose.rol * rad);
		lente.setViewOffset(ANCHO, ALTO, 0, ALTO * (0.5 - pose.cy), ANCHO, ALTO);
		sol.position.set(pose.x - 130, pose.y - 110, 260);
		sol.target.position.set(pose.x, pose.y, 0);
		piso.position.set(pose.x, pose.y, 0);
		// El contraluz acompaña a la cámara, siempre del otro lado del objeto.
		contra.position.set(pose.x - Math.sin((pose.az + 25) * rad) * 200, pose.y + Math.cos((pose.az + 25) * rad) * 200, 170);
		contra.target.position.set(pose.x, pose.y, 20);
		// Puntos del piso: una onda que sale del objeto, como el radar del logo.
		const i = Math.max(0, planos.findLastIndex((p) => frame >= p.f + 4));
		const [ox, oy] = lugar(objetos.findIndex((o) => o.id === planos[i].id));
		const onda = ((frame - planos[i].f) % 46) * 8;
		const [cx, cy] = [Math.round(pose.x / TRAMA), Math.round(pose.y / TRAMA) + 9];
		const mat = new THREE.Matrix4();
		for (let n = 0; n < LADO * LADO; n++) {
			const x = (cx + (n % LADO) - LADO / 2) * TRAMA;
			const y = (cy + Math.floor(n / LADO) - LADO / 2) * TRAMA;
			const lejos = Math.hypot(x - ox, y - oy);
			const s = 1.1 + 3.4 * Math.exp(-(((lejos - onda) / 26) ** 2)) * Math.max(0, 1 - onda / 370);
			puntos.setMatrixAt(n, mat.makeScale(s, s, 1).setPosition(x, y, 0));
		}
		puntos.instanceMatrix.needsUpdate = true;
		puntos.material.color.set(punto);
		r.render(escena, lente);
		armar.forEach((f) => f());
	});

	return (
		<>
			<svg width="0" height="0" style={{position: 'absolute'}}>
				<filter id="barrido" x="0" y="0" width="1" height="1">
					<feGaussianBlur stdDeviation={`${barrido * 34} ${barrido * 3}`} />
				</filter>
			</svg>
			<canvas ref={ref} width={ANCHO} height={ALTO} style={{position: 'absolute', left: 0, top: 0, width: ANCHO, height: ALTO, filter: barrido > 0.04 ? 'url(#barrido)' : undefined}} />
		</>
	);
};
