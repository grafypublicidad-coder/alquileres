// Capa de three.js con la misma cámara que el mapa: las piezas quedan apoyadas en la maqueta.
import {useLayoutEffect, useRef, useState} from 'react';
import {useDelayRender} from 'remotion';
import * as THREE from 'three';
import {ALTO, ANCHO, Camara, LngLat} from './camara';
import {fuentesListas} from './fuentes';
import {C, mezcla} from './marca';

export type Pieza = {
	id: string;
	crear: () => THREE.Object3D;
	c: LngLat;
	escala: number; // metros por unidad
	giro: number; // grados
};
export type Estado = {crece: number; sube: number; giro?: number; t?: number} | null; // null = no se ve; t = cuadro propio, para piezas que se mueven

const D = 1.5 * ALTO;
const RADIO = 6378137;
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

export const Escena3D: React.FC<{cam: Camara; piezas: Pieza[]; estado: (p: Pieza) => Estado}> = ({cam, piezas, estado}) => {
	const ref = useRef<HTMLCanvasElement>(null);
	const {delayRender, continueRender, cancelRender} = useDelayRender();
	const [carga] = useState(() => delayRender('Armando piezas 3D'));
	const [mundo, setMundo] = useState<{r: THREE.WebGLRenderer; escena: THREE.Scene; raiz: THREE.Group; sol: THREE.DirectionalLight; lente: THREE.PerspectiveCamera; objetos: Map<string, THREE.Object3D>} | null>(null);

	useLayoutEffect(() => {
		// Los carteles usan Manrope: primero la letra, después las piezas.
		fuentesListas
			.then(() => {
				const r = new THREE.WebGLRenderer({canvas: ref.current!, alpha: true, antialias: true, preserveDrawingBuffer: true});
				r.setPixelRatio(1);
				r.setSize(ANCHO, ALTO, false);
				r.shadowMap.enabled = true;
				r.shadowMap.type = THREE.PCFSoftShadowMap;
				const escena = new THREE.Scene();
				const raiz = new THREE.Group();
				escena.add(raiz);
				escena.add(new THREE.HemisphereLight(C.blanco, mezcla(C.arena, C.naranja, 0.35), 2));
				const sol = new THREE.DirectionalLight(mezcla(C.blanco, C.solClaro, 0.4), 2.3);
				sol.castShadow = true;
				sol.shadow.mapSize.set(2048, 2048);
				sol.shadow.radius = 5;
				sol.shadow.bias = -0.0006;
				raiz.add(sol, sol.target);
				const piso = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000), new THREE.ShadowMaterial({color: mezcla(C.ladrillo, C.tinta, 0.55), opacity: 0.36}));
				piso.receiveShadow = true;
				raiz.add(piso);
				const objetos = new Map(piezas.map((p) => [p.id, p.crear()]));
				objetos.forEach((o) => raiz.add(o));
				const lente = new THREE.PerspectiveCamera((2 * Math.atan(ALTO / 2 / D) * 180) / Math.PI, ANCHO / ALTO, D * 0.1, D * 6);
				lente.position.z = D;
				setMundo({r, escena, raiz, sol, lente, objetos});
				continueRender(carga);
			})
			.catch(cancelRender);
	}, [cancelRender, carga, continueRender, piezas]);

	useLayoutEffect(() => {
		if (!mundo) return;
		const {r, escena, raiz, sol, lente, objetos} = mundo;
		const cos = Math.cos((cam.center[1] * Math.PI) / 180);
		const px = (512 * 2 ** cam.zoom) / (2 * Math.PI * RADIO * cos); // píxeles por metro
		raiz.rotation.set((-cam.pitch * Math.PI) / 180, 0, (cam.bearing * Math.PI) / 180);
		raiz.scale.setScalar(px);
		lente.setViewOffset(ANCHO, ALTO, 0, ALTO / 2 - cam.cy, ANCHO, ALTO);
		let hay = false;
		for (const p of piezas) {
			const o = objetos.get(p.id)!;
			const e = estado(p);
			o.visible = e !== null && e.crece > 0.001;
			if (!e || !o.visible) continue;
			hay = true;
			if (e.t !== undefined) o.userData.mover?.(e.t);
			o.position.set(
				((p.c[0] - cam.center[0]) * Math.PI * RADIO * cos) / 180,
				(mercY(p.c[1]) - mercY(cam.center[1])) * RADIO * cos,
				e.sube,
			);
			o.scale.setScalar(p.escala * e.crece);
			o.rotation.z = ((p.giro + (e.giro ?? 0)) * Math.PI) / 180;
		}
		// El sol acompaña a la cámara y cubre lo que se ve.
		const R = 900 / px;
		sol.position.set(-0.85 * R * 2, -0.45 * R * 2, 1.15 * R * 2);
		// La cámara de sombras vive en píxeles (la raíz está escalada).
		Object.assign(sol.shadow.camera, {left: -R * px, right: R * px, top: R * px, bottom: -R * px, near: R * 0.1 * px, far: R * 7 * px});
		sol.shadow.camera.updateProjectionMatrix();
		// Sin piezas a la vista, la capa se esconde: vacía puede salir negra y tapar el mapa.
		r.domElement.style.visibility = hay ? 'visible' : 'hidden';
		if (hay) r.render(escena, lente);
	});

	return <canvas ref={ref} width={ANCHO} height={ALTO} style={{position: 'absolute', left: 0, top: 0, width: ANCHO, height: ALTO, visibility: 'hidden'}} />;
};
