// Escenas de "Alquilar o arrendar un campo": noche y contraluz. Mismos ejes que piezas.ts (z = arriba).
import {staticFile} from 'remotion';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {ALTO, ANCHO} from './camara';
import {Aire, Escena, mirar, reflejos} from './Cine3D';
import {C, mezcla} from './marca';
import {caja, camioneta, casa, mat, poner} from './piezas';
import {molino, persona, sembradora, tractor} from './piezasCampo';
import {barra} from './piezasVenta';

export type V3 = [number, number, number];
export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const tope = (x: number) => Math.min(1, Math.max(0, x));
export const suave = (x: number) => tope(x) ** 2 * (3 - 2 * tope(x));
export const frena = (x: number) => 1 - (1 - tope(x)) ** 3;
export const mez = (a: number, b: number, k: number) => a + (b - a) * k;
export const mez3 = (a: V3, b: V3, k: number) => v3(mez(a[0], b[0], k), mez(a[1], b[1], k), mez(a[2], b[2], k));
export const az = (i: number, s = 0) => Math.abs(Math.sin(i * 12.9898 + s * 78.233) * 43758.5453) % 1; // azar fijo
export const luzPura = (color: string, k: number, extra: THREE.MeshBasicMaterialParameters = {}) => {
	const m = new THREE.MeshBasicMaterial({...extra});
	m.color.set(color).multiplyScalar(k);
	return m;
};
export const halo = (color: string, k: number, extra: THREE.MeshBasicMaterialParameters = {}) => luzPura(color, k, {transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...extra});

export const nueva = (sol: V3, color: string, fuerza: number, relleno: number, sombra: number, centro: V3 = [0, 0, 0]) => {
	const escena = new THREE.Scene();
	const lente = new THREE.PerspectiveCamera(36, ANCHO / ALTO, 1.5, 9000);
	lente.up.set(0, 0, 1);
	const s = new THREE.DirectionalLight(color, fuerza);
	const d = v3(...sol).normalize();
	s.position.copy(d).multiplyScalar(sombra * 2.2).add(v3(...centro));
	s.target.position.set(...centro);
	s.castShadow = true;
	s.shadow.mapSize.set(3072, 3072);
	s.shadow.radius = 3;
	s.shadow.bias = -0.0008;
	s.shadow.normalBias = sombra / 1500;
	Object.assign(s.shadow.camera, {left: -sombra, right: sombra, top: sombra, bottom: -sombra, near: 1, far: sombra * 5});
	const hemi = new THREE.HemisphereLight(mezcla(C.arena, C.gris, 0.3), mezcla(C.tinta, C.ladrillo, 0.3), relleno);
	escena.add(s, s.target, hemi);
	return {escena, lente, luz: s, hemi, dir: d.toArray() as V3};
};

// ---- Suelo dibujado por cálculo: lotes, surcos, caminos, manchas y terrones ----
export const L = 300; // lado de cada lote
export const CAM = 11; // ancho del camino
export const terreno = (o: {lotes?: boolean; color?: string; ocioso?: boolean; tonos?: string[]} = {}) => {
	const {lotes = true, color = mezcla(C.ladrillo, C.tinta, 0.35), ocioso = true} = o;
	const tn = o.tonos ?? [mezcla(C.monte, C.tinta, 0.25), mezcla(C.sol, C.ladrillo, 0.45), mezcla(C.ladrillo, C.tinta, 0.45), mezcla(C.monte, C.sol, 0.3), mezcla(C.arena, C.ladrillo, 0.45)];
	const m = new THREE.MeshStandardMaterial({color, roughness: 1});
	const lin = (c: string) => `vec3(${new THREE.Color(c).toArray().map((x) => x.toFixed(4)).join(',')})`;
	m.onBeforeCompile = (s) => {
		s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
		s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; float gAlto;
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<5;i++){ s += a*vn(p); p = p*2.07 + 13.7; a *= 0.5; } return s; }
vec3 suelo(vec2 p){
	float px = length(fwidth(p)); float grano = fb(p * 0.9) - 0.5; float mancha = fb(p * 0.021 + 5.0);
	vec3 c = diffuse; gAlto = fb(p * 0.35) * 1.6 * smoothstep(3.0, 0.5, px);
	${lotes ? `
	vec2 q = p / ${L.toFixed(1)} + 0.5; vec2 id = floor(q); vec2 f = (fract(q) - 0.5) * ${L.toFixed(1)};
	float r = h2(id + 3.7), g = h2(id + 11.3);
	float borde = min(${(L / 2).toFixed(1)} - abs(f.x), ${(L / 2).toFixed(1)} - abs(f.y));
	c = r < 0.24 ? ${lin(tn[0])} : r < 0.46 ? ${lin(tn[1])} : r < 0.62 ? ${lin(tn[2])} : r < 0.8 ? ${lin(tn[3])} : ${lin(tn[4])};
	float dir = g < 0.5 ? f.x : f.y; float ancho = 5.0 + 3.0 * r;
	float su = sin(dir * 6.2832 / ancho); float ve = smoothstep(ancho * 0.7, ancho * 0.16, px);
	float pasada = 0.5 + 0.5 * sin(dir * 6.2832 / 46.0);
	bool oc = ${ocioso ? 'id == vec2(0.0)' : 'false'};
	if (oc) { float y = fb(p * 0.05); c = mix(${lin(mezcla(C.ladrillo, C.gris, 0.35))}, ${lin(mezcla(C.monte, C.tinta, 0.15))}, smoothstep(0.35, 0.62, y)); c *= 0.75 + 0.5 * fb(p * 0.3); gAlto += y * 5.0 * smoothstep(4.0, 1.0, px); }
	else { c *= 0.82 + 0.34 * mancha; c *= mix(1.0, 0.72 + 0.4 * su, ve); c *= 0.92 + 0.12 * pasada; gAlto += su * 1.1 * ve; }
	float cam = smoothstep(${(CAM / 2 + 1).toFixed(1)}, ${(CAM / 2 - 1).toFixed(1)}, borde);
	float huella = smoothstep(1.6, 0.4, abs(borde - 2.6));
	c = mix(c, ${lin(mezcla(C.arena, C.ladrillo, 0.3))} * (0.8 + 0.4 * grano - 0.18 * huella), cam); gAlto = mix(gAlto, grano - huella * 0.7, cam);` : 'c *= 0.6 + 0.8 * mancha; gAlto += fb(p * 0.08) * 6.0;'}
	c *= 0.86 + 0.5 * grano * smoothstep(3.0, 0.4, px);
	return c;
}
`)
			.replace('#include <color_fragment>', 'diffuseColor.rgb = suelo(vW.xy + vW.z * vec2(0.37, 0.91));')
			.replace('#include <normal_fragment_maps>', 'vec3 sX = dFdx(vViewPosition), sY = dFdy(vViewPosition); vec3 R1 = cross(sY, normal), R2 = cross(normal, sX); float dt = dot(sX, R1); vec3 gr = sign(dt) * (dFdx(gAlto) * R1 + dFdy(gAlto) * R2) * -1.0; normal = normalize(abs(dt) * normal + gr * 0.9);');
	};
	const o2 = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000), m);
	o2.receiveShadow = true;
	return o2;
};

// ---- Plantas hechas de hojas ----
export const conColor = (geo: THREE.BufferGeometry, f: (i: number) => THREE.Color) => {
	const g = geo.index ? geo.toNonIndexed() : geo;
	const n = g.attributes.position.count;
	const c = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) f(i).toArray(c, i * 3);
	g.setAttribute('color', new THREE.BufferAttribute(c, 3));
	g.deleteAttribute('uv');
	return g;
};
const VERDES = [mezcla(C.monte, C.tinta, 0.35), C.monte, mezcla(C.monte, C.sol, 0.25)].map((c) => new THREE.Color(c));
const CORTEZA = new THREE.Color(mezcla(C.ladrillo, C.tinta, 0.62));
// Árbol del monte: tronco que se abre y copa ancha y rala.
export const arbolMonte = (hojas: number, semilla: number, talla = 1) => {
	const g = new THREE.Group();
	const partes: THREE.BufferGeometry[] = [];
	const copas: [THREE.Vector3, number][] = [];
	const rama = (a: THREE.Vector3, dir: THREE.Vector3, largo: number, r: number, n: number, k: number) => {
		const b = a.clone().addScaledVector(dir, largo);
		barra(g, a.toArray() as V3, b.toArray() as V3, r, C.ladrillo);
		if (!n) return copas.push([b, 5.5 + 3 * az(k, semilla)]);
		const h = 2 + Math.floor(az(k, semilla + 3) * 1.8);
		for (let i = 0; i < h; i++) {
			const u = (i / h) * 6.28 + az(k + i, semilla) * 2;
			const d = dir.clone().multiplyScalar(0.7).add(v3(Math.cos(u) * 0.75, Math.sin(u) * 0.75, 0.32)).normalize();
			rama(b, d, largo * (0.62 + 0.25 * az(k * 7 + i, semilla)), r * 0.62, n - 1, k * 5 + i + 1);
		}
	};
	rama(v3(0, 0, -1), v3(az(1, semilla) * 0.3 - 0.15, az(2, semilla) * 0.3 - 0.15, 1).normalize(), 13, 1.25, 3, 1);
	g.updateMatrixWorld(true);
	g.traverse((o) => {
		if (o instanceof THREE.Mesh) partes.push(conColor(o.geometry.clone().applyMatrix4(o.matrixWorld), () => CORTEZA));
	});
	const pos: number[] = [];
	const nor: number[] = [];
	const col: number[] = [];
	const tam = 1.1 * talla;
	for (let i = 0; i < hojas; i++) {
		const [c, r] = copas[i % copas.length];
		const u = az(i, 1) * 6.283;
		const z = az(i, 2) * 2 - 1;
		const rr = r * (0.55 + 0.45 * Math.sqrt(az(i, 3)));
		const n = v3(Math.cos(u) * Math.sqrt(1 - z * z), Math.sin(u) * Math.sqrt(1 - z * z), z);
		const p = c.clone().add(n.clone().multiply(v3(rr, rr, rr * 0.55)));
		const a = v3(az(i, 4) - 0.5, az(i, 5) - 0.5, az(i, 6) - 0.5).normalize().multiplyScalar(tam);
		const b = v3(az(i, 7) - 0.5, az(i, 8) - 0.5, az(i, 9) - 0.5).cross(a).normalize().multiplyScalar(tam * 0.55);
		const k = VERDES[Math.floor(az(i, 10) * 3)];
		for (const [s, q] of [[-1, 0], [0, -1], [1, 0], [-1, 0], [1, 0], [0, 1]]) {
			pos.push(p.x + a.x * s + b.x * q, p.y + a.y * s + b.y * q, p.z + a.z * s + b.z * q);
			nor.push(n.x, n.y, n.z);
			col.push(k.r, k.g, k.b);
		}
	}
	const h = new THREE.BufferGeometry();
	h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	h.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
	h.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
	return mergeGeometries([...partes, h]);
};
export const vegetal = () => new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.95, side: THREE.DoubleSide});
export const copias = (geo: THREE.BufferGeometry, donde: [number, number, number][], sombra = true) => {
	const o = new THREE.InstancedMesh(geo, vegetal(), donde.length);
	const m = new THREE.Matrix4();
	donde.forEach(([x, y, e], i) => o.setMatrixAt(i, m.compose(v3(x, y, 0), new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), az(i, 21) * 6.28), v3(e, e, e * (0.85 + 0.3 * az(i, 22))))));
	o.castShadow = sombra;
	o.receiveShadow = true;
	o.frustumCulled = false;
	return o;
};
export const mata = (hojas: number, alto: number, tonos: string[], abre = 0.35) => {
	const ps = Array.from({length: hojas}, (_, i) => {
		const g = new THREE.ConeGeometry(0.3, alto * (0.6 + 0.4 * az(i, 31)), 3, 1, true).rotateX(Math.PI / 2);
		g.translate(0, 0, alto * 0.35);
		g.rotateY((az(i, 32) - 0.5) * abre * 2);
		g.rotateX((az(i, 33) - 0.5) * abre * 2);
		g.translate((az(i, 34) - 0.5) * 2.6, (az(i, 35) - 0.5) * 2.6, 0);
		const c = new THREE.Color(tonos[i % tonos.length]);
		return conColor(g, () => c);
	});
	return mergeGeometries(ps);
};
export const TRIGO = [mezcla(C.sol, C.ladrillo, 0.3), mezcla(C.naranja, C.ladrillo, 0.4), C.sol];
export const YUYO = [mezcla(C.monte, C.tinta, 0.2), mezcla(C.monte, C.sol, 0.3), mezcla(C.ladrillo, C.arena, 0.4)];
// Árboles en los bordes de los lotes, sin tapar el del medio.
export const cortinas = (n: number, limpio = 1) => {
	const d: [number, number, number][] = [];
	for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
		if (az(i * 7 + j, 41) < 0.42 || (Math.abs(i) < limpio && Math.abs(j) < limpio + 1)) continue;
		const h = az(i + j * 5, 42) < 0.5;
		const m = 9 + Math.floor(az(i * 3 + j, 43) * 9);
		for (let k = 0; k < m; k++) {
			const s = -L / 2 + 26 + (k / m) * (L - 50) + az(k, i + j) * 8;
			const e = L / 2 - 15 + az(k, i - j) * 5;
			d.push([i * L + (h ? s : e), j * L + (h ? e : s), 0.55 + 0.5 * az(k + i, j)]);
		}
	}
	return d;
};

// Contorno de luz que se va dibujando alrededor de un lote. k = 0 a 1.
export const cerco = (g: THREE.Object3D, lado: number, alto: number, color: string, fuerza: number, grosor = 1.6) => {
	const m = halo(color, fuerza * 0.32);
	m.onBeforeCompile = (s) => {
		s.vertexShader = 'varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = uv;');
		s.fragmentShader = 'varying vec2 vU;\n' + s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb *= pow(1.0 - vU.y, 2.6);');
	};
	const h = lado / 2;
	const p: [number, number][] = [[-h, -h], [h, -h], [h, h], [-h, h], [-h, -h]];
	const lados = [0, 1, 2, 3].map((i) => {
		const q = new THREE.Group();
		const pared = new THREE.Mesh(new THREE.PlaneGeometry(1, alto).rotateX(Math.PI / 2).translate(0.5, 0, alto / 2), m);
		const hilo = new THREE.Mesh(new THREE.BoxGeometry(1, grosor, grosor * 0.6).translate(0.5, 0, 0.8), luzPura(color, fuerza));
		q.add(pared, hilo);
		q.position.set(...p[i], 0);
		q.rotation.z = (i * Math.PI) / 2;
		g.add(q);
		return q;
	});
	const punta = new THREE.Mesh(new THREE.SphereGeometry(grosor * 1.7, 14, 10), luzPura(C.solClaro, fuerza * 4));
	g.add(punta);
	return (k: number) => {
		lados.forEach((q, i) => {
			const v = tope(k * 4 - i);
			q.visible = v > 0;
			q.scale.x = Math.max(0.001, v * lado);
		});
		const i = Math.min(3, Math.floor(k * 4));
		const v = tope(k * 4 - i);
		punta.position.set(mez(p[i][0], p[i + 1][0], v), mez(p[i][1], p[i + 1][1], v), 1.5);
		punta.visible = k > 0 && k < 1;
	};
};
// Faros: lámparas, halo en el aire y luz sobre el piso. El vehículo mira hacia +x.
const faros = (g: THREE.Object3D, x: number, ys: number[], z: number, k = 1, largo = 70, real = true) => {
	for (const y of ys) {
		const b = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), luzPura(C.solClaro, 26 * k));
		b.position.set(x, y, z);
		const m = halo(C.solClaro, 0.16 * k);
		m.onBeforeCompile = (s) => {
			s.vertexShader = 'varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = uv;');
			s.fragmentShader = 'varying vec2 vU;\n' + s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb *= pow(vU.y, 3.0);');
		};
		const c = new THREE.Mesh(new THREE.ConeGeometry(largo * 0.17, largo, 28, 1, true).rotateZ(Math.PI / 2).translate(-largo / 2, 0, 0).rotateY(Math.PI).rotateY(0), m);
		c.scale.x = 1;
		c.position.set(x, y, z);
		g.add(b, c);
	}
	if (real) {
		const s = new THREE.SpotLight(C.solClaro, 9000 * k, largo * 6, 0.42, 0.8, 1.7);
		s.position.set(x, 0, z);
		s.target.position.set(x + 60, 0, -6);
		g.add(s, s.target);
	}
};
export const polvo = (g: THREE.Object3D, n: number, color: string, tam: number) => {
	const c = document.createElement('canvas');
	c.width = c.height = 64;
	const x = c.getContext('2d')!;
	const d = x.createRadialGradient(32, 32, 0, 32, 32, 32);
	d.addColorStop(0, 'rgba(255,255,255,1)');
	d.addColorStop(1, 'rgba(255,255,255,0)');
	x.fillStyle = d;
	x.fillRect(0, 0, 64, 64);
	const map = new THREE.CanvasTexture(c);
	const ps = Array.from({length: n}, () => {
		const s = new THREE.Sprite(new THREE.SpriteMaterial({map, color, transparent: true, depthWrite: false, opacity: 0}));
		g.add(s);
		return s;
	});
	return (t: number, vida: number, donde: (nace: number) => V3, op = 0.12) => ps.forEach((s, i) => {
		const cada = vida / n;
		const nace = (Math.floor(t / cada) - i) * cada;
		const v = (t - nace) / vida;
		const [a, b, z] = donde(nace);
		const r = az(Math.round(nace * 10), 51) - 0.5;
		s.position.set(a + r * tam * v, b + r * tam * 1.4 * v, z + v * tam * 0.7);
		s.scale.setScalar(tam * (0.4 + 1.6 * v));
		s.material.opacity = op * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1));
	});
};
const rotulo = (texto: string, alto: number, color: string = C.blanco) => {
	const c = document.createElement('canvas');
	c.width = 1024;
	c.height = 160;
	const x = c.getContext('2d')!;
	x.font = '800 104px Manrope';
	x.textAlign = 'center';
	x.textBaseline = 'middle';
	x.shadowColor = C.tinta;
	x.shadowBlur = 22;
	x.fillStyle = color;
	for (let i = 0; i < 3; i++) x.fillText(texto, 512, 84);
	const map = new THREE.CanvasTexture(c);
	map.colorSpace = THREE.SRGBColorSpace;
	const s = new THREE.Sprite(new THREE.SpriteMaterial({map, transparent: true, depthTest: false, depthWrite: false}));
	s.material.color.setScalar(1.5);
	s.scale.set(alto * 6.4, alto, 1);
	s.renderOrder = 9;
	return s;
};

// ---- 1. Dron sobre los lotes: uno solo sin trabajar ----
export const eDron = (): Escena => {
	const {escena, lente, dir} = nueva([-0.75, 0.55, 0.3], mezcla(C.naranja, C.solClaro, 0.45), 3.1, 0.3, 950, [0, 150, 0]);
	escena.add(terreno());
	escena.add(copias(arbolMonte(420, 3, 2.1), cortinas(6)));
	const yuyos: [number, number, number][] = Array.from({length: 520}, (_, i) => [(az(i, 61) - 0.5) * (L - 30), (az(i, 62) - 0.5) * (L - 30), 0.9 + az(i, 63) * 1.3]);
	escena.add(copias(mata(14, 5, YUYO, 0.8), yuyos));
	const c = cerco(escena, L - CAM - 4, 34, C.naranja, 4.2, 2.2);
	const trs = [[-L * 1.2, L * 1.12, 0.75], [L * 1.35, -L * 0.55, -0.7]].map(([x, y, v], i) => {
		const g = new THREE.Group();
		const tr = tractor(C.hondo);
		tr.position.x = 20;
		g.add(tr, sembradora());
		faros(g, 32, [-1.7, 1.7], 8, 0.7, 60, true);
		g.rotation.z = v > 0 ? 0 : Math.PI;
		g.position.set(x, y, 0);
		g.scale.setScalar(1.25);
		escena.add(g);
		const p = polvo(escena, 14, mezcla(C.ladrillo, C.arena, 0.5), 42);
		return {g, x, y, v, p, i};
	});
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		mirar(lente, mez3([-150, -560, 860], [-20, -400, 560], k), mez3([10, -10, 0], [0, 20, 0], k), 32, 0.63, mez(0.1, -0.04, k));
		c(suave((t - 12) / 62));
		trs.forEach((o) => {
			o.g.position.x = o.x + t * o.v;
			o.p(t, 80, (n) => [o.x + n * o.v - Math.sign(o.v) * 10, o.y, 4], 0.16);
		});
		return {sol: dir, nivel: 0.17, bruma: 0.0021, techo: 75, horizonte: mezcla(C.gris, C.ladrillo, 0.35), resplandor: C.naranja, exposicion: 1.45, brillo: 0.65};
	}};
};

// ---- 2. El tractor a contraluz, buscando más tierra ----
export const eTractor = (): Escena => {
	const {escena, lente, dir} = nueva([0.42, 1, 0.13], mezcla(C.naranja, C.solClaro, 0.3), 4.2, 0.5, 230, [0, 40, 0]);
	escena.add(terreno({ocioso: false}));
	const g = new THREE.Group();
	const tr = tractor(C.hondo);
	tr.position.x = 20;
	g.add(tr, sembradora());
	faros(g, 32.6, [-1.7, 1.7], 9.4, 1, 75);
	for (const y of [-3.4, 3.4]) { // luces del techo
		const b = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), luzPura(C.solClaro, 18));
		b.position.set(21, y, 18.4);
		g.add(b);
	}
	g.scale.setScalar(2);
	escena.add(g);
	escena.add(copias(mata(9, 9, TRIGO, 0.5), Array.from({length: 5200}, (_, i) => [(az(i, 71) - 0.5) * 760, 46 + az(i, 72) * 230, 0.9 + 0.5 * az(i, 73)])));
	escena.add(copias(mata(9, 4, TRIGO, 0.9), Array.from({length: 1500}, (_, i) => [(az(i, 74) - 0.5) * 520, -34 - az(i, 75) * 110, 0.6 + 0.6 * az(i, 76)])));
	escena.add(copias(arbolMonte(1500, 5, 1.4), Array.from({length: 46}, (_, i) => [-620 + i * 28 + az(i, 77) * 14, 520 + az(i, 78) * 60, 1.5 + az(i, 79)])));
	const p = polvo(escena, 26, mezcla(C.naranja, C.arena, 0.4), 60);
	const donde = (t: number) => -62 + t * 0.62;
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		const x = donde(t);
		g.position.x = x;
		tr.userData.rodar(t * 0.31);
		tr.position.z = 0.12 * Math.sin(t * 0.9);
		p(t, 70, (n) => [donde(n) - 8, 6 + 12 * (az(Math.round(n), 5) - 0.5), 6], 0.2);
		mirar(lente, v3(mez(x + 128, x + 60, k), mez(-150, -178, k), mez(15, 24, k)), v3(x + mez(24, 20, k), 0, 20), mez(38, 34, k), 0.66);
		return {sol: dir, nivel: 0.55, disco: 26, bruma: 0.0017, techo: 60, horizonte: mezcla(C.ladrillo, C.naranja, 0.3), resplandor: C.naranja, foco: 175, apertura: 5, exposicion: 0.95};
	}};
};

// ---- 3. Mapa del Chaco de noche ----
export const S = 230; // unidades por grado
export const COSLAT = Math.cos((27.4 * Math.PI) / 180);
export const enMapa = (lng: number, lat: number): [number, number] => [(lng + 60.93) * COSLAT * S, (lat + 27.45) * S];
export const PUEBLOS: [string, number, number, number, number][] = [ // nombre, lng, lat, corrimiento del rótulo
	['Villa Ángela', -60.7165, -27.5738, 2, 13], ['Coronel Du Graty', -60.909, -27.682, 24, -14], ['Santa Sylvina', -61.1352, -27.8321, 40, -1], ['Charata', -61.1872, -27.2141, 27, 2], ['General Pinedo', -61.2838, -27.3263, 41, 0], ['Las Breñas', -61.0817, -27.0897, 34, 2], ['Hermoso Campo', -61.3442, -27.6083, 41, 8],
];
export const arco = (a: [number, number], b: [number, number], alto: number, color: string, k: number, r = 0.42) => {
	const c = new THREE.QuadraticBezierCurve3(v3(...a, 9), v3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 9 + alto), v3(...b, 9));
	const geo = new THREE.TubeGeometry(c, 60, r, 6);
	const o = new THREE.Mesh(geo, luzPura(color, k));
	const cab = new THREE.Mesh(new THREE.SphereGeometry(r * 2.6, 12, 10), luzPura(C.solClaro, 14));
	o.add(cab);
	const total = geo.index!.count;
	return {o, dibujar: (v: number) => {
		o.visible = v > 0;
		geo.setDrawRange(0, Math.floor((total / 36) * tope(v)) * 36 / 1);
		cab.visible = v > 0 && v < 1;
		cab.position.copy(c.getPoint(tope(v)));
	}};
};
export const eMapa = async (): Promise<Escena> => {
	const contorno: [number, number][] = await (await fetch(staticFile('data/chaco-contorno.json'))).json();
	const {escena, lente} = nueva([-0.6, 0.35, 0.5], mezcla(C.solClaro, C.blanco, 0.4), 1.5, 0.35, 330, [0, 40, 0]);
	const piso = terreno({lotes: false, color: mezcla(C.tinta, C.gris, 0.1)});
	piso.position.z = -10;
	escena.add(piso);
	const lin: number[] = [];
	for (let i = -40; i <= 40; i++) lin.push(i * 23, -920, -9.6, i * 23, 920, -9.6, -920, i * 23, -9.6, 920, i * 23, -9.6);
	const gl = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lin, 3)), new THREE.LineBasicMaterial({color: mezcla(C.gris, C.naranja, 0.25), transparent: true, opacity: 0.35}));
	escena.add(gl);
	const pts = contorno.map(([a, b]) => new THREE.Vector2(...enMapa(a, b)));
	const placa = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts), {depth: 16, bevelEnabled: false}), [terreno({lotes: false, color: mezcla(C.gris, C.ladrillo, 0.28)}).material as THREE.Material, mat(mezcla(C.ladrillo, C.tinta, 0.3))]);
	placa.position.z = -8;
	placa.castShadow = placa.receiveShadow = true;
	escena.add(placa);
	const borde = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => v3(p.x, p.y, 8.3)), true, 'catmullrom', 0.02), 900, 0.6, 6, true), luzPura(C.naranja, 2.4));
	escena.add(borde);
	const pin = PUEBLOS.map(([n, a, b, dx, dy], i) => {
		const g = new THREE.Group();
		g.position.set(...enMapa(a, b), 8);
		g.add(new THREE.Mesh(new THREE.SphereGeometry(1.25, 16, 12), luzPura(C.blanco, 3)));
		const an = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48), halo(C.sol, 1.6));
		an.position.z = 0.4;
		g.add(an);
		const r = rotulo(n, 12.5);
		r.position.set(dx, dy, 3);
		g.add(r);
		escena.add(g);
		return {g, an, r, i};
	});
	// Dos cosas: quien tiene campo (naranja) y quien busca (claro). Puntos de muestra, no avisos.
	const campos = Array.from({length: 64}, (_, i) => {
		const p = PUEBLOS[i % PUEBLOS.length];
		const [x, y] = enMapa(p[1], p[2]);
		const a = az(i, 81) * (p[0] === 'Santa Sylvina' ? 3.14 : 6.28); // debajo van las referencias
		const r = 9 + 21 * Math.sqrt(az(i, 82));
		const busca = i % 2;
		const o = new THREE.Mesh(busca ? new THREE.TorusGeometry(1, 0.36, 8, 24) : new THREE.BoxGeometry(2.3, 2.3, 1.2), luzPura(busca ? C.blanco : C.naranja, 3));
		const q: [number, number] = [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9];
		o.position.set(...q, 9.2);
		escena.add(o);
		return {o, q, busca, color: (o.material as THREE.MeshBasicMaterial).color.clone()};
	});
	const pares = [[0, 7], [14, 35], [8, 1], [22, 15]].map(([a, b]) => ({a, b, ...arco(campos[a].q, campos[b].q, 14, C.naranja, 4)}));
	pares.forEach((p) => escena.add(p.o));
	const conocidos = new Set(pares.flatMap((p) => [p.a, p.b]));
	return {escena, lente, mover: (t) => {
		const CORTE = 92;
		const k = frena(t / 60);
		const q = suave((t - CORTE) / 100);
		const m = mez3([60, 50, 0], [-22, 2, 0], k);
		mirar(lente, v3(mez(60, -44, k) + q * 40, mez(-560, -235, k) + q * 6, mez(820, 485, k) - q * 14), m, 36, 0.575, 0);
		pin.forEach(({an, r, i}) => {
			const v = suave((t - 24 - i * 3) / 14);
			r.material.opacity = v * (1 - 0.45 * q);
			const u = ((t + i * 13) % 50) / 50;
			an.scale.setScalar(2 + u * 9);
			(an.material as THREE.MeshBasicMaterial).opacity = (1 - u) * v;
		});
		campos.forEach(({o, color}, i) => {
			const v = frena((t - (i % 2 ? 50 : 30) - (i % 13)) / 10);
			o.scale.setScalar(Math.max(0.001, v * (1 + 0.12 * Math.sin(t * 0.2 + i))));
			(o.material as THREE.MeshBasicMaterial).color.copy(color).multiplyScalar(conocidos.has(i) ? 1 + q : 1 - 0.86 * suave((t - CORTE - 8) / 24));
		});
		pares.forEach((p, i) => p.dibujar(suave((t - CORTE - 14 - i * 11) / 22)));
		return {nivel: 0.05, bruma: 0.0006, techo: 60, brillo: 0.75, exposicion: 1.4};
	}};
};

// ---- 4. Un pedazo de campo cortado: el aviso se arma por partes ----
const LB = 92; // lado del bloque
export const BLOQUE = {hectareas: 130, tiene: 188, agua: 240};
export const eBloque = (): Escena => {
	const {escena, lente, dir} = nueva([-0.7, 0.45, 0.62], mezcla(C.solClaro, C.naranja, 0.25), 3.4, 0.35, 120, [0, 0, 20]);
	reflejos(escena, 0.12);
	const b = new THREE.Group();
	escena.add(b);
	// Tapa con pasto y capas de tierra a la vista
	const tapa = terreno({lotes: false, color: mezcla(C.monte, C.ladrillo, 0.3)}).material as THREE.Material;
	poner(b, new THREE.BoxGeometry(LB, LB, 3), tapa, 0, 0, -1.5);
	const capas: [number, string][] = [[7, mezcla(C.ladrillo, C.tinta, 0.62)], [8, mezcla(C.ladrillo, C.tinta, 0.25)], [7, mezcla(C.ladrillo, C.arena, 0.3)]];
	let z = -3;
	for (const [h, c] of capas) {
		z -= h;
		poner(b, new THREE.BoxGeometry(LB, LB, h), terreno({lotes: false, color: c}).material as THREE.Material, 0, 0, z + h / 2);
	}
	const napa = new THREE.Mesh(new THREE.BoxGeometry(LB - 0.4, LB - 0.4, 6), new THREE.MeshStandardMaterial({color: mezcla(C.monte, C.blanco, 0.3), roughness: 0.12, metalness: 0.2, emissive: mezcla(C.monte, C.blanco, 0.6), emissiveIntensity: 0}));
	napa.position.z = z - 3;
	b.add(napa);
	poner(b, new THREE.BoxGeometry(LB, LB, 5), terreno({lotes: false, color: mezcla(C.tinta, C.gris, 0.4)}).material as THREE.Material, 0, 0, z - 8.5);
	const pasto = copias(mata(8, 1.9, YUYO, 0.9), Array.from({length: 1500}, (_, i) => [(az(i, 91) - 0.5) * (LB - 3), (az(i, 92) - 0.5) * (LB - 3), 0.5 + 0.6 * az(i, 93)]));
	b.add(pasto);
	const c = cerco(b, LB, 15, C.naranja, 4, 0.7);
	// Cuadrícula de hectáreas: se cuentan solas, sin decir un número que no tenemos
	const N = 6;
	const celdas = Array.from({length: N * N}, (_, i) => {
		const w = LB / N;
		const g = new THREE.Group();
		g.position.set(-LB / 2 + w * ((i % N) + 0.5), -LB / 2 + w * (Math.floor(i / N) + 0.5), 1);
		const rel = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.9, w - 0.9), halo(C.naranja, 0.5));
		const mar = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => v3((x * (w - 0.9)) / 2, (y * (w - 0.9)) / 2, 0.1))), new THREE.LineBasicMaterial({color: C.sol, transparent: true}));
		mar.material.color.multiplyScalar(2.4);
		g.add(rel, mar);
		b.add(g);
		return {rel, mar, g};
	});
	// Lo que tiene
	const salta = (o: THREE.Object3D, x: number, y: number, e: number, giro: number) => {
		o.position.set(x, y, 0);
		o.rotation.z = giro;
		b.add(o);
		return {o, e};
	};
	const mo = molino();
	const tanque = new THREE.Group();
	poner(tanque, new THREE.CylinderGeometry(6.5, 6.5, 4, 40, 1, true).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({color: mezcla(C.arena, C.gris, 0.35), side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4}), 0, 0, 2);
	const agua = poner(tanque, new THREE.CylinderGeometry(6.4, 6.4, 0.3, 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({color: mezcla(C.monte, C.blanco, 0.55), roughness: 0.04, metalness: 0.6, emissive: mezcla(C.monte, C.blanco, 0.6), emissiveIntensity: 0.25}), 0, 0, 3);
	agua.castShadow = false;
	const galpon = new THREE.Group();
	caja(galpon, 24, 15, 9, 0, 0, 0, mezcla(C.arena, C.gris, 0.35));
	const techo = poner(galpon, new THREE.CylinderGeometry(8.4, 8.4, 25, 28, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), mat(C.hondo, {roughness: 0.4, metalness: 0.3}), 0, 0, 8);
	techo.scale.z = 0.5;
	const porton = new THREE.Mesh(new THREE.PlaneGeometry(9, 7).rotateX(Math.PI / 2), luzPura(C.solClaro, 2.4));
	porton.position.set(0, -7.7, 3.6);
	galpon.add(porton);
	const geoA = arbolMonte(1700, 9, 0.9);
	const arboles = [[34, 30, 0.62], [23, 37, 0.5], [38, 14, 0.5], [12, 34, 0.42]].map(([x, y, e], i) => {
		const o = new THREE.Mesh(geoA, vegetal());
		o.castShadow = o.receiveShadow = true;
		return salta(o, x, y, e, i * 1.7);
	});
	const trigal = copias(mata(8, 5, TRIGO, 0.4), Array.from({length: 1300}, (_, i) => [(az(i, 94) - 0.5) * 42, (az(i, 95) - 0.5) * 34, 0.7 + 0.4 * az(i, 96)]));
	const cosas = [salta(galpon, -24, 27, 1, 0.1), ...arboles, salta(trigal, 20, -24, 1, 0), salta(casa(C.blanco, C.hondo), 0, 14, 0.62, 0.3), salta(mo, -28, -12, 0.95, 0.35), salta(tanque, -15, -22, 0.9, 0)];
	// Perforación hasta la napa, por el frente del bloque
	const px = -28;
	const cano = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1, 12).rotateX(Math.PI / 2).translate(0, 0, -0.5), luzPura(mezcla(C.blanco, C.solClaro, 0.4), 1.1));
	cano.position.set(px, -LB / 2 - 0.6, 0);
	b.add(cano);
	const gotas = Array.from({length: 7}, () => {
		const o = new THREE.Mesh(new THREE.SphereGeometry(1.25, 14, 10), luzPura(C.blanco, 3));
		b.add(o);
		return o;
	});
	const lampara = new THREE.PointLight(mezcla(C.blanco, C.monte, 0.25), 0, 160, 1.4);
	lampara.position.set(0, -LB / 2 - 16, z - 6);
	escena.add(lampara);
	return {escena, lente, mover: (t, dur) => {
		const {hectareas: h, tiene, agua: ag} = BLOQUE;
		const sube = frena(t / 46);
		b.position.z = mez(-26, 0, sube) + 0.9 * Math.sin(t * 0.05);
		const q = suave((t - ag + 12) / 30);
		const giro = ((-38 + (t / dur) * 62) * Math.PI) / 180;
		const d = mez(mez(330, 262, frena(t / 120)), 300, q);
		const el = mez(mez(0.5, 0.62, suave((t - 60) / 80)), 0.2, q);
		const m = v3(mez(0, -5, q), 0, mez(4, 2, q));
		const g2 = mez(giro, -0.16, q);
		mirar(lente, v3(Math.sin(g2) * Math.cos(el) * d, -Math.cos(g2) * Math.cos(el) * d, Math.sin(el) * d).add(m), m, 42, mez(0.64, 0.66, q));
		c(suave((t - 30) / 60));
		celdas.forEach(({rel, mar, g}, i) => {
			const v = t - h - 2 - i * 1.25;
			g.visible = v > 0 && t < tiene + 22;
			const sale = 1 - suave((t - tiene) / 20);
			(rel.material as THREE.MeshBasicMaterial).opacity = (0.25 + 1.6 * Math.exp(-Math.max(0, v) * 0.16)) * sale;
			mar.material.opacity = sale;
		});
		cosas.forEach(({o, e}, i) => {
			const v = tope((t - tiene - i * 3.5) / 15) - 1;
			o.scale.setScalar(e * Math.max(0.001, 1 + 2.4 * v ** 3 + 1.4 * v ** 2));
		});
		mo.userData.girar(t * 1.6);
		const baja = suave((t - ag + 4) / 20);
		cano.scale.z = Math.max(0.001, -(z - 3) * baja);
		cano.visible = baja > 0;
		gotas.forEach((o, i) => {
			const v = ((t * 0.9 + i * 5) % 35) / 35;
			o.visible = t > ag + 14;
			o.position.set(px, -LB / 2 - 0.8, mez(z - 3, 1, v));
		});
		const na = suave((t - ag - 12) / 14);
		(napa.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.42 * na * (1 + 0.12 * Math.sin(t * 0.3));
		lampara.intensity = 420 * na;
		return {sol: dir, nivel: 0.02, horizonte: mezcla(C.tinta, C.ladrillo, 0.5), bruma: 0.0002, techo: 30, foco: d, apertura: 5, brillo: 0.75, exposicion: 1.05};
	}};
};

// ---- 5. Alambrado, bien de cerca ----
export const eAlambrado = (): Escena => {
	const {escena, lente, dir} = nueva([0.3, 1, 0.16], mezcla(C.naranja, C.solClaro, 0.35), 5, 0.55, 90, [20, 20, 0]);
	reflejos(escena, 0.25);
	escena.add(terreno({lotes: false}));
	const madera = terreno({lotes: false, color: mezcla(C.ladrillo, C.tinta, 0.35)}).material as THREE.Material;
	for (let i = -2; i < 14; i++) {
		const p = poner(escena, new THREE.CylinderGeometry(1.15, 1.35, 27, 14, 6).rotateX(Math.PI / 2), madera, i * 26, az(i + 5, 3) * 0.8, 13);
		p.rotation.set((az(i + 3, 1) - 0.5) * 0.08, (az(i + 3, 2) - 0.5) * 0.08, i);
	}
	const metal = new THREE.MeshStandardMaterial({color: mezcla(C.arena, C.gris, 0.3), roughness: 0.28, metalness: 0.9});
	const puas: THREE.BufferGeometry[] = [];
	const hilos: THREE.BufferGeometry[] = [];
	for (const h of [7, 12.5, 18, 23.5]) {
		for (const f of [0, Math.PI]) {
			const pt = Array.from({length: 700}, (_, i) => {
				const x = -30 + i * 0.36;
				const cae = -0.55 * Math.sin((Math.PI * ((((x % 26) + 26) % 26) / 26)));
				return v3(x, -1.5 + 0.11 * Math.cos(x * 2.2 + f), h + cae + 0.11 * Math.sin(x * 2.2 + f));
			});
			hilos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt), 1600, 0.1, 6));
		}
		for (let x = -28; x < 215; x += 5.2) {
			const cae = -0.55 * Math.sin((Math.PI * ((((x % 26) + 26) % 26) / 26)));
			puas.push(new THREE.TorusGeometry(0.24, 0.1, 6, 14).rotateY(Math.PI / 2).translate(x, -1.5, h + cae), new THREE.TorusGeometry(0.24, 0.1, 6, 14).rotateY(Math.PI / 2).translate(x + 0.24, -1.5, h + cae));
			for (const [a, s] of [[0.7, 1], [0.7, -1], [-0.8, 1], [-0.8, -1]]) puas.push(new THREE.ConeGeometry(0.1, 1.15, 6).translate(0, 0.6, 0).rotateX(a + (s < 0 ? Math.PI : 0)).rotateZ(0.25 * s).translate(x + 0.12, -1.5, h + cae));
		}
	}
	for (const g of [hilos, puas]) {
		const o = new THREE.Mesh(mergeGeometries(g), metal);
		o.castShadow = true;
		escena.add(o);
	}
	escena.add(copias(mata(9, 8, TRIGO, 0.6), Array.from({length: 2600}, (_, i) => [-60 + az(i, 101) * 420, 12 + az(i, 102) * 190, 0.7 + 0.7 * az(i, 103)])));
	escena.add(copias(arbolMonte(1300, 4, 1.5), Array.from({length: 24}, (_, i) => [-200 + i * 26, 330 + az(i, 104) * 40, 1.3 + az(i, 105)])));
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		const x = mez(-4, 12, k);
		mirar(lente, v3(x - 9, -25, mez(15, 17.5, k)), v3(x + 13, 0, 17), 46, 0.6, -0.03);
		return {sol: dir, nivel: 0.62, disco: 30, bruma: 0.0016, techo: 50, horizonte: mezcla(C.ladrillo, C.naranja, 0.35), foco: 32, apertura: 17, exposicion: 0.95, brillo: 0.85};
	}};
};

// ---- 6. El monte, con el sol entre los árboles ----
export const eMonte = (): Escena => {
	const {escena, lente, dir} = nueva([0.12, 1, 0.2], mezcla(C.naranja, C.solClaro, 0.45), 5, 0.4, 260, [0, 120, 0]);
	escena.add(terreno({lotes: false, color: mezcla(C.monte, C.ladrillo, 0.55)}));
	[2, 6, 11].forEach((s, k) => {
		const d: [number, number, number][] = [];
		for (let i = 0; i < 60; i++) {
			const x = (az(i, 110 + k) - 0.5) * 520;
			const y = 10 + az(i, 120 + k) * 460;
			if (Math.abs(x) < 17 + y * 0.03) continue; // picada por donde entra la cámara
			d.push([x, y, 1.25 + 0.9 * az(i, 130 + k)]);
		}
		escena.add(copias(arbolMonte(3200, s, 0.75), d));
	});
	escena.add(copias(mata(11, 7, YUYO, 0.9), Array.from({length: 2600}, (_, i) => {
		const x = (az(i, 141) - 0.5) * 220;
		return [x + Math.sign(x) * 7, -50 + az(i, 142) * 300, 0.5 + 0.9 * az(i, 143)];
	})));
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		mirar(lente, v3(mez(-5, 3, k), mez(-105, -48, k), mez(9, 13, k)), v3(4, 90, 25), 30, 0.62);
		return {sol: dir, nivel: 0.7, disco: 26, bruma: 0.0052, techo: 60, horizonte: mezcla(C.ladrillo, C.naranja, 0.25), foco: 120, apertura: 5, exposicion: 0.95, brillo: 0.9};
	}};
};

// ---- 7. De las calles del pueblo al paraje ----
const DG = [-60.909, -27.682];
const U = 11000; // unidades por grado
const metros = ([a, b]: number[]): [number, number] => [(a - DG[0]) * COSLAT * U, (b - DG[1]) * U];
const RUTA = new THREE.CatmullRomCurve3([[0, 0], [36, 78], [70, 150], [62, 250], [130, 330], [205, 390], [236, 500]].map(([x, y]) => v3(x, y, 2)));
export const RUTA_FIN = RUTA.getPoint(1);
export const PARAJE = {sale: 4, llega: 54};
// Coordenadas de la punta de la ruta, para el contador en pantalla.
export const coordenadas = (t: number) => {
	const p = RUTA.getPointAt(suave((t - PARAJE.sale) / (PARAJE.llega - PARAJE.sale)));
	return {lat: DG[1] + p.y / U, lng: DG[0] + p.x / (COSLAT * U)};
};
export const eParaje = async (): Promise<Escena> => {
	const calles = await (await fetch(staticFile('data/calles.geojson'))).json();
	const {escena, lente} = nueva([-0.6, 0.5, 0.35], mezcla(C.solClaro, C.blanco, 0.5), 0.55, 0.18, 900, [100, 250, 0]);
	const piso = terreno({ocioso: false});
	piso.scale.setScalar(1);
	escena.add(piso);
	const pos: number[] = [];
	const luces: V3[] = [];
	for (const f of calles.features) {
		if (f.properties.t !== 'dugraty') continue;
		const ls: number[][][] = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
		for (const l of ls) {
			const q = l.map(metros);
			for (let i = 0; i < q.length - 1; i++) {
				pos.push(...q[i], 1.2, ...q[i + 1], 1.2);
				const n = Math.floor(Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]) / 6);
				for (let j = 0; j < n; j++) if (Math.hypot(...q[i]) < 260) luces.push([mez(q[i][0], q[i + 1][0], j / n), mez(q[i][1], q[i + 1][1], j / n), 2]);
			}
		}
	}
	const m = new THREE.LineBasicMaterial({transparent: true, opacity: 0.85});
	m.color.set(C.naranja).multiplyScalar(0.9);
	escena.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), m));
	const fo = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 6, 5), luzPura(C.solClaro, 5), luces.length);
	const mt = new THREE.Matrix4();
	luces.forEach((p, i) => fo.setMatrixAt(i, mt.makeTranslation(...p)));
	escena.add(fo);
	escena.add(copias(arbolMonte(300, 3, 2.2), cortinas(5).filter(([x, y]) => Math.hypot(x, y) > 230 && !RUTA.getPoints(60).some((q) => Math.hypot(q.x - x, q.y - y) < 40)), false));
	const geo = new THREE.TubeGeometry(RUTA, 260, 1.5, 7);
	const total = geo.index!.count;
	const ruta = new THREE.Mesh(geo, luzPura(C.naranja, 5));
	escena.add(ruta);
	const cab = new THREE.Mesh(new THREE.SphereGeometry(3.4, 16, 12), luzPura(C.solClaro, 16));
	escena.add(cab);
	const lote = new THREE.Group();
	lote.position.copy(RUTA_FIN).add(v3(0, 62, 0));
	escena.add(lote);
	const c = cerco(lote, 116, 34, C.naranja, 3.4, 2);
	const n = rotulo('Coronel Du Graty', 25);
	n.position.set(0, -20, 34);
	escena.add(n);
	return {escena, lente, mover: (t, dur) => {
		const v = suave((t - PARAJE.sale) / (PARAJE.llega - PARAJE.sale));
		const p = RUTA.getPointAt(v);
		geo.setDrawRange(0, Math.floor((total / 42) * v) * 42);
		cab.position.copy(p);
		cab.visible = v < 1;
		const s = RUTA.getPointAt(suave((t - PARAJE.sale + 2) / (PARAJE.llega - PARAJE.sale + 8)));
		c(suave((t - PARAJE.llega + 6) / 24));
		n.material.opacity = 1 - suave((t - 26) / 16);
		mirar(lente, v3(s.x - mez(50, 90, t / dur), s.y - mez(330, 250, t / dur), mez(360, 270, t / dur)), v3(s.x, s.y + 24, 0), 34, 0.63);
		return {nivel: 0.07, bruma: 0.0016, techo: 50, horizonte: mezcla(C.gris, C.ladrillo, 0.4), exposicion: 1.25, brillo: 0.95};
	}};
};

// ---- 8. De todos lados llegan los que buscan ----
export const eEncuentran = (): Escena => {
	const {escena, lente} = nueva([-0.5, 0.6, 0.45], mezcla(C.solClaro, C.blanco, 0.5), 0.6, 0.2, 700, [0, 60, 0]);
	escena.add(terreno());
	escena.add(copias(arbolMonte(420, 3, 2.1), cortinas(5)));
	escena.add(copias(mata(14, 5, YUYO, 0.8), Array.from({length: 420}, (_, i) => [(az(i, 61) - 0.5) * (L - 30), (az(i, 62) - 0.5) * (L - 30), 0.9 + az(i, 63)])));
	const c = cerco(escena, L - CAM - 4, 46, C.naranja, 4.5, 2.4);
	// El radar del logo, en luz, sobre el campo
	const radar = new THREE.Group();
	for (const [n, r, e, col] of [[10, 47, 5.8, C.sol], [6, 30, 7.4, C.naranja]] as const) for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2 + (n === 6 ? 0 : Math.PI / 2);
		const o = new THREE.Mesh(new THREE.SphereGeometry(e, 20, 14), luzPura(col, 1.7));
		o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
		o.scale.y = 0.35;
		radar.add(o);
	}
	const centro = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), luzPura(C.blanco, 2.6));
	centro.scale.y = 0.35;
	radar.add(centro);
	escena.add(radar);
	const foco = new THREE.PointLight(C.naranja, 0, 900, 1.3);
	foco.position.set(0, 0, 90);
	escena.add(foco);
	const ondas = [0, 1, 2].map(() => {
		const o = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 90), halo(C.sol, 1.6));
		o.position.z = 3;
		escena.add(o);
		return o;
	});
	const h = L / 2;
	// Vehículos por los caminos: desde, dirección, dónde frena
	const vs = ([[-760, -h, 1, 0, 560], [820, -h, -1, 0, 600], [-h, 900, 0, -1, 700], [h, -640, 0, 1, 440], [h, 980, 0, -1, 900], [-h, -560, 0, 1, 330], [-980, h, 1, 0, 800], [1020, h, -1, 0, 830]] as const).map(([x, y, dx, dy, lar], i) => {
		const g = camioneta([C.hondo, C.blanco, C.monte][i % 3]);
		g.scale.setScalar(2.1);
		g.rotation.z = Math.atan2(dy, dx);
		faros(g, 14.6, [-3.8, 3.8], 6, 0.9, 60, i < 5);
		for (const l of [-4, 4]) {
			const r = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), luzPura(C.hondo, 9));
			r.position.set(-14.8, l, 6);
			g.add(r);
		}
		escena.add(g);
		return {g, x, y, dx, dy, lar, i};
	});
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		const a = mez(-0.5, 0.12, k);
		const d = mez(640, 760, k);
		mirar(lente, v3(Math.sin(a) * d, -Math.cos(a) * d, mez(330, 500, k)), v3(0, 10, 22), 33, 0.64);
		c(1);
		const s = frena((t + 4) / 26);
		radar.scale.setScalar(s * 1.55);
		radar.position.z = mez(40, 118, s) + 3 * Math.sin(t * 0.08);
		radar.rotation.z = a;
		radar.children.forEach((o, i) => ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(i < 10 ? C.sol : i < 16 ? C.naranja : C.blanco).multiplyScalar(0.95 + 0.3 * Math.sin(t * 0.2 - i)));
		foco.intensity = 4200 * s;
		ondas.forEach((o, i) => {
			const u = ((t + i * 20) % 60) / 60;
			o.scale.setScalar(30 + u * 620);
			(o.material as THREE.MeshBasicMaterial).opacity = (1 - u) ** 1.5;
		});
		vs.forEach(({g, x, y, dx, dy, lar, i}) => {
			const v = frena((t + 14 - i * 2) / (dur + 6)) * lar;
			g.position.set(x + dx * v, y + dy * v, 0.4);
		});
		return {nivel: 0.09, bruma: 0.0013, techo: 60, horizonte: mezcla(C.gris, C.ladrillo, 0.45), estrellas: 0.5, exposicion: 1.2, brillo: 0.85};
	}};
};

// ---- 9. El contrato ----
const FIRMA = new THREE.CatmullRomCurve3([[-9, 0], [-7.6, 3.6], [-6.6, 5.2], [-6.5, 1], [-7.2, -2.4], [-5.2, 0.4], [-4, 1.6], [-3.6, -0.6], [-2.4, 1.4], [-1.6, -0.7], [-0.6, 1.5], [0.4, 3.9], [0.5, -0.5], [1.7, 1.2], [2.6, -0.6], [4, 1.5], [5, -0.3], [7.6, 0.8], [10.4, 0.2], [3, -2.3], [-5, -2.6]].map(([x, y]) => v3(x * 0.62, y * 0.62, 0)));
export const eContrato = (): Escena => {
	const {escena, lente, luz} = nueva([-0.62, 0.62, 0.5], mezcla(C.solClaro, C.naranja, 0.22), 3.2, 0.16, 46, [0, 0, 0]);
	reflejos(escena, 0.13);
	luz.shadow.radius = 6;
	const mesa = new THREE.MeshStandardMaterial({color: mezcla(C.ladrillo, C.tinta, 0.58), roughness: 0.42});
	mesa.onBeforeCompile = (s) => {
		s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
		s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
`).replace('#include <color_fragment>', 'float tabla = floor(vW.y / 15.0); float ve = vn(vec2(vW.x * 0.045 + tabla * 9.0, vW.y * 1.1 + 2.0 * vn(vW.xy * 0.06))) * 0.6 + vn(vec2(vW.x * 0.16, vW.y * 5.0)) * 0.4; diffuseColor.rgb *= 0.55 + 0.9 * ve; diffuseColor.rgb *= 0.25 + 0.75 * smoothstep(0.0, 0.22, abs(fract(vW.y / 15.0) - 0.5) * -15.0 + 7.5);');
	};
	const m = poner(escena, new THREE.PlaneGeometry(600, 600), mesa);
	m.castShadow = false;
	// Hoja: título y renglones. Los datos quedan en blanco a propósito.
	const cv = document.createElement('canvas');
	cv.width = 1536;
	cv.height = 2172;
	const x = cv.getContext('2d')!;
	x.fillStyle = C.blanco;
	x.fillRect(0, 0, cv.width, cv.height);
	x.fillStyle = C.tinta;
	x.textAlign = 'center';
	x.font = '800 104px Manrope';
	x.fillText('CONTRATO', 768, 250);
	x.font = '800 60px Manrope';
	x.fillText('de arrendamiento', 768, 335);
	x.fillStyle = C.hondo;
	x.fillRect(668, 375, 200, 8);
	x.textAlign = 'left';
	['Partes', 'Campo', 'Superficie', 'Plazo', 'Precio y forma de pago'].forEach((t, i) => {
		const y = 500 + i * 235;
		x.fillStyle = C.tinta;
		x.font = '700 46px Inter';
		x.fillText(t, 170, y);
		x.fillStyle = mezcla(C.gris, C.blanco, 0.62);
		for (let k = 0; k < 3; k++) x.fillRect(170, y + 40 + k * 42, (k === 2 ? 0.45 + 0.3 * az(i, 4) : 0.96 + 0.04 * az(i, k)) * 1196, 13);
	});
	x.fillStyle = C.tinta;
	for (const a of [170, 866]) x.fillRect(a, 1920, 500, 5);
	x.font = '500 38px Inter';
	x.fillText('Dueño del campo', 260, 1975);
	x.fillText('Quien arrienda', 970, 1975);
	const map = new THREE.CanvasTexture(cv);
	map.colorSpace = THREE.SRGBColorSpace;
	map.anisotropy = 16;
	const papel = new THREE.Group();
	for (let i = 2; i >= 0; i--) {
		const geo = new THREE.PlaneGeometry(42, 59.4, 24, 24);
		const p = geo.attributes.position;
		for (let k = 0; k < p.count; k++) p.setZ(k, 1.3 * tope((p.getX(k) - 12) / 9) ** 2 * tope((p.getY(k) + 6) / 36));
		geo.computeVertexNormals();
		const h = poner(papel, geo, new THREE.MeshStandardMaterial({map: i ? null : map, color: i ? C.arena : C.blanco, roughness: 0.85}), i * 0.5, -i * 0.3, 0.45 - i * 0.14);
		h.rotation.z = -i * 0.035;
	}
	escena.add(papel);
	const FX = 9.6, FY = -20.6; // sobre la línea de la derecha
	const trazo = new THREE.TubeGeometry(FIRMA, 400, 0.13, 5);
	const tinta = new THREE.Mesh(trazo, new THREE.MeshStandardMaterial({color: mezcla(C.tinta, C.monte, 0.15), roughness: 0.4}));
	tinta.scale.z = 0.2;
	tinta.position.set(FX, FY, 0.5);
	papel.add(tinta);
	const total = trazo.index!.count;
	const lap = new THREE.Group();
	const laca = new THREE.MeshPhysicalMaterial({color: C.tinta, roughness: 0.18, clearcoat: 1});
	const oro = new THREE.MeshStandardMaterial({color: C.sol, roughness: 0.22, metalness: 1});
	const tor = (pts: [number, number][], mm: THREE.Material) => poner(lap, new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), 40).rotateX(Math.PI / 2), mm);
	tor([[0.02, 0], [0.14, 0.3], [0.42, 1.9], [0.5, 2.1]], oro);
	tor([[0.5, 2.1], [0.72, 3], [0.88, 7], [0.95, 13]], laca);
	tor([[1, 13], [1.02, 13.7], [1, 14]], oro);
	tor([[0.98, 14], [0.98, 25], [0.8, 27.4], [0, 28]], laca);
	const clip = caja(lap, 0.34, 0.3, 9, 0, -1.2, 17.6, C.sol);
	clip.material = oro;
	lap.rotation.set(0.62, 0.5, 0, 'ZYX');
	papel.add(lap);
	const vela = new THREE.PointLight(C.naranja, 900, 190, 1.6);
	vela.position.set(-36, 34, 24);
	escena.add(vela);
	return {escena, lente, mover: (t, dur) => {
		const k = suave(t / dur);
		const v = suave((t - 46) / 62);
		trazo.setDrawRange(0, Math.floor((total / 30) * v) * 30);
		const p = FIRMA.getPointAt(v);
		const lejos = 1 - suave((t - 26) / 18) + suave((t - 110) / 16) * 0.5;
		lap.position.set(FX + p.x + lejos * 7, FY + p.y - lejos * 3, 0.55 + lejos * 6);
		const a = mez3([0, 4, 0], [4, -15, 0], suave((t - 6) / 60));
		mirar(lente, mez3([-22, -58, 62], [-9, -58, 31], k), a, 38, 0.64, mez(-0.08, 0.02, k));
		const foco = lente.position.distanceTo(mez3([0, 8, 0], [FX, FY, 0], suave((t - 6) / 46)));
		return {nivel: 0.03, bruma: 0, foco, apertura: 24, exposicion: 0.8, brillo: 0.5};
	}};
};

// ---- 10. La tranquera abierta al atardecer ----
export const eTranquera = (): Escena => {
	const {escena, lente, dir} = nueva([0.03, 1, 0.105], mezcla(C.naranja, C.solClaro, 0.3), 4.6, 0.55, 260, [0, 60, 0]);
	const g0 = terreno({ocioso: false});
	g0.position.x = -L / 2; // el camino queda derecho al sol
	const cuerpo = new THREE.Group();
	cuerpo.add(g0);
	escena.add(terreno({lotes: false, color: mezcla(C.ladrillo, C.tinta, 0.2)}));
	const madera = terreno({lotes: false, color: mezcla(C.ladrillo, C.tinta, 0.5)}).material as THREE.Material;
	const palo = (g: THREE.Object3D, w: number, d: number, h: number, x: number, y: number, z: number) => poner(g, new THREE.BoxGeometry(w, d, h), madera, x, y, z + h / 2);
	for (const l of [-1, 1]) {
		palo(escena, 5, 5, 36, l * 38, 0, 0);
		for (let i = 1; i < 14; i++) palo(escena, 2.6, 2.6, 22 + az(i, l + 3) * 2, l * (38 + i * 20), az(i, 5) * 2, 0);
		for (const z of [6, 12, 18]) barra(escena, [l * 38, 0, z], [l * 310, 0, z], 0.22, C.arena);
	}
	const hojas = [-1, 1].map((l) => {
		const h = new THREE.Group();
		for (const z of [4, 10, 16, 22]) palo(h, 35, 1.4, 2.4, -l * 17.5, 0, z);
		for (const x of [1.4, 33.6]) palo(h, 2.4, 1.8, 22, -l * x, 0, 3);
		barra(h, [-l * 2, 0, 5], [-l * 33, 0, 23], 0.9, C.ladrillo);
		h.position.set(l * 36, 0, 0);
		escena.add(h);
		return h;
	});
	// Camino de tierra hacia el sol
	const via = new THREE.Mesh(new THREE.PlaneGeometry(56, 3000), terreno({lotes: false, color: mezcla(C.arena, C.ladrillo, 0.5)}).material as THREE.Material);
	via.position.set(0, 1200, 0.25);
	via.receiveShadow = true;
	escena.add(via);
	escena.add(copias(mata(10, 11, TRIGO, 0.45), Array.from({length: 5200}, (_, i) => {
		const l = i % 2 ? 1 : -1;
		return [l * (36 + az(i, 151) * 330), 14 + az(i, 152) * 420, 0.8 + 0.6 * az(i, 153)];
	})));
	escena.add(copias(mata(10, 5, YUYO, 0.9), Array.from({length: 900}, (_, i) => {
		const l = i % 2 ? 1 : -1;
		return [l * (32 + az(i, 154) * 150), -90 + az(i, 155) * 88, 0.5 + 0.8 * az(i, 156)];
	})));
	escena.add(copias(arbolMonte(1500, 5, 1.4), Array.from({length: 40}, (_, i) => {
		const l = i % 2 ? 1 : -1;
		return [l * (120 + i * 17 + az(i, 157) * 12), 640 + az(i, 158) * 80, 1.6 + az(i, 159) * 0.9];
	})));
	const mo = molino();
	mo.scale.setScalar(2.2);
	mo.position.set(-104, 190, 0);
	escena.add(mo);
	const p = persona(mezcla(C.hondo, C.tinta, 0.3), C.tinta);
	p.userData.brazo.rotation.set(0, 2.85, 0);
	poner(p, new THREE.CylinderGeometry(3.6, 3.7, 0.35, 32).rotateX(Math.PI / 2), mat(C.tinta), 0, 0, 16.2);
	poner(p, new THREE.CylinderGeometry(1.7, 2.1, 2, 24).rotateX(Math.PI / 2), mat(C.tinta), 0, 0, 17.2);
	p.scale.set(1.75, 1.75, 2.05);
	p.position.set(-19, -14, 0);
	p.rotation.z = Math.PI + 0.1;
	escena.add(p);
	const ca = camioneta(C.hondo);
	ca.scale.setScalar(2.2);
	ca.rotation.z = -Math.PI / 2;
	faros(ca, 14.6, [-3.8, 3.8], 6, 0.8, 50);
	escena.add(ca);
	const po = polvo(escena, 20, mezcla(C.naranja, C.arena, 0.4), 44);
	const dondeC = (t: number) => 520 - 330 * frena(t / 170);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		const cierre = suave((t - 88) / 56);
		hojas.forEach((h, i) => (h.rotation.z = (i ? -1 : 1) * 1.35 * suave((t - 4) / 60)));
		p.rotation.y = 0.012 * Math.sin(t * 0.12);
		ca.position.set(9, dondeC(t), 0.3);
		po(t, 60, (n) => [9, dondeC(n) + 34, 5], 0.16);
		mo.userData.girar(t);
		mirar(lente, v3(mez(16, 2, k), mez(-175, -165, k) - cierre * 45, mez(24, 30, k) + cierre * 12), v3(mez(2, 0, k), 60, mez(30, 32, k)), 32, mez(0.66, 0.76, cierre));
		return {sol: dir, nivel: mez(0.7, 0.34, cierre), disco: 34, bruma: 0.0013, techo: 60, horizonte: mezcla(C.ladrillo, C.naranja, 0.4), foco: 165, apertura: 4, exposicion: 0.95, brillo: 0.9} as Partial<Aire>;
	}};
};
