// Escenas de "Alquilar cerca de la UNCAUS": Sáenz Peña como maqueta de arquitectura, blanca y con luz de mañana.
// Plantas de edificios, calles y ubicación de la UNCAUS y del Ensanche Sur: verdaderas (public/data/uncaus.json).
// Alturas, departamentos y recorridos: ilustrativos. Unidades: metros. x = derecha, y = fondo (casi norte), z = arriba.
import {staticFile} from 'remotion';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Aire, Escena, mirar, reflejos} from './Cine3D';
import {C, mezcla} from './marca';
import {V3, az, frena, luzPura, mez, mez3, nueva, suave, v3} from './piezasCine';
import {VIDRIO_CLARO, auto, caja, camioneta, mat, poner} from './piezas';
import {en, persona} from './piezasCampo';
import {barra, parada} from './piezasVenta';
import {lienzo, redondo, textura} from './piezasDia';
import {MADERA, cama, cintas, cocina, lampara, sillon} from './piezasPueblo';

type Datos = {edificios: [number, number, number[]][]; calles: [number, number[]][]; verdes: number[][]; rutas: Record<'cinco' | 'tres', number[]>; ensanche: [number, number]};
const SOL: V3 = [-0.62, -0.5, 0.6];
const YESO = mezcla(C.arena, C.blanco, 0.55);
const MESA = mezcla(C.arena, C.naranja, 0.1);
const VERDE = mezcla(mezcla(C.monte, C.sol, 0.35), C.arena, 0.28);
const COPA = mezcla(C.monte, C.sol, 0.22);

const claro = (extra: Partial<Aire> = {}): Partial<Aire> => ({
	sol: SOL, nivel: 1.05, cenit: mezcla(C.solClaro, C.blanco, 0.72), horizonte: mezcla(C.arena, C.blanco, 0.55), resplandor: mezcla(C.solClaro, C.blanco, 0.35),
	bruma: 0.00016, techo: 160, brillo: 0.03, vineta: 0.16, abre: 1.25, nubes: 1, exposicion: 0.86, ao: 0.85, aoR: 9, ...extra,
});
const luces = (sombra: number, centro: V3 = [0, 0, 0]) => {
	const e = nueva(SOL, mezcla(C.solClaro, C.blanco, 0.62), 3.5, 1.2, sombra, centro);
	e.hemi.color.set(mezcla(C.blanco, C.solClaro, 0.1));
	e.hemi.groundColor.set(mezcla(C.arena, C.naranja, 0.22));
	e.luz.shadow.radius = 5;
	return e;
};

// ---- Carteles de papel que siempre miran a la cámara ----
const sello = (w: number, h: number, alto: number, dibujo: (x: CanvasRenderingContext2D) => void) => {
	const [c, x] = lienzo(w, h);
	dibujo(x);
	const s = new THREE.Sprite(new THREE.SpriteMaterial({map: textura(c), transparent: true, alphaTest: 0.5, depthFunc: THREE.AlwaysDepth}));
	s.material.color.setScalar(1.75);
	s.scale.set((alto * w) / h, alto, 1);
	s.userData.e = s.scale.clone();
	s.renderOrder = 9;
	return s;
};
const talla = (s: THREE.Object3D, k: number) => {
	s.visible = k > 0.01;
	s.scale.copy(s.userData.e).multiplyScalar(Math.max(0.01, k));
};
const rotulo = (texto: string, alto: number, fondo: string = C.tinta, letra: string = C.blanco) => sello(1024, 190, alto, (x) => {
	x.font = '800 104px Manrope';
	const w = Math.min(1000, x.measureText(texto).width + 110);
	x.fillStyle = fondo;
	redondo(x, 512 - w / 2, 10, w, 170, 46);
	x.fill();
	x.fillStyle = letra;
	x.textAlign = 'center';
	x.textBaseline = 'middle';
	x.fillText(texto, 512, 100, w - 60);
});
const numero = (n: number, alto: number) => sello(256, 256, alto, (x) => {
	x.fillStyle = C.blanco;
	x.beginPath();
	x.arc(128, 128, 122, 0, 7);
	x.fill();
	x.fillStyle = C.hondo;
	x.beginPath();
	x.arc(128, 128, 104, 0, 7);
	x.fill();
	x.fillStyle = C.blanco;
	x.font = '800 142px Manrope';
	x.textAlign = 'center';
	x.textBaseline = 'middle';
	x.fillText(String(n), 128, 138);
});
// Mástil fino con su rótulo arriba.
const llamada = (texto: string, alto: number, z: number, fondo?: string, letra?: string) => {
	const g = new THREE.Group();
	const palo = poner(g, new THREE.CylinderGeometry(alto * 0.035, alto * 0.035, 1, 10).rotateX(Math.PI / 2).translate(0, 0, 0.5), luzPura(C.tinta, 1));
	const r = rotulo(texto, alto, fondo, letra);
	g.add(r);
	return {g, crecer: (k: number) => {
		g.visible = k > 0.01;
		palo.scale.z = Math.max(0.01, z * Math.min(1, k * 1.4));
		r.position.z = z * Math.min(1, k * 1.4) + alto * 0.3;
		talla(r, Math.max(0, k * 1.6 - 0.6));
	}};
};
const pinGeo = (() => {
	const p = [[0, 0], [0.35, 0.75], [0.8, 1.45], [1, 2.1], [0.93, 2.6], [0.7, 2.95], [0.36, 3.14], [0, 3.2]].map(([a, b]) => new THREE.Vector2(a, b));
	return new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(40), 36).rotateX(Math.PI / 2);
})();
const pin = (e: number) => {
	const g = new THREE.Group();
	poner(g, pinGeo, mat(C.hondo, {roughness: 0.3, emissive: C.naranja, emissiveIntensity: 0.3}));
	poner(g, new THREE.SphereGeometry(0.5, 20, 14), luzPura(C.blanco, 1.5), 0, 0, 3.1);
	g.scale.setScalar(e);
	g.userData.e = g.scale.clone();
	return g;
};

// ---- Departamentos ----
type Obra = {w: number; d: number; pisos: number; acento: string; muro?: string; abre?: number; tela?: string; estudia?: boolean};
const PISO = 3.1;
const vidrio = () => mat(VIDRIO_CLARO, {roughness: 0.12, metalness: 0.1, emissive: C.solClaro, emissiveIntensity: 0.18});
const escritorio = () => {
	const g = new THREE.Group();
	caja(g, 15, 7, 0.8, 0, 0, 7, MADERA);
	for (const x of [-6.8, 6.8]) caja(g, 0.7, 6, 7, x, 0, 0, C.tinta);
	caja(g, 6, 4, 0.4, -1, -0.6, 7.8, C.gris);
	const p = caja(g, 6, 0.3, 4, -1, 1.6, 8.2, C.tinta);
	p.rotation.x = -0.2;
	poner(g, new THREE.PlaneGeometry(5.4, 3.4).rotateX(Math.PI / 2), luzPura(mezcla(C.solClaro, C.blanco, 0.6), 1), -1, 1.36, 10.2).rotation.x = -0.2;
	[C.hondo, C.monte, C.sol].forEach((c, i) => caja(g, 3.8 - i * 0.3, 3, 0.7, 5, 0.4, 7.8 + i * 0.7, c));
	return g;
};
const obra = (o: Obra) => {
	const {w, d, pisos, acento, muro = C.blanco, abre = -1, tela = C.naranja} = o;
	const g = new THREE.Group();
	const vd = vidrio();
	const alto = pisos * PISO + 0.6;
	caja(g, w + 4, d + 4, 0.25, 0, 0, 0, mezcla(C.arena, C.ladrillo, 0.12));
	const esc = -w / 2 + 1.7; // caja de escalera, a la izquierda
	caja(g, 3.4, d + 0.7, alto + 1.7, esc, 0, 0, acento);
	for (let i = 0; i < pisos; i++) poner(g, new THREE.BoxGeometry(0.7, 0.2, PISO * 0.72), vd, esc, -d / 2 - 0.4, 0.6 + PISO * (i + 0.55));
	const cw = w - 3.4, cx = 1.7;
	const n = Math.max(2, Math.round(cw / 4)), bahia = cw / n;
	for (let i = 0; i < pisos; i++) {
		const z = 0.6 + i * PISO;
		caja(g, cw + 0.5, d + 0.5, 0.3, cx, 0, z - 0.3, C.arena);
		const hueco = i === abre; // de acá sale el departamento
		if (hueco) {
			caja(g, cw, 0.3, PISO - 0.3, cx, d / 2 - 0.15, z, muro);
			caja(g, bahia, d, PISO - 0.3, cx - cw / 2 + bahia / 2, 0, z, muro);
			const resto = cw - bahia * 3;
			resto > 0.5 ? caja(g, resto, d, PISO - 0.3, cx + cw / 2 - resto / 2, 0, z, muro) : caja(g, 0.2, d, PISO - 0.3, cx + cw / 2 - 0.1, 0, z, muro);
		} else caja(g, cw, d, PISO - 0.3, cx, 0, z, muro);
		for (let j = 0; j < n; j++) {
			if (hueco && (j === 1 || j === 2)) continue;
			const x = cx - cw / 2 + (cw / n) * (j + 0.5), a = cw / n - 1.2;
			if (!i && !j) {
				caja(g, 1.5, 0.25, 2.3, x, -d / 2 - 0.05, z, MADERA);
				caja(g, 2.6, 1.6, 0.18, x, -d / 2 - 0.7, z + 2.5, acento);
				continue;
			}
			caja(g, a + 0.24, 0.16, 2.24, x, -d / 2 - 0.02, z + 0.12, C.tinta);
			poner(g, new THREE.BoxGeometry(a, 0.2, 2), vd, x, -d / 2 - 0.05, z + 1.24);
			caja(g, 0.08, 0.26, 2, x, -d / 2 - 0.05, z + 0.24, C.tinta);
			if (i) { // balcón
				caja(g, a + 0.9, 1.5, 0.16, x, -d / 2 - 0.75, z - 0.16, C.blanco);
				for (let k = 0; k <= 12; k++) caja(g, 0.05, 0.05, 0.95, x - a / 2 - 0.4 + ((a + 0.8) * k) / 12, -d / 2 - 1.45, z, C.tinta);
				caja(g, a + 0.9, 0.09, 0.08, x, -d / 2 - 1.45, z + 0.95, C.tinta);
				if (az(i * 5 + j, pisos) > 0.55) poner(g, new THREE.SphereGeometry(0.36, 14, 10), mat(COPA), x + a / 2, -d / 2 - 1, z + 0.6), caja(g, 0.4, 0.4, 0.4, x + a / 2, -d / 2 - 1, z, acento);
			}
		}
		for (let j = 0; j < 2; j++) poner(g, new THREE.BoxGeometry(0.2, 1.5, 1.3), vd, w / 2, -d / 4 + (j * d) / 2, z + 1.6);
	}
	caja(g, cw + 0.7, d + 0.7, 0.35, cx, 0, alto - 0.3, C.blanco);
	for (const l of [-1, 1]) caja(g, 0.25, d + 0.5, 0.7, cx + l * (cw / 2 + 0.1), 0, alto, muro);
	caja(g, cw, 0.25, 0.7, cx, -d / 2 - 0.1, alto, muro);
	poner(g, new THREE.CylinderGeometry(0.9, 0.9, 1.7, 24).rotateX(Math.PI / 2), mat(YESO), cx + cw / 4, d / 5, alto + 1);

	const cajon = new THREE.Group();
	if (abre >= 0) {
		const a = bahia * 2 - 0.45, f = 5.6;
		caja(cajon, a, f, 0.22, 0, 0, 0, MADERA);
		caja(cajon, a, 0.2, 2.5, 0, f / 2 - 0.1, 0, mezcla(C.solClaro, C.blanco, 0.45));
		for (const l of [-1, 1]) caja(cajon, 0.2, f, 2.5, l * (a / 2 - 0.1), 0, 0, C.blanco);
		caja(cajon, 2.6, 0.1, 1.3, -a / 4, f / 2 - 0.2, 0.95, C.blanco);
		poner(cajon, new THREE.BoxGeometry(2.4, 0.12, 1.1), luzPura(C.solClaro, 1.05), -a / 4, f / 2 - 0.22, 1.6);
		const pon = (x: THREE.Object3D, px: number, py: number, r = 0, e = 0.1) => {
			x.position.z = 0.22;
			en(cajon, x, px, py, e, r);
		};
		pon(cama(tela, 16), -a / 2 + 1.3, f / 2 - 1.6);
		pon(lampara(), -a / 2 + 2.6, f / 2 - 0.7);
		pon(cocina(16), a / 2 - 2.2, f / 2 - 0.75);
		pon(escritorio(), -a / 2 + 1.3, -f / 2 + 1.3, 0.12);
		pon(sillon(acento), a / 2 - 1.8, -f / 2 + 2.3, 0.35);
		const alf = caja(cajon, 3.2, 2.2, 0.05, 0.5, -0.6, 0.22, mezcla(C.sol, C.arena, 0.4));
		alf.castShadow = false;
		const p = persona(C.hondo, C.monte, true);
		pon(p, 0.4, -f / 2 + 1.7, 0.15, 0.098);
		g.userData.persona = p;
		cajon.position.set(cx - cw / 2 + bahia * 2, 0, 0.6 + abre * PISO + 0.02);
		g.add(cajon);
	}
	g.userData.abrir = (k: number) => (cajon.position.y = -d / 2 + 2.6 - 5.5 * suave(k));
	g.userData.alto = alto;
	return g;
};

// ---- La ciudad ----
type Ciudad = {
	d: Datos; escena: THREE.Scene; lente: THREE.PerspectiveCamera;
	enfocar: (x: number, y: number, radio: number) => void;
	crecer: (r: number) => void;
	transito: (t: number) => void;
	propio: (...o: THREE.Object3D[]) => () => void;
};
// Lugares de los departamentos: centro, giro y radio que se despeja alrededor
export const CINCO: [number, number] = [404, 471];
const TRES: [number, number] = [-196, 586];
const ENS: [number, number][] = [[-487, 708], [-459, 708], [-431, 708], [-403, 708]];
const LIBRES: [number, number, number][] = [[...CINCO, 24], [TRES[0], TRES[1], 20], [TRES[0] + 24, TRES[1], 18], [TRES[0] + 47, TRES[1], 18], ...ENS.map(([x, y]) => [x, y, 19] as [number, number, number])];

const tapete = (p: number[], z: number) => {
	const s = new THREE.Shape();
	for (let i = 0; i < p.length; i += 2) i ? s.lineTo(p[i], p[i + 1]) : s.moveTo(p[i], p[i + 1]);
	return new THREE.ShapeGeometry(s).translate(0, 0, z);
};
let ciudad: Promise<Ciudad> | null = null;
const laCiudad = () => (ciudad ??= armar());
const armar = async (): Promise<Ciudad> => {
	const d: Datos = await (await fetch(staticFile('data/uncaus.json'))).json();
	const {escena, lente, luz} = luces(400);
	const lejos = luz.position.clone().normalize();
	const piso = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000), mat(MESA, {roughness: 1}));
	piso.receiveShadow = true;
	escena.add(piso);
	let capa = 0; // cada capa del suelo un poco más cerca: de lejos no titilan
	const plano = (geo: THREE.BufferGeometry, color: string) => {
		capa++;
		const o = new THREE.Mesh(geo, mat(color, {roughness: 1, polygonOffset: true, polygonOffsetFactor: -capa / 12, polygonOffsetUnits: -capa * 3}));
		o.receiveShadow = true;
		escena.add(o);
	};
	d.verdes.forEach((v, i) => plano(tapete(v, 0.12 + (i % 5) * 0.02), VERDE));
	const via = (t: number) => d.calles.filter((c) => c[0] === t).map((c) => c[1]);
	const CALLE = mezcla(C.arena, C.gris, 0.3);
	plano(cintas(via(1), 9, 0.3), CALLE);
	plano(cintas([...via(2), ...via(3)], 13, 0.36), mezcla(C.arena, C.gris, 0.42));

	// Edificios: planta verdadera, altura ilustrativa. Suben cuando los alcanza la onda "crece".
	const crece = {value: 1e5};
	const partes: THREE.BufferGeometry[] = [], facus: THREE.BufferGeometry[] = [];
	const tono = new THREE.Color();
	const ocupado = new Set<string>();
	d.edificios.forEach(([t, area, p], i) => {
		let x = 0, y = 0;
		const s = new THREE.Shape();
		for (let j = 0; j < p.length; j += 2) {
			x += p[j];
			y += p[j + 1];
			j ? s.lineTo(p[j], p[j + 1]) : s.moveTo(p[j], p[j + 1]);
			ocupado.add(`${Math.round(p[j] / 6)},${Math.round(p[j + 1] / 6)}`);
		}
		x /= p.length / 2;
		y /= p.length / 2;
		ocupado.add(`${Math.round(x / 6)},${Math.round(y / 6)}`);
		if (LIBRES.some(([a, b, r]) => Math.abs(a - x) < r && Math.abs(b - y) < r * 0.85)) return;
		const h = t ? (area > 4000 ? 17 : 9 + 3 * az(i, 2)) : Math.min(15, 3.4 + 1.6 * az(i, 1) + (area > 350 ? 2.6 : 0) + (az(i, 3) > 0.93 ? 3.2 + 4 * az(i, 4) : 0));
		const geo = new THREE.ExtrudeGeometry(s, {depth: h, bevelEnabled: false});
		geo.deleteAttribute('uv');
		const n = geo.attributes.position.count, c = new Float32Array(n * 3), aC = new Float32Array(n * 2), nz = geo.attributes.normal;
		const base = t ? mezcla(C.naranja, C.hondo, 0.35) : mezcla(YESO, [C.solClaro, C.naranja, C.blanco, C.ladrillo][Math.floor(az(i, 5) * 4)], 0.05 + 0.13 * az(i, 6));
		for (let k = 0; k < n; k++) {
			tono.set(t && nz.getZ(k) > 0.5 ? mezcla(base, C.sol, 0.3) : base);
			c.set([tono.r, tono.g, tono.b], k * 3);
			aC.set([x, y], k * 2);
		}
		geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
		geo.setAttribute('aC', new THREE.BufferAttribute(aC, 2));
		(t ? facus : partes).push(geo);
	});
	const sube = (m: THREE.Material) => {
		m.onBeforeCompile = (s) => {
			s.uniforms.crece = crece;
			s.vertexShader = 'attribute vec2 aC; uniform float crece;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
float cu = clamp((crece - length(aC - vec2(-70.0, 130.0)) - fract(sin(dot(aC, vec2(12.98, 78.23))) * 43758.5) * 70.0) / 110.0, 0.0, 1.0);
float ci = cu - 1.0; transformed.z *= 1.0 + 2.4 * ci * ci * ci + 1.4 * ci * ci; transformed.z -= 0.2 * step(cu, 0.0);`);
		};
		m.customProgramCacheKey = () => 'maqueta-sube';
		return m;
	};
	for (const l of [partes, facus]) {
		const o = new THREE.Mesh(mergeGeometries(l), sube(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.85})));
		o.customDepthMaterial = sube(new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking}));
		o.castShadow = o.receiveShadow = true;
		o.frustumCulled = false;
		escena.add(o);
	}
	// Árboles: en las plazas y en los patios
	const ar: [number, number, number][] = [];
	const cerca = (x: number, y: number) => [[-3, -3], [3, -3], [-3, 3], [3, 3], [0, 0]].some(([a, b]) => ocupado.has(`${Math.round((x + a) / 6)},${Math.round((y + b) / 6)}`));
	for (let i = 0; ar.length < 3400 && i < 14000; i++) {
		const x = -1100 + 2300 * az(i, 31), y = -700 + 2200 * az(i, 32);
		if (cerca(x, y) || LIBRES.some(([a, b, r]) => Math.hypot(a - x, b - y) < r + 5)) continue;
		if (Math.abs(x - 23) < 13 || Math.abs(x + 214) < 11 || Math.abs(x - 387) < 11 || Math.abs(y - 246) < 12) continue;
		ar.push([x, y, 0.7 + 0.7 * az(i, 33)]);
	}
	const copa = new THREE.InstancedMesh(mergeGeometries([new THREE.IcosahedronGeometry(2.7, 2).translate(0, 0, 4.4), new THREE.IcosahedronGeometry(1.9, 2).translate(1.5, 0.7, 3.5), new THREE.IcosahedronGeometry(1.7, 2).translate(-1.4, -0.9, 3.7)]), mat(C.blanco, {roughness: 0.95}), ar.length);
	const m = new THREE.Matrix4(), q = new THREE.Quaternion();
	ar.forEach(([x, y, e], i) => {
		copa.setMatrixAt(i, m.compose(v3(x, y, -0.6), q.setFromAxisAngle(v3(0, 0, 1), i), v3(e, e, e)));
		copa.setColorAt(i, tono.set(mezcla(COPA, [C.sol, C.monte, C.arena][i % 3], 0.22 * az(i, 34))));
	});
	copa.castShadow = copa.receiveShadow = true;
	copa.frustumCulled = false;
	escena.add(copa);

	// Autos por las calles verdaderas (rectas largas)
	const autos = Array.from({length: 22}, (_, i) => {
		const a = i % 3 ? auto([C.hondo, C.blanco, C.sol, C.monte][i % 4]) : camioneta([C.blanco, C.monte, C.hondo][i % 3]);
		a.scale.setScalar(0.19);
		escena.add(a);
		const vert = i % 2 === 0;
		const via2 = vert ? [23, -214, 387, 505, 155][(i / 2) % 5] : [248, 455, 571, 691, 246][((i - 1) / 2) % 5];
		return {a, vert, via2, lado: i % 4 < 2 ? 1 : -1, ini: 1300 * az(i, 41), vel: 0.34 + 0.12 * az(i, 42)};
	});
	const grupos = new Set<THREE.Object3D>();
	return {
		d, escena, lente,
		enfocar: (x, y, r) => {
			const k = luz.shadow.camera;
			luz.target.position.set(x, y, 0);
			luz.position.copy(lejos).multiplyScalar(r * 2.2 + 120).add(luz.target.position);
			Object.assign(k, {left: -r, right: r, top: r, bottom: -r, near: 1, far: r * 5 + 260});
			k.updateProjectionMatrix();
			lente.near = r > 150 ? 40 : r > 80 ? 8 : 1.5;
			luz.shadow.normalBias = r / 420;
			luz.shadow.bias = -r / 1100 / (r * 5 + 260);
		},
		crecer: (r) => (crece.value = r),
		transito: (t) => autos.forEach(({a, vert, via2, lado, ini, vel}) => {
			const s = -500 + ((ini + t * vel) % 1300);
			const u = lado > 0 ? s : 300 - s;
			vert ? a.position.set(via2 + lado * 2.1, u, 0.4) : a.position.set(u, via2 - lado * 2.1, 0.4);
			a.rotation.z = vert ? (lado * Math.PI) / 2 : lado > 0 ? 0 : Math.PI;
		}),
		propio: (...o) => {
			const g = new THREE.Group();
			g.add(...o);
			grupos.add(g);
			g.visible = false;
			escena.add(g);
			return () => grupos.forEach((x) => (x.visible = x === g));
		},
	};
};
const FACU: V3 = [-70, 130, 0];

// 1. La UNCAUS, de cerca, en naranja sobre la maqueta blanca
const facu = async (): Promise<Escena> => {
	const c = await laCiudad();
	const l = llamada('UNCAUS', 25, 52);
	l.g.position.set(-55, 172, 10);
	const ver = c.propio(l.g);
	return {escena: c.escena, lente: c.lente, mover: (t, dur) => {
		const k = t / dur;
		ver();
		c.crecer(1e5);
		c.transito(t);
		c.enfocar(-40, 120, 330);
		l.crecer(frena((t - 20) / 14));
		mirar(c.lente, mez3([-330, -285, 190], [-205, -330, 178], suave(k) * 0.6 + k * 0.4), mez3([-45, 85, 0], [-42, 95, 0], k), 38, 0.62);
		return claro({foco: 430, apertura: 5});
	}};
};
// 2. La ciudad se levanta alrededor de la facultad
const vivir = async (): Promise<Escena> => {
	const c = await laCiudad();
	const ver = c.propio(new THREE.Group());
	return {escena: c.escena, lente: c.lente, mover: (t, dur) => {
		const k = suave(t / dur);
		ver();
		c.crecer(40 + 15 * t + 0.09 * t * t);
		c.transito(t + 58);
		c.enfocar(0, 260, mez(420, 760, k));
		mirar(c.lente, mez3([-150, -330, 220], [-250, -640, 560], k), mez3([-40, 110, 0], [0, 250, 0], k), 36, 0.63);
		return claro({foco: mez(480, 1050, k), apertura: 4});
	}};
};
// 3. Se buscan los avisos cerca: onda desde la facultad y pines (de muestra)
const CERCA: [number, number][] = [[-196, 585], [-172, 585], [404, 471], [-459, 708], [-431, 708], [110, 380], [-290, 390], [250, 150], [-120, 500]];
const avisos = async (): Promise<Escena> => {
	const c = await laCiudad();
	const l = llamada('UNCAUS', 44, 70);
	l.g.position.set(FACU[0], FACU[1], 8);
	const ps = CERCA.map(([x, y]) => {
		const p = pin(17);
		p.position.set(x, y, 0);
		return p;
	});
	const ondas = [0, 1, 2].map(() => {
		const o = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 128), new THREE.MeshBasicMaterial({color: C.hondo, transparent: true, depthWrite: false}));
		o.position.set(FACU[0], FACU[1], 22);
		return o;
	});
	const ver = c.propio(l.g, ...ps, ...ondas);
	return {escena: c.escena, lente: c.lente, mover: (t, dur) => {
		const k = suave(t / dur);
		ver();
		c.crecer(1e5);
		c.transito(t + 120);
		c.enfocar(-20, 330, 720);
		l.crecer(1);
		ondas.forEach((o, i) => {
			const u = ((t + i * 26) % 78) / 78;
			o.scale.setScalar(40 + 640 * u);
			o.material.opacity = 0.75 * (1 - u) * Math.min(1, u * 8);
		});
		ps.forEach((p, i) => {
			const s = t - 12 - Math.hypot(CERCA[i][0] - FACU[0], CERCA[i][1] - FACU[1]) / 13;
			const v = Math.min(1, Math.max(0, s / 9));
			p.visible = s > 0;
			p.position.z = 1 + 190 * (1 - v * v) + (s > 9 ? 16 * Math.abs(Math.sin((s - 9) * 0.4)) * Math.exp(-(s - 9) / 5) : 0);
		});
		mirar(c.lente, mez3([-250, -640, 700], [110, -580, 860], k), mez3([-20, 300, 0], [-20, 340, 0], k), 35, 0.65);
		return claro({foco: 1130, apertura: 3});
	}};
};

// ---- Recorridos por cuadras ----
const recorrido = (plano: number[]) => {
	const P: [number, number][] = [];
	for (let i = 0; i < plano.length; i += 2) P.push([plano[i], plano[i + 1]]);
	const va = P.reduce<number[]>((s, p, i) => [...s, i ? s[i - 1] + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0], []);
	const largo = va[va.length - 1];
	const en2 = (m: number): [number, number] => {
		let i = 1;
		while (i < P.length - 1 && va[i] < m) i++;
		const u = Math.max(0, Math.min(1, (m - va[i - 1]) / (va[i] - va[i - 1])));
		return [mez(P[i - 1][0], P[i][0], u), mez(P[i - 1][1], P[i][1], u)];
	};
	const m = new THREE.ShaderMaterial({
		uniforms: {k: {value: 0}, a: {value: new THREE.Color(C.hondo)}, b: {value: new THREE.Color(C.naranja)}},
		vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
		fragmentShader: 'varying vec2 vU; uniform float k; uniform vec3 a, b; void main(){ if (vU.x > k) discard; float e = abs(vU.y - 0.5) * 2.0; gl_FragColor = vec4(mix(mix(a, b, 0.35) * 1.15, vec3(1.35), smoothstep(0.72, 0.8, e)), 1.0); }',
	});
	const cinta = new THREE.Mesh(cintas([plano], 11.5, 0.9), m);
	const punta = poner(new THREE.Group(), new THREE.SphereGeometry(5, 28, 20), mat(C.hondo, {roughness: 0.25, emissive: C.naranja, emissiveIntensity: 0.4}));
	const cuadras = va.slice(1).map((v, i) => {
		const s = numero(i + 1, 34);
		const [x, y] = en2((va[i] + v) / 2);
		s.position.set(x, y, 26);
		return {s, m: (va[i] + v) / 2};
	});
	return {largo, en2, piezas: [cinta, punta, ...cuadras.map((q) => q.s)], pintar: (r: number) => {
		m.uniforms.k.value = r;
		const [x, y] = en2(r);
		punta.position.set(x, y, 5);
		cuadras.forEach((q) => talla(q.s, frena((r - q.m) / 45 + 0.05) * (1 + 0.25 * Math.sin(Math.PI * Math.min(1, Math.max(0, (r - q.m) / 60))))));
	}};
};
const O5 = (): Obra => ({w: 19, d: 11, pisos: 4, acento: C.hondo, abre: 1, tela: C.naranja});
const cincoObra = () => {
	const o = obra(O5());
	o.position.set(...CINCO, 0.2);
	return o;
};
const cinco = async (): Promise<Escena> => {
	const c = await laCiudad();
	const r = recorrido(c.d.rutas.cinco);
	const o = cincoObra(), l = llamada('UNCAUS', 27, 48);
	l.g.position.set(FACU[0] + 30, FACU[1] + 50, 8);
	const ver = c.propio(...r.piezas, o, l.g);
	return {escena: c.escena, lente: c.lente, mover: (t, dur) => {
		const k = suave(t / dur);
		ver();
		c.crecer(1e5);
		c.transito(t + 300);
		c.enfocar(190, 330, 430);
		l.crecer(1);
		r.pintar(r.largo * suave((t + 3) / 46));
		mirar(c.lente, mez3([-270, -40, 330], [-190, -110, 460], k), mez3([110, 262, 0], [205, 345, 0], k), 32, 0.535, mez(0.05, 0, k));
		return claro({foco: 540, apertura: 3});
	}};
};
// Cámara que rodea un departamento mientras una unidad sale como un cajón
const ficha = (donde: [number, number], crear: () => THREE.Object3D[], a: [number, number], dist: [number, number], alto: [number, number], z: number, sale: number, cy = 0.6, dx = 0, quieto = 0) => async (): Promise<Escena> => {
	const c = await laCiudad();
	const os = crear();
	const ver = c.propio(...os);
	const lat = c.escena;
	return {escena: lat, lente: c.lente, mover: (t, dur) => {
		const k = suave(t / dur) * 0.45 + (t / dur) * 0.55;
		ver();
		c.crecer(1e5);
		c.transito(t + 400);
		c.enfocar(donde[0], donde[1], 62);
		os.forEach((o) => {
			o.userData.abrir?.(quieto ? 1 : (t - sale) / 20);
			o.userData.persona?.userData.saludar(t);
		});
		const g = mez(a[0], a[1], k), D = mez(dist[0], dist[1], k);
		mirar(c.lente, v3(donde[0] + dx + Math.sin(g) * D, donde[1] - 6.5 - Math.cos(g) * D, mez(alto[0], alto[1], k)), v3(donde[0] + dx, donde[1] - 6.5, z), 40, cy);
		return claro({foco: D, apertura: 6, aoR: 1.6, bruma: 0.0003});
	}};
};
const cincoCasa = ficha(CINCO, () => [cincoObra()], [-0.62, -0.12], [41, 31], [15, 17], 4.7, 6, 0.475, 1.6);

// ---- Tres cuadras: varios edificios ----
const tresObras = () => [
	{w: 17, d: 11, pisos: 3, acento: C.monte, abre: 1, tela: C.monte}, {w: 15, d: 10, pisos: 4, acento: C.naranja}, {w: 16, d: 11, pisos: 2, acento: C.hondo},
].map((o, i) => {
	const g = obra(o);
	g.position.set(TRES[0] + i * 23.5, TRES[1], 0.2);
	return g;
});
const tres = async (): Promise<Escena> => {
	const c = await laCiudad();
	const r = recorrido(c.d.rutas.tres);
	const os = tresObras(), l = llamada('UNCAUS', 25, 46);
	l.g.position.set(FACU[0] - 10, FACU[1] + 60, 8);
	const ps = os.map((o) => {
		const p = pin(5);
		p.position.copy(o.position);
		return p;
	});
	const ver = c.propio(...r.piezas, ...os, l.g, ...ps);
	return {escena: c.escena, lente: c.lente, mover: (t, dur) => {
		const k = suave(t / dur);
		ver();
		c.crecer(1e5);
		c.transito(t + 420);
		c.enfocar(-150, 400, 330);
		l.crecer(1);
		r.pintar(r.largo * suave((t + 3) / 36));
		ps.forEach((p, i) => {
			const v = frena((t - 26 - i * 5) / 10);
			p.visible = v > 0;
			p.position.z = (os[i].userData.alto as number) + 3 + 60 * (1 - v);
		});
		mirar(c.lente, mez3([-470, 90, 250], [-430, 150, 215], k), mez3([-170, 370, 0], [-180, 430, 0], k), 31, 0.66, mez(-0.04, 0.02, k));
		return claro({foco: 480, apertura: 3});
	}};
};
const tresCasa = ficha([TRES[0] + 5, TRES[1]], tresObras, [0.62, 0.3], [44, 35], [19, 18], 4.6, 0, 0.475, 0);

// ---- Luz y agua aparte: el medidor y la canilla, de cerca (10 unidades por metro) ----
const medidores = (): Escena => {
	const {escena, lente} = luces(60, [0, 0, 14]);
	reflejos(escena, 0.35);
	const muro = mezcla(C.solClaro, C.blanco, 0.5);
	caja(escena, 300, 6, 120, 0, 3, 0, muro);
	caja(escena, 300, 1, 5, 0, -0.4, 0, C.hondo);
	const suelo = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), mat(mezcla(C.arena, C.ladrillo, 0.1)));
	suelo.receiveShadow = true;
	escena.add(suelo);
	// Medidor de luz
	const md = new THREE.Group();
	parada(md, 15, 22, 2.2, 4, -2, 0, C.blanco);
	parada(md, 12.6, 9, 1, 0.5, -4.2, 10.6, C.tinta);
	const cifras = [0, 1, 2, 3, 4].map((i) => {
		const [cv, x] = lienzo(128, 180);
		const map = textura(cv);
		const o = poner(md, new THREE.PlaneGeometry(2.05, 2.9).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({map}), -4.6 + i * 2.3, -4.5, 15.1);
		o.castShadow = false;
		return {x, map, i};
	});
	const disco = poner(md, new THREE.CylinderGeometry(4.6, 4.6, 0.35, 48).rotateX(Math.PI / 2), mat(mezcla(C.gris, C.blanco, 0.6), {metalness: 0.5, roughness: 0.25}), 0, -1.4, 6.2);
	const marca = caja(md, 1.3, 0.3, 0.5, 0, 0, 0, C.hondo);
	const vent = poner(md, new THREE.BoxGeometry(10.6, 0.3, 2.6), mat(C.tinta), 0, -4.05, 6.2);
	vent.castShadow = false;
	const rayo = new THREE.Shape([[0.5, 2.4], [-1.3, -0.3], [-0.1, -0.3], [-0.5, -2.4], [1.3, 0.5], [0.1, 0.5]].map(([a, b]) => new THREE.Vector2(a, b)));
	poner(md, new THREE.ExtrudeGeometry(rayo, {depth: 0.5, bevelEnabled: false}).rotateX(Math.PI / 2), mat(C.naranja, {emissive: C.naranja, emissiveIntensity: 0.4}), 5.3, -4, 2.7).scale.setScalar(0.62);
	for (const x of [-3, 3]) barra(md, [x, -1.2, 22], [x, -1.2, 80], 0.6, muro);
	md.position.set(-11.5, 0, 12);
	escena.add(md);
	// Canilla
	const cn = new THREE.Group();
	const metal = mat(mezcla(C.sol, C.ladrillo, 0.35), {metalness: 0.75, roughness: 0.22});
	const tubo = (pts: V3[], r: number) => poner(cn, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => v3(...p))), 50, r, 20), metal);
	poner(cn, new THREE.CylinderGeometry(3, 3, 0.8, 36), metal, 0, -0.4, 14);
	tubo([[0, 0, 14], [0, -5, 14], [0, -9, 13.6], [0, -11, 11.6], [0, -11.2, 9.4]], 1.25);
	poner(cn, new THREE.CylinderGeometry(1.7, 1.7, 1.2, 28).rotateX(Math.PI / 2), metal, 0, -11.2, 9);
	poner(cn, new THREE.CylinderGeometry(1, 1, 3.4, 20).rotateX(Math.PI / 2), metal, 0, -5, 16);
	const llave = new THREE.Group();
	poner(llave, new THREE.TorusGeometry(2.3, 0.55, 14, 40), mat(C.hondo, {roughness: 0.35}));
	for (const a of [0, Math.PI / 2]) poner(llave, new THREE.CylinderGeometry(0.4, 0.4, 4.4, 12), mat(C.hondo, {roughness: 0.35})).rotation.z = a;
	llave.position.set(0, -5, 18);
	cn.add(llave);
	const agua = mat(mezcla(C.monte, C.blanco, 0.72), {roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.9});
	const gota = poner(cn, new THREE.LatheGeometry([[0, -0.9], [0.55, -0.7], [0.82, -0.2], [0.7, 0.35], [0.3, 1], [0, 1.6]].map(([a, b]) => new THREE.Vector2(a, b)), 24).rotateX(Math.PI / 2), agua);
	const balde = new THREE.Group();
	poner(balde, new THREE.CylinderGeometry(6, 4.8, 9, 40, 1, true).rotateX(Math.PI / 2), mat(C.naranja, {side: THREE.DoubleSide, roughness: 0.4}), 0, 0, 4.5);
	poner(balde, new THREE.TorusGeometry(6, 0.35, 10, 44), mat(C.hondo), 0, 0, 9);
	poner(balde, new THREE.CircleGeometry(5.7, 40), agua, 0, 0, 7.6);
	const onda = poner(balde, new THREE.RingGeometry(0.82, 1, 40), luzPura(C.blanco, 1.2, {transparent: true}), 0, 0, 7.7);
	onda.castShadow = false;
	balde.position.set(0, -11.2, -14);
	cn.add(balde);
	cn.position.set(12, 0, 14);
	escena.add(cn);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		const v = 4827.4 + t * 0.045;
		cifras.forEach(({x, map, i}) => {
			const p = 10 ** (4 - i), u = i === 4 ? v % 1 : 0;
			x.fillStyle = i === 4 ? C.hondo : C.blanco;
			x.fillRect(0, 0, 128, 180);
			x.fillStyle = i === 4 ? C.blanco : C.tinta;
			x.font = '800 138px Manrope';
			x.textAlign = 'center';
			x.textBaseline = 'middle';
			const n = Math.floor(v / p) % 10;
			x.fillText(String(n), 64, 98 - u * 180);
			x.fillText(String((n + 1) % 10), 64, 98 + 180 - u * 180);
			map.needsUpdate = true;
		});
		const a = t * 0.19;
		marca.position.set(Math.sin(a) * 4.3, -1.4 - Math.cos(a) * 4.3, 6);
		marca.rotation.z = a;
		disco.rotation.z = a;
		const c = (t + 6) % 22, cae = Math.max(0, c - 8);
		gota.position.set(0, -11.2, 8 - 0.13 * cae * cae);
		gota.scale.setScalar(Math.min(1, (c + 1) / 8));
		gota.visible = gota.position.z > -6;
		const w = Math.max(0, c - 18) + (c < 8 ? c + 4 : 0);
		onda.scale.setScalar(0.5 + w * 0.42);
		(onda.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - w / 12) * (c < 8 || c > 18 ? 1 : 0);
		mirar(lente, mez3([-20, -84, 30], [9, -88, 27], suave(k) * 0.5 + k * 0.5), mez3([-1.5, 0, 18.5], [1, 0, 18.5], k), 40, 0.61);
		return claro({foco: 84, apertura: 7, aoR: 3.5, bruma: 0, exposicion: 0.8});
	}};
};

// ---- Ensanche Sur: vuelo por la ciudad hasta el barrio ----
export const SUBEN = 44; // cuadro propio en que se levantan los departamentos
const ensanche = async (): Promise<Escena> => {
	const c = await laCiudad();
	const os = ([[17, 11, 3, C.hondo], [15, 11, 4, C.monte], [17, 11, 3, C.naranja], [15, 10, 5, C.ladrillo]] as const).map(([w, d, pisos, acento], i) => {
		const o = obra({w, d, pisos, acento});
		o.position.set(...ENS[i], 0.2);
		return o;
	});
	const l = llamada('Ensanche Sur', 9.5, 27, C.hondo);
	l.g.position.set(c.d.ensanche[0], c.d.ensanche[1] + 12, 0);
	const u = llamada('UNCAUS', 25, 50);
	u.g.position.set(-55, 172, 10);
	const ver = c.propio(...os, l.g, u.g);
	const ojo = new THREE.CatmullRomCurve3([v3(-60, -260, 270), v3(-110, 80, 300), v3(-280, 400, 220), v3(-505, 590, 74), v3(-526, 622, 40)]);
	const ve = new THREE.CatmullRomCurve3([v3(-60, 160, 0), v3(-190, 430, 0), v3(-400, 690, 0), v3(-452, 712, 5), v3(-452, 708, 5)]);
	return {escena: c.escena, lente: c.lente, mover: (t, dur) => {
		const k = 0.76 * suave(t / 54) + 0.24 * suave(Math.max(0, t - 30) / (dur - 30));
		ver();
		c.crecer(1e5);
		c.transito(t + 500);
		const m = ve.getPoint(k);
		c.enfocar(m.x, m.y, mez(420, 95, suave(t / 50)));
		u.crecer(1 - suave((t - 16) / 10));
		l.crecer(frena((t - 16) / 12) * (1 - suave((t - 40) / 8)));
		os.forEach((o, i) => {
			const s = Math.min(1, Math.max(0, (t - SUBEN - i * 7) / 16));
			o.visible = s > 0;
			o.scale.z = Math.max(0.01, 1 + 2.2 * (s - 1) ** 3 + 1.2 * (s - 1) ** 2);
		});
		mirar(c.lente, ojo.getPoint(k), m, 33, mez(0.6, 0.5, suave(t / 50)), 0.1 * Math.sin(Math.PI * suave(t / 54)));
		return claro({foco: ojo.getPoint(k).distanceTo(m), apertura: 4, aoR: mez(9, 2.2, suave(t / 50))});
	}};
};

// ---- Comparación: un piso cada $50.000, desde cero ----
export const TORRES = {precio: [250, 300, 350, 380], entra: [4, 16, 28, 78]};
const torres = (): Escena => {
	const {escena, lente} = luces(75, [0, 0, 14]);
	const suelo = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), mat(MESA, {roughness: 1}));
	suelo.receiveShadow = true;
	escena.add(suelo);
	const H = 5, W = 11.4, SEP = 15.4;
	const vd = mat(mezcla(C.monte, C.gris, 0.6), {roughness: 0.15, metalness: 0.2});
	const pies = ['5 cuadras', '3 cuadras', 'Ensanche Sur', 'El más caro'];
	const ts = TORRES.precio.map((p, i) => {
		const g = new THREE.Group();
		const x = (i - 1.5) * SEP, caro = i === 3;
		caja(g, W + 2.4, W + 2.4, 1.2, 0, 0, 0, C.blanco);
		const ro = rotulo(pies[i], 3.6, C.blanco, C.tinta);
		ro.position.set(0, -W / 2 - 2, -1.2);
		g.add(ro);
		const pisos = Array.from({length: Math.ceil(p / 50)}, (_, n) => {
			const h = Math.min(1, p / 50 - n) * H, f = new THREE.Group();
			caja(f, W, W, h - 0.45, 0, 0, 0.45, caro ? mezcla(C.naranja, C.hondo, 0.4) : C.blanco);
			caja(f, W + 0.7, W + 0.7, 0.45, 0, 0, 0, caro ? C.solClaro : mezcla(C.arena, C.naranja, 0.25));
			if (h > 3) for (const lado of [0, 1]) for (let j = 0; j < 3; j++) {
				const v = poner(f, lado ? new THREE.BoxGeometry(0.2, 2.3, 2.7) : new THREE.BoxGeometry(2.3, 0.2, 2.7), vd, lado ? -W / 2 : (j - 1) * 3.4, lado ? (j - 1) * 3.4 : -W / 2, 2.6);
				v.castShadow = false;
			}
			g.add(f);
			return {f, z: 1.2 + n * H};
		});
		const r = rotulo('$' + p + '.000', caro ? 5.2 : 4.5, caro ? C.hondo : C.tinta);
		r.position.set(0, -W / 2, 1.2 + (p / 50) * H + 3.8);
		g.add(r);
		g.position.x = x;
		escena.add(g);
		return {g, pisos, r, n: TORRES.entra[i]};
	});
	return {escena, lente, mover: (t, dur) => {
		const k = suave(t / dur) * 0.5 + (t / dur) * 0.5;
		ts.forEach(({pisos, r, n}, i) => {
			pisos.forEach(({f, z}, j) => {
				const v = Math.min(1, Math.max(0, (t - n - j * 2.4) / 9));
				f.visible = v > 0;
				f.position.z = z + 26 * (1 - v) ** 3;
			});
			const e = frena((t - n - pisos.length * 2.4 - 3) / 9);
			talla(r, e * (i === 3 ? 1 + 0.12 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - n - 24) / 14))) : 1));
		});
		mirar(lente, mez3([-52, -126, 45], [9, -138, 35], k), mez3([0, 0, 17], [0.4, 0, 18.5], k), 34, 0.487);
		return claro({foco: 134, apertura: 3, aoR: 5, bruma: 0.0011, techo: 90, nubes: 0, cenit: C.arena, horizonte: mezcla(C.arena, C.naranja, 0.06), resplandor: C.arena});
	}};
};

// ---- ¿Y vos, cuánto pagás?: el recibo sin completar sobre el escritorio (1 unidad = 1 cm) ----
const recibo = (): Escena => {
	const {escena, lente} = luces(42, [0, 0, 0]);
	reflejos(escena, 0.3);
	for (let i = -9; i < 9; i++) caja(escena, 130, 8.7, 2, 0, i * 8.9, -2, mezcla(mezcla(MADERA, C.gris, 0.25), C.arena, 0.45 + 0.16 * az(i + 20, 9)));
	const [cv, x] = lienzo(1120, 1440);
	const map = textura(cv);
	const hoja = poner(escena, new THREE.BoxGeometry(22, 28.3, 0.12), mat(C.blanco), 0, 0, 0.1);
	const cara = poner(escena, new THREE.PlaneGeometry(22, 28.3), new THREE.MeshStandardMaterial({map, roughness: 0.9}), 0, 0, 0.18);
	cara.castShadow = false;
	hoja.rotation.z = cara.rotation.z = 0.05;
	// Lapicera
	const lap = new THREE.Group();
	poner(lap, new THREE.CylinderGeometry(0.48, 0.48, 11, 24).translate(0, 7.5, 0), mat(C.hondo, {roughness: 0.25}));
	poner(lap, new THREE.CylinderGeometry(0.48, 0.1, 2, 24).translate(0, 1, 0), mat(C.tinta, {roughness: 0.3}));
	poner(lap, new THREE.CylinderGeometry(0.52, 0.52, 0.7, 24).translate(0, 11, 0), mat(C.solClaro, {metalness: 0.5, roughness: 0.25}));
	escena.add(lap);
	// Llaves con llavero de casita
	const ll = new THREE.Group();
	poner(ll, new THREE.TorusGeometry(1.5, 0.16, 10, 36), mat(C.gris, {metalness: 0.7, roughness: 0.3}), 0, 0, 0.4);
	const cas = new THREE.Shape([[-1.8, -1.6], [1.8, -1.6], [1.8, 0.8], [0, 2.4], [-1.8, 0.8]].map(([a, b]) => new THREE.Vector2(a, b)));
	poner(ll, new THREE.ExtrudeGeometry(cas, {depth: 0.5, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.15, bevelSegments: 4}), mat(C.naranja, {roughness: 0.35}), 0.5, -4, 0.2);
	for (const a of [0.5, 1.1]) {
		const y = new THREE.Group(), me = mat(mezcla(C.sol, C.arena, 0.35), {metalness: 0.7, roughness: 0.3});
		poner(y, new THREE.CylinderGeometry(1.15, 1.15, 0.28, 28).rotateX(Math.PI / 2), me, 0, 2.4, 0.4);
		poner(y, new THREE.BoxGeometry(0.62, 4.4, 0.28), me, 0, 5.2, 0.4);
		for (let i = 0; i < 3; i++) poner(y, new THREE.BoxGeometry(0.5, 0.4, 0.28), me, 0.45, 5.4 + i * 0.75, 0.4);
		y.rotation.z = -a;
		ll.add(y);
	}
	ll.position.set(-13.5, -9.5, 0);
	ll.rotation.z = -0.3;
	escena.add(ll);
	// Mate
	const ma = new THREE.Group();
	poner(ma, new THREE.LatheGeometry([[0, 0], [2.4, 0.2], [3.5, 2.2], [3.6, 4], [2.9, 5.8], [2.5, 6.6], [2.2, 6.6], [2.2, 5.9], [0, 5.9]].map(([a, b]) => new THREE.Vector2(a, b)), 44).rotateX(Math.PI / 2), mat(C.ladrillo, {roughness: 0.35}));
	poner(ma, new THREE.TorusGeometry(2.4, 0.3, 12, 40), mat(mezcla(C.gris, C.blanco, 0.6), {metalness: 0.8, roughness: 0.2}), 0, 0, 6.6);
	poner(ma, new THREE.CylinderGeometry(2.2, 2.2, 0.2, 30).rotateX(Math.PI / 2), mat(mezcla(C.monte, C.sol, 0.25)), 0, 0, 6.1);
	barra(ma, [0.6, 0, 5], [2.6, 0.8, 11.5], 0.24, mezcla(C.gris, C.blanco, 0.6));
	ma.position.set(14.6, 7.5, 0);
	escena.add(ma);
	const dibujar = (t: number) => {
		x.fillStyle = C.blanco;
		x.fillRect(0, 0, 1120, 1440);
		x.fillStyle = C.naranja;
		x.fillRect(0, 0, 1120, 150);
		x.textBaseline = 'middle';
		x.textAlign = 'left';
		x.fillStyle = C.tinta;
		x.font = '800 74px Manrope';
		x.fillText('RECIBO DE ALQUILER', 80, 80);
		const campo = (y: number, a: string, b: string) => {
			x.fillStyle = C.gris;
			x.font = '500 44px Inter';
			x.fillText(a, 80, y);
			x.fillStyle = C.tinta;
			x.font = '700 56px Inter';
			x.fillText(b, 80, y + 72);
			x.fillStyle = mezcla(C.arena, C.gris, 0.3);
			x.fillRect(80, y + 118, 960, 4);
		};
		campo(250, 'Ciudad', 'Sáenz Peña');
		campo(450, 'Inquilino', 'Vos');
		x.fillStyle = mezcla(C.solClaro, C.blanco, 0.45);
		redondo(x, 60, 690, 1000, 420, 44);
		x.fill();
		x.lineWidth = 8;
		x.strokeStyle = C.naranja;
		x.stroke();
		x.fillStyle = C.gris;
		x.font = '700 50px Inter';
		x.fillText('Pago por mes', 110, 768);
		x.fillStyle = C.hondo;
		x.font = '800 250px Manrope';
		x.fillText('$', 110, 940);
		for (let i = 0; i < 3; i++) x.fillRect(300 + i * 118, 1020, 98, 12);
		x.font = '800 150px Manrope';
		x.fillText('.000', 660, 966);
		if (Math.floor(t / 9) % 2 === 0) x.fillRect(306, 850, 12, 150);
		for (let i = 0; i < 3; i++) {
			x.fillStyle = mezcla(C.arena, C.gris, 0.22);
			redondo(x, 80, 1190 + i * 64, [900, 760, 480][i], 24, 12);
			x.fill();
		}
		map.needsUpdate = true;
	};
	return {escena, lente, mover: (t, dur) => {
		const k = suave(t / dur) * 0.4 + (t / dur) * 0.6;
		dibujar(t);
		const b = frena((t - 4) / 20);
		lap.position.set(mez(16, -3.5, b) + 0.25 * Math.sin(t * 0.16), mez(-20, -5.6, b), mez(9, 1.1, b) + 0.35 * Math.sin(t * 0.21));
		lap.rotation.set(0.75, 0, -0.75);
		mirar(lente, mez3([-14, -44, 46], [4, -35, 50], k), mez3([0, -1, 0], [0.5, -2, 0], k), 38, 0.7, mez(-0.05, 0.02, k));
		return claro({foco: 60, apertura: 5, aoR: 2.6, bruma: 0, exposicion: 0.76});
	}};
};

// ---- Comentarios: globitos que salen de los techos ----
const globo = (texto: string, e: number, color: string, letra: string) => {
	const g = new THREE.Group();
	const w = 15, h = 9, r = 3;
	const s = new THREE.Shape();
	s.moveTo(-w / 2 + r, 0);
	s.lineTo(-3.4, 0);
	s.lineTo(-4.4, -3.2);
	s.lineTo(0.4, 0);
	s.lineTo(w / 2 - r, 0);
	s.quadraticCurveTo(w / 2, 0, w / 2, r);
	s.lineTo(w / 2, h - r);
	s.quadraticCurveTo(w / 2, h, w / 2 - r, h);
	s.lineTo(-w / 2 + r, h);
	s.quadraticCurveTo(-w / 2, h, -w / 2, h - r);
	s.lineTo(-w / 2, r);
	s.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0);
	poner(g, new THREE.ExtrudeGeometry(s, {depth: 1.4, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 4, curveSegments: 14}).rotateX(Math.PI / 2), mat(color, {roughness: 0.4}));
	const [cv, x] = lienzo(600, 340);
	x.fillStyle = letra;
	x.font = '800 220px Manrope';
	x.textAlign = 'center';
	x.textBaseline = 'middle';
	x.fillText(texto, 300, 182, 560);
	poner(g, new THREE.PlaneGeometry(14, 7.9).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({map: textura(cv), transparent: true}), 0, -1.85, h / 2).castShadow = false;
	g.scale.setScalar(e);
	g.userData.e = g.scale.clone();
	return g;
};
const comentarios = async (): Promise<Escena> => {
	const c = await laCiudad();
	const gs = Array.from({length: 26}, (_, i) => {
		const y = 300 + 420 * (i / 26), x = 100 + ((i * 0.618) % 1 - 0.5) * (150 + (y - 260) * 0.95);
		const g = globo(['$ ?', 'Yo pago…', '$ ?', '¡Mirá!'][i % 4], 1.9 + 0.7 * az(i, 52), [C.tinta, C.naranja, C.hondo, C.sol][i % 4], [C.solClaro, C.tinta, C.blanco, C.tinta][i % 4]);
		g.position.set(x, y, 0);
		return {g, n: az(i, 53) * 26, z: 14 + 16 * az(i, 54)};
	});
	const ver = c.propio(...gs.map((q) => q.g));
	return {escena: c.escena, lente: c.lente, mover: (t, dur) => {
		const k = t / dur;
		ver();
		c.crecer(1e5);
		c.transito(t + 700);
		c.enfocar(100, 420, 330);
		gs.forEach(({g, n, z}, i) => {
			const s = Math.min(1, Math.max(0, (t - n) / 11));
			talla(g, 1 + 2.4 * (s - 1) ** 3 + 1.4 * (s - 1) ** 2);
			g.position.z = z * frena(s) + 1.2 * Math.sin(t * 0.1 + i);
			g.rotation.z = 0.12 * Math.sin(t * 0.07 + i * 2);
		});
		mirar(c.lente, mez3([70, 60, 118], [125, 95, 108], k), mez3([100, 350, 12], [102, 370, 14], k), 34, 0.63);
		return claro({foco: 330, apertura: 5, aoR: 5});
	}};
};
// ---- Marzo: llega con la valija ----
const llega = async (): Promise<Escena> => {
	const c = await laCiudad();
	const quien = new THREE.Group();
	const p = persona(C.sol, C.hondo);
	quien.add(p);
	caja(quien, 5, 2.8, 6.4, 0, 2.5, 7.4, C.monte); // mochila
	caja(quien, 3.6, 1, 3, 0, 4.2, 8, mezcla(C.monte, C.sol, 0.3));
	const va = new THREE.Group();
	parada(va, 6, 8.6, 1, 3.4, 0, 0.8, C.hondo);
	for (const z of [2.6, 4.6, 6.6]) caja(va, 6.1, 3.6, 0.35, 0, 0, z, C.ladrillo);
	for (const l of [-1, 1]) {
		caja(va, 0.4, 0.4, 6, l * 1.5, 1.2, 9.4, C.gris);
		poner(va, new THREE.CylinderGeometry(0.8, 0.8, 0.6, 16).rotateZ(Math.PI / 2), mat(C.tinta), l * 2.2, 0, 0.6);
	}
	caja(va, 3.4, 0.6, 0.6, 0, 1.2, 15.2, C.tinta);
	va.position.set(-5.6, 3, 0);
	va.rotation.x = 0.28;
	quien.add(va);
	quien.scale.setScalar(0.105);
	quien.rotation.z = -1.25; // camina hacia -x: hacia la facultad
	const l = llamada('UNCAUS', 6, 5.5);
	l.g.position.set(-45, 208, 8);
	const ver = c.propio(quien, l.g);
	return {escena: c.escena, lente: c.lente, mover: (t, dur) => {
		const k = t / dur;
		ver();
		c.crecer(1e5);
		c.transito(t + 900);
		const x = 41 - t * 0.05;
		quien.position.set(x, 240.5, 0.31 + 0.02 * Math.abs(Math.sin(t * 0.3)));
		quien.rotation.y = 0;
		p.rotation.y = 0.04 * Math.sin(t * 0.3);
		va.rotation.y = 0.03 * Math.sin(t * 0.3 + 1);
		(p.userData.brazo as THREE.Object3D).rotation.y = 2.75 - 0.1 * Math.sin(t * 0.3);
		c.enfocar(20, 232, 34);
		l.crecer(frena((t - 4) / 14));
		mirar(c.lente, v3(x + mez(5.2, 6.6, k), mez(242.5, 244.2, k), mez(1.7, 2.6, k)), v3(x - 12, mez(236, 234.5, k), 1.5), 32, 0.55);
		return claro({foco: mez(5.6, 7.6, k), apertura: 1.5, aoR: 0.8, bruma: 0.0003});
	}};
};
// ---- Cierre: toda la maqueta ----
const cierre = async (): Promise<Escena> => {
	const c = await laCiudad();
	const l = llamada('UNCAUS', 30, 55);
	l.g.position.set(-60, 160, 10);
	const ver = c.propio(l.g);
	return {escena: c.escena, lente: c.lente, mover: (t, dur) => {
		const k = frena(t / dur);
		ver();
		c.crecer(1e5);
		c.transito(t + 1000);
		c.enfocar(-20, 260, 620);
		l.crecer(1);
		mirar(c.lente, mez3([-250, -330, 190], [-190, -520, 300], k), mez3([-60, 140, 0], [-50, 170, 0], k), 36, mez(0.6, 0.63, k));
		return claro({foco: mez(540, 770, k), apertura: 4});
	}};
};
export const ESCENAS = {facu, vivir, avisos, cinco, cincoCasa, tres, tresCasa, medidores, ensanche, torres, recibo, comentarios, llega, cierre};
