// Piezas 3D de "Comprar un terreno sin sorpresas". Mismos ejes que piezas.ts: el frente mira hacia -y.
import * as THREE from 'three';
import contorno from '../public/data/chaco-contorno.json';
import pueblos from '../public/data/pueblos.json';
import {C, mezcla} from './marca';
import {arbol, auto, caja, cartel, cartelVenta, casa, mat, poner} from './piezas';
import {PASTO, TIERRA, alambrado, en, persona} from './piezasCampo';
import {LOTEOS} from './piezasLoteos';
import {barra, parada, telefono} from './piezasVenta';

// Piso de cada escena: un pedazo de pasto con tierra abajo. Sin `suelo`, los objetos se apoyan directo en el fondo.
const placa = (w: number, d: number, r: number, h: number) => {
	const f = new THREE.Shape();
	f.absarc(w / 2 - r, d / 2 - r, r, 0, Math.PI / 2);
	f.absarc(-w / 2 + r, d / 2 - r, r, Math.PI / 2, Math.PI);
	f.absarc(-w / 2 + r, -d / 2 + r, r, Math.PI, Math.PI * 1.5);
	f.absarc(w / 2 - r, -d / 2 + r, r, Math.PI * 1.5, Math.PI * 2);
	return new THREE.ExtrudeGeometry(f, {depth: h, bevelEnabled: false, curveSegments: 12});
};
const base = (suelo?: string) => {
	const g = new THREE.Group();
	const s = new THREE.Group();
	g.add(s);
	if (suelo) {
		poner(g, placa(104, 78, 11, 5), mat(TIERRA));
		poner(g, placa(104, 78, 11, 1.6), mat(suelo), 0, 0, 5);
		s.position.z = 6;
	}
	return {g, s};
};

const METAL = mezcla(C.gris, C.arena, 0.55);
const ASFALTO = mezcla(C.gris, C.arena, 0.3);
const LOTE = mezcla(PASTO, C.solClaro, 0.5);
const RENGLON = mezcla(C.gris, C.arena, 0.6);
const AGUA = mezcla(C.monte, C.blanco, 0.45);
const tope = (x: number) => Math.min(1, Math.max(0, x));
const brota = (x: number) => {
	const t = tope(x) - 1;
	return Math.max(0.001, 1 + 2.7 * t * t * t + 1.7 * t * t);
};

type Dibujo = (x: CanvasRenderingContext2D, w: number, h: number) => void;
const lamina = (w: number, h: number, dibujar: Dibujo, transparente = false) => {
	const c = document.createElement('canvas');
	c.width = Math.round(w * 24);
	c.height = Math.round(h * 24);
	const x = c.getContext('2d')!;
	if (!transparente) {
		x.fillStyle = C.blanco;
		x.fillRect(0, 0, c.width, c.height);
	}
	x.textAlign = 'center';
	x.textBaseline = 'middle';
	dibujar(x, c.width, c.height);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 8;
	return new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({map: tex, transparent: transparente}));
};
const escribir = (x: CanvasRenderingContext2D, texto: string, cx: number, cy: number, letra: number, ancho: number, color: string) => {
	x.font = `800 ${letra}px Manrope`;
	x.font = `800 ${letra * Math.min(1, ancho / x.measureText(texto).width)}px Manrope`;
	x.fillStyle = color;
	x.fillText(texto, cx, cy);
};
const renglones = (x: CanvasRenderingContext2D, w: number, desde: number, n: number, paso = 62) => {
	x.fillStyle = RENGLON;
	for (let i = 0; i < n; i++) x.fillRect(w * 0.12, desde + i * paso, w * (i % 3 === 2 ? 0.45 : 0.76), 20);
};
// Hoja parada con franja de color y título; la base la sostiene.
const hoja = (w: number, h: number, titulo: string, color: string, dibujar: Dibujo) => {
	const g = new THREE.Group();
	parada(g, w + 2.4, h + 2.4, 2, 2, 0, 1, color);
	const l = lamina(w, h, (x, a, b) => {
		x.fillStyle = color;
		x.fillRect(0, 0, a, 210);
		escribir(x, titulo, a / 2, 112, 150, a * 0.88, C.blanco);
		dibujar(x, a, b);
	});
	l.position.set(0, -1.2, 1 + (h + 2.4) / 2);
	g.add(l);
	caja(g, w * 0.8, 8, 1.6, 0, 0, 0, C.ladrillo);
	return g;
};
const tilde = (r = 6, color: string = C.monte) => {
	const g = new THREE.Group();
	poner(g, new THREE.CylinderGeometry(r, r, 1.8, 40), mat(color));
	const k = r / 6;
	barra(g, [-2.8 * k, -1.3, 0], [-0.8 * k, -1.3, -2.4 * k], 0.75 * k, C.blanco);
	barra(g, [-0.8 * k, -1.3, -2.4 * k], [3 * k, -1.3, 2.4 * k], 0.75 * k, C.blanco);
	return g;
};
const plano: Dibujo = (x, w, h) => {
	const p: [number, number][] = [[0.2, 0.33], [0.74, 0.29], [0.8, 0.72], [0.16, 0.76]];
	x.fillStyle = C.solClaro;
	x.strokeStyle = C.hondo;
	x.lineWidth = 14;
	x.beginPath();
	p.forEach(([a, b], i) => (i ? x.lineTo(a * w, b * h) : x.moveTo(a * w, b * h)));
	x.closePath();
	x.fill();
	x.stroke();
	x.fillStyle = C.hondo;
	for (const [a, b] of p) x.fillRect(a * w - 20, b * h - 20, 40, 40);
	x.fillStyle = C.monte;
	x.beginPath();
	x.moveTo(w * 0.48, h * 0.42);
	x.lineTo(w * 0.55, h * 0.58);
	x.lineTo(w * 0.48, h * 0.545);
	x.lineTo(w * 0.41, h * 0.58);
	x.fill();
	escribir(x, 'N', w * 0.48, h * 0.63, 76, 200, C.monte);
	x.fillStyle = RENGLON;
	x.fillRect(w * 0.12, h * 0.85, w * 0.5, 20);
	x.fillRect(w * 0.12, h * 0.9, w * 0.34, 20);
};
const escritura: Dibujo = (x, w, h) => {
	renglones(x, w, 290, 7);
	x.fillStyle = C.sol;
	x.beginPath();
	x.arc(w * 0.74, h * 0.84, 78, 0, 7);
	x.fill();
	x.fillStyle = C.hondo;
	x.beginPath();
	x.arc(w * 0.74, h * 0.84, 48, 0, 7);
	x.fill();
	x.fillRect(w * 0.12, h * 0.88, w * 0.36, 8);
};
const cubo = (texto: string, lado = 19) => {
	const g = new THREE.Group();
	poner(g, new THREE.BoxGeometry(lado, lado, lado), mat(C.hondo, {roughness: 0.45}));
	for (let i = 0; i < 4; i++) {
		const cara = new THREE.Group();
		const t = cartel(texto, lado - 1, lado - 1, C.hondo, C.blanco);
		t.position.y = -lado / 2 - 0.2;
		cara.add(t);
		cara.rotation.z = (i * Math.PI) / 2;
		g.add(cara);
	}
	return g;
};
const terreno = (g: THREE.Object3D, w: number, d: number) => {
	const l = new THREE.Group();
	caja(l, w, d, 0.5, 0, 0, 0.6, LOTE);
	alambrado(l, [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2]], 7);
	for (const a of [-1, 1]) for (const b of [-1, 1]) caja(l, 1.6, 1.6, 11, (a * w) / 2, (b * d) / 2, 0, C.hondo);
	g.add(l);
	return l;
};
const gota = (r: number) => {
	const p = [[0, -r], [r * 0.7, -r * 0.7], [r, 0], [r * 0.75, r * 0.7], [r * 0.3, r * 1.5], [0, r * 2.1]].map(([a, b]) => new THREE.Vector2(a, b));
	return new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(24).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y)), 28).rotateX(Math.PI / 2), mat(AGUA, {roughness: 0.2}));
};
const foco = () => {
	const g = new THREE.Group();
	const vidrio = mat(METAL, {roughness: 0.3});
	poner(g, new THREE.SphereGeometry(8, 32, 24), vidrio, 0, 0, 14);
	poner(g, new THREE.CylinderGeometry(5.6, 3.6, 6, 28).rotateX(Math.PI / 2), vidrio, 0, 0, 7);
	for (let i = 0; i < 3; i++) poner(g, new THREE.CylinderGeometry(3.7, 3.7, 1.2, 24).rotateX(Math.PI / 2), mat(C.gris), 0, 0, 3.6 - i * 1.7);
	const rayos = new THREE.Group();
	rayos.position.z = 14;
	for (let i = 0; i < 7; i++) {
		const a = ((i - 3) / 6) * Math.PI * 1.25;
		barra(rayos, [Math.sin(a) * 11.5, 0, Math.cos(a) * 11.5], [Math.sin(a) * 16, 0, Math.cos(a) * 16], 0.9, C.hondo);
	}
	g.add(rayos);
	const [apagado, prendido] = [new THREE.Color(mezcla(C.gris, C.arena, 0.7)), new THREE.Color(C.sol)];
	g.userData.prender = (k: number) => {
		vidrio.color.lerpColors(apagado, prendido, tope(k));
		vidrio.emissive.set(C.sol).multiplyScalar(0.45 * tope(k));
		rayos.scale.setScalar(brota(k));
	};
	return g;
};

// 1. ¿Vas a comprar un terreno?
const mComprar = () => {
	const {g, s} = base(PASTO);
	const l = terreno(s, 62, 44);
	l.position.set(6, 7, 0);
	en(l, cartelVenta('EN VENTA'), 2, 8, 1.8);
	const p = persona(C.hondo, C.monte, true);
	en(s, p, -34, -19, 2.1, 0.2);
	en(s, arbol(1.5), -39, 24);
	const q = cubo('?', 15);
	s.add(q);
	g.userData.mover = (t: number) => {
		p.userData.saludar(t);
		q.position.set(28, -17, 14 + Math.sin(t * 0.14) * 1.6);
		q.rotation.z = -0.25 + t * 0.03;
	};
	return g;
};

// 2. Las tres cosas: papeles, deudas y servicios
export const PASO_TRES = 14; // cuadros entre una y otra
export const PRIMERA = 20;
const mTres = () => {
	const {g, s} = base();
	const papel = hoja(20, 27, 'TÍTULO', C.hondo, (x, w) => renglones(x, w, 290, 5, 60));
	const boleta = hoja(20, 27, 'DEUDA', C.ladrillo, (x, w, h) => {
		renglones(x, w, 270, 2, 60);
		escribir(x, '$', w / 2, h * 0.76, 250, w, C.hondo);
	});
	const luz = foco();
	luz.userData.prender(1);
	const cosas = [papel, boleta, luz].map((o, i) => {
		const x = (i - 1) * 32;
		const alto = 12;
		caja(s, 27, 24, alto, x, 2, 0, [C.naranja, C.sol, C.naranja][i]);
		const n = cartel(String(i + 1), 13, 11, [C.naranja, C.sol, C.naranja][i], C.tinta);
		n.position.set(x, -10.3, alto / 2);
		s.add(n);
		const c = new THREE.Group();
		c.position.set(x, 3, alto);
		if (i === 2) en(c, luz, 0, 0, 1.25);
		else c.add(o);
		s.add(c);
		return c;
	});
	g.userData.mover = (t: number) =>
		cosas.forEach((c, i) => {
			const k = (t - PRIMERA - i * PASO_TRES) / 10;
			c.scale.setScalar(brota(k));
			c.rotation.z = 0.12 * Math.sin(t * 0.08 + i);
		});
	return g;
};

// 3. Título y mensura
const mTitulo = () => {
	const {g, s} = base();
	const hs = [hoja(35, 46, 'TÍTULO', C.hondo, escritura), hoja(35, 46, 'MENSURA', C.monte, plano)];
	hs.forEach((h, i) => en(s, h, i ? 24 : -22, 12, 1, i ? -0.1 : 0.1));
	const ts = hs.map((h) => {
		const t = tilde(7);
		t.position.set(15, -3.4, 5);
		h.add(t);
		return t;
	});
	const p = persona(C.naranja, C.monte, true);
	en(s, p, 0, -24, 1.7);
	g.userData.mover = (t: number) => {
		p.userData.saludar(t);
		hs.forEach((h, i) => h.scale.setScalar(brota((t - i * 14) / 10)));
		ts.forEach((k, i) => k.scale.setScalar(brota((t - 24 - i * 16) / 9)));
	};
	return g;
};

// 4. El boleto no es lo mismo que el título
export const DISTINTO = 58; // cuadro propio en que aparece el "no es igual"
const mBoleto = () => {
	const {g, s} = base();
	const b = hoja(33, 44, 'BOLETO', C.ladrillo, (x, w, h) => {
		escribir(x, 'de compraventa', w / 2, 285, 90, w * 0.84, C.tinta);
		renglones(x, w, 380, 6);
		x.fillStyle = C.tinta;
		x.fillRect(w * 0.1, h * 0.9, w * 0.34, 8);
		x.fillRect(w * 0.56, h * 0.9, w * 0.34, 8);
	});
	const t = hoja(33, 44, 'TÍTULO', C.hondo, escritura);
	s.add(b, t);
	const n = new THREE.Group();
	poner(n, new THREE.CylinderGeometry(10.5, 10.5, 3, 48), mat(C.tinta));
	for (const z of [-2.6, 2.6]) barra(n, [-5.4, -2, z], [5.4, -2, z], 1.1, C.blanco);
	barra(n, [-3.4, -2.4, -6.6], [3.4, -2.4, 6.6], 1.1, C.sol);
	n.position.set(1, -10, 25);
	s.add(n);
	g.userData.mover = (q: number) => {
		const k = tope((q - DISTINTO + 12) / 12);
		const e = k * k * (3 - 2 * k);
		b.position.set(-25 * e, 4 + 6 * e, 0);
		b.rotation.z = 0.1 * e;
		t.position.set(27, 10, 0);
		t.rotation.z = -0.1;
		t.scale.setScalar(brota((q - DISTINTO) / 10));
		n.scale.setScalar(brota((q - DISTINTO - 7) / 10));
	};
	return g;
};

// 5. Las deudas: boletas que se apilan sobre el terreno
const mDeudas = () => {
	const {g, s} = base(PASTO);
	const l = terreno(s, 74, 50);
	l.position.y = 4;
	const hs = [[-24, 14, 0.16], [22, 15, -0.14], [-2, 5, 0]].map(([x, y, r], i) => {
		const h = hoja(24, 32, 'DEUDA', [C.naranja, C.hondo, C.ladrillo][i], (c, w, b) => {
			renglones(c, w, 270, 3, 60);
			escribir(c, '$', w / 2, b * 0.76, 270, w, C.hondo);
		});
		en(s, h, x, y, 1.1, r);
		return h;
	});
	en(s, persona(C.monte, C.hondo, true), 30, -24, 1.7, -0.2);
	g.userData.mover = (t: number) =>
		hs.forEach((h, i) => {
			const k = tope((t - 4 - i * 8) / 9);
			h.visible = k > 0;
			h.position.z = 1.2 + (1 - k * k) * 45;
		});
	return g;
};

// 6. Impuestos municipales y provinciales al día
const mImpuestos = () => {
	const {g, s} = base();
	const hs = ['MUNICIPAL', 'PROVINCIAL'].map((n, i) => {
		const h = hoja(37, 46, n, i ? C.monte : C.hondo, (x, w) => {
			escribir(x, 'Impuesto', w / 2, 290, 96, w * 0.7, C.tinta);
			renglones(x, w, 390, 8, 70);
		});
		en(s, h, i ? 24 : -22, 10, 1, i ? -0.1 : 0.1);
		const sello = lamina(33, 15, (x, w, a) => {
			x.fillStyle = C.blanco;
			x.strokeStyle = C.monte;
			x.lineWidth = 26;
			x.beginPath();
			x.roundRect(20, 20, w - 40, a - 40, 50);
			x.fill();
			x.stroke();
			escribir(x, 'AL DÍA', w / 2, a / 2 + 8, 200, w * 0.78, C.monte);
		}, true);
		sello.rotation.y = 0.2;
		h.add(sello);
		return {h, sello};
	});
	g.userData.mover = (t: number) =>
		hs.forEach(({h, sello}, i) => {
			h.scale.setScalar(brota((t - i * 12) / 10));
			const k = tope((t - 50 - i * 16) / 7);
			sello.visible = k > 0;
			sello.scale.setScalar(2.2 - 1.2 * k);
			sello.position.set(0, -2 - (1 - k) * 22, 18);
		});
	return g;
};

// 7. Se va el que vendió y la deuda queda atada al terreno
const mQueda = () => {
	const {g, s} = base(PASTO);
	const l = terreno(s, 70, 46);
	l.position.set(4, 7, 0);
	en(l, cartelVenta('VENDIDO'), -12, 12, 1.55);
	const bola = new THREE.Group();
	poner(bola, new THREE.SphereGeometry(13, 48, 32), mat(C.tinta, {roughness: 0.35}), 0, 0, 13);
	const letra = cartel('DEUDA', 24, 9, C.hondo, C.blanco);
	letra.position.set(0, -14, 13);
	bola.add(letra);
	caja(bola, 25, 1, 10, 0, -13.2, 8, C.hondo);
	en(s, bola, 25, 0);
	caja(s, 3, 3, 8, -8, -8, 0.6, C.hondo);
	for (let i = 0; i < 6; i++) {
		const e = poner(s, new THREE.TorusGeometry(2.1, 0.65, 10, 24), mat(METAL, {roughness: 0.35}), -6 + i * 3.4, -8 + i * 0.9, 2.6);
		e.rotation.x = i % 2 ? Math.PI / 2 : 0.25;
	}
	const p = persona(C.sol, C.ladrillo, true);
	en(s, p, -16, -24, 1.9);
	g.userData.mover = (t: number) => {
		// Camina hacia la izquierda y se va de la maqueta.
		const k = tope((t - 10) / 44);
		p.position.x = -8 - 36 * k;
		p.position.z = k > 0 && k < 1 ? Math.abs(Math.sin(t * 0.4)) * 1.3 : 0;
		p.rotation.z = k > 0 ? -0.75 : 0;
		p.scale.setScalar(1.9 * Math.max(0.001, 1 - tope((t - 48) / 7)));
		p.userData.saludar(t);
		bola.position.z = 0.8 + 26 * (1 - tope(t / 9)) ** 2;
	};
	return g;
};

// 8. La luz llega por los postes hasta la casa
export const PRENDE = 46;
const mLuz = () => {
	const {g, s} = base(PASTO);
	caja(s, 98, 11, 0.5, 0, -29, 0.3, mezcla(C.arena, C.ladrillo, 0.2));
	const c = casa(C.blanco, C.hondo);
	en(s, c, 20, 8, 1.45);
	const ventanas = [-7.5, 7.5].map((x) => poner(c, new THREE.BoxGeometry(4.9, 0.4, 4.3), new THREE.MeshBasicMaterial({color: C.sol}), x, -9.7, 6.3));
	const postes: [number, number][] = [[-43, -16], [-14, -16]];
	for (const [x, y] of postes) {
		barra(s, [x, y, 0], [x, y, 44], 1.2, C.ladrillo);
		caja(s, 13, 1.6, 1.6, x, y, 39, C.ladrillo);
		for (const l of [-5, 5]) caja(s, 1.6, 1.6, 2.4, x + l, y, 40.6, C.blanco);
	}
	const cable = (a: number[], b: number[], cae: number) => {
		const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - cae];
		const k = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...m), new THREE.Vector3(...b));
		poner(s, new THREE.TubeGeometry(k, 24, 0.45, 8), mat(C.tinta));
		return k;
	};
	const tramos = [cable([-38, -16, 43], [-9, -16, 43], 9), cable([-9, -16, 43], [8, 0, 22], 5)];
	const chispa = poner(s, new THREE.SphereGeometry(2.4, 20, 16), new THREE.MeshBasicMaterial({color: C.sol}));
	const f = foco();
	en(s, f, 20, 6, 1.05);
	f.position.z = 34;
	en(s, arbol(1.4), 43, 26);
	en(s, arbol(1.1), -36, 22);
	g.userData.mover = (t: number) => {
		const k = tope((t - 16) / (PRENDE - 16)) * 2;
		chispa.visible = k > 0 && k < 2;
		chispa.position.copy(tramos[k < 1 ? 0 : 1].getPoint(k < 1 ? k : k - 1));
		const on = (t - PRENDE) / 8;
		f.userData.prender(on);
		ventanas.forEach((v) => (v.visible = on > 0));
	};
	return g;
};

// 9. Agua de red o perforación
export const PERFORA = 44; // cuadro propio en que aparece la perforadora
const mAgua = () => {
	const {g, s} = base(PASTO);
	const red = new THREE.Group();
	barra(red, [0, 8, 0], [0, 8, 30], 2.6, METAL);
	poner(red, new THREE.SphereGeometry(3.6, 24, 18), mat(METAL, {roughness: 0.35}), 0, 8, 30);
	barra(red, [0, 8, 30], [0, -8, 30], 2.6, METAL);
	poner(red, new THREE.SphereGeometry(2.6, 24, 18), mat(METAL, {roughness: 0.35}), 0, -8, 30);
	barra(red, [0, -8, 30], [0, -8, 25], 2.6, METAL);
	barra(red, [0, 0, 30], [0, 0, 37], 1.1, METAL);
	barra(red, [-6, 0, 37], [6, 0, 37], 1.5, C.hondo);
	caja(red, 22, 18, 5, 0, -8, 0, C.hondo);
	caja(red, 19, 15, 0.4, 0, -8, 5, AGUA);
	const gotas = [0, 1].map(() => {
		const o = gota(2.2);
		red.add(o);
		return o;
	});
	en(s, red, -26, 10, 1.1);
	const r1 = cartelVenta('DE RED');
	en(s, r1, -26, -24, 0.95);
	const per = new THREE.Group();
	for (const a of [-1, 1]) for (const b of [-1, 1]) barra(per, [a * 13, b * 10, 0], [a * 2, b * 2, 52], 1.1, C.hondo);
	for (const [z, k] of [[14, 0.77], [28, 0.55], [41, 0.33]]) {
		for (const b of [-1, 1]) barra(per, [-13 * k, b * 10 * k, z], [13 * k, b * 10 * k, z], 0.7, C.naranja);
		for (const a of [-1, 1]) barra(per, [a * 13 * k, -10 * k, z], [a * 13 * k, 10 * k, z], 0.7, C.naranja);
	}
	caja(per, 7, 7, 3, 0, 0, 51, C.tinta);
	const mecha = new THREE.Group();
	barra(mecha, [0, 0, 0], [0, 0, 44], 1.2, METAL);
	for (let i = 0; i < 9; i++) caja(mecha, 7, 1.4, 1, 0, 0, 1 + i * 2.6, METAL).rotation.z = i * 0.7;
	per.add(mecha);
	poner(per, new THREE.CylinderGeometry(5, 9, 3, 28).rotateX(Math.PI / 2), mat(TIERRA), 0, 0, 1.5);
	const rocio = Array.from({length: 8}, () => {
		const o = poner(per, new THREE.SphereGeometry(1.1, 10, 8), mat(TIERRA));
		return o;
	});
	en(s, per, 25, 10, 1);
	const r2 = cartelVenta('PERFORACIÓN');
	en(s, r2, 25, -24, 1.15);
	g.userData.mover = (t: number) => {
		gotas.forEach((o, i) => {
			const k = ((t + i * 9) % 18) / 18;
			o.position.set(0, -8, 22 - 16 * k * k);
		});
		const e = brota((t - PERFORA) / 11);
		per.scale.setScalar(e);
		r2.scale.setScalar(1.15 * e);
		mecha.rotation.z = t * 0.45;
		mecha.position.z = 4 - 5 * tope((t - PERFORA - 8) / 40);
		rocio.forEach((o, i) => {
			const k = ((t * 1.1 + i * 5) % 20) / 20;
			const a = i * 2.4;
			o.position.set(Math.cos(a) * (4 + 9 * k), Math.sin(a) * (4 + 9 * k), 2 + 30 * k * (1 - k));
		});
	};
	return g;
};

// 10. La misma calle, mitad asfalto y mitad ripio
const mCalle = () => {
	const {g, s} = base(PASTO);
	const RIPIO = mezcla(C.arena, C.ladrillo, 0.3);
	caja(s, 49, 30, 1, -24.5, -8, 0, ASFALTO);
	caja(s, 49, 30, 1, 24.5, -8, 0, RIPIO);
	for (let i = 0; i < 4; i++) caja(s, 7, 1.3, 0.2, -43 + i * 12, -8, 1, C.blanco);
	for (const y of [7.6, -23.6]) caja(s, 49, 1.6, 2, -24.5, y, 0, C.blanco);
	const azar = (i: number) => (Math.sin(i * 127.1) * 43758.5) % 1;
	for (let i = 0; i < 90; i++) {
		const r = 0.6 + Math.abs(azar(i + 300)) * 0.9;
		poner(s, new THREE.IcosahedronGeometry(r, 0), mat([METAL, C.arena, mezcla(C.ladrillo, C.arena, 0.4)][i % 3]), 2 + Math.abs(azar(i + 1)) * 45, -22 + Math.abs(azar(i + 100)) * 28, 1.2);
	}
	en(s, cartelVenta('ASFALTO'), -25, 22, 1.35);
	en(s, cartelVenta('RIPIO'), 25, 22, 1.35);
	const a = auto(C.hondo);
	en(s, a, 0, -14, 1.15);
	const polvo = Array.from({length: 7}, () => {
		const o = poner(s, new THREE.SphereGeometry(2.6, 14, 10), new THREE.MeshStandardMaterial({color: mezcla(C.arena, C.ladrillo, 0.15), transparent: true, opacity: 0.6}));
		o.castShadow = false;
		return o;
	});
	g.userData.mover = (t: number) => {
		const x = -33 + 66 * tope((t - 6) / 66);
		const ripio = x > 0;
		a.position.set(x, -14, 1 + (ripio ? Math.abs(Math.sin(t * 1.3)) * 1.1 : 0));
		a.rotation.y = ripio ? 0.035 * Math.sin(t * 1.7) : 0;
		polvo.forEach((o, i) => {
			const k = ((t + i * 2.4) % 17) / 17;
			const px = x - 15 - k * 13;
			o.visible = px > 1;
			o.position.set(px, -14 + 6 * Math.sin(i * 2.2), 3 + k * 8);
			o.scale.setScalar(0.5 + k);
		});
	};
	return g;
};

// 11. En la escribanía
const mEscribano = () => {
	const {g, s} = base();
	for (const x of [-33, 33]) caja(s, 3, 3, 40, x, 26, 0, C.ladrillo);
	caja(s, 74, 3, 15, 0, 25, 37, C.monte);
	const t = cartel('ESCRIBANÍA', 72, 13.4, C.monte, C.blanco);
	t.position.set(0, 23.3, 44.5);
	s.add(t);
	const e = persona(C.tinta, C.gris, true);
	en(s, e, 0, 12, 2.2);
	const mesa = new THREE.Group();
	caja(mesa, 62, 20, 2.6, 0, 0, 15, C.ladrillo);
	for (const x of [-26, 26]) caja(mesa, 6, 17, 15, x, 0, 0, mezcla(C.ladrillo, C.tinta, 0.25));
	caja(mesa, 46, 1.4, 11, 0, 5, 3, mezcla(C.ladrillo, C.tinta, 0.15));
	const papel = new THREE.Group();
	caja(papel, 20, 14, 0.5, 0, 0, 0, C.blanco);
	for (let i = 0; i < 4; i++) caja(papel, i === 3 ? 8 : 15, 0.9, 0.2, i === 3 ? -3.5 : 0, 4.4 - i * 2.6, 0.5, RENGLON);
	papel.position.set(-14, -1, 17.6);
	mesa.add(papel);
	const lapicera = new THREE.Group();
	barra(lapicera, [0, 0, 0], [5, 2, 11], 0.8, C.hondo);
	mesa.add(lapicera);
	const sello = new THREE.Group();
	poner(sello, new THREE.CylinderGeometry(3.4, 3.4, 3, 28).rotateX(Math.PI / 2), mat(C.hondo), 0, 0, 1.5);
	poner(sello, new THREE.CylinderGeometry(1.2, 1.6, 6, 20).rotateX(Math.PI / 2), mat(C.tinta), 0, 0, 6);
	poner(sello, new THREE.SphereGeometry(2.2, 20, 16), mat(C.tinta), 0, 0, 9.4);
	mesa.add(sello);
	en(s, mesa, 0, -6);
	const ps = [persona(C.naranja, C.monte, true), persona(C.sol, C.ladrillo, true)];
	en(s, ps[0], -41, -19, 1.9, 0.45);
	en(s, ps[1], 41, -19, 1.9, -0.45);
	const ok = tilde(8);
	s.add(ok);
	g.userData.mover = (q: number) => {
		e.userData.saludar(q);
		lapicera.position.set(-18 + 5 * Math.sin(q * 0.35) + tope(q / 60) * 5, -4 + Math.cos(q * 0.7), 18.4);
		const k = Math.max(0, Math.sin((q - 40) * 0.16));
		sello.position.set(16, -1, 17.6 + (q > 40 ? k * 6 : 0));
		ok.position.set(27, 6, 31 + Math.sin(q * 0.12));
		ok.scale.setScalar(brota((q - 58) / 10));
	};
	return g;
};

// 12. Compartilo
const mCompartir = () => {
	const {g, s} = base();
	const f = telefono();
	en(s, f, 0, 10, 0.98);
	const ps = [persona(C.naranja, C.monte, true), persona(C.monte, C.hondo, true)];
	en(s, ps[0], -34, -16, 2, 0.25);
	en(s, ps[1], 34, -16, 2, -0.25);
	// El dibujo de compartir: tres puntos unidos.
	const c = new THREE.Group();
	poner(c, new THREE.CylinderGeometry(11, 11, 3, 48), mat(C.hondo));
	const pts: [number, number][] = [[-4.6, 0], [4, 5], [4, -5]];
	for (const [x, z] of pts) {
		poner(c, new THREE.SphereGeometry(2.3, 20, 16), mat(C.blanco), x, -2.2, z);
		barra(c, [-4.6, -2.2, 0], [x + 0.01, -2.2, z], 0.8, C.blanco);
	}
	s.add(c);
	const vuelan = Array.from({length: 6}, (_, i) => {
		const o = new THREE.Group();
		parada(o, 9, 11, 1.4, 1, 0, 0, i % 2 ? C.sol : C.blanco);
		caja(o, 7, 0.4, 4, 0, -0.8, 5.4, i % 2 ? C.hondo : C.naranja);
		caja(o, 6, 0.4, 1, 0, -0.8, 2.6, RENGLON);
		s.add(o);
		return o;
	});
	g.userData.mover = (t: number) => {
		f.userData.chatear(t + 10);
		ps.forEach((p, i) => p.userData.saludar(t + i * 9));
		c.position.set(0, -4, 34);
		c.scale.setScalar(brota((t - 14) / 10) * (1 + 0.05 * Math.sin(t * 0.3)));
		vuelan.forEach((o, i) => {
			const k = tope((t - 26 - i * 5) / 24);
			const l = i % 2 ? 1 : -1;
			o.visible = k > 0 && k < 1;
			o.position.set(l * (8 + 32 * k), -6, 32 + 58 * k * (1 - k) - 4 * k);
			o.rotation.y = l * 0.3 * k;
			o.scale.setScalar(Math.min(1, k * 5, (1 - k) * 5));
		});
	};
	return g;
};

// Portada de "Uno": las hojas y la lupa, sin la plataforma de los videos anteriores.
const mPapeles = () => {
	const g = LOTEOS.papeles();
	g.children[0].visible = false; // plataforma
	g.children[1].children[0].visible = false; // vereda
	g.children[1].position.z = 0;
	return g;
};

// Portada de "Tres": luz, agua y calle
const mServicios = () => {
	const {g, s} = base();
	const f = foco();
	f.userData.prender(1);
	const a = new THREE.Group();
	const go = gota(12);
	go.castShadow = true;
	go.position.z = 12;
	a.add(go);
	const c = new THREE.Group();
	caja(c, 26, 2.5, 40, 0, 0, 0, ASFALTO);
	for (let i = 0; i < 3; i++) caja(c, 2.4, 0.4, 8, 0, -1.4, 3 + i * 13, C.blanco);
	for (const l of [-1, 1]) caja(c, 1.4, 0.4, 40, l * 11, -1.4, 0, C.blanco);
	c.rotation.x = -0.25;
	const cosas = [f, a, c].map((o, i) => {
		const h = new THREE.Group();
		h.add(o);
		h.position.set((i - 1) * 33, i === 1 ? -8 : 4, 0);
		s.add(h);
		return h;
	});
	f.scale.setScalar(1.55);
	g.userData.mover = (t: number) =>
		cosas.forEach((o, i) => {
			o.scale.setScalar(brota((t - 3 - i * 5) / 10));
			o.position.z = 2 + 2.5 * Math.sin(t * 0.13 + i * 1.6);
			o.rotation.z = 0.22 * Math.sin(t * 0.09 + i);
		});
	return g;
};

// Cierre: la provincia en relieve y los pueblos del sudoeste
const mChaco = () => {
	const g = new THREE.Group();
	const [lng0, lat0, k] = [-60.75, -26.1, 25];
	const xy = ([a, b]: number[]) => new THREE.Vector2((a - lng0) * k * Math.cos((26.5 * Math.PI) / 180), (b - lat0) * k);
	const f = new THREE.Shape((contorno as number[][]).map(xy));
	poner(g, new THREE.ExtrudeGeometry(f, {depth: 7, bevelEnabled: false}), [mat(C.naranja), mat(C.hondo)] as unknown as THREE.Material);
	const pines = pueblos.map((p) => {
		const o = new THREE.Group();
		const e = new THREE.Group();
		poner(e, new THREE.SphereGeometry(2.3, 24, 18), mat(C.blanco, {roughness: 0.4}), 0, 0, 7.4);
		poner(e, new THREE.ConeGeometry(1.7, 6, 20).rotateX(-Math.PI / 2), mat(C.blanco), 0, 0, 3);
		o.add(e);
		const v = xy([p.lng, p.lat]);
		o.position.set(v.x, v.y, 7);
		g.add(o);
		return o;
	});
	g.userData.mover = (t: number) =>
		pines.forEach((o, i) => {
			const q = tope((t - 12 - i * 3) / 9);
			o.visible = q > 0;
			o.position.z = 7 + (1 - q * q) * 40;
			const w = Math.max(0, t - 21 - i * 3);
			o.scale.z = 1 + 0.35 * Math.sin(w * 0.7) * Math.exp(-w * 0.18);
		});
	return g;
};

export const REVISAR = {chaco: mChaco, servicios: mServicios, comprar: mComprar, tres: mTres, papeles: mPapeles, titulo: mTitulo, boleto: mBoleto, deudas: mDeudas, impuestos: mImpuestos, queda: mQueda, luz: mLuz, agua: mAgua, calle: mCalle, escribano: mEscribano, compartir: mCompartir};
