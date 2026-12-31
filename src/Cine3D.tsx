// Cine nocturno: cada toma es su propia escena 3D y un revelado final (bruma, sol, brillo, desenfoque, grano) las empareja.
import {useLayoutEffect, useRef} from 'react';
import {useDelayRender} from 'remotion';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {ALTO, ANCHO} from './camara';
import {fuentesListas} from './fuentes';
import {C, mezcla} from './marca';

export type Aire = {
	sol: [number, number, number]; // de dónde viene la luz (también dónde se ve el disco)
	disco: number; // brillo del disco del sol, 0 = no se ve
	cenit: string; horizonte: string; resplandor: string; // cielo
	nivel: number; // brillo general del cielo
	bruma: number; // densidad
	techo: number; // altura a la que se corta la bruma
	estrellas: number;
	foco: number; // distancia en foco
	apertura: number; // píxeles de desenfoque, 0 = todo nítido
	brillo: number;
	exposicion: number;
	vineta: number; // oscuro en los bordes
	abre: number; // exposición con que arranca la toma: menos de 1 abre desde oscuro, más de 1 desde un golpe de luz
	nubes: number; // 0 = nubes a contraluz, 1 = nubes blancas de día
	ao: number; // sombra suave en rincones y al pie de las cosas, 0 = no se calcula
	aoR: number; // hasta qué distancia llega, en unidades de la escena
};
export const AIRE: Aire = {
	sol: [0.2, 1, 0.12], disco: 0, cenit: C.tinta, horizonte: mezcla(C.tinta, C.ladrillo, 0.5), resplandor: C.naranja, nivel: 0.25,
	bruma: 0.0012, techo: 40, estrellas: 0, foco: 200, apertura: 0, brillo: 0.7, exposicion: 1, vineta: 0.95, abre: 0.25, nubes: 0, ao: 0, aoR: 8,
};
export type Escena = {escena: THREE.Scene; lente: THREE.PerspectiveCamera; mover: (t: number, dur: number) => Partial<Aire>};
export type TomaCine = {f: number; id: string; crear: () => Escena | Promise<Escena>; t0?: number}; // t0: cuadro propio con que arranca, si sigue una escena anterior

// Cámara: posición, punto que mira, lente en mm y en qué alto de la pantalla queda ese punto.
export const mirar = (l: THREE.PerspectiveCamera, pos: THREE.Vector3Like, a: THREE.Vector3Like, mm = 35, cy = 0.62, rol = 0) => {
	l.fov = (2 * Math.atan(18 / mm) * 180) / Math.PI;
	l.position.copy(pos);
	l.lookAt(a.x, a.y, a.z);
	l.rotateZ(rol);
	l.setViewOffset(ANCHO, ALTO, 0, ALTO * (0.5 - cy), ANCHO, ALTO);
};

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const RUIDO = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<4;i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }`;

const pase = (frag: string, u: Record<string, unknown>) =>
	new THREE.ShaderMaterial({vertexShader: VERT, fragmentShader: `precision highp float; varying vec2 vUv;\n${RUIDO}\n${frag}`, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, {value: v}])), depthTest: false, depthWrite: false, toneMapped: false});

const revelador = (r: THREE.WebGLRenderer) => {
	const rt = (e = 1, extra = {}) => new THREE.WebGLRenderTarget(ANCHO / e, ALTO / e, {type: THREE.HalfFloatType, ...extra});
	const crudo = rt(1, {samples: 4});
	crudo.depthTexture = new THREE.DepthTexture(ANCHO, ALTO, THREE.FloatType);
	const conAire = rt();
	const b = [4, 12].map((e) => [rt(e), rt(e)]);
	const rincon = rt(2);
	const rincones = pase(`
uniform sampler2D tD; uniform mat4 inv; uniform vec3 ojo; uniform float radio, foc;
// Siempre el centro de un píxel: entre dos, el redondeo deja rayas en las paredes.
vec3 punto(vec2 u){ vec2 T = vec2(${ANCHO}.0, ${ALTO}.0); u = (floor(u * T) + 0.5) / T; vec4 p = inv * vec4(u * 2.0 - 1.0, texture2D(tD, u).x * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
void main(){
	if (texture2D(tD, vUv).x >= 0.99999) { gl_FragColor = vec4(1.0); return; }
	vec2 px = 1.0 / vec2(${ANCHO}.0, ${ALTO}.0);
	vec2 c = vUv + px * 0.5;
	vec3 w = punto(c), l = punto(c - vec2(px.x, 0.0)), r = punto(c + vec2(px.x, 0.0)), a = punto(c - vec2(0.0, px.y)), b = punto(c + vec2(0.0, px.y));
	vec3 dx = length(r - w) < length(w - l) ? r - w : w - l, dy = length(b - w) < length(w - a) ? b - w : w - a;
	vec3 n = normalize(cross(dx, dy)); float L = length(w - ojo);
	float rp = clamp(radio * foc / L, 3.0, 190.0), o = 0.0;
	float g = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) * 6.2832;
	for (int i = 0; i < 18; i++) {
		float k = (float(i) + 0.5) / 18.0; float an = g + float(i) * 2.39996;
		vec3 v = punto(clamp(c + vec2(cos(an), sin(an)) * k * rp * px, 0.001, 0.999)) - w; float d = length(v);
		o += max(0.0, dot(v, n) / (d + 0.0001) - 0.06) * smoothstep(radio * 1.6, radio * 0.3, d);
	}
	gl_FragColor = vec4(vec3(clamp(1.0 - o / 18.0 * 2.2, 0.0, 1.0)), 1.0);
}`, {tD: crudo.depthTexture, inv: new THREE.Matrix4(), ojo: new THREE.Vector3(), radio: 8, foc: 1});
	const aire = pase(`
uniform sampler2D tA; uniform float ao; uniform sampler2D tC, tD; uniform mat4 inv; uniform vec3 ojo, sol, cenit, horizonte, resplandor; uniform float nivel, bruma, techo, disco, estrellas, nubes, t;
vec3 cielo(vec3 rd){
	float h = max(rd.z, 0.0), s = max(dot(rd, sol), 0.0);
	vec3 c = mix(horizonte, cenit, pow(clamp(h * 1.7, 0.0, 1.0), 0.55)) * nivel;
	c += resplandor * nivel * (pow(s, 6.0) * 0.8 + pow(s, 60.0) * 1.6) * exp(-h * 2.2);
	vec2 q = rd.xy / (h + 0.09);
	float nube = smoothstep(0.46, 0.78, fbm(q * vec2(0.45, 1.5) + t * 0.0012)) * smoothstep(0.0, 0.12, h);
	c = mix(c, mix(c * 0.45 + resplandor * nivel * (0.15 + 1.5 * pow(s, 5.0)), vec3(1.5, 1.47, 1.42) * nivel, nubes), nube * 0.75);
	c += (vec3(1.0, 0.72, 0.36) * disco) * smoothstep(0.99935, 0.99962, s) * (1.0 - 0.5 * nube);
	vec2 e = vec2(atan(rd.x, rd.y), rd.z) * 95.0; vec2 ce = floor(e), fe = fract(e) - 0.5; float he = h21(ce);
	c += estrellas * step(0.86, he) * smoothstep(0.13, 0.0, length(fe - (vec2(h21(ce+3.1), h21(ce+7.7)) - 0.5) * 0.6)) * (0.5 + 0.5 * sin(t * 0.13 + he * 90.0)) * smoothstep(0.03, 0.3, h) * (1.0 - nube);
	return c;
}
void main(){
	float d = texture2D(tD, vUv).x; vec4 s = texture2D(tC, vUv);
	vec4 p = inv * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vec3 w = p.xyz / p.w; vec3 v = w - ojo; float L = length(v); vec3 rd = v / L;
	if (d >= 0.99999) { gl_FragColor = vec4(cielo(rd) + s.rgb, 6000.0); return; }
	if (ao > 0.0) {
		float o = 0.0; for (int i = 0; i < 16; i++) o += texture2D(tA, vUv + (vec2(float(i % 4), float(i / 4)) - 1.5) * 2.0 / vec2(${ANCHO}.0, ${ALTO}.0)).r;
		o = mix(1.0, o / 16.0, ao); s.rgb *= mix(vec3(1.0), vec3(0.80, 0.66, 0.52), 1.0 - o) * o;
	}
	float k = rd.z / techo; float base = exp(-max(ojo.z, 0.0) / techo);
	float od = abs(k * L) < 0.001 ? L * base : base * (1.0 - exp(-clamp(k * L, -20.0, 20.0))) / k;
	float n = 0.0; for (int i = 1; i < 5; i++) { vec3 q = ojo + v * (0.25 * float(i)); n += fbm(q.xy / techo * 0.35 + vec2(t * 0.006, t * 0.002)) * 0.25; }
	float T = exp(-max(od, 0.0) * bruma * mix(0.25, 2.1, smoothstep(0.25, 0.65, n)));
	float sc = max(dot(rd, sol), 0.0);
	vec3 col = (horizonte * 0.75 + resplandor * (0.12 + 1.5 * pow(sc, 5.0))) * nivel;
	gl_FragColor = vec4(s.rgb * T + col * (1.0 - T), L);
}`, {tC: crudo.texture, tD: crudo.depthTexture, tA: rincon.texture, ao: 0, inv: new THREE.Matrix4(), ojo: new THREE.Vector3(), sol: new THREE.Vector3(), cenit: new THREE.Color(), horizonte: new THREE.Color(), resplandor: new THREE.Color(), nivel: 1, bruma: 0, techo: 1, disco: 0, estrellas: 0, nubes: 0, t: 0});
	const corte = pase(`uniform sampler2D tC; void main(){ vec3 c = vec3(0.0); for(int i=0;i<4;i++){ vec2 o = (vec2(float(i%2), float(i/2)) - 0.5) * 2.0 / vec2(${ANCHO}.0, ${ALTO}.0); c += min(texture2D(tC, vUv + o).rgb, vec3(14.0)); } c *= 0.25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.55, 1.5, l), 1.0); }`, {tC: conAire.texture});
	const borroso = pase(`uniform sampler2D tC; uniform vec2 paso; void main(){ vec3 c = vec3(0.0); float s = 0.0; for(int i=-8;i<=8;i++){ float g = exp(-float(i*i) / 26.0); c += texture2D(tC, vUv + paso * float(i)).rgb * g; s += g; } gl_FragColor = vec4(c / s, 1.0); }`, {tC: null, paso: new THREE.Vector2()});
	const fin = pase(`
uniform sampler2D tC, b0, b1; uniform float foco, apertura, brillo, expo, vineta, t;
float coc(float d){ return clamp(abs(d - foco) / max(d, 1.0) * apertura * 2.0, 0.0, apertura); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
void main(){
	vec2 px = 1.0 / vec2(${ANCHO}.0, ${ALTO}.0);
	vec4 c0 = texture2D(tC, vUv); vec3 c = c0.rgb;
	if (apertura > 0.0) {
		float r0 = coc(c0.a), w = 1.0; vec3 s = min(c, vec3(9.0)); float a = h21(gl_FragCoord.xy) * 6.28;
		for (int i = 1; i <= 26; i++) {
			float r = sqrt(float(i) / 26.0) * apertura; a += 2.39996; vec2 o = vec2(cos(a), sin(a)) * r;
			vec4 q = texture2D(tC, vUv + o * px); float cq = q.a > c0.a ? min(coc(q.a), r0) : coc(q.a);
			float m = smoothstep(r - 1.5, r + 1.5, cq + 0.01); s += min(q.rgb, vec3(9.0)) * m; w += m;
		}
		c = s / w;
	}
	c += (texture2D(b0, vUv).rgb * 0.55 + texture2D(b1, vUv).rgb * 0.75) * brillo;
	vec2 u = vUv - vec2(0.5, 0.46); c *= 1.0 - vineta * smoothstep(0.25, 0.95, length(u * vec2(0.95, 1.05)));
	c = aces(c * expo);
	c = mix(c, c * c * (3.0 - 2.0 * c), 0.25);
	c = mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
	c += (h21(gl_FragCoord.xy + fract(t * 0.137) * 311.0) - 0.5) * 0.026;
	gl_FragColor = vec4(c, 1.0);
}`, {tC: conAire.texture, b0: b[0][0].texture, b1: b[1][0].texture, foco: 1, apertura: 0, brillo: 1, expo: 1, vineta: 0.95, t: 0});
	const quad = new FullScreenQuad();
	const dibujar = (m: THREE.ShaderMaterial, a: THREE.WebGLRenderTarget | null) => {
		quad.material = m;
		r.setRenderTarget(a);
		quad.render(r);
	};
	return (e: Escena, a: Aire, t: number) => {
		e.lente.updateMatrixWorld();
		r.setRenderTarget(crudo);
		r.clear();
		r.render(e.escena, e.lente);
		const u = aire.uniforms;
		u.inv.value.copy(e.lente.matrixWorld).multiply(e.lente.projectionMatrixInverse);
		u.ojo.value.copy(e.lente.position);
		u.sol.value.set(...a.sol).normalize();
		for (const k of ['cenit', 'horizonte', 'resplandor'] as const) u[k].value.set(a[k]);
		for (const k of ['nivel', 'bruma', 'techo', 'disco', 'estrellas', 'nubes'] as const) u[k].value = a[k];
		u.t.value = t;
		u.ao.value = a.ao;
		if (a.ao > 0) {
			const v = rincones.uniforms;
			v.inv.value.copy(u.inv.value);
			v.ojo.value.copy(e.lente.position);
			v.radio.value = a.aoR;
			v.foc.value = ALTO / 2 / Math.tan((e.lente.fov * Math.PI) / 360);
			dibujar(rincones, rincon);
		}
		dibujar(aire, conAire);
		dibujar(corte, b[0][0]);
		b.forEach(([x, y], i) => {
			if (i) {
				borroso.uniforms.tC.value = b[0][0].texture;
				borroso.uniforms.paso.value.set(1 / ANCHO, 0);
				dibujar(borroso, x);
			}
			for (let n = 0; n < 2; n++) {
				borroso.uniforms.tC.value = x.texture;
				borroso.uniforms.paso.value.set((n + 1) / x.width, 0);
				dibujar(borroso, y);
				borroso.uniforms.tC.value = y.texture;
				borroso.uniforms.paso.value.set(0, (n + 1) / x.height);
				dibujar(borroso, x);
			}
		});
		Object.assign(fin.uniforms.foco, {value: a.foco});
		Object.assign(fin.uniforms.apertura, {value: a.apertura});
		Object.assign(fin.uniforms.brillo, {value: a.brillo});
		Object.assign(fin.uniforms.expo, {value: a.exposicion});
		Object.assign(fin.uniforms.vineta, {value: a.vineta});
		fin.uniforms.t.value = t;
		dibujar(fin, null);
	};
};

let entorno: THREE.Texture | null = null;
// Reflejos de estudio para los primeros planos.
export const reflejos = (escena: THREE.Scene, nivel: number) => {
	escena.environment = entorno;
	escena.environmentRotation.x = Math.PI / 2;
	escena.environmentIntensity = nivel;
};

export const Cine3D: React.FC<{frame: number; tomas: TomaCine[]; fin: number}> = ({frame, tomas, fin}) => {
	const ref = useRef<HTMLCanvasElement>(null);
	const {delayRender, continueRender, cancelRender} = useDelayRender();
	const motor = useRef<{r: THREE.WebGLRenderer; revelar: ReturnType<typeof revelador>} | null>(null);
	const armadas = useRef(new Map<string, Promise<Escena>>());

	useLayoutEffect(() => {
		let vigente = true;
		const h = delayRender('Revelando el cuadro ' + frame);
		(async () => {
			await fuentesListas;
			if (!motor.current) {
				const r = new THREE.WebGLRenderer({canvas: ref.current!, antialias: false, preserveDrawingBuffer: true});
				r.setPixelRatio(1);
				r.setSize(ANCHO, ALTO, false);
				r.setClearColor(0x000000, 0);
				r.shadowMap.enabled = true;
				r.shadowMap.type = THREE.PCFSoftShadowMap;
				const pm = new THREE.PMREMGenerator(r);
				entorno = pm.fromScene(new RoomEnvironment(), 0.04).texture;
				pm.dispose();
				motor.current = {r, revelar: revelador(r)};
			}
			const i = Math.max(0, tomas.findLastIndex((x) => frame >= x.f));
			const p = tomas[i];
			if (!armadas.current.has(p.id)) armadas.current.set(p.id, Promise.resolve(p.crear()));
			const e = await armadas.current.get(p.id)!;
			if (vigente) {
				const t = frame - p.f;
				const a = {...AIRE, ...e.mover(t + (p.t0 ?? 0), (tomas[i + 1]?.f ?? fin) - p.f + (p.t0 ?? 0))};
				if (i && !p.t0) a.exposicion *= a.abre < 1 ? Math.min(1, a.abre + t * 0.15) : Math.max(1, a.abre - t * 0.12);
				motor.current.revelar(e, a, frame);
			}
			continueRender(h);
		})().catch(cancelRender);
		return () => {
			vigente = false;
			continueRender(h);
		};
	}, [cancelRender, continueRender, delayRender, fin, frame, tomas]);

	return <canvas ref={ref} width={ANCHO} height={ALTO} style={{position: 'absolute', left: 0, top: 0, width: ANCHO, height: ALTO}} />;
};
