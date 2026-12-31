// Escenas de "Algodón: lo que fuimos y lo que somos". El cine de día de piezasDia.ts, con sol bajo y algodonales.
// Lo de antes va con luz dorada de tarde; lo de hoy, con sol alto. Las fotos viejas son dibujos en sepia, no fotos.
import * as THREE from 'three';
import {mergeGeometries, mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Aire, Escena, mirar, reflejos} from './Cine3D';
import {C, mezcla} from './marca';
import {CAM, L, TRIGO, V3, arbolMonte, arco, az, cerco, conColor, copias, cortinas, enMapa, frena, mata, mez, mez3, polvo, suave, v3} from './piezasCine';
import {caja, camioneta, cartel, casa, mat, perfil, poner} from './piezas';
import {cosechadora, en, molino, persona, sembradora, tractor} from './piezasCampo';
import {FLORES, SENDA, arboleda, campo, cielo, claras, dia, lienzo, mapaDia, mesaGeo, pasto, redondo, regar, rotuloDia, textura} from './piezasDia';
import {barra, parada} from './piezasVenta';

const FIBRA = mezcla(C.blanco, C.solClaro, 0.1);
const SECO = mezcla(C.ladrillo, C.arena, 0.22);
const TIERRA = mezcla(C.ladrillo, C.arena, 0.5);
const CHAPA = mezcla(C.arena, C.gris, 0.22);

// ---- Luz de tarde ----
const TARDE: V3 = [-0.75, -0.6, 0.5];
const tarde = (sombra: number, centro: V3 = [0, 0, 0], sol: V3 = TARDE) => {
	const e = dia(sombra, centro, sol, 3.5, 1.45);
	e.luz.color.set(mezcla(C.solClaro, C.naranja, 0.22));
	return e;
};
const dorado = (sol: V3, extra: Partial<Aire> = {}) => cielo(sol, {
	nivel: 1.2, cenit: mezcla(C.sol, C.blanco, 0.5), horizonte: mezcla(C.naranja, C.solClaro, 0.62), resplandor: mezcla(C.naranja, C.sol, 0.3), bruma: 0.0005, abre: 1.4, ...extra,
});
const ATRAS: V3 = [0.22, 1, 0.2]; // sol al fondo, a la vista

// ---- El algodón ----
const onda = (x: number, y: number, z: number) => Math.sin(x * 5.1 + 1.3) * Math.sin(y * 4.7 + 0.4) * Math.sin(z * 5.6 + 2.1);
const GAJOS: V3[] = [[0.5, 0.1, 0], [-0.2, 0.5, 0.05], [-0.45, -0.25, 0], [0.15, -0.5, 0.05], [0, 0, 0.45]];
// Copo de radio 1: gajos redondos con la superficie movida.
const copoGeo = (det: number, gajos = 5) => mergeGeometries(GAJOS.slice(0, gajos).map(([a, b, c]) => {
	const g = new THREE.IcosahedronGeometry(1, det);
	const p = g.attributes.position, n = g.attributes.normal;
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
		n.setXYZ(i, x, y, z);
		const r = 0.64 * (1 + (det ? 0.16 : 0) * onda(x + a * 3, y + b * 3, z + c * 3));
		p.setXYZ(i, x * r + a * 0.9, y * r + b * 0.9, z * r + c * 0.9);
	}
	g.deleteAttribute('uv');
	return g;
}));
const blanco = () => new THREE.MeshStandardMaterial({color: FIBRA, roughness: 1, emissive: FIBRA, emissiveIntensity: 0.14});
// Copo de primer plano: relieve fino y pelusa.
const copoFino = (r: number) => {
	const g = new THREE.Group();
	GAJOS.forEach(([a, b, c], k) => {
		const geo = new THREE.IcosahedronGeometry(1, 24);
		geo.deleteAttribute('uv');
		geo.deleteAttribute('normal');
		const u = mergeVertices(geo, 1e-4);
		const p = u.attributes.position;
		const v = new THREE.Vector3();
		for (let i = 0; i < p.count; i++) {
			v.fromBufferAttribute(p, i);
			const q = v.clone().addScalar(k * 1.7);
			const f = 0.62 * (1 + 0.13 * onda(q.x, q.y, q.z) + 0.05 * onda(q.x * 2.7, q.y * 2.7, q.z * 2.7) + 0.022 * onda(q.x * 7, q.y * 7, q.z * 7) + 0.012 * onda(q.y * 15, q.z * 15, q.x * 15));
			p.setXYZ(i, v.x * f + a * 0.8, v.y * f + b * 0.8, v.z * f + c * 0.8);
		}
		u.computeVertexNormals();
		poner(g, u, blanco());
	});
	const pos: number[] = [];
	for (let i = 0; i < 5200; i++) {
		const [a, b, c] = GAJOS[i % 5];
		const z = az(i, 1) * 2 - 1, w = az(i, 2) * 6.283, s = Math.sqrt(1 - z * z);
		const d = v3(Math.cos(w) * s, Math.sin(w) * s, z);
		const t = v3(az(i, 3) - 0.5, az(i, 4) - 0.5, az(i, 5) - 0.5).cross(d).normalize();
		let q = v3(a * 0.8, b * 0.8, c * 0.8).addScaledVector(d, 0.58);
		const largo = 0.07 + 0.1 * az(i, 6), an = 0.0035;
		const lado = d.clone().cross(t).multiplyScalar(an);
		for (let j = 0; j < 3; j++) {
			const n = q.clone().addScaledVector(d, largo * (1 - j * 0.3)).addScaledVector(t, largo * (0.3 + j * 0.45));
			pos.push(...q.clone().add(lado).toArray(), ...q.clone().sub(lado).toArray(), ...n.toArray());
			q = n;
		}
	}
	const h = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	h.computeVertexNormals();
	g.userData.pelos = new THREE.Mesh(h, new THREE.MeshStandardMaterial({color: C.blanco, side: THREE.DoubleSide, transparent: true, opacity: 0.55, roughness: 1, emissive: C.blanco, emissiveIntensity: 0.35, depthWrite: false}));
	g.add(g.userData.pelos);
	g.scale.setScalar(r);
	return g;
};
// Capullo que se abre: cáscara de cuatro hojas y copo adentro. Apoya en z = 0.
const capullo = (r: number, fino = false) => {
	const g = new THREE.Group();
	const verde = new THREE.Color(mezcla(C.monte, C.sol, 0.35)), seco = new THREE.Color(SECO);
	const piel = new THREE.MeshStandardMaterial({roughness: 0.7, side: THREE.DoubleSide});
	const geo = new THREE.SphereGeometry(r, 20, 20, Math.PI - Math.PI / 4, Math.PI / 2).rotateX(Math.PI / 2);
	const p = geo.attributes.position;
	for (let i = 0; i < p.count; i++) {
		const z = p.getZ(i) / r;
		p.setZ(i, r * (1 + z * (z > 0 ? 1.35 : 1)));
	}
	geo.computeVertexNormals();
	const hs = [0, 1, 2, 3].map((i) => {
		const eje = new THREE.Group();
		eje.rotation.z = (i * Math.PI) / 2 + 0.4;
		const h = new THREE.Group();
		poner(h, geo, piel);
		eje.add(h);
		g.add(eje);
		return h;
	});
	const c = fino ? copoFino(r) : new THREE.Group();
	if (!fino) {
		poner(c, copoGeo(3), blanco());
		c.scale.setScalar(r);
	}
	g.add(c);
	return {g, abrir: (k: number) => {
		const v = suave(k);
		hs.forEach((h, i) => {
			h.rotation.y = v * (1.25 + 0.12 * i);
			h.scale.setScalar(1 - 0.12 * v);
		});
		piel.color.copy(verde).lerp(seco, suave(k * 1.4));
		c.scale.setScalar(r * mez(0.55, 1.34, frena(k)));
		c.position.z = r * mez(0.95, 1.2, v);
		if (fino) { // la pelusa sale cuando la cáscara ya abrió
			c.userData.pelos.visible = v > 0.5;
			c.userData.pelos.material.opacity = 0.55 * suave((v - 0.5) * 2);
		}
	}};
};
// Planta entera en una sola malla, para repetirla miles de veces. Mide 1 de alto.
const planta = (semilla: number, capullos: number, det: number, gajos: number, hojas: number) => {
	const partes: THREE.BufferGeometry[] = [];
	const palo = new THREE.Color(mezcla(C.ladrillo, C.tinta, 0.25));
	const hoja = [mezcla(C.monte, C.sol, 0.3), mezcla(C.monte, C.sol, 0.5), mezcla(C.monte, C.naranja, 0.45), mezcla(C.ladrillo, C.sol, 0.35)].map((c) => new THREE.Color(c));
	const lana = new THREE.Color(FIBRA), cas = new THREE.Color(SECO);
	partes.push(conColor(new THREE.ConeGeometry(0.022, 1, 5, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), () => palo));
	const copo = copoGeo(det, gajos);
	for (let i = 0; i < capullos; i++) {
		const z = 0.28 + 0.68 * ((i + 0.5) / capullos), a = i * 2.4 + semilla, r = 0.36 * (1.12 - z) + 0.08 + 0.05 * az(i, semilla);
		const p = v3(Math.cos(a) * r, Math.sin(a) * r, z + 0.05 * az(i, semilla + 1));
		const o = v3(0, 0, z - 0.13);
		const d = p.clone().sub(o);
		partes.push(conColor(new THREE.ConeGeometry(0.012, d.length(), 4, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.clone().normalize())).translate(...(o.clone().addScaledVector(d, 0.5).toArray() as V3)), () => palo));
		const e = 0.066 + 0.022 * az(i, semilla + 2);
		partes.push(conColor(copo.clone().scale(e, e, e).translate(p.x, p.y, p.z + e * 0.5), () => lana));
		if (det) partes.push(conColor(new THREE.ConeGeometry(e * 1.25, e, 4, 1, true).rotateX(-Math.PI / 2).translate(p.x, p.y, p.z - e * 0.25), () => cas));
	}
	const pos: number[] = [], nor: number[] = [], col: number[] = [];
	for (let i = 0; i < hojas; i++) {
		const z = 0.12 + 0.72 * az(i, semilla + 3), a = az(i, semilla + 4) * 6.28, r = (0.12 + 0.3 * az(i, semilla + 5)) * (1.1 - z * 0.6);
		const c = v3(Math.cos(a) * r, Math.sin(a) * r, z), f = v3(Math.cos(a), Math.sin(a), -0.35).normalize(), l = v3(-Math.sin(a), Math.cos(a), 0.3 * (az(i, 6) - 0.5)).normalize();
		const t = 0.085 + 0.05 * az(i, semilla + 6), k = hoja[Math.floor(az(i, semilla + 7) * 4)];
		for (const [s, q] of [[-0.8, 0], [0, -0.9], [0.8, 0], [-0.8, 0], [0.8, 0], [0, 1.1]]) {
			pos.push(c.x + l.x * s * t + f.x * q * t, c.y + l.y * s * t + f.y * q * t, c.z + l.z * s * t + f.z * q * t);
			nor.push(f.x * 0.4, f.y * 0.4, 0.9);
			col.push(k.r, k.g, k.b);
		}
	}
	const h = new THREE.BufferGeometry();
	h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	h.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
	h.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
	return mergeGeometries([...partes, h].map((g) => (g.index ? g.toNonIndexed() : g)));
};
let cerca: THREE.BufferGeometry[] | null = null;
const plantas = () => (cerca ??= [planta(3, 9, 1, 4, 34), planta(8, 6, 0, 3, 14)]);
type Puntos = [number, number, number][];
// Surcos a lo largo de y. Los de adelante con detalle; los de atrás, livianos.
const algodonal = (escena: THREE.Object3D, x0: number, x1: number, y0: number, y1: number, o: {alto?: number; entre?: number; paso?: number; corte?: number; libre?: (x: number, y: number) => boolean} = {}) => {
	const {alto = 16, entre = 19, paso = 9, corte = y0 + 90, libre} = o;
	const a: Puntos = [], b: Puntos = [];
	let i = 0;
	for (let x = Math.ceil(x0 / entre) * entre; x <= x1; x += entre) for (let y = y0; y <= y1; y += paso) {
		i++;
		const p: [number, number, number] = [x + (az(i, 401) - 0.5) * 3, y + (az(i, 402) - 0.5) * 4, alto * (0.82 + 0.34 * az(i, 403))];
		if (libre && !libre(p[0], p[1])) continue;
		(p[1] < corte ? a : b).push(p);
	}
	const [g1, g2] = plantas();
	if (a.length) escena.add(claras(copias(g1, a), 1.45));
	if (b.length) escena.add(claras(copias(g2, b), 1.45));
};
// Pelusa que flota en el aire.
const pelusa = (escena: THREE.Object3D, n: number, caja3: V3, centro: V3, tam = 0.8) => {
	const o = new THREE.InstancedMesh(copoGeo(1, 4), new THREE.MeshStandardMaterial({color: FIBRA, roughness: 1, emissive: FIBRA, emissiveIntensity: 0.75}), n);
	o.frustumCulled = false;
	escena.add(o);
	const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
	return (t: number) => {
		for (let i = 0; i < n; i++) {
			const u = (az(i, 411) + t * 0.0016 * (0.6 + az(i, 412))) % 1;
			const s = tam * (0.35 + 0.65 * az(i, 415)) * Math.min(1, u * 9, (1 - u) * 9);
			q.setFromEuler(e.set(t * 0.03 + i, t * 0.02 + i * 2, 0));
			o.setMatrixAt(i, m.compose(v3(centro[0] + (u - 0.5) * caja3[0], centro[1] + (az(i, 413) - 0.5) * caja3[1], centro[2] + (az(i, 414) - 0.5) * caja3[2] + 3 * Math.sin(t * 0.05 + i)), q, v3(s, s, s)));
		}
		o.instanceMatrix.needsUpdate = true;
	};
};
// Montaña de algodón suelto.
const parva = (w: number, d: number, h: number) => {
	const g = mergeVertices(new THREE.IcosahedronGeometry(1, 22).deleteAttribute('uv').deleteAttribute('normal'), 1e-4);
	const p = g.attributes.position;
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
		const f = 1 + 0.1 * onda(x * 1.3, y * 1.3, z * 1.3) + 0.07 * onda(x * 3, y * 3 + 1, z * 3) + 0.035 * onda(x * 7, y * 7, z * 7);
		p.setXYZ(i, (x * f * w) / 2, (y * f * d) / 2, Math.max(-0.5, z * f) * h);
	}
	g.computeVertexNormals();
	return new THREE.Mesh(g, blanco());
};

// ---- Gente ----
const sombrero = (p: THREE.Object3D, color: string = mezcla(C.solClaro, C.ladrillo, 0.25)) => {
	const g = new THREE.Group();
	poner(g, new THREE.CylinderGeometry(4, 4.2, 0.35, 32).rotateX(Math.PI / 2), mat(color));
	poner(g, new THREE.CylinderGeometry(1.9, 2.35, 2.1, 28).rotateX(Math.PI / 2), mat(color), 0, 0, 1);
	poner(g, new THREE.CylinderGeometry(2.38, 2.42, 0.6, 28).rotateX(Math.PI / 2), mat(C.ladrillo), 0, 0, 0.45);
	g.position.set(0, 0.2, 16.5);
	g.rotation.x = -0.2;
	p.add(g);
	return p;
};
const vecino = (ropa: string, gorra: string, conSombrero = true) => {
	const p = persona(ropa, gorra, true);
	if (conSombrero) sombrero(p);
	return p;
};
const brazoA = (p: THREE.Object3D, rx: number, ry: number) => (p.userData.brazo as THREE.Object3D).rotation.set(rx, ry, 0);
// Cosechero: inclinado sobre la planta, con la bolsa al costado.
const cosechero = (ropa: string, gorra: string) => {
	const p = vecino(ropa, gorra);
	const b = new THREE.Group();
	const tela = poner(b, new THREE.SphereGeometry(1, 28, 20), mat(mezcla(C.arena, C.ladrillo, 0.16)), 0, 0, 0);
	tela.scale.set(2.7, 3, 4.4);
	const boca = poner(b, copoGeo(2), blanco(), 0, 0, 3.7);
	boca.scale.setScalar(2.1);
	b.position.set(-4.7, 0.6, 5.2);
	p.add(b);
	barra(p, [-3.6, -1.6, 8.6], [1.5, -1.9, 12.4], 0.35, mezcla(C.arena, C.ladrillo, 0.3));
	return {p, llenar: (k: number) => {
		tela.scale.set(mez(1.7, 2.9, k), mez(1.9, 3.1, k), mez(3.7, 4.6, k));
		boca.position.z = mez(2.7, 4.1, k);
		boca.scale.setScalar(mez(1.3, 2.4, k));
	}, juntar: (t: number, f = 0) => {
		brazoA(p, 1.9 + 0.42 * Math.sin(t * 0.36 + f), 0.12);
		p.rotation.x = 0.17 + 0.05 * Math.sin(t * 0.18 + f);
	}};
};

// ---- 1. El capullo se abre y detrás está todo el algodonal ----
export const aCapullo = (): Escena => {
	const {escena, lente} = tarde(150, [0, 40, 0], [-0.8, -0.15, 0.55]);
	reflejos(escena, 0.12);
	escena.add(pasto(TIERRA));
	algodonal(escena, -520, 520, 26, 900, {corte: 120, paso: 10});
	const h = new THREE.Group();
	barra(h, [0, 0, 0], [0.4, 0, 14.2], 0.24, mezcla(C.ladrillo, C.tinta, 0.2));
	const cs = ([[0.4, 0, 14.2, 1.5, 0], [-4.6, 1.4, 11.2, 1.1, 10], [4.9, 0.8, 12.2, 1.15, 16], [2.9, -1, 8.6, 1, 24], [-3.2, -0.6, 7.6, 0.95, 20]] as const).map(([x, y, z, r, d], i) => {
		const c = capullo(r, i < 3);
		c.g.position.set(x, y, z);
		c.g.rotation.set(i ? 0.25 : 0.32, i ? x * 0.05 : 0.05, i);
		h.add(c.g);
		if (i) barra(h, [0.2, 0, z - 4], [x, y, z], 0.13, mezcla(C.ladrillo, C.tinta, 0.2));
		return {...c, d};
	});
	const hoja = new THREE.Shape();
	hoja.moveTo(0, 0);
	hoja.bezierCurveTo(1.6, 0.2, 2.6, 1.2, 2.3, 2.6).lineTo(1.3, 2.4).lineTo(0, 4.6).lineTo(-1.3, 2.4).lineTo(-2.3, 2.6).bezierCurveTo(-2.6, 1.2, -1.6, 0.2, 0, 0);
	const hg = new THREE.ShapeGeometry(hoja, 6);
	for (let i = 0; i < 9; i++) {
		const o = poner(h, hg, mat([mezcla(C.monte, C.sol, 0.35), mezcla(C.monte, C.sol, 0.55), mezcla(C.monte, C.naranja, 0.35)][i % 3], {side: THREE.DoubleSide}), 0.2, 0, 4 + i * 0.95);
		o.rotation.set(-1.0 - 0.4 * az(i, 5), 0, i * 2.3, 'ZXY');
	}
	h.scale.setScalar(1.35);
	escena.add(h);
	const p = pelusa(escena, 90, [150, 150, 50], [0, 60, 34], 0.8);
	return {escena, lente, mover: (t, dur) => {
		cs.forEach((c) => c.abrir((t + 9 - c.d) / 38));
		h.rotation.set(0.02 * Math.sin(t * 0.07), 0.03 * Math.sin(t * 0.06), 0.1 * Math.sin(t * 0.03));
		p(t);
		const a = suave(t / 46), b = suave((t - 46) / (dur - 40));
		const d = mez(mez(17, 27, a), 74, b);
		mirar(lente, v3(mez(-3, 5, t / dur) * (1 + b), -d, mez(mez(19, 21, a), 48, b)), v3(0.5, b * 60, mez(20, 20, b)), 42, mez(0.665, 0.7, b), mez(-0.04, 0.01, a));
		return dorado(ATRAS, {disco: 9, foco: Math.hypot(d, 2), apertura: mez(15, 4, b), bruma: 0.0006});
	}};
};

// ---- 2. La desmotadora ----
const fardo = () => {
	const g = new THREE.Group();
	poner(g, perfil([[-9, 0], [9, 0], [9, 10], [-9, 10]], 10, 1), blanco());
	for (const x of [-5.4, 0, 5.4]) caja(g, 0.7, 10.7, 10.8, x, 0, -0.35, C.hondo);
	return g;
};
export const aDesmotadora = (): Escena => {
	const {escena, lente, dir} = tarde(210, [0, 20, 0]);
	escena.add(pasto(mezcla(TIERRA, C.arena, 0.35)));
	const n = new THREE.Group();
	const ladr = mezcla(C.arena, C.blanco, 0.35);
	caja(n, 120, 62, 42, 0, 0, 0, ladr);
	poner(n, perfil([[-33, 0], [33, 0], [0, 19]], 128, 0.4).rotateZ(Math.PI / 2), mat(C.hondo, {roughness: 0.5}), 0, 0, 42);
	for (let i = 0; i < 26; i++) for (const l of [-1, 1]) { // chapas del techo
		const o = poner(n, new THREE.BoxGeometry(0.9, 38, 0.7), mat(mezcla(C.hondo, C.ladrillo, 0.45)), -62 + i * 4.96, l * 16.6, 52);
		o.rotation.x = -l * 0.522;
	}
	caja(n, 36, 40, 34, 34, 0, 44, CHAPA);
	poner(n, perfil([[-23, 0], [23, 0], [0, 11]], 40, 0.3).rotateZ(Math.PI / 2), mat(C.ladrillo), 34, 0, 78);
	for (const x of [-46, -24, 24, 46]) caja(n, 9, 0.8, 9, x, -31.2, 24, mezcla(C.gris, C.arena, 0.35));
	caja(n, 26, 0.8, 27, 0, -31.3, 0, mezcla(C.ladrillo, C.tinta, 0.45));
	const ro = cartel('DESMOTADORA', 74, 10, C.blanco, C.ladrillo);
	ro.position.set(-10, -32.4, 37);
	n.add(ro);
	// Ciclones y caño que aspira
	for (const x of [-52, -38]) {
		poner(n, new THREE.CylinderGeometry(6, 6, 13, 30).rotateX(Math.PI / 2), mat(CHAPA, {metalness: 0.4, roughness: 0.4}), x, 6, 82);
		poner(n, new THREE.ConeGeometry(6, 17, 30).rotateX(-Math.PI / 2), mat(CHAPA, {metalness: 0.4, roughness: 0.4}), x, 6, 67);
	}
	const curva = new THREE.CatmullRomCurve3([v3(-88, -44, 27), v3(-86, -36, 62), v3(-72, -8, 92), v3(-52, 6, 91)]);
	const cano = poner(n, new THREE.TubeGeometry(curva, 60, 3.6, 18), mat(mezcla(C.arena, C.gris, 0.3), {metalness: 0.5, roughness: 0.35}));
	cano.castShadow = true;
	poner(n, new THREE.ConeGeometry(8, 9, 28, 1, true).rotateX(Math.PI / 2), mat(CHAPA, {side: THREE.DoubleSide}), -88, -45, 24);
	const pv = parva(62, 46, 21);
	pv.position.set(-88, -46, 0);
	pv.castShadow = pv.receiveShadow = true;
	n.add(pv);
	const cop = Array.from({length: 26}, () => poner(n, copoGeo(1, 4), blanco()));
	// Cinta con fardos
	caja(n, 16, 74, 2, 0, -66, 8, C.tinta);
	for (const y of [-98, -70, -42]) for (const l of [-1, 1]) caja(n, 1.6, 1.6, 8, l * 7, y, 0, C.ladrillo);
	const fs = Array.from({length: 4}, () => {
		const f = fardo();
		f.rotation.z = Math.PI / 2;
		f.scale.setScalar(0.92);
		n.add(f);
		return f;
	});
	[[42, -56, 0], [62, -56, 0], [82, -56, 0], [52, -56, 10], [72, -56, 10], [62, -56, 20]].forEach(([x, y, z]) => {
		const f = fardo();
		f.position.set(x, y, z);
		n.add(f);
	});
	escena.add(n);
	const p1 = vecino(C.naranja, C.monte), p2 = vecino(C.blanco, C.ladrillo);
	en(escena, p1, 28, -84, 1.35, -0.5);
	en(escena, p2, -40, -78, 1.35, 0.5);
	arboleda(escena, [[-150, 90, 2.6], [120, 80, 2.8], [170, 50, 2.4], [-190, 40, 2.4], [60, 120, 2.8]]);
	const pe = pelusa(escena, 60, [260, 120, 70], [0, -60, 50], 1.2);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		p1.userData.saludar(t);
		brazoA(p2, 1.2 + 0.4 * Math.sin(t * 0.3), 0.2);
		cop.forEach((o, i) => {
			const u = (t * 0.045 + i / 26) % 1;
			const a = i * 2.4;
			o.position.set(-88 + Math.cos(a) * 13 * (1 - u), -46 + Math.sin(a) * 11 * (1 - u), mez(16, 27, u * u));
			o.scale.setScalar(2.1 * (1 - 0.45 * u));
		});
		fs.forEach((f, i) => f.position.set(0, -36 - ((t * 0.75 + i * 21) % 84) + 8, 10));
		fs.forEach((f) => (f.visible = f.position.y > -99));
		pe(t);
		mirar(lente, mez3([-104, -330, 46], [-34, -318, 70], suave(k)), mez3([-20, 0, 42], [-6, 0, 44], k), 33, 0.68, mez(-0.03, 0.01, k));
		return dorado(dir, {foco: 290, apertura: 3});
	}};
};

// ---- 3. Cosecha a mano ----
export const aMano = (): Escena => {
	const {escena, lente, dir} = tarde(130, [0, 20, 0]);
	escena.add(pasto(TIERRA));
	algodonal(escena, -300, 300, -34, 620, {alto: 19, corte: 70, paso: 9, libre: (x, y) => Math.abs(x + 2) > 8 || y > 16 || y < -8});
	const c = cosechero(C.naranja, C.ladrillo);
	en(escena, c.p, 3, 7, 2.35, 0.32);
	const otros = [[-62, 66, C.blanco, 0.3], [58, 92, C.monte, -0.3], [-24, 150, C.hondo, 0.2], [96, 170, C.blanco, 0.1]].map(([x, y, r, g], i) => {
		const o = cosechero(r as string, C.ladrillo);
		en(escena, o.p, x as number, y as number, 2.2, g as number);
		return {o, i};
	});
	const cop = Array.from({length: 5}, () => poner(escena, copoGeo(3), blanco()));
	arboleda(escena, Array.from({length: 26}, (_, i) => [-420 + i * 34, 640 + az(i, 7) * 40, 2.4 + az(i, 8)]));
	const pe = pelusa(escena, 50, [180, 120, 50], [0, 20, 40], 1);
	const luz2 = v3(0, 0, 0);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		c.juntar(t * 1.15);
		c.llenar(k);
		otros.forEach(({o, i}) => o.juntar(t, i * 1.7));
		cop.forEach((o, i) => { // del capullo a la bolsa
			const u = (t / 24 + i / 5) % 1;
			luz2.set(mez(20, -7.5, u), mez(-17, -4, u) - 6 * Math.sin(Math.PI * u), mez(17, 21, u) + 5 * Math.sin(Math.PI * u));
			o.position.copy(luz2);
			o.rotation.set(t * 0.1 + i, i, t * 0.07);
			o.scale.setScalar(1.9 * Math.min(1, u * 7, (1 - u) * 7));
		});
		pe(t);
		mirar(lente, mez3([38, -112, 40], [6, -104, 45], suave(k)), v3(1, 0, mez(28, 27, k)), 37, 0.68, mez(0.03, 0, k));
		return dorado(dir, {foco: 112, apertura: 9});
	}};
};

// ---- 4. Familias enteras en el campo ----
const zorra = () => { // acoplado de madera cargado
	const g = new THREE.Group();
	const m = mezcla(C.ladrillo, C.arena, 0.2);
	caja(g, 40, 22, 2, 0, 0, 9, m);
	for (const l of [-1, 1]) for (let i = 0; i < 3; i++) caja(g, 40, 0.9, 3, 0, l * 11, 11.5 + i * 3.8, m);
	for (const x of [-19.6, 19.6]) for (let i = 0; i < 3; i++) caja(g, 0.9, 22, 3, x, 0, 11.5 + i * 3.8, m);
	for (const x of [-19, -6, 6, 19]) for (const l of [-1, 1]) caja(g, 1.4, 1.4, 13, x, l * 11.6, 10, mezcla(C.ladrillo, C.tinta, 0.2));
	for (const x of [-12, 12]) for (const l of [-1, 1]) {
		poner(g, new THREE.TorusGeometry(6, 0.9, 10, 36).rotateX(Math.PI / 2), mat(C.tinta), x, l * 12.6, 7);
		poner(g, new THREE.SphereGeometry(1.5, 14, 10), mat(C.hondo), x, l * 12.8, 7);
		for (let i = 0; i < 5; i++) {
			const a = i * 0.628 * 2;
			barra(g, [x, l * 12.6, 7], [x + Math.cos(a) * 6, l * 12.6, 7 + Math.sin(a) * 6], 0.45, C.hondo);
		}
	}
	barra(g, [20, 0, 9], [36, 0, 4], 0.9, mezcla(C.ladrillo, C.tinta, 0.2));
	const p = parva(42, 23, 9.5);
	p.position.z = 20;
	p.castShadow = p.receiveShadow = true;
	g.add(p);
	return g;
};
export const aFamilia = (): Escena => {
	const {escena, lente} = tarde(190, [0, 40, 0], [-0.8, -0.35, 0.55]);
	escena.add(pasto(TIERRA));
	algodonal(escena, -520, 520, -46, 760, {alto: 17, corte: 60, paso: 10, libre: (x, y) => !(y > 38 && y < 84 && x > -52 && x < 84)});
	const z = zorra();
	en(escena, z, 14, 60, 1.65, -0.1);
	const nene = vecino(C.sol, C.hondo, false);
	en(escena, nene, 17, 57, 1.6, 0);
	const g = ([[-44, 20, C.blanco, C.ladrillo, 2.45, 0.25], [-16, 4, C.hondo, C.monte, 2.3, 0.1], [14, 12, C.monte, C.ladrillo, 2.4, -0.1], [38, -2, C.naranja, C.sol, 1.6, -0.15]] as const).map(([x, y, a, b, e, r]) => {
		const c = cosechero(a, b);
		en(escena, c.p, x, y, e, r);
		c.llenar(0.8);
		return c;
	});
	en(escena, casa(C.blanco, C.hondo), -128, 260, 3.2, 0.2);
	arboleda(escena, [[-180, 280, 2.8], [-80, 300, 2.8], ...Array.from({length: 24}, (_, i) => [-460 + i * 40, 780 + az(i, 7) * 40, 2.8 + az(i, 8)] as [number, number, number])]);
	const pe = pelusa(escena, 90, [260, 160, 80], [0, 20, 50], 1.3);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		nene.userData.saludar(t * 1.3);
		nene.position.z = 1.65 * 25.5 + 3 * Math.abs(Math.sin(t * 0.17));
		g[0].juntar(t, 0);
		g[2].juntar(t, 2);
		const q = suave((t - 22) / 14); // se levantan y saludan
		[1, 3].forEach((i) => {
			g[i].juntar(t, i);
			const s = 0.5 + 0.28 * Math.sin(t * 0.32 + i);
			const b = g[i].p.userData.brazo as THREE.Object3D;
			b.rotation.set(b.rotation.x * (1 - q), mez(b.rotation.y, s, q), 0);
			g[i].p.rotation.x *= 1 - q;
		});
		pe(t);
		mirar(lente, mez3([60, -176, 44], [-14, -206, 62], suave(k)), mez3([4, 20, 34], [0, 20, 37], k), 34, 0.68, mez(0.03, -0.01, k));
		return dorado(ATRAS, {disco: 9, foco: 205, apertura: 4, bruma: 0.00018});
	}};
};

// ---- 5. Hoy se siembra distinto ----
export const aSiembra = (): Escena => {
	const {escena, lente, dir} = dia(230, [0, 20, 0]);
	escena.add(pasto(mezcla(C.ladrillo, C.arena, 0.38)));
	const g = new THREE.Group();
	const tr = tractor(C.hondo);
	tr.position.x = 20;
	g.add(tr, sembradora());
	g.scale.setScalar(2.2);
	escena.add(g);
	const NX = 90, NY = 9;
	const brote = mergeGeometries([0, 1, 2].map((i) => new THREE.ConeGeometry(0.55, 4.6, 5).translate(0, 2, 0).rotateZ(0.55).rotateY(i * 2.1).rotateX(Math.PI / 2)));
	const o = new THREE.InstancedMesh(brote, mat(mezcla(C.monte, C.sol, 0.35)), NX * NY);
	o.castShadow = true;
	o.frustumCulled = false;
	escena.add(o);
	for (let j = 0; j < 40; j++) poner(escena, new THREE.CylinderGeometry(1.5, 1.5, 1400, 3).rotateZ(Math.PI / 2), pasto(mezcla(C.ladrillo, C.arena, 0.28)).material as THREE.Material, 0, -120 + j * 7.5, -0.6);
	arboleda(escena, Array.from({length: 26}, (_, i) => [-430 + i * 34, 430 + az(i, 7) * 40, 2 + az(i, 8)]));
	const p = polvo(escena, 18, SENDA, 50);
	const m = new THREE.Matrix4(), q = new THREE.Quaternion();
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		const X = (n: number) => -46 + n * 1.35;
		const x = X(t);
		g.position.x = x;
		tr.userData.rodar(t * 0.61);
		for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
			const bx = -330 + i * 5;
			const e = Math.max(0.001, frena((x - 10 - bx) / 34) * (1 + 0.25 * Math.sin(Math.min(3.14, Math.max(0, (x - 10 - bx) / 12)))) * (0.8 + 0.4 * az(i * 9 + j, 3)));
			o.setMatrixAt(i * NY + j, m.compose(v3(bx + az(i, j) * 1.5, -30 + j * 7.5, 0), q, v3(e, e, e).multiplyScalar(1.5)));
		}
		o.instanceMatrix.needsUpdate = true;
		p(t, 50, (n) => [X(n) - 10, 10, 6], 0.24);
		mirar(lente, mez3([-150, -176, 66], [-96, -200, 52], suave(k)), v3(x * 0.45 + 2, 0, 20), 34, 0.68, mez(-0.03, 0.01, k));
		return cielo(dir, {foco: 220, apertura: 4, abre: 2.6});
	}};
};

// ---- 6. Otras máquinas ----
export const aMaquinas = (): Escena => {
	const {escena, lente, dir} = dia(210, [0, 10, 0]);
	escena.add(pasto(mezcla(C.solClaro, C.ladrillo, 0.3)));
	const c = cosechadora();
	c.scale.setScalar(2.5);
	escena.add(c);
	const pts = Array.from({length: 5200}, (_, i): [number, number, number] => [-150 + az(i, 421) * 520, -42 + az(i, 422) * 330, 0.95 + 0.4 * az(i, 423)]);
	const franja = pts.filter(([, y]) => y < 44).sort((a, b) => a[0] - b[0]);
	const geo = mata(9, 10, TRIGO, 0.5);
	const o = claras(copias(geo, franja), 1.5);
	escena.add(o, claras(copias(geo, pts.filter(([, y]) => y >= 44)), 1.5));
	escena.add(claras(copias(mata(6, 3, TRIGO, 0.5), regar(1100, 425, (a, b) => [-220 + a * 460, -140 + b * 98])), 1.5));
	arboleda(escena, Array.from({length: 26}, (_, i) => [-430 + i * 34, 460 + az(i, 7) * 40, 2 + az(i, 8)]));
	const p = polvo(escena, 18, mezcla(C.solClaro, C.arena, 0.4), 46);
	const nada = new THREE.Matrix4().makeScale(0, 0, 0);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		const X = (n: number) => -62 + n * 1.2;
		const x = X(t);
		c.position.set(x, 0, 0.3 * Math.sin(t * 0.9));
		c.userData.rodar(x / 2.5, t * 1.4);
		franja.forEach(([a], i) => a < x + 54 && o.setMatrixAt(i, nada));
		o.instanceMatrix.needsUpdate = true;
		p(t, 40, (n) => [X(n) - 40, 6, 12], 0.3);
		mirar(lente, mez3([130, -196, 32], [96, -214, 50], k), v3(x * 0.6 + 14, 0, 28), 34, 0.68, mez(0.03, 0, k));
		return cielo(dir, {foco: 226, apertura: 4});
	}};
};

// ---- 7. Otros cultivos: girasol, maíz y soja ----
const girasol = () => {
	const verde = new THREE.Color(mezcla(C.monte, C.sol, 0.3)), sol = new THREE.Color(C.sol), sol2 = new THREE.Color(mezcla(C.sol, C.naranja, 0.35)), marron = new THREE.Color(mezcla(C.ladrillo, C.tinta, 0.4));
	const ps = [conColor(new THREE.CylinderGeometry(0.35, 0.45, 24, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, 12), () => verde)];
	const cab = [conColor(new THREE.CylinderGeometry(2.5, 2.2, 0.9, 20), () => marron)];
	for (let i = 0; i < 18; i++) {
		const g = new THREE.SphereGeometry(1, 6, 4).scale(1.85, 0.16, 0.75).translate(3.7, i % 2 ? 0.1 : -0.15, 0).rotateY((i / 18) * 6.283);
		cab.push(conColor(g, () => (i % 2 ? sol : sol2)));
	}
	const h = mergeGeometries(cab).rotateX(Math.PI).rotateX(0.28).translate(0, -1.2, 24.6);
	for (let i = 0; i < 5; i++) ps.push(conColor(new THREE.SphereGeometry(1, 7, 5).scale(3.6, 2, 0.16).rotateY(0.45).translate(3.6, 0, 0).rotateZ(i * 2.1 + 0.4).translate(0, 0, 6 + i * 3), () => verde));
	return mergeGeometries([...ps, h]);
};
const maiz = () => {
	const v = [mezcla(C.monte, C.sol, 0.25), mezcla(C.monte, C.sol, 0.42)].map((c) => new THREE.Color(c)), a = new THREE.Color(C.sol), b = new THREE.Color(mezcla(C.solClaro, C.ladrillo, 0.25));
	const ps = [conColor(new THREE.CylinderGeometry(0.4, 0.6, 28, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, 14), () => v[0])];
	for (let i = 0; i < 9; i++) ps.push(conColor(new THREE.ConeGeometry(1, 13, 4, 1, true).scale(1, 1, 0.22).rotateZ(-0.95 + 0.05 * i).translate(4.6, 3, 0).rotateX(Math.PI / 2).rotateZ(i * 2.5).translate(0, 0, 5 + i * 2.3), () => v[i % 2]));
	for (const s of [0, 3]) ps.push(conColor(new THREE.CapsuleGeometry(1, 3.6, 4, 8).rotateX(Math.PI / 2).rotateY(0.35).translate(1.7, 0, 15).rotateZ(s - 1.4), () => a));
	for (let i = 0; i < 5; i++) ps.push(conColor(new THREE.ConeGeometry(0.25, 6, 4, 1, true).rotateX(Math.PI / 2).translate(0, 0, 3).rotateY((i - 2) * 0.22).rotateZ(i).translate(0, 0, 27), () => b));
	return mergeGeometries(ps);
};
const deFrente = (geo: THREE.BufferGeometry, d: Puntos) => { // copias sin girar: todas miran a la cámara
	const o = copias(geo, d);
	const m = new THREE.Matrix4();
	d.forEach(([x, y, e], i) => o.setMatrixAt(i, m.compose(v3(x, y, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, (az(i, 431) - 0.5) * 0.7)), v3(e, e, e))));
	return claras(o, 1.35);
};
export const aCultivos = (): Escena => {
	const {escena, lente, dir} = dia(230, [0, 60, 0]);
	escena.add(pasto(mezcla(C.ladrillo, C.arena, 0.45)));
	const fila = (y0: number, n: number, dy: number, dx: number, e: number, s: number): Puntos => Array.from({length: n}, (_, j) => Array.from({length: Math.ceil(520 / dx)}, (_, i): [number, number, number] => [-260 + i * dx + az(i, s + j) * dx * 0.4, y0 + j * dy + az(i + j * 90, s) * 3, e * (0.88 + 0.24 * az(i + j * 70, s + 1))])).flat();
	escena.add(deFrente(girasol(), fila(-14, 7, 14, 12, 1.25, 441)));
	escena.add(claras(copias(maiz(), fila(104, 7, 13, 8, 1.7, 451)), 1.3));
	escena.add(claras(copias(mata(12, 7, [mezcla(C.monte, C.sol, 0.35), mezcla(C.monte, C.sol, 0.5), C.monte], 1), fila(-74, 4, 12, 7, 1, 461)), 1.5));
	arboleda(escena, Array.from({length: 26}, (_, i) => [-430 + i * 34, 460 + az(i, 7) * 40, 2.4 + az(i, 8)]));
	return {escena, lente, mover: (t, dur) => {
		const k = suave(t / dur);
		mirar(lente, mez3([-46, -112, 34], [18, -150, 74], k), mez3([-14, 0, 30], [4, 30, 30], k), 35, 0.67, mez(-0.05, 0.02, k));
		return cielo(dir, {foco: mez(108, 160, k), apertura: 6});
	}};
};

// ---- 8. El lote de algodón florece en el medio de todo, y adelante, la gente ----
export const aSomos = (): Escena => {
	const {escena, lente, dir} = tarde(520, [0, 60, 0], [-0.7, -0.6, 0.62]);
	escena.add(campo());
	const lado = L - CAM - 6;
	const tapa = new THREE.Mesh(new THREE.PlaneGeometry(lado, lado), pasto(TIERRA).material as THREE.Material);
	tapa.position.z = 0.4;
	tapa.receiveShadow = true;
	escena.add(tapa);
	escena.add(claras(copias(arbolMonte(420, 3, 2.1), cortinas(5)), 1.8));
	const c = cerco(escena, L - CAM - 2, 26, C.naranja, 1.5, 3);
	const pts: Puntos = [];
	for (let x = -132; x <= 132; x += 12) for (let y = -134; y <= 134; y += 7) pts.push([x + (az(pts.length, 471) - 0.5) * 3, y + (az(pts.length, 472) - 0.5) * 3, 15 * (0.8 + 0.4 * az(pts.length, 473))]);
	const o = claras(copias(plantas()[1], pts), 1.5);
	escena.add(o);
	const gente = ([[-34, 1.55, C.blanco, C.ladrillo], [-14, 1.45, C.hondo, C.monte], [4, 0.95, C.sol, C.hondo], [20, 1.5, C.monte, C.sol], [36, 1.05, C.naranja, C.monte]] as const).map(([x, e, a, b], i) => {
		const p = vecino(a, b, i !== 2);
		en(escena, p, x, -L / 2 - 14 - (i % 2) * 5, e * 1.5, -x * 0.006);
		return p;
	});
	en(escena, casa(C.blanco, C.hondo), -205, 40, 2.6, 0.9);
	en(escena, casa(C.solClaro, C.ladrillo), 205, 90, 2.6, -0.7);
	const pe = pelusa(escena, 90, [260, 160, 70], [0, -120, 50], 1.4);
	const m = new THREE.Matrix4(), e0 = v3(0, 0, 1);
	const giros = pts.map((_, i) => new THREE.Quaternion().setFromAxisAngle(e0, az(i, 21) * 6.28));
	return {escena, lente, mover: (t, dur) => {
		c(suave((t - 2) / 34));
		pts.forEach(([x, y, e], i) => {
			const v = frena((t - 6 - Math.hypot(x, y) / 4.6) / 13);
			const s = Math.max(0.001, e * v * (1 + 0.35 * Math.sin(Math.PI * v)));
			o.setMatrixAt(i, m.compose(v3(x, y, 0), giros[i], v3(s, s, s)));
		});
		o.instanceMatrix.needsUpdate = true;
		gente.forEach((p, i) => {
			p.userData.saludar(t + i * 7);
			p.position.z = 1.6 * Math.abs(Math.sin(t * 0.12 + i));
		});
		pe(t);
		const k = suave((t - 8) / (dur - 22));
		mirar(lente, v3(mez(-170, 14, k), mez(-520, -L / 2 - 176, k), mez(470, 40, k)), v3(0, mez(0, -L / 2, k), mez(0, 34, k)), mez(31, 34, k), mez(0.68, 0.7, k), mez(0.07, 0, k));
		return dorado(dir, {foco: mez(600, 165, k), apertura: mez(0, 5, k), bruma: 0.0004, disco: 0});
	}};
};

// ---- Fotos viejas: dibujos en sepia ----
const SEPIA = {papel: mezcla(C.solClaro, C.arena, 0.55), luz: mezcla(C.arena, C.ladrillo, 0.12), medio: mezcla(C.arena, C.ladrillo, 0.42), osc: mezcla(C.ladrillo, C.tinta, 0.35)};
const dibujos: ((x: CanvasRenderingContext2D) => void)[] = (() => {
	const W = 480, H = 340;
	const fondo = (x: CanvasRenderingContext2D, hor: number) => {
		const g = x.createLinearGradient(0, 0, 0, hor);
		g.addColorStop(0, SEPIA.medio);
		g.addColorStop(1, SEPIA.luz);
		x.fillStyle = g;
		x.fillRect(0, 0, W, H);
		x.fillStyle = mezcla(SEPIA.medio, SEPIA.osc, 0.2);
		x.fillRect(0, hor, W, H - hor);
	};
	const algodones = (x: CanvasRenderingContext2D, hor: number) => {
		for (let i = 0; i < 260; i++) {
			const v = az(i, 481) ** 1.4, y = hor + 6 + v * (H - hor);
			x.fillStyle = i % 4 ? mezcla(C.blanco, C.solClaro, 0.35) : SEPIA.osc;
			x.beginPath();
			x.arc(az(i, 482) * W, y, 2 + 8 * v, 0, 7);
			x.fill();
		}
	};
	const quien = (x: CanvasRenderingContext2D, a: number, b: number, s: number, ropa: string, falda = false) => {
		x.fillStyle = SEPIA.osc;
		x.fillRect(a - 13 * s, b - 48 * s, 11 * s, 48 * s);
		x.fillRect(a + 2 * s, b - 48 * s, 11 * s, 48 * s);
		x.fillStyle = ropa;
		x.beginPath();
		if (falda) x.moveTo(a - 14 * s, b - 104 * s), x.lineTo(a + 14 * s, b - 104 * s), x.lineTo(a + 27 * s, b - 18 * s), x.lineTo(a - 27 * s, b - 18 * s);
		else x.roundRect(a - 18 * s, b - 106 * s, 36 * s, 64 * s, 10 * s);
		x.fill();
		x.fillRect(a - 26 * s, b - 102 * s, 9 * s, 46 * s);
		x.fillRect(a + 17 * s, b - 102 * s, 9 * s, 46 * s);
		x.fillStyle = mezcla(C.solClaro, C.ladrillo, 0.35);
		x.beginPath();
		x.arc(a, b - 120 * s, 15 * s, 0, 7);
		x.fill();
		x.fillStyle = mezcla(SEPIA.osc, SEPIA.medio, 0.3);
		x.beginPath();
		x.ellipse(a, b - 129 * s, 28 * s, 5 * s, 0, 0, 7);
		x.fill();
		x.fillRect(a - 13 * s, b - 146 * s, 26 * s, 17 * s);
	};
	const claro = mezcla(C.arena, C.blanco, 0.4);
	return [
		(x) => { fondo(x, 170); algodones(x, 170); quien(x, 130, 312, 1.25, claro); quien(x, 210, 318, 1.15, SEPIA.osc, true); quien(x, 285, 320, 0.8, claro); quien(x, 345, 322, 0.65, SEPIA.medio, true); },
		(x) => { fondo(x, 190); algodones(x, 215); x.fillStyle = claro; x.fillRect(110, 110, 190, 105); x.fillStyle = SEPIA.osc; x.beginPath(); x.moveTo(90, 112); x.lineTo(205, 46); x.lineTo(320, 112); x.fill(); x.fillRect(185, 150, 38, 65); x.fillRect(130, 135, 32, 30); x.fillRect(248, 135, 32, 30); quien(x, 380, 300, 1.05, claro); },
		(x) => { fondo(x, 200); x.fillStyle = SEPIA.osc; x.fillRect(110, 170, 250, 14); x.fillRect(110, 200, 250, 14); x.fillRect(110, 230, 250, 14); for (const a of [165, 305]) { x.beginPath(); x.arc(a, 264, 34, 0, 7); x.lineWidth = 9; x.strokeStyle = SEPIA.osc; x.stroke(); } x.fillStyle = mezcla(C.blanco, C.solClaro, 0.35); for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(125 + i * 14.6, 160 - 26 * Math.sin((i / 15) * 3.14), 24, 0, 7); x.fill(); } quien(x, 420, 306, 1.05, claro); },
		(x) => { fondo(x, 230); x.fillStyle = claro; x.fillRect(60, 120, 340, 130); x.fillStyle = SEPIA.osc; x.beginPath(); x.moveTo(44, 124); x.lineTo(230, 58); x.lineTo(416, 124); x.fill(); x.fillRect(330, 40, 24, 90); for (let i = 0; i < 4; i++) x.fillRect(92 + i * 78, 160, 38, 34); x.fillStyle = mezcla(C.blanco, C.solClaro, 0.35); for (let i = 0; i < 10; i++) { x.beginPath(); x.arc(60 + i * 17, 290 - 24 * Math.sin((i / 9) * 3.14), 26, 0, 7); x.fill(); } },
		(x) => { fondo(x, 150); algodones(x, 150); quien(x, 240, 336, 1.7, claro); },
		(x) => { fondo(x, 180); algodones(x, 180); quien(x, 180, 330, 1.5, SEPIA.osc); quien(x, 290, 330, 1.4, claro, true); },
	];
})();
const fotoVieja = (i: number) => {
	const [c, x] = lienzo(560, 430);
	x.fillStyle = SEPIA.papel;
	redondo(x, 0, 0, 560, 430, 14);
	x.fill();
	x.save();
	x.beginPath();
	x.rect(40, 40, 480, 340);
	x.clip();
	x.translate(40, 40);
	if (i >= 0) dibujos[i % dibujos.length](x);
	else {
		x.fillStyle = mezcla(SEPIA.luz, C.blanco, 0.35);
		x.fillRect(0, 0, 480, 340);
		x.strokeStyle = C.hondo;
		x.lineWidth = 7;
		x.setLineDash([22, 16]);
		x.strokeRect(22, 22, 436, 296);
		x.fillStyle = C.ladrillo;
		x.font = '800 84px Manrope';
		x.textAlign = 'center';
		x.textBaseline = 'middle';
		x.fillText('Tu foto', 240, 176);
	}
	x.restore();
	if (i >= 0) for (let k = 0; k < 9; k++) { // marcas del tiempo
		x.fillStyle = SEPIA.osc + '1c';
		x.beginPath();
		x.arc(az(k, i + 9) * 560, az(k, i + 19) * 430, 8 + 30 * az(k, i + 29), 0, 7);
		x.fill();
	}
	return new THREE.MeshStandardMaterial({map: textura(c), roughness: 0.7, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5});
};
let lasViejas: THREE.MeshStandardMaterial[] | null = null;
const viejas = () => (lasViejas ??= dibujos.map((_, i) => fotoVieja(i)));
// Parada, mira hacia -y. w = ancho.
const papel = (w: number, m: THREE.Material, curva = 0.06) => {
	const g = new THREE.PlaneGeometry(w, w * 0.768, 10, 8);
	const p = g.attributes.position;
	for (let i = 0; i < p.count; i++) p.setZ(i, curva * w * ((p.getX(i) / w) ** 2 * 3));
	g.computeVertexNormals();
	const o = new THREE.Mesh(g.rotateX(Math.PI / 2), m);
	o.castShadow = o.receiveShadow = true;
	return o;
};

// ---- 9. Los siete pueblos, unidos por un hilo de algodón ----
const RUTA: [string, number, number, number][] = [ // nombre, lng, lat, rótulo arriba (1) o abajo (-1)
	['Charata', -61.1872, -27.2141, 1], ['Villa Ángela', -60.7165, -27.5738, -1], ['Coronel Du Graty', -60.909, -27.682, -1], ['Santa Sylvina', -61.1352, -27.8321, -1],
	['Sáenz Peña', -60.4408, -26.792, 1], ['Quitilipi', -60.217, -26.872, -1], ['Villa Berthet', -60.4158, -27.2857, -1],
];
export const PUEBLOS_F = {llega: [6, 44, 86, 124, 167, 207, 246], todos: 282}; // cuadros propios
export const aPueblos = async (): Promise<Escena> => {
	const e = await mapaDia(300, [40, 20, 0]);
	const {escena, lente, dir, luz} = e;
	luz.color.set(mezcla(C.solClaro, C.naranja, 0.15));
	const {llega, todos} = PUEBLOS_F;
	const ps = RUTA.map(([n, a, b, l], i) => {
		const g = new THREE.Group();
		g.position.set(...enMapa(a, b), 8);
		const c = capullo(4.6);
		c.g.position.z = 5;
		barra(g, [0, 0, 0], [0, 0, 5.4], 0.8, mezcla(C.ladrillo, C.tinta, 0.2));
		g.add(c.g);
		const cs = Array.from({length: 9}, (_, j) => en(g, casa([C.blanco, C.solClaro][j % 2], [C.hondo, C.ladrillo, C.naranja][j % 3]), Math.cos(j * 0.7 + i) * (15 + 3 * az(j, i)), Math.sin(j * 0.7 + i) * (15 + 3 * az(j, i + 1)), 0.27, j * 0.7 + i + 1.57));
		const r = rotuloDia(n, 9);
		r.position.set(0, l > 0 ? 25 : -25, 4);
		g.add(r);
		const f = papel(23, viejas()[i % 6]);
		g.add(f);
		escena.add(g);
		return {g, c, cs, r, f, l};
	});
	const xy = ps.map(({g}): [number, number] => [g.position.x, g.position.y]);
	const hilos = xy.slice(1).map((p, i) => arco(xy[i], p, i === 3 ? 60 : 24, C.blanco, 1.25, 1.15));
	hilos.forEach((h) => {
		h.o.castShadow = true;
		escena.add(h.o);
	});
	const pe = pelusa(escena, 60, [320, 340, 60], [40, 20, 60], 1.6);
	return {escena, lente, mover: (t, dur) => {
		let x = xy[0][0], y = xy[0][1], salto = 0;
		for (let i = 1; i < 7; i++) {
			const u = (t - llega[i] + 15) / (i === 4 ? 26 : 22);
			x = mez(x, xy[i][0], suave(u));
			y = mez(y, xy[i][1], suave(u));
			salto += Math.sin(Math.PI * Math.min(1, Math.max(0, u))) * (i === 4 ? 2.1 : 0.7);
			hilos[i - 1].dibujar(suave((t - llega[i] + 15) / 17) * (1 - (i < 6 ? suave((t - llega[i + 1] + 20) / 10) : 0) * (1 - suave((t - todos + 10) / 30))));
		}
		const z = suave((t - todos + 10) / 40);
		const D = mez(150 + 26 * salto, 495, z);
		const c = v3(mez(x, 34, z), mez(y, 26, z), mez(12, 0, z));
		const g = mez(-0.34, 0.26, t / todos) * (1 - z) + mez(0.02, 0.1, (t - todos) / 80) * z;
		mirar(lente, v3(c.x + Math.sin(g) * D * 0.78, c.y - Math.cos(g) * D * 0.78, c.z + D * mez(0.6, 0.86, z)), c, 34, mez(0.625, 0.655, z));
		ps.forEach((p, i) => {
			const n = llega[i];
			// Los que quedaron lejos se guardan y vuelven todos juntos al final
			const lejos = i < 5 ? suave((t - llega[i + 2] + 22) / 10) * (1 - z) : 0;
			const cerca2 = i < 6 ? suave((t - llega[i + 1] + 14) / 10) * (1 - z) : 0;
			p.g.scale.setScalar(Math.max(0.001, 1 - lejos));
			p.g.visible = t > n - 14 && lejos < 0.99;
			p.r.material.opacity = 1 - cerca2;
			p.c.abrir((t - n + 7) / 17);
			p.c.g.scale.setScalar(mez(0.45, 1.05, frena((t - n + 9) / 15)) * mez(1, 1.45, z));
			p.cs.forEach((h, j) => h.scale.setScalar(0.27 * Math.max(0.01, frena((t - n + 12 - j) / 10)) * mez(1, 1.2, z)));
			const s = frena((t - n + 5) / 11) * mez(1, 1.45, z);
			p.r.scale.set(9 * 6.83 * s + 0.001, 9 * s + 0.001, 1);
			p.r.position.y = (p.l > 0 ? 25 : -25) * mez(1, 1.05, z);
			const v = frena((t - todos - 14 - i * 3) / 13);
			p.f.visible = v > 0;
			p.f.scale.setScalar(Math.max(0.01, v * 1.75));
			p.f.position.set(0, 4, mez(10, 40, v) + 1.4 * Math.sin(t * 0.1 + i));
			p.f.rotation.set(-0.62, 0, g + (1 - v) * 2.4);
		});
		pe(t);
		return cielo(dir, {bruma: 0.0002, foco: D, apertura: 0, horizonte: mezcla(C.solClaro, C.blanco, 0.25)});
	}};
};

// ---- 10. ¿Tu familia cosechó algodón? El abuelo le pasa un copo al nieto ----
export const aAbuelo = (): Escena => {
	const {escena, lente} = tarde(150, [0, 20, 0], [-0.7, -0.45, 0.5]);
	reflejos(escena, 0.1);
	escena.add(pasto(TIERRA));
	algodonal(escena, -460, 460, 22, 760, {alto: 20, corte: 90, paso: 10});
	escena.add(claras(copias(mata(12, 4, FLORES, 0.8), regar(420, 491, (a, b) => [-120 + a * 240, -60 + b * 74], 0.8)), 1.4));
	const ab = vecino(C.blanco, C.ladrillo);
	for (const l of [-1, 1]) { // bigote blanco
		const o = poner(ab, new THREE.CapsuleGeometry(0.24, 0.75, 6, 10).rotateZ(Math.PI / 2), mat(C.blanco), l * 0.5, -2, 14.62);
		o.rotation.y = l * 0.35;
	}
	en(escena, ab, -23, 0, 3.05, 0.3);
	const ni = new THREE.Group();
	const n0 = vecino(C.naranja, C.monte, false);
	ni.add(n0);
	en(escena, ni, 27, -3, 2.05, -0.3);
	ni.scale.x *= -1;
	const cop = copoFino(5);
	escena.add(cop);
	arboleda(escena, Array.from({length: 24}, (_, i) => [-420 + i * 36, 780 + az(i, 7) * 40, 2.6 + az(i, 8)]));
	const pe = pelusa(escena, 60, [180, 100, 70], [0, 10, 45], 1.1);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		const q = suave((t - 8) / 26);
		brazoA(ab, mez(0.9, 0.35, q), mez(2.3, 1.5, q));
		brazoA(n0, 0.35, mez(1.9, 0.85, q));
		ab.rotation.y = 0.05 * q;
		ni.position.z = 2.2 * Math.abs(Math.sin(t * 0.16)) * q;
		cop.position.set(mez(-4, 5, q), mez(-13, -8, q), mez(28, 40, q) + 0.6 * Math.sin(t * 0.12));
		cop.rotation.set(0.3, 0.2 * Math.sin(t * 0.06), t * 0.02);
		pe(t);
		mirar(lente, mez3([-30, -168, 40], [12, -150, 42], suave(k)), v3(1, 0, 33), 36, 0.69, mez(-0.02, 0.01, k));
		return dorado(ATRAS, {disco: 9, foco: 152, apertura: 7, bruma: 0.0002, exposicion: 0.9});
	}};
};

// ---- 11. ¿Tenés alguna foto vieja? La lata de las fotos ----
export const aFoto = (): Escena => {
	const {escena, lente, dir} = tarde(120, [0, 0, 0], [-0.75, 0.2, 0.7]);
	reflejos(escena, 0.25);
	const suelo = pasto(TIERRA);
	suelo.position.z = -60;
	escena.add(suelo);
	const m = new THREE.Group();
	mesaGeo(m, 300, 190, 0);
	m.children.forEach((o, i) => ((o as THREE.Mesh).material = mat(mezcla(C.ladrillo, C.arena, 0.2 + 0.1 * (i % 2)), {roughness: 0.6})));
	escena.add(m);
	const ms = viejas();
	([[-46, 34, 0.35, 0], [-12, 46, -0.2, 1], [40, 40, 0.18, 2], [-52, -6, -0.28, 3], [50, 4, -0.4, 4], [-30, -36, 0.22, 5], [36, -36, 0.12, 0], [2, 22, 0.5, 3], [-74, 24, 0.1, 2], [76, 30, 0.3, 1]] as const).forEach(([x, y, r, i], j) => {
		const o = papel(40, ms[i], 0.02);
		o.rotation.set(-Math.PI / 2, 0, r, 'ZXY');
		o.position.set(x, y, 0.4 + j * 0.16);
		escena.add(o);
	});
	const lata = new THREE.Group();
	poner(lata, new THREE.CylinderGeometry(15, 15, 13, 48, 1, true).rotateX(Math.PI / 2), mat(C.hondo, {roughness: 0.3, metalness: 0.35, side: THREE.DoubleSide}), 0, 0, 6.5);
	for (const z of [0.8, 12.6]) poner(lata, new THREE.TorusGeometry(15.1, 0.5, 10, 60), mat(C.sol, {roughness: 0.3, metalness: 0.4}), 0, 0, z);
	for (let i = 0; i < 4; i++) {
		const o = papel(21, ms[(i * 2 + 1) % 6], 0.02);
		o.position.set(-3 + i * 2, -5 + i * 3.4, 12);
		o.rotation.set(-0.15 - i * 0.05, (i - 1.5) * 0.12, 0.1 * (i - 1));
		lata.add(o);
	}
	lata.position.set(56, 62, 0);
	escena.add(lata);
	const ram = new THREE.Group(); // una rama de algodón
	barra(ram, [0, 0, 0], [46, 12, 4], 0.7, mezcla(C.ladrillo, C.tinta, 0.2));
	for (const [x, y, z, r] of [[46, 12, 4, 4.6], [30, 1, 4, 3.8], [20, 13, 4, 3.4]]) {
		const c = capullo(r, true);
		c.abrir(1);
		c.g.position.set(x, y, z - 2);
		c.g.rotation.set(-0.5, 0.7, 0);
		ram.add(c.g);
	}
	ram.position.set(-84, 58, 1.5);
	escena.add(ram);
	const tuya = papel(50, fotoVieja(-1), 0.05);
	escena.add(tuya);
	const pe = pelusa(escena, 26, [220, 50, 40], [0, 62, 36], 1);
	return {escena, lente, mover: (t, dur) => {
		const v = suave((t - 7) / 22);
		tuya.position.set(mez(4, 0, v), mez(-8, -22, v), mez(2.6, 40, v) + 0.8 * Math.sin(t * 0.1) * v);
		tuya.rotation.set(mez(-Math.PI / 2, -0.62, v), 0, mez(-0.5, 0.05, v) + 0.03 * Math.sin(t * 0.07), 'ZXY');
		tuya.scale.setScalar(mez(0.9, 1.12, v));
		pe(t);
		mirar(lente, mez3([-26, -150, 176], [4, -142, 158], suave(t / dur)), v3(0, 6, mez(4, 14, v)), 38, 0.68, mez(-0.05, 0.01, t / dur));
		return dorado(dir, {foco: mez(215, 170, v), apertura: 6, bruma: 0.0001});
	}};
};

// ---- 12. Compartila en los comentarios ----
export const aComentarios = (): Escena => {
	const {escena, lente, dir} = tarde(200, [0, 20, 0], [-0.6, -0.65, 0.6]);
	escena.add(pasto(TIERRA));
	algodonal(escena, -460, 460, 34, 700, {alto: 18, corte: 90, paso: 10});
	escena.add(claras(copias(mata(12, 4, FLORES, 0.8), regar(700, 501, (a, b) => [-160 + a * 320, -110 + b * 130], 0.8)), 1.4));
	const tel = new THREE.Group();
	parada(tel, 74, 128, 10, 8, 0, 0, C.tinta);
	const W = 740, H = 1300;
	const [c, x] = lienzo(W, H);
	x.fillStyle = mezcla(C.arena, C.blanco, 0.4);
	redondo(x, 0, 0, W, H, 60);
	x.fill();
	x.fillStyle = C.hondo;
	x.fillRect(0, 60, W, 110);
	redondo(x, 0, 0, W, 130, 60);
	x.fill();
	x.fillStyle = C.blanco;
	x.font = '800 66px Manrope';
	x.textBaseline = 'middle';
	x.fillText('Comentarios', 48, 96);
	const map = textura(c);
	const pan = new THREE.Mesh(new THREE.PlaneGeometry(67, 118).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({map, transparent: true, roughness: 0.4, emissive: C.blanco, emissiveMap: map, emissiveIntensity: 0.25}));
	pan.position.set(0, -4.3, 64);
	tel.add(pan);
	// Cada comentario: vecino, renglones y su foto
	const cols = [C.naranja, C.monte, C.sol, C.ladrillo];
	const com = [0, 1, 2, 3].map((i) => {
		const [k, y] = lienzo(700, 270);
		y.fillStyle = C.blanco;
		redondo(y, 6, 6, 688, 258, 44);
		y.fill();
		y.fillStyle = cols[i];
		y.beginPath();
		y.arc(78, 78, 46, 0, 7);
		y.fill();
		y.fillStyle = C.blanco;
		y.beginPath();
		y.arc(78, 64, 16, 0, 7);
		y.fill();
		y.beginPath();
		y.arc(78, 108, 27, Math.PI, 0);
		y.fill();
		for (const [a, b, w, col] of [[146, 44, 170, C.gris], [146, 88, 220, mezcla(C.arena, C.gris, 0.3)], [40, 156, 300, mezcla(C.arena, C.gris, 0.3)], [40, 200, 230 + 20 * i, mezcla(C.arena, C.gris, 0.3)]] as const) {
			y.fillStyle = col;
			redondo(y, a, b, w, 24, 12);
			y.fill();
		}
		const im = viejas()[(i * 2 + (i > 2 ? 1 : 0)) % 6].map!.image as HTMLCanvasElement;
		y.drawImage(im, 392, 26, 284, 218);
		const t = textura(k);
		const o = new THREE.Mesh(new THREE.PlaneGeometry(65, 25).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({map: t, transparent: true, roughness: 0.6, emissive: C.blanco, emissiveMap: t, emissiveIntensity: 0.15}));
		o.castShadow = true;
		o.position.set(0, 0, 95 - i * 26);
		tel.add(o);
		return o;
	});
	tel.position.set(0, 0, 3);
	escena.add(tel);
	const vol = Array.from({length: 9}, (_, i) => {
		const o = papel(21, viejas()[i % 6]);
		escena.add(o);
		return o;
	});
	const pe = pelusa(escena, 50, [220, 120, 90], [0, 0, 60], 1.2);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		com.forEach((o, i) => {
			const v = frena((t - 6 - i * 9) / 10);
			o.scale.setScalar(Math.max(0.001, v * (1 + 0.22 * Math.sin(Math.PI * v))));
			o.position.y = mez(-30, -6 - 5 * v * (i % 2), v);
			o.visible = v > 0;
		});
		vol.forEach((o, i) => {
			const v = suave((t + 8 - i * 6) / 26);
			const l = i % 2 ? 1 : -1;
			o.position.set(l * mez(82, 6, v), mez(-40, -6, v), mez(20 + 14 * (i % 4), 88 - (i % 4) * 22, v) + 26 * Math.sin(Math.PI * v));
			o.rotation.set((1 - v) * 0.7 * Math.sin(t * 0.1 + i), (1 - v) * 0.5 * l, (1 - v) * 1.1 * l);
			o.scale.setScalar(Math.max(0.001, mez(1.35, 0.5, v)));
			o.visible = v < 0.9;
		});
		tel.rotation.set(-0.06, 0, mez(0.2, -0.06, suave(k)));
		pe(t);
		mirar(lente, mez3([-30, -236, 62], [16, -224, 72], k), v3(0, 0, 62), 33, 0.71, mez(-0.02, 0.015, k));
		return dorado(dir, {foco: 228, apertura: 4});
	}};
};

// ---- 13. La memoria de la zona entre todos: el mural de fotos ----
export const aMural = (): Escena => {
	const {escena, lente} = tarde(230, [0, 20, 20], [-0.6, -0.65, 0.6]);
	escena.add(pasto(TIERRA));
	algodonal(escena, -560, 560, 34, 800, {alto: 18, corte: 80, paso: 11});
	escena.add(claras(copias(mata(12, 4, FLORES, 0.8), regar(900, 511, (a, b) => [-200 + a * 400, -130 + b * 150], 0.8)), 1.4));
	const NX = 6, NY = 5, w = 27, h = 21.4;
	const an = NX * w, al = NY * h, z0 = 34;
	caja(escena, an + 9, 4, al + 9, 0, 7, z0 - 4.5, mezcla(C.ladrillo, C.arena, 0.12));
	caja(escena, an + 2, 1, al + 2, 0, 4.7, z0 - 1, mezcla(C.arena, C.ladrillo, 0.2));
	for (const l of [-1, 1]) caja(escena, 6, 6, z0 + al + 10, l * (an / 2 + 6), 8, 0, mezcla(C.ladrillo, C.tinta, 0.2));
	const ms = viejas(), vacia = fotoVieja(-1);
	const fs = Array.from({length: NX * NY}, (_, i) => {
		const cx = i % NX, cy = Math.floor(i / NX);
		const ult = cx === 3 && cy === 2;
		const o = papel(w - 1.4, ult ? vacia : ms[(cx * 2 + cy * 3 + (i % 5 ? 0 : 1)) % 6], 0.015);
		escena.add(o);
		return {o, x: (cx - (NX - 1) / 2) * w, z: z0 + (cy + 0.5) * h, n: ult ? 62 : az(i, 521) * 40, i};
	});
	const gente = ([[-74, 2.2, C.hondo, C.sol], [-50, 2.4, C.blanco, C.ladrillo], [-25, 1.45, C.sol, C.hondo], [0, 2.3, C.monte, C.naranja], [26, 2.4, C.naranja, C.monte], [48, 1.5, C.blanco, C.hondo], [73, 2.3, C.ladrillo, C.sol]] as const).map(([x, e, a, b], i) => {
		const p = vecino(a, b, i % 3 === 1);
		en(escena, p, x, -34 - 12 * (i % 2), e, i % 2 ? Math.PI + x * 0.004 : x * -0.004);
		return p;
	});
	arboleda(escena, Array.from({length: 22}, (_, i) => [-460 + i * 44, 820 + az(i, 7) * 40, 2.8 + az(i, 8)]));
	const pe = pelusa(escena, 80, [300, 140, 120], [0, -20, 80], 1.5);
	return {escena, lente, mover: (t, dur) => {
		fs.forEach(({o, x, z, n, i}) => {
			const v = suave((t + 10 - n) / 24);
			const a = az(i, 522) * 6.28;
			o.position.set(mez(x + Math.cos(a) * 150, x, v), mez(-40 - 60 * az(i, 523), 3.6, v), mez(z + 60 * Math.sin(a), z, v) + 22 * Math.sin(Math.PI * v));
			o.rotation.set((1 - v) * 1.6 * Math.sin(a + t * 0.05), (1 - v) * 1.2, (1 - v) * 2 * Math.cos(a));
			o.scale.setScalar(v > 0 ? 1 + 0.35 * Math.sin(Math.PI * v) : 0.001);
		});
		gente.forEach((p, i) => {
			p.userData.saludar(t + i * 5);
			p.position.z = 3 * Math.abs(Math.sin(t * 0.14 + i * 0.8)) * suave((t - 40) / 14);
		});
		pe(t);
		const k = suave(t / dur);
		mirar(lente, mez3([-90, -250, 64], [10, -342, 86], k), mez3([-14, 0, 78], [0, 0, 78], k), 34, mez(0.68, 0.67, k), mez(-0.03, 0, k));
		return dorado(ATRAS, {disco: 0, foco: 330, apertura: 2});
	}};
};

// ---- 14. Cierre: el camino entre algodonales ----
export const aCierre = (): Escena => {
	const {escena, lente} = tarde(300, [0, 110, 0], [-0.8, -0.2, 0.55]);
	escena.add(pasto(TIERRA));
	const via = new THREE.Mesh(new THREE.PlaneGeometry(50, 3000), pasto(SENDA).material as THREE.Material);
	via.position.set(0, 1200, 0.3);
	via.receiveShadow = true;
	escena.add(via);
	algodonal(escena, -560, 560, -120, 900, {alto: 18, corte: 30, paso: 11, libre: (x) => Math.abs(x) > 32});
	const mo = molino();
	mo.scale.setScalar(2.4);
	mo.position.set(-66, 110, 0);
	escena.add(mo);
	en(escena, casa(C.blanco, C.hondo), 96, 210, 3, -0.5);
	arboleda(escena, [[150, 230, 2.8], [60, 260, 2.6], ...Array.from({length: 24}, (_, i) => [(i % 2 ? 1 : -1) * (60 + az(i, 7) * 380), 900 + i * 4, 2.8 + az(i, 8)] as [number, number, number])]);
	const p = cosechero(C.naranja, C.monte);
	p.llenar(1);
	en(escena, p.p, 36, -14, 2.5, -0.2);
	const ca = new THREE.Group();
	ca.add(camioneta(C.hondo));
	const z = zorra();
	z.scale.setScalar(0.62);
	z.position.x = -36;
	ca.add(z);
	ca.scale.setScalar(2.1);
	ca.rotation.z = -Math.PI / 2;
	escena.add(ca);
	const po = polvo(escena, 14, SENDA, 36);
	const pe = pelusa(escena, 130, [300, 260, 110], [0, 20, 60], 1.5);
	return {escena, lente, mover: (t, dur) => {
		const k = suave(t / dur);
		p.p.userData.saludar(t);
		mo.userData.girar(t * 1.4);
		const y = (n: number) => 380 - 330 * frena(n / 165);
		ca.position.set(-7, y(t), 0.4);
		po(t, 44, (n) => [-7, y(n) + 110, 5], 0.2);
		pe(t);
		mirar(lente, mez3([10, -190, 30], [0, -218, 52], k), mez3([4, 40, 34], [0, 60, 46], k), 32, mez(0.73, 0.79, k));
		return dorado([0.12, 1, 0.13], {disco: 12, foco: 200, apertura: 3, bruma: 0.0004});
	}};
};
