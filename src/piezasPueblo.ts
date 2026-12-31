// Escenas de "Alquilar en Charata y Villa Ángela": los dos pueblos en 3D con sus calles de verdad, que se prenden y se recorren.
// Unidades: metros desde el centro de cada pueblo. Mismos ejes que piezas.ts (x = este, y = norte, z = arriba).
import {staticFile} from 'remotion';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Aire, Escena, mirar} from './Cine3D';
import {C, mezcla} from './marca';
import {V3, az, frena, luzPura, mez, mez3, nueva, suave, v3} from './piezasCine';
import {VIDRIO_CLARO, arbol, caja, mat, perfil, poner} from './piezas';
import {en, persona} from './piezasCampo';
import {barra} from './piezasVenta';

export type Pueblo = 'charata' | 'villaangela';
type Datos = {calles: [number, number[]][]; avenidas: Record<string, number[][]>; rutas: Record<string, [number, number][]>; manzanas: number[][]};
let datos: Promise<Record<Pueblo, Datos>> | null = null;
const losDatos = (): Promise<Record<Pueblo, Datos>> => (datos ??= fetch(staticFile('data/alquilar.json')).then((r) => r.json()));

const NOCHE = mezcla(C.monte, C.tinta, 0.5);
const PISO = mezcla(C.monte, C.tinta, 0.42);
const MANZANA = mezcla(C.monte, C.tinta, 0.12);
export const CREMA = mezcla(C.solClaro, C.blanco, 0.55);
const LIMA = mezcla(C.monte, C.sol, 0.3);
const LUCES = [LIMA, C.sol, C.naranja, C.hondo, CREMA]; // las avenidas, cada una con su color
const PARED = [C.blanco, C.arena, mezcla(C.solClaro, C.blanco, 0.3), mezcla(C.naranja, C.arena, 0.55), mezcla(C.monte, C.blanco, 0.55), mezcla(C.monte, C.solClaro, 0.4)];
const TECHO = [C.hondo, C.naranja, C.ladrillo, mezcla(C.monte, C.solClaro, 0.25), C.sol];

const largoDe = (p: [number, number][]) => p.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
// Punto a tantos metros del comienzo de un recorrido (sigue derecho si se pasa).
const sobre = (p: [number, number][], m: number): [number, number] => {
	for (let i = 1; i < p.length; i++) {
		const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
		if (m <= d || i === p.length - 1) return [mez(p[i - 1][0], p[i][0], m / d), mez(p[i - 1][1], p[i][1], m / d)];
		m -= d;
	}
	return p[0];
};
const cercaDe = (p: [number, number][], x: number, y: number) => {
	let mejor = 1e9, arco = 0, va = 0;
	for (let i = 1; i < p.length; i++) {
		const [a, b] = [p[i - 1], p[i]];
		const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
		const u = Math.min(1, Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / d / d));
		const k = Math.hypot(x - mez(a[0], b[0], u), y - mez(a[1], b[1], u));
		if (k < mejor) [mejor, arco] = [k, va + u * d];
		va += d;
	}
	return [mejor, arco] as const;
};
// Cintas planas. uv.x = metros recorridos, uv.y = de borde a borde.
export const cintas = (ls: number[][], ancho: number, z: number) => {
	const pos: number[] = [], uv: number[] = [];
	for (const l of ls) {
		let va = 0;
		for (let i = 2; i < l.length; i += 2) {
			const [a, b, c, d] = [l[i - 2], l[i - 1], l[i], l[i + 1]];
			const n = Math.hypot(c - a, d - b);
			if (!n) continue;
			const [tx, ty] = [(c - a) / n, (d - b) / n];
			const [ox, oy, e] = [(-ty * ancho) / 2, (tx * ancho) / 2, ancho * 0.35];
			const q = [[a - tx * e + ox, b - ty * e + oy, va - e, 1], [a - tx * e - ox, b - ty * e - oy, va - e, 0], [c + tx * e - ox, d + ty * e - oy, va + n + e, 0], [c + tx * e + ox, d + ty * e + oy, va + n + e, 1]];
			for (const k of [0, 1, 2, 0, 2, 3]) {
				pos.push(q[k][0], q[k][1], z);
				uv.push(q[k][2], q[k][3]);
			}
			va += n;
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.computeVertexNormals();
	return g;
};
// Cinta de luz que se prende. tipo 0 = avenida (se abre desde el centro), 1 = recorrido con rayitas que corren.
const cintaLuz = (geo: THREE.BufferGeometry, color: string, fuerza: number, tipo: number, difusa: boolean) => new THREE.Mesh(geo, new THREE.ShaderMaterial({
	transparent: true, depthWrite: false, blending: difusa ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide,
	uniforms: {col: {value: new THREE.Color(color).multiplyScalar(fuerza)}, k: {value: 0}, t: {value: 0}, op: {value: 1}},
	vertexShader: 'varying vec2 vU; varying vec2 vP; void main(){ vU = uv; vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
	fragmentShader: `varying vec2 vU; varying vec2 vP; uniform vec3 col; uniform float k, t, op;
void main(){
	float s = ${tipo ? 'vU.x' : 'length(vP)'}; if (s > k) discard;
	float cola = exp(-(k - s) / ${tipo ? '46.0' : '160.0'}); float a = ${difusa ? 'pow(1.0 - abs(vU.y - 0.5) * 2.0, 2.4) * 0.3' : '1.0'};
	vec3 c = col * (1.0 + 1.2 * cola);
	${tipo && !difusa ? 'float r = fract(vU.x / 15.0 - t * 0.09); float w = fwidth(vU.x / 15.0); a = smoothstep(0.0, w + 0.02, r) * (1.0 - smoothstep(0.6 - w, 0.6 + 0.02, r));' : ''}
	gl_FragColor = vec4(c * ${difusa ? 'op' : '1.0'}, a * op);
}`,
}));

type Armado = {
	escena: THREE.Scene; lente: THREE.PerspectiveCamera; dir: V3; d: Datos;
	centrar: (x: number, y: number) => void;
	avenidas: (k: number, t: number) => void;
	recorrer: (cual: string, m: number, t: number, quieta?: boolean) => void;
	lugar: (cual: string) => {x: number; y: number; giro: number}; // manzana libre junto al recorrido
	tomas: Set<THREE.Object3D>;
	propio: (...o: THREE.Object3D[]) => (ver: boolean) => void;
};
const pueblos = new Map<Pueblo, Promise<Armado>>();
const FIN: Record<string, number> = {sanlorenzo: 0.62}; // a qué altura del recorrido está la vivienda
const pueblo = (cual: Pueblo) => {
	if (!pueblos.has(cual)) pueblos.set(cual, armar(cual));
	return pueblos.get(cual)!;
};
const armar = async (cual: Pueblo): Promise<Armado> => {
	const d = (await losDatos())[cual];
	const {escena, lente, dir, luz, hemi} = nueva([-0.62, -0.5, 0.62], mezcla(C.solClaro, C.blanco, 0.55), 2.5, 1.15, 260);
	hemi.color.set(mezcla(C.blanco, C.monte, 0.3));
	hemi.groundColor.set(mezcla(C.monte, C.arena, 0.3));
	const desde = luz.position.clone();
	const piso = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000), mat(PISO, {roughness: 1}));
	piso.receiveShadow = true;
	escena.add(piso);
	const cen = d.manzanas.map((m) => {
		let x = 0, y = 0;
		for (let i = 0; i < m.length; i += 2) [x, y] = [x + m[i], y + m[i + 1]];
		return [(x * 2) / m.length, (y * 2) / m.length];
	});
	// Manzana que ocupa cada vivienda y hacia dónde mira: siempre a su calle.
	const lugares: Record<string, {x: number; y: number; giro: number; i: number}> = {};
	for (const [n, r] of Object.entries(d.rutas)) {
		const largo = largoDe(r);
		const m = largo * (FIN[n] ?? 1) - (FIN[n] ? 0 : 45);
		const p = sobre(r, m);
		let i = 0, mejor = 1e9;
		cen.forEach(([x, y], j) => {
			const k = Math.hypot(x - p[0], y - p[1]);
			if (k < mejor) [mejor, i] = [k, j];
		});
		const [a, b] = [sobre(r, m - 12), sobre(r, m + 12)];
		const n2 = Math.hypot(b[0] - a[0], b[1] - a[1]);
		let [nx, ny] = [-(b[1] - a[1]) / n2, (b[0] - a[0]) / n2];
		if ((p[0] - cen[i][0]) * nx + (p[1] - cen[i][1]) * ny < 0) [nx, ny] = [-nx, -ny];
		lugares[n] = {x: cen[i][0], y: cen[i][1], giro: Math.atan2(ny, nx) + Math.PI / 2, i};
	}
	const libres = new Set(Object.values(lugares).map((l) => l.i));
	const placas = d.manzanas.map((m) => {
		const s = new THREE.Shape();
		for (let i = 0; i < m.length; i += 2) i ? s.lineTo(m[i], m[i + 1]) : s.moveTo(m[i], m[i + 1]);
		return new THREE.ExtrudeGeometry(s, {depth: 1.4, bevelEnabled: false});
	});
	const mz = new THREE.Mesh(mergeGeometries(placas), mat(MANZANA, {roughness: 0.95}));
	mz.receiveShadow = true;
	escena.add(mz);

	// Casas en el borde de cada manzana, con ventanas prendidas; se iluminan cuando pasa el recorrido.
	const rutas = Object.entries(d.rutas);
	const cs: {x: number; y: number; r: number; w: number; f: number; h: number; dos: boolean; arco: number; cu: number}[] = [];
	const ar: [number, number, number][] = [];
	const tapa = (x: number, y: number) => Object.values(lugares).some((l) => {
		const [u, v] = [x - l.x, y - l.y]; // nada encima del lote ni pegado a su frente
		const [a, b] = [u * Math.cos(l.giro) + v * Math.sin(l.giro), v * Math.cos(l.giro) - u * Math.sin(l.giro)];
		return Math.abs(a) < 64 && b < 54 && b > -62;
	});
	d.manzanas.forEach((m, j) => {
		const [cx, cy] = cen[j];
		const n = m.length / 2;
		for (let i = 0; i < 4; i++) if (!libres.has(j)) ar.push([cx + (az(j, i) - 0.5) * 44, cy + (az(j, i + 9) - 0.5) * 44, 0.7 + 0.6 * az(j, i + 5)]);
		if (Math.hypot(cx + 690, cy - 20) < 90) ar.splice(-4); // vista libre al cartel de Villa Ángela
		if (libres.has(j)) return;
		for (let i = 0; i < n; i++) {
			const [ax, ay, bx, by] = [m[i * 2], m[i * 2 + 1], m[((i + 1) % n) * 2], m[((i + 1) % n) * 2 + 1]];
			const l = Math.hypot(bx - ax, by - ay);
			const [tx, ty] = [(bx - ax) / l, (by - ay) / l];
			let [nx, ny] = [-ty, tx];
			if ((cx - ax) * nx + (cy - ay) * ny < 0) [nx, ny] = [-nx, -ny];
			for (let s = 15; s < l - 13; s += 15) {
				const q = j * 31 + i * 7 + s;
				if (az(q, 1) < 0.14) continue;
				const f = 10 + 4 * az(q, 2);
				const [x, y] = [ax + tx * s + nx * (f / 2 + 1.5), ay + ty * s + ny * (f / 2 + 1.5)];
				if (tapa(x, y)) continue;
				let arco = 1e6, cu = 0;
				rutas.forEach(([, r], k) => {
					const [dist, a] = cercaDe(r, x, y);
					if (dist < 34) [arco, cu] = [a, k];
				});
				cs.push({x, y, r: Math.atan2(ty, tx), w: 9 + 4 * az(q, 3), f, h: 4.5 + 4.5 * az(q, 4) ** 2 + (az(q, 6) > 0.9 ? 6 : 0), dos: az(q, 5) < 0.55, arco, cu});
			}
		}
	});
	const cab = {value: rutas.map(() => -1)};
	const vivo = (m: THREE.MeshStandardMaterial, ventanas: boolean) => {
		m.onBeforeCompile = (s) => {
			s.uniforms.cab = cab;
			s.vertexShader = 'attribute vec3 aR; varying vec3 vR; varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = aR; vL = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));');
			s.fragmentShader = `varying vec3 vR; varying vec3 vL; uniform float cab[${rutas.length}];\n` + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float hc = -1.0; ${rutas.map((_, k) => `if (abs(vR.y - ${k}.0) < 0.5) hc = cab[${k}];`).join(' ')}
float pr = smoothstep(vR.x - 6.0, vR.x + 26.0, hc) * step(0.0, hc);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + 0.04, pr); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.75, 0.42) * pr * 0.3;
${ventanas ? 'vec2 q = vec2(abs(vL.x) > abs(vL.y) * 1.0 ? vL.y : vL.x, vL.z); vec2 c = fract(q / vec2(3.6, 4.0)) - 0.5; float ve = step(abs(c.x), 0.2) * step(abs(c.y), 0.2) * step(vL.z, 8.0); float lz = step(0.45, fract(vR.z * 7.3 + floor(q.x / 3.6) * 0.37)); if (abs(vL.z) > 1.0) totalEmissiveRadiance += vec3(1.0, 0.72, 0.3) * ve * lz * 0.8;' : ''}`);
		};
		m.customProgramCacheKey = () => `pueblo-${rutas.length}-${ventanas}`;
		return m;
	};
	const inst = (geo: THREE.BufferGeometry, lista: typeof cs, ventanas: boolean, color: (i: number) => string, matriz: (c: (typeof cs)[number]) => [THREE.Vector3, THREE.Vector3]) => {
		const o = new THREE.InstancedMesh(geo, vivo(new THREE.MeshStandardMaterial({roughness: 0.8}), ventanas), lista.length);
		const m = new THREE.Matrix4(), q = new THREE.Quaternion(), z = v3(0, 0, 1), col = new THREE.Color();
		const aR = new Float32Array(lista.length * 3);
		lista.forEach((c, i) => {
			const [p, e] = matriz(c);
			o.setMatrixAt(i, m.compose(p, q.setFromAxisAngle(z, c.r), e));
			o.setColorAt(i, col.set(color(i)));
			aR.set([c.arco, c.cu, az(i, 77)], i * 3);
		});
		geo.setAttribute('aR', new THREE.InstancedBufferAttribute(aR, 3));
		o.castShadow = o.receiveShadow = true;
		o.frustumCulled = false;
		escena.add(o);
	};
	inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), cs, true, (i) => mezcla(PARED[Math.floor(az(i, 71) * PARED.length)], MANZANA, 0.42), (c) => [v3(c.x, c.y, 1.4), v3(c.w, c.f, c.h)]);
	const dosAguas = cs.filter((c) => c.dos), planos = cs.filter((c) => !c.dos);
	inst(perfil([[-0.56, 0], [0.56, 0], [0, 0.42]], 1.1, 0), dosAguas, false, (i) => mezcla(TECHO[Math.floor(az(i, 72) * TECHO.length)], MANZANA, 0.38), (c) => [v3(c.x, c.y, 1.4 + c.h), v3(c.w, c.f, 8)]);
	inst(new THREE.BoxGeometry(1.05, 1.05, 0.7).translate(0, 0, 0.35), planos, false, (i) => mezcla(TECHO[Math.floor(az(i, 73) * TECHO.length)], MANZANA, 0.38), (c) => [v3(c.x, c.y, 1.4 + c.h), v3(c.w, c.f, 1)]);
	const copa = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(4.4, 1).scale(1, 1, 1.15).translate(0, 0, 6), mat(mezcla(C.monte, C.sol, 0.12), {flatShading: true}), ar.length);
	const mm = new THREE.Matrix4();
	ar.forEach(([x, y, e], i) => copa.setMatrixAt(i, mm.compose(v3(x, y, 0.6), new THREE.Quaternion(), v3(e, e, e))));
	copa.castShadow = true;
	copa.frustumCulled = false;
	escena.add(copa);

	// Calles
	escena.add(new THREE.Mesh(cintas(d.calles.filter((c) => !c[0]).map((c) => c[1]), 6, 0.25), luzPura(mezcla(C.monte, C.solClaro, 0.3), 0.5)));
	escena.add(new THREE.Mesh(cintas(d.calles.filter((c) => c[0]).map((c) => c[1]), 10, 0.4), luzPura(mezcla(C.monte, C.solClaro, 0.5), 0.75)));
	const avs = Object.values(d.avenidas).flatMap((ls, i) => {
		const c = LUCES[i % LUCES.length];
		return [cintaLuz(cintas(ls, 14, 0.8), c, c === LIMA ? 5.5 : 2.3, 0, false), cintaLuz(cintas(ls, 90, 1.7), c, c === LIMA ? 5 : 2, 0, true)];
	});
	escena.add(...avs);
	const rs = Object.fromEntries(rutas.map(([n, r]) => {
		const l = [r.flat()];
		return [n, [cintaLuz(cintas(l, 6, 1.1), CREMA, 1.7, 1, false), cintaLuz(cintas(l, 44, 1.8), C.naranja, 1.6, 1, true)]];
	}));
	escena.add(...Object.values(rs).flat());
	const punta = new THREE.Mesh(new THREE.SphereGeometry(4, 20, 14), luzPura(CREMA, 3));
	const faro = new THREE.PointLight(C.naranja, 5200, 170, 1.7);
	escena.add(punta, faro);
	const tomas = new Set<THREE.Object3D>();
	return {
		escena, lente, dir, d, tomas,
		centrar: (x, y) => {
			luz.target.position.set(x, y, 0);
			luz.position.copy(desde).add(v3(x, y, 0));
		},
		avenidas: (k, t) => avs.forEach((a) => {
			a.visible = k > 0;
			a.material.uniforms.k.value = k;
			a.material.uniforms.t.value = t;
		}),
		recorrer: (n, m, t, quieta = false) => {
			rutas.forEach(([q, r], k) => {
				const es = q === n && m > 0;
				cab.value[k] = es ? m : -1;
				rs[q].forEach((o) => {
					o.visible = es;
					o.material.uniforms.k.value = m;
					o.material.uniforms.t.value = t;
				});
				if (es) {
					const [x, y] = sobre(r, Math.min(m, largoDe(r)));
					punta.position.set(x, y, 4);
					faro.position.set(x, y, 26);
				}
			});
			faro.visible = m > 0 && !!n;
			punta.visible = faro.visible && !quieta;
			faro.intensity = quieta ? 1500 : 5200;
		},
		lugar: (n) => lugares[n],
		propio: (...o) => {
			const g = new THREE.Group();
			g.add(...o);
			g.visible = false;
			tomas.add(g);
			escena.add(g);
			return (ver) => {
				if (ver) tomas.forEach((x) => (x.visible = x === g));
			};
		},
	};
};
const aire = (dir: V3, extra: Partial<Aire> = {}): Partial<Aire> => ({
	sol: dir, nivel: 0.62, cenit: mezcla(NOCHE, C.monte, 0.5), horizonte: mezcla(C.monte, C.blanco, 0.42), resplandor: mezcla(C.solClaro, C.naranja, 0.25),
	bruma: 0.0006, techo: 70, brillo: 0.24, vineta: 0.4, abre: 1.4, exposicion: 1.24, nubes: 0, ...extra,
});

// ---- Carteles verdes de ruta ----
const caraCartel = (texto: string, w: number, h: number, chico = '', flecha = false) => {
	const c = document.createElement('canvas');
	c.width = 1400;
	c.height = Math.round((1400 * h) / w);
	const x = c.getContext('2d')!;
	const H = c.height;
	x.fillStyle = C.blanco;
	x.fillRect(0, 0, 1400, H);
	x.fillStyle = mezcla(C.monte, C.sol, 0.06);
	x.beginPath();
	x.roundRect(22, 22, 1356, H - 44, 54);
	x.fill();
	x.fillStyle = C.blanco;
	x.textBaseline = 'middle';
	x.textAlign = 'center';
	const libre = flecha ? 1060 : 1230, cx = flecha ? 590 : 700;
	let t = H * (chico ? 0.46 : 0.6);
	x.font = `800 ${t}px Manrope`;
	t *= Math.min(1, libre / x.measureText(texto).width);
	x.font = `800 ${t}px Manrope`;
	x.fillText(texto, cx, H * (chico ? 0.62 : 0.53));
	if (chico) {
		x.fillStyle = C.solClaro;
		x.font = `700 ${H * 0.17}px Inter`;
		x.fillText(chico, cx, H * 0.24);
	}
	if (flecha) {
		x.strokeStyle = C.blanco;
		x.lineWidth = H * 0.09;
		x.lineJoin = x.lineCap = 'round';
		x.beginPath();
		x.moveTo(1240, H * 0.76);
		x.lineTo(1240, H * 0.26);
		x.moveTo(1160, H * 0.42);
		x.lineTo(1240, H * 0.24);
		x.lineTo(1320, H * 0.42);
		x.stroke();
	}
	const map = new THREE.CanvasTexture(c);
	map.colorSpace = THREE.SRGBColorSpace;
	map.anisotropy = 8;
	return new THREE.MeshStandardMaterial({map, roughness: 0.6, emissive: C.blanco, emissiveMap: map, emissiveIntensity: 0.22});
};
const chapa = (m: THREE.Material, w: number, h: number) => {
	const g = new THREE.Group();
	poner(g, new THREE.BoxGeometry(w, 0.7, h), mat(mezcla(C.gris, C.arena, 0.4)));
	poner(g, new THREE.PlaneGeometry(w - 0.4, h - 0.4).rotateX(Math.PI / 2), m, 0, -0.45, 0).castShadow = false;
	return g;
};
const cartelRuta = (texto: string, w: number, h: number, alto: number, chico = '', flecha = false) => {
	const g = new THREE.Group();
	for (const l of [-1, 1]) barra(g, [l * w * 0.34, 0.9, 0], [l * w * 0.34, 0.9, alto + h * 0.9], 0.8, mezcla(C.gris, C.arena, 0.5));
	const p = chapa(caraCartel(texto, w, h, chico, flecha), w, h);
	p.position.z = alto + h / 2;
	g.add(p);
	return g;
};

// ---- Viviendas que se abren: el techo sube, el frente baja y se ve adentro ----
export const MADERA = mezcla(C.ladrillo, C.solClaro, 0.45);
export const cama = (color: string, ancho = 13) => {
	const g = new THREE.Group();
	caja(g, ancho, 22, 3.4, 0, 0, 0, MADERA);
	caja(g, ancho - 0.8, 21, 2.6, 0, -0.2, 3.4, C.blanco);
	caja(g, ancho - 0.4, 13.5, 1.2, 0, -4, 5.4, color);
	caja(g, ancho, 1.2, 9, 0, 11, 0, MADERA);
	for (const x of ancho > 14 ? [-4.2, 4.2] : [0]) caja(g, 6.4, 4, 1.8, x, 7.8, 6, C.arena);
	return g;
};
export const mesa = (sillas: number) => {
	const g = new THREE.Group();
	poner(g, new THREE.CylinderGeometry(5, 5, 0.9, 28).rotateX(Math.PI / 2), mat(MADERA), 0, 0, 7.4);
	barra(g, [0, 0, 0], [0, 0, 7], 0.8, C.tinta);
	poner(g, new THREE.CylinderGeometry(1, 0.8, 2, 14).rotateX(Math.PI / 2), mat(C.blanco), 1.6, -1, 8.8);
	for (let i = 0; i < sillas; i++) {
		const s = new THREE.Group();
		caja(s, 4.4, 4.4, 0.8, 0, 0, 4, C.hondo);
		caja(s, 4.4, 0.7, 6, 0, 2, 4.6, C.hondo);
		for (const [x, y] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) caja(s, 0.6, 0.6, 4, x, y, 0, C.tinta);
		en(g, s, i ? -7.4 : 7.4, 0, 1, i ? Math.PI / 2 : -Math.PI / 2);
	}
	return g;
};
export const cocina = (w = 20) => {
	const g = new THREE.Group();
	caja(g, w, 6, 8, 0, 0, 0, C.blanco);
	caja(g, w + 0.4, 6.6, 0.9, 0, 0, 8, C.ladrillo);
	for (let i = 0; i < 3; i++) caja(g, w / 3 - 1, 0.4, 6, -w / 3 + (i * w) / 3, -3.1, 1, mezcla(C.monte, C.blanco, 0.35));
	caja(g, 6, 6.6, 15, w / 2 + 4, 0, 0, C.arena);
	caja(g, 0.6, 0.6, 5, w / 2 + 2, -3.4, 8, C.gris);
	caja(g, w, 3.4, 4.4, 0, 1.6, 14, mezcla(C.monte, C.blanco, 0.35));
	return g;
};
export const sillon = (color: string) => {
	const g = new THREE.Group();
	caja(g, 18, 8, 4.6, 0, 0, 0, color);
	caja(g, 18, 2.6, 9.4, 0, 3.6, 0, color);
	for (const l of [-1, 1]) caja(g, 2.6, 8, 6.6, l * 9, 0, 0, color);
	caja(g, 5, 1.4, 4.4, -4.5, 1.6, 4.6, C.solClaro);
	return g;
};
export const lampara = () => {
	const g = new THREE.Group();
	barra(g, [0, 0, 0], [0, 0, 13], 0.35, C.tinta);
	poner(g, new THREE.CylinderGeometry(1.4, 2.8, 3.6, 20, 1, true).rotateX(Math.PI / 2), luzPura(C.solClaro, 1.7, {side: THREE.DoubleSide}), 0, 0, 14.4);
	return g;
};
const bicho = (perro: boolean) => {
	const g = new THREE.Group();
	const pelo = perro ? mezcla(C.naranja, C.ladrillo, 0.25) : mezcla(C.gris, C.arena, 0.25);
	const m = mat(pelo);
	const k = perro ? 1 : 0.72;
	poner(g, new THREE.CapsuleGeometry(1.9 * k, 5 * k, 8, 16).rotateZ(Math.PI / 2), m, 0, 0, 4.6 * k);
	for (const x of [-2.6, 2.6]) for (const y of [-1, 1]) poner(g, new THREE.CapsuleGeometry(0.55 * k, 2.6 * k, 4, 10).rotateX(Math.PI / 2), m, x * k, y * k, 1.9 * k);
	const cab = new THREE.Group();
	cab.position.set(4.6 * k, 0, 7.4 * k);
	poner(cab, new THREE.SphereGeometry(2.3 * k, 20, 16), m);
	if (perro) {
		poner(cab, new THREE.CapsuleGeometry(1, 1.4, 6, 12).rotateZ(Math.PI / 2), mat(mezcla(pelo, C.blanco, 0.6)), 2.1, 0, -0.5);
		poner(cab, new THREE.SphereGeometry(0.55, 10, 8), mat(C.tinta), 3.6, 0, -0.1);
		for (const l of [-1, 1]) poner(cab, new THREE.SphereGeometry(1.1, 12, 10), mat(C.ladrillo), -0.3, l * 2.1, 0.2).scale.set(0.8, 0.5, 1.7);
	} else {
		for (const l of [-1, 1]) poner(cab, new THREE.ConeGeometry(0.7, 1.7, 4).rotateX(Math.PI / 2), m, 0, l * 0.95, 1.9);
		poner(cab, new THREE.SphereGeometry(0.28, 8, 6), mat(C.hondo), 1.65, 0, -0.1);
	}
	for (const l of [-1, 1]) poner(cab, new THREE.SphereGeometry(0.32, 8, 6), mat(C.tinta), 1.9 * k, l * 0.95 * k, 0.6 * k);
	g.add(cab);
	const cola = new THREE.Group();
	cola.position.set(-4 * k, 0, 5.4 * k);
	poner(cola, new THREE.CapsuleGeometry(0.5 * k, perro ? 3.4 : 4.6, 4, 10).rotateX(Math.PI / 2), m, 0, 0, perro ? 1.8 : 2.2);
	cola.rotation.y = -0.6;
	g.add(cola);
	g.userData.mover = (t: number) => {
		cola.rotation.x = Math.sin(t * (perro ? 0.9 : 0.16)) * (perro ? 0.7 : 0.3);
		cab.rotation.x = Math.sin(t * 0.13) * 0.18;
		cab.rotation.z = -0.5 + Math.sin(t * 0.09) * 0.35;
	};
	return g;
};
const ALTO = 20;
type Ficha = {w: number; d: number; piso: string; pared: string; techo: string; divisiones?: number[]; puerta: number; ventanas: number[]; sinFrente?: boolean};
const vivienda = (o: Ficha) => {
	const {w, d, divisiones = []} = o;
	const g = new THREE.Group();
	caja(g, w + 2, d + 2, 1.6, 0, 0, 0, C.arena);
	caja(g, w, d, 0.4, 0, 0, 1.6, o.piso);
	for (let i = 1; i < d / 5; i++) caja(g, w, 0.25, 0.1, 0, -d / 2 + i * 5, 2, mezcla(o.piso, C.ladrillo, 0.3));
	const cu = new THREE.Group();
	cu.position.z = 1.6;
	g.add(cu);
	caja(cu, w + 2, 1.6, ALTO, 0, d / 2 + 0.2, 0, o.pared);
	for (const l of [-1, 1]) caja(cu, 1.6, d + 1, ALTO, l * (w / 2 + 0.2), 0, 0, o.pared);
	for (const x of divisiones) caja(cu, 1.2, d * 0.62, ALTO, x, d * 0.19, 0, mezcla(o.pared, C.arena, 0.5));
	// Ventana del fondo
	const vx = -w / 4;
	caja(cu, 10, 0.8, 8.4, vx, d / 2 - 0.8, 8, C.blanco);
	poner(cu, new THREE.BoxGeometry(8.6, 0.9, 7), luzPura(C.solClaro, 1.25), vx, d / 2 - 0.9, 12.2);
	const frente = new THREE.Group();
	caja(frente, w + 2, 1.6, ALTO, 0, -d / 2 - 0.2, 0, o.pared);
	caja(frente, 7.6, 0.7, 14.6, o.puerta, -d / 2 - 1.1, 0, C.blanco);
	caja(frente, 6.2, 0.8, 13.8, o.puerta, -d / 2 - 1.3, 0, C.ladrillo);
	poner(frente, new THREE.SphereGeometry(0.5, 10, 8), mat(C.sol), o.puerta + 2.2, -d / 2 - 2, 7);
	for (const x of o.ventanas) {
		caja(frente, 9.6, 0.7, 8.6, x, -d / 2 - 1.1, 6.6, C.blanco);
		poner(frente, new THREE.BoxGeometry(8.2, 0.8, 7.2), mat(VIDRIO_CLARO, {emissive: C.solClaro, emissiveIntensity: 0.45, roughness: 0.2}), x, -d / 2 - 1.3, 10.9);
	}
	const techo = new THREE.Group();
	caja(techo, w + 6, d + 6, 2, 0, 0, 0, o.techo);
	caja(techo, w + 1, d + 1, 1.4, 0, 0, 2, mezcla(o.techo, C.solClaro, 0.25));
	techo.position.z = ALTO + 1.6;
	frente.position.z = 1.6;
	g.add(frente, techo);
	const luz = new THREE.PointLight(C.solClaro, 0, 120, 1.6);
	luz.position.set(0, -4, 17);
	g.add(luz);
	return {g, dentro: (x: THREE.Object3D, a: number, b: number, e = 1, r = 0) => {
		x.position.z = 2;
		return en(g, x, a, b, e, r);
	}, abrir: (k: number) => {
		const q = suave(k);
		frente.position.z = 1.6 - q * (ALTO + 4);
		frente.visible = q < 0.99;
		techo.position.z = ALTO + 1.6 + q * 34;
		techo.rotation.y = q * 0.25;
		techo.scale.setScalar(Math.max(0.001, 1 - suave(k * 1.4 - 0.4)));
		techo.visible = q < 0.99;
		luz.intensity = 190 * q;
	}, techo, frente};
};
const sueloLote = (w: number, d: number) => {
	const g = new THREE.Group();
	caja(g, w, d, 1.2, 0, 0, 0, mezcla(C.monte, C.sol, 0.45));
	caja(g, 10, d / 2 - 16, 0.3, 0, -d / 4 - 8, 1.2, CREMA);
	return g;
};
const ESCALA = 1.42;
type Casa = {g: THREE.Group; mover: (t: number) => void};
const lote = (v: THREE.Object3D, w: number, d: number, extra: (g: THREE.Group) => void = () => {}) => {
	const g = new THREE.Group();
	g.add(sueloLote(w, d), v);
	v.position.z = 1.2;
	extra(g);
	return g;
};

// 1. Monoambiente para una persona sola
const cMono = (): Casa => {
	const v = vivienda({w: 40, d: 32, piso: MADERA, pared: C.blanco, techo: C.hondo, puerta: 8, ventanas: [-8]});
	v.dentro(cama(C.naranja), -12, 3);
	v.dentro(cocina(12), 7, 12);
	v.dentro(mesa(1), 5, -6);
	v.dentro(lampara(), -2.5, 12);
	const p = persona(C.hondo, C.sol, true);
	v.dentro(p, -4, -9, 0.92, 0.1);
	return {g: lote(v.g, 60, 62, (g) => {
		en(g, arbol(1.5), -25, 24);
		en(g, arbol(0.8), 25, -20);
	}), mover: (t) => {
		v.abrir((t - 8) / 20);
		p.userData.saludar(t);
	}};
};
// 2. Un dormitorio
const cDepto = (pared: string, techo: string, tela: string): Casa => {
	const v = vivienda({w: 54, d: 32, piso: mezcla(C.solClaro, C.arena, 0.4), pared, techo, divisiones: [-3], puerta: 12, ventanas: [-15, 0]});
	v.dentro(cama(tela, 17), -16, 3);
	v.dentro(lampara(), -5.5, 11);
	v.dentro(cocina(14), 12, 12);
	v.dentro(sillon(techo), 8, -3, 0.9, 0.2);
	v.dentro(mesa(2), 18, -7, 0.85);
	return {g: lote(v.g, 68, 62, (g) => {
		en(g, arbol(1.3), -29, 25);
		en(g, arbol(0.9), 29, -20);
	}), mover: (t) => v.abrir((t - 8) / 20)};
};
// 3. Dos habitaciones, con perro y gato
const cMascotas = (): Casa => {
	const v = vivienda({w: 68, d: 34, piso: MADERA, pared: mezcla(C.solClaro, C.blanco, 0.35), techo: C.monte, divisiones: [-12, 12], puerta: 0, ventanas: [-22, 22]});
	v.dentro(cama(C.monte, 16), -23, 3);
	v.dentro(cama(C.sol), 23, 3);
	v.dentro(sillon(C.hondo), 0, 9);
	v.dentro(lampara(), 31, 12);
	const pe = bicho(true), ga = bicho(false);
	v.dentro(pe, -8, -9, 1.45, -0.5);
	v.dentro(ga, 12, -10, 1.5, -2.2);
	return {g: lote(v.g, 78, 64, (g) => en(g, arbol(1.4), 35, 26)), mover: (t) => {
		v.abrir((t - 6) / 18);
		pe.userData.mover(t);
		ga.userData.mover(t);
		pe.position.z = 2 + Math.abs(Math.sin(t * 0.22)) * 2.4 * suave((t - 30) / 8);
	}};
};
// 4. A estrenar: viene con moño
const cEstrenar = (): Casa => {
	const v = vivienda({w: 40, d: 32, piso: C.blanco, pared: C.blanco, techo: C.sol, puerta: 8, ventanas: [-8]});
	v.dentro(cama(LIMA), -12, 3);
	v.dentro(cocina(12), 7, 12);
	v.dentro(mesa(2), 7, -6);
	v.dentro(lampara(), -2.5, 12);
	const cinta = new THREE.Group();
	const rojo = C.hondo;
	caja(cinta, 5, 41, 0.8, 0, 0, 25, rojo);
	caja(cinta, 5, 0.8, 24, 0, -18.9, 1.6, rojo);
	for (const l of [-1, 1]) {
		poner(cinta, new THREE.TorusGeometry(4.6, 1.5, 12, 30).rotateX(Math.PI / 2).scale(1.3, 1, 0.8), mat(rojo, {roughness: 0.4}), l * 6, -4, 29).rotation.y = l * 0.35;
		caja(cinta, 3.4, 0.8, 10, l * 4, -5, 25.5, rojo).rotation.y = l * -0.9;
	}
	poner(cinta, new THREE.SphereGeometry(2.6, 16, 12), mat(C.naranja), 0, -4, 29);
	const papel = Array.from({length: 70}, (_, i) => poner(cinta, new THREE.PlaneGeometry(1.5, 2.2), new THREE.MeshStandardMaterial({color: [C.naranja, C.sol, C.blanco, LIMA, C.hondo][i % 5], side: THREE.DoubleSide, emissive: C.naranja, emissiveIntensity: 0.15})));
	const g = lote(v.g, 60, 62, (q) => {
		en(q, arbol(1.5), -25, 24);
		en(q, arbol(0.8), 25, -20);
	});
	const lazo = cinta.children.filter((o) => !(papel as THREE.Object3D[]).includes(o));
	g.add(cinta);
	return {g, mover: (t) => {
		v.abrir((t - 24) / 18);
		lazo.forEach((o) => {
			o.userData.z ??= o.position.z;
			const k = suave((t - 20) / 14);
			o.position.z = o.userData.z + k * 46;
			o.visible = k < 0.98;
			const e = Math.max(0.01, 1 - suave(k * 1.5 - 0.5));
			o.scale.setScalar(e);
		});
		papel.forEach((o, i) => {
			const q = t - 22 - az(i, 3) * 5;
			o.visible = q > 0;
			const a = az(i, 1) * 6.28, r = (1 - Math.exp(-q / 13)) * (16 + 30 * az(i, 2));
			o.position.set(Math.cos(a) * r, -4 + Math.sin(a) * r, Math.max(2, 26 + 34 * az(i, 4) * (1 - Math.exp(-q / 9)) - q * q * 0.011));
			o.rotation.set(q * 0.13 + i, q * 0.17, i);
		});
	}};
};
// 6. Dúplex: la planta alta cae sobre la baja
const cDuplex = (): Casa => {
	const a = vivienda({w: 48, d: 32, piso: MADERA, pared: C.blanco, techo: C.hondo, puerta: 14, ventanas: [-12]});
	a.techo.removeFromParent();
	a.dentro(sillon(C.monte), -10, 7);
	a.dentro(mesa(2), -10, -8);
	a.dentro(cocina(12), 7, 12);
	const pa = persona(C.monte, C.naranja, true);
	a.dentro(pa, 5, -10, 0.88);
	const b = vivienda({w: 48, d: 32, piso: mezcla(C.solClaro, C.arena, 0.4), pared: mezcla(C.naranja, C.arena, 0.35), techo: C.hondo, divisiones: [0], puerta: 60, ventanas: [-12, 12]});
	b.dentro(cama(C.hondo, 17), -12, 3);
	b.dentro(cama(C.sol), 12, 3);
	b.dentro(lampara(), 21, 12);
	const alta = new THREE.Group();
	alta.add(b.g);
	b.frente.children.slice(1, 4).forEach((o) => (o.visible = false)); // arriba no hay puerta
	const g = lote(a.g, 64, 62, (q) => {
		// Escalera de afuera
		for (let i = 0; i < 9; i++) caja(q, 7, 3, 1.4, 29.5, -14 + i * 3, 2 + i * 2.3, C.blanco);
		en(q, arbol(1.5), -27, 24);
		en(q, arbol(0.9), -26, -20);
	});
	g.add(alta);
	return {g, mover: (t) => {
		a.abrir((t - 2) / 12);
		const k = Math.min(1, Math.max(0, (t - 14) / 9));
		const bote = t > 23 ? Math.abs(Math.sin((t - 23) * 0.42)) * 4 * Math.exp(-(t - 23) / 5) : 0;
		alta.position.z = 1.2 + ALTO + 1.6 + (1 - k * k) * 150 + bote;
		alta.visible = t > 13;
		b.abrir((t - 32) / 16);
		pa.userData.saludar(t);
	}};
};

// ---- Tomas ----
// Órbita alrededor de una vivienda. a = ángulo desde el frente.
const orbita = (l: THREE.PerspectiveCamera, p: {x: number; y: number; giro: number}, a: number, dist: number, alto: number, z: number, mm = 40, cy = 0.6, rol = 0) => {
	const q = p.giro - Math.PI / 2 + a;
	mirar(l, v3(p.x + Math.cos(q) * dist, p.y + Math.sin(q) * dist, alto), v3(p.x, p.y, z), mm, cy, rol);
};
type Vista = {casa: () => Casa; donde: string; a: [number, number]; dist: [number, number]; alto: [number, number]; z?: number; cy?: number; desde?: number};
const casas = new Map<string, {c: Casa; ver: (v: boolean) => void}>();
const enCasa = (cual: Pueblo, o: Vista) => async (): Promise<Escena> => {
	const p = await pueblo(cual);
	const l = p.lugar(o.donde);
	const clave = cual + o.donde;
	if (!casas.has(clave)) {
		const c = o.casa();
		c.g.scale.setScalar(ESCALA);
		c.g.position.set(l.x, l.y, 1.4);
		c.g.rotation.z = l.giro;
		casas.set(clave, {c, ver: p.propio(c.g)});
	}
	const {c, ver} = casas.get(clave)!;
	const largo = largoDe(p.d.rutas[o.donde]);
	return {escena: p.escena, lente: p.lente, mover: (t, dur) => {
		ver(true);
		p.centrar(l.x, l.y);
		p.avenidas(4000, t);
		p.recorrer(o.donde, largo + 1, t, true);
		c.mover(t + (o.desde ?? 0));
		const k = suave(t / dur) * 0.5 + (t / dur) * 0.5;
		const entra = 1 + 0.5 * (1 - frena(t / 13));
		orbita(p.lente, l, mez(o.a[0], o.a[1], k), mez(o.dist[0], o.dist[1], k) * entra, mez(o.alto[0], o.alto[1], k) * entra, o.z ?? 17, 40, o.cy ?? 0.535);
		return aire(p.dir, {foco: mez(o.dist[0], o.dist[1], k), apertura: 2.5});
	}};
};
// La cámara corre detrás de la luz.
const corre = (cual: Pueblo, ruta: string, de: number, a: number, extra: (p: Armado) => {ver: (v: boolean) => void; mover?: (t: number) => void}, alto = [62, 46], atras = 120) => async (): Promise<Escena> => {
	const p = await pueblo(cual);
	const r = p.d.rutas[ruta];
	const x = extra(p);
	const largo = largoDe(r);
	return {escena: p.escena, lente: p.lente, mover: (t, dur) => {
		const k = t / dur;
		const m = mez(de, a, 0.35 * k + 0.65 * suave(k)) * largo;
		const q = sobre(r, m), at = sobre(r, m - atras), ad = sobre(r, m + 50);
		x.ver(true);
		x.mover?.(t);
		p.centrar(q[0], q[1]);
		p.avenidas(4000, t);
		p.recorrer(ruta, m, t);
		mirar(p.lente, v3(at[0], at[1], mez(alto[0], alto[1], k)), v3(ad[0], ad[1], 0), 30, 0.62, 0.05 * Math.sin(k * 3));
		return aire(p.dir);
	}};
};
const nada = (p: Armado) => ({ver: p.propio(new THREE.Group())});
// Vuelo bajo sobre las avenidas, para la pregunta del principio.
const vuelo = (cual: Pueblo, A: V3, B: V3, a: V3, b: V3, de: number, vel: number, mm = 30, rol = 0) => async (): Promise<Escena> => {
	const p = await pueblo(cual);
	const x = nada(p);
	return {escena: p.escena, lente: p.lente, mover: (t, dur) => {
		const k = t / dur;
		x.ver(true);
		const m = mez3(a, b, k);
		p.centrar(m.x, m.y);
		p.avenidas(de + t * vel, t);
		p.recorrer('', 0, t);
		mirar(p.lente, mez3(A, B, k), m, mm, 0.62, rol * (1 - k));
		return aire(p.dir, {bruma: 0.0003});
	}};
};
// Cartel verde con el nombre del pueblo, de cerca, con las avenidas atrás.
const conCartel = (cual: Pueblo, nombre: string, x: number, y: number, rumbo: number) => async (): Promise<Escena> => {
	const p = await pueblo(cual);
	const g = cartelRuta(nombre, 62, 24, 17, 'CHACO');
	g.position.set(x, y, 0);
	g.rotation.z = rumbo - Math.PI / 2;
	const ver = p.propio(g);
	const [c, s] = [Math.cos(rumbo), Math.sin(rumbo)];
	const at = (d: number, l: number, z: number): V3 => [x + c * d - s * l, y + s * d + c * l, z];
	return {escena: p.escena, lente: p.lente, mover: (t, dur) => {
		const k = frena(t / dur);
		ver(true);
		p.centrar(x, y);
		p.avenidas(4000, t);
		p.recorrer('', 0, t);
		mirar(p.lente, mez3(at(-210, 40, 20), at(-124, 12, 24), k), mez3(at(0, 0, 26), at(0, 0, 28), k), 36, 0.5, mez(-0.05, 0, k));
		return aire(p.dir);
	}};
};
// Las cuatro cuadras: vista de arriba, con un número por cuadra. El recorrido es ilustrativo; la terminal está en su lugar.
const cuatro = async (): Promise<Escena> => {
	const p = await pueblo('charata');
	const r = p.d.rutas.terminal;
	const largo = largoDe(r);
	const [a, b] = [r[0], r[r.length - 1]];
	const rumbo = Math.atan2(b[1] - a[1], b[0] - a[0]);
	const [c, s] = [Math.cos(rumbo), Math.sin(rumbo)];
	const nums = [1, 2, 3, 4].map((n) => {
		const cv = document.createElement('canvas');
		cv.width = cv.height = 256;
		const x = cv.getContext('2d')!;
		x.fillStyle = C.naranja;
		x.beginPath();
		x.arc(128, 128, 120, 0, 7);
		x.fill();
		x.fillStyle = C.tinta;
		x.font = '800 170px Manrope';
		x.textAlign = 'center';
		x.textBaseline = 'middle';
		x.fillText(String(n), 128, 138);
		const map = new THREE.CanvasTexture(cv);
		map.colorSpace = THREE.SRGBColorSpace;
		const o = new THREE.Sprite(new THREE.SpriteMaterial({map, transparent: true, depthTest: false, depthWrite: false}));
		o.renderOrder = 9;
		const q = sobre(r, (largo * (n - 0.5)) / 4);
		o.position.set(q[0], q[1], 26);
		return o;
	});
	const te = cartelRuta('Terminal', 84, 30, 20);
	te.position.set(a[0] - c * 14, a[1] - s * 14, 0);
	te.rotation.z = rumbo - Math.PI / 2;
	te.scale.setScalar(1.35);
	const l = p.lugar('terminal');
	const casa = cDepto(C.arena, C.naranja, C.monte);
	casa.g.scale.setScalar(ESCALA);
	casa.g.position.set(l.x, l.y, 1.4);
	casa.g.rotation.z = l.giro;
	casa.mover(60);
	const ver = p.propio(te, casa.g, ...nums);
	return {escena: p.escena, lente: p.lente, mover: (t, dur) => {
		const k = t / dur;
		ver(true);
		const m = suave((t + 2) / 36) * largo;
		p.centrar((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
		p.avenidas(4000, t);
		p.recorrer('terminal', Math.max(1, m), t);
		nums.forEach((o, i) => {
			const e = frena((m - (largo * (i + 0.5)) / 4) / 60 + 0.1);
			o.scale.setScalar(Math.max(0.01, 46 * e * (1 + 0.35 * Math.sin(Math.PI * e))));
		});
		const at = (d: number, w: number, z: number): V3 => [a[0] + c * d - s * w, a[1] + s * d + c * w, z];
		mirar(p.lente, mez3(at(-280, 60, 430), at(-225, 20, 510), k), mez3(at(170, 0, 0), at(200, 0, 0), k), 34, 0.59, mez(0.06, 0, k));
		return aire(p.dir, {bruma: 0.0002});
	}};
};
// ¿Y en tu pueblo? Un cartel que va cambiando de nombre.
export const NOMBRES = ['Du Graty', 'Santa Sylvina', 'Las Breñas', 'Gral. Pinedo', 'Hermoso Campo', '¿Tu pueblo?'];
export const CADA = 13;
const tuPueblo = async (): Promise<Escena> => {
	const p = await pueblo('charata');
	const w = 74, h = 30;
	const g = new THREE.Group();
	for (const l of [-1, 1]) barra(g, [l * w * 0.34, 1.4, 0], [l * w * 0.34, 1.4, 50], 0.9, mezcla(C.gris, C.arena, 0.5));
	const caras = NOMBRES.map((n) => {
		const o = chapa(caraCartel(n, w, h), w, h);
		o.position.z = 34;
		g.add(o);
		return o;
	});
	const [x, y, rumbo] = [-330, -390, 0.92];
	g.position.set(x, y, 0);
	g.rotation.z = rumbo - Math.PI / 2;
	const ver = p.propio(g);
	const [c, s] = [Math.cos(rumbo), Math.sin(rumbo)];
	return {escena: p.escena, lente: p.lente, mover: (t, dur) => {
		const k = t / dur;
		ver(true);
		p.centrar(x, y);
		p.avenidas(4000, t);
		p.recorrer('', 0, t);
		const i = Math.min(NOMBRES.length - 1, Math.floor(t / CADA));
		const u = i ? Math.min(1, (t - i * CADA) / 7) : 1;
		caras.forEach((o: THREE.Object3D, j) => {
			o.visible = u < 0.5 ? j === i - 1 : j === i;
			o.rotation.x = u < 0.5 ? -Math.PI * u : Math.PI * (1 - u);
		});
		const at = (d: number, l: number, z: number) => v3(x + c * d - s * l, y + s * d + c * l, z);
		mirar(p.lente, at(mez(-196, -168, k), mez(-34, 22, k), mez(38, 30, k)), at(0, 0, 32), 36, 0.61);
		return aire(p.dir);
	}};
};
// Cierre: todo el pueblo prendido y corazones que suben.
const cierre = async (): Promise<Escena> => {
	const p = await pueblo('villaangela');
	const f = new THREE.Shape();
	f.moveTo(0, -1);
	f.bezierCurveTo(-0.5, -0.55, -1.15, -0.05, -1.05, 0.5);
	f.bezierCurveTo(-0.95, 1.05, -0.2, 1.1, 0, 0.5);
	f.bezierCurveTo(0.2, 1.1, 0.95, 1.05, 1.05, 0.5);
	f.bezierCurveTo(1.15, -0.05, 0.5, -0.55, 0, -1);
	const geo: THREE.BufferGeometry = new THREE.ExtrudeGeometry(f, {depth: 0.35, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 4, curveSegments: 16}).rotateX(Math.PI / 2);
	const hs = Array.from({length: 34}, (_, i) => {
		const c = [C.naranja, C.sol, C.hondo, C.blanco][i % 4];
		const o = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(geo, mat(c, {roughness: 0.35, emissive: c, emissiveIntensity: 0.35}));
		return o;
	});
	const ver = p.propio(...hs);
	return {escena: p.escena, lente: p.lente, mover: (t, dur) => {
		const k = frena(t / dur);
		ver(true);
		p.centrar(200, 100);
		p.avenidas(300 + t * 60, t);
		p.recorrer('', 0, t);
		const ojo = mez3([200, -900, 420], [200, -1130, 640], k);
		hs.forEach((o, i) => {
			const vida = 105, q = (t + az(i, 5) * vida) % vida;
			const x = 200 + (az(i, 1) - 0.5) * 620, y = -260 + az(i, 2) * 620;
			o.position.set(x + Math.sin(q * 0.07 + i) * 12, y, 10 + q * 3);
			o.scale.setScalar((9 + 9 * az(i, 3)) * Math.min(1, q / 8) * Math.min(1, (vida - q) / 10) + 0.01);
			o.rotation.z = Math.sin(q * 0.08 + i) * 0.5;
		});
		mirar(p.lente, ojo, mez3([200, 40, 0], [200, 60, 0], k), 34, 0.72);
		return aire(p.dir, {bruma: 0.0006});
	}};
};

const cSan = () => cDepto(mezcla(C.naranja, C.arena, 0.5), C.monte, C.naranja);
const cDos = () => cDepto(C.arena, C.naranja, C.monte);
export const ESCENAS = {
	preguntaCh: vuelo('charata', [-900, -1010, 150], [-640, -690, 105], [-560, -590, 0], [-250, -210, 0], 900, 26, 28, 0.12),
	preguntaVa: vuelo('villaangela', [-1050, -210, 150], [-700, -130, 110], [-640, -60, 0], [-260, 0, 0], 1000, 40, 28, -0.12),
	arriba: vuelo('charata', [-420, -640, 420], [-420, -900, 1500], [-330, -330, 0], [-330, -330, 0], 90, 50, 34, 0.35),
	cartelCh: conCartel('charata', 'Charata', -230, -262, 0.92),
	correMono: corre('charata', 'mono', 0.12, 0.93, nada),
	mono: enCasa('charata', {casa: cMono, donde: 'mono', a: [0.75, -0.25], dist: [190, 168], alto: [90, 98]}),
	depto: enCasa('charata', {casa: cDos, donde: 'terminal', a: [-0.7, -0.1], dist: [205, 190], alto: [84, 104]}),
	terminal: cuatro,
	deptoPrecio: enCasa('charata', {casa: cDos, donde: 'terminal', a: [0.55, 0.1], dist: [172, 186], alto: [120, 104], desde: 60}),
	mascotas: enCasa('charata', {casa: cMascotas, donde: 'mascotas', a: [0.65, 0.1], dist: [232, 214], alto: [96, 112]}),
	bichos: enCasa('charata', {casa: cMascotas, donde: 'mascotas', a: [-0.35, -0.1], dist: [128, 112], alto: [52, 46], z: 12, desde: 42, cy: 0.6}),
	mascotasPrecio: enCasa('charata', {casa: cMascotas, donde: 'mascotas', a: [-0.4, 0.15], dist: [205, 222], alto: [120, 108], desde: 77}),
	cartelVa: conCartel('villaangela', 'Villa Ángela', -560, 6, 0),
	estrenar: enCasa('villaangela', {casa: cEstrenar, donde: 'mono', a: [-0.7, 0.3], dist: [188, 172], alto: [84, 100], cy: 0.555}),
	san: enCasa('villaangela', {casa: cSan, donde: 'sanlorenzo', a: [0.7, 0.1], dist: [205, 188], alto: [86, 104]}),
	correSan: corre('villaangela', 'sanlorenzo', 0.08, 0.55, (p) => {
		const r = p.d.rutas.sanlorenzo, q = sobre(r, largoDe(r) * 0.62);
		const g = cartelRuta('San Lorenzo', 72, 25, 26, 'CALLE', true);
		g.position.set(q[0] + 50, q[1] - 24, 0);
		g.rotation.z = -Math.PI / 2;
		const l = p.lugar('sanlorenzo');
		const c = cSan();
		c.g.scale.setScalar(ESCALA);
		c.g.position.set(l.x, l.y, 1.4);
		c.g.rotation.z = l.giro;
		c.mover(60);
		return {ver: p.propio(g, c.g)};
	}, [58, 40], 118),
	sanPrecio: enCasa('villaangela', {casa: cSan, donde: 'sanlorenzo', a: [-0.6, 0.35], dist: [178, 190], alto: [118, 104], desde: 60}),
	duplex: enCasa('villaangela', {casa: cDuplex, donde: 'duplex', a: [0.6, 0], dist: [262, 266], alto: [104, 112], z: 26, cy: 0.565}),
	duplexPrecio: enCasa('villaangela', {casa: cDuplex, donde: 'duplex', a: [-0.5, 0.1], dist: [250, 262], alto: [122, 112], z: 26, cy: 0.555, desde: 49}),
	tuPueblo, cierre,
};
