// Árbol de Navidad en 3D. Todo el movimiento se calcula en la tarjeta gráfica; aquí solo se arma una vez y se gira.
const VUELTA = Math.PI * 2;
const BASE = -0.6;
const CIMA = 1.16;
const SUELO = -1.16;
const LEJOS = 5.4;
const FOCO = LEJOS / 1.74;
const INCLINA = 0.17;
// Entrada: cuándo cae la estrella, cuánto dura su viaje y hasta dónde se ve hacia arriba si el lienzo no llega al borde.
const CAE = 2.7;
const VIAJE = 0.95;
// Solo una parte de las hojas llega volando; las demás crecen en su rama. Así la entrada no baja los cuadros.
const VUELAN = 0.16;

const mezclar = (a, b, u) => a + (b - a) * u;
const limitar = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
const unitario = ([x, y, z]) => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
const contorno = (h) => (0.86 * (1 - h) ** 0.88 + 0.03) * (h < 0.09 ? 0.8 + 0.2 * Math.sin((h / 0.09) * 1.5708) : 1);

// Siempre el mismo árbol para todo el mundo.
const sorteador = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

const crecer = (detalle) => {
  const azar = sorteador(241226);
  const entre = (a, b) => a + azar() * (b - a);
  const agujas = [];
  const puntas = [];

  const vestir = (origen, dir, lado, largo, caida, h, cuantas, fino) => {
    for (let i = 0; i < cuantas; i++) {
      if (azar() > detalle) continue;
      const s = (i + azar()) / cuantas;
      const p = [origen[0] + dir[0] * s * largo, origen[1] + dir[1] * s * largo + caida * s * s * largo, origen[2] + dir[2] * s * largo];
      const signo = i % 2 ? 1 : -1;
      const sube = entre(-0.55, 0.95);
      const abre = Math.sqrt(1 - Math.min(0.9, sube * sube)) * 0.9;
      const d = unitario([dir[0] * 0.8 + lado[0] * signo * abre, dir[1] * 0.5 + sube, dir[2] * 0.8 + lado[2] * signo * abre]);
      const l = entre(0.05, 0.088) * fino * mezclar(1.1, 0.82, s);
      const radio = Math.hypot(p[0], p[2]);
      const fuera = limitar(radio / contorno(h));
      const n = unitario([p[0] * 0.9 + lado[0] * signo * 0.25, radio * 0.75 + sube * 0.3, p[2] * 0.9 + lado[2] * signo * 0.25]);
      const nieve = sube > 0.3 && azar() < 0.1 + 0.75 * s ? limitar(fuera * 1.6 - 0.6) : 0;
      agujas.push({ a: p, b: [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l], n, ao: fuera ** 1.35, nieve, azar: azar(), h });
    }
  };

  const PISOS = 25;
  for (let k = 0; k < PISOS; k++) {
    const h = k / (PISOS - 0.4);
    const y = mezclar(BASE, CIMA, h);
    const largo = contorno(h) * 1.02;
    const ramas = Math.round(mezclar(15, 5, h ** 0.8));
    for (let r = 0; r < ramas; r++) {
      const angulo = ((r + (k % 2) * 0.5) / ramas) * VUELTA + entre(-0.13, 0.13) + k * 0.7;
      const L = largo * entre(0.88, 1.06);
      const pendiente = mezclar(-0.3, 0.75, h ** 1.4) + entre(-0.09, 0.09);
      const dir = [Math.cos(angulo), pendiente, Math.sin(angulo)];
      const lado = [-Math.sin(angulo), 0, Math.cos(angulo)];
      const origen = [0, y + entre(-0.02, 0.02), 0];
      const caida = 0.2;
      vestir(origen, dir, lado, L, caida, h, Math.round(40 * L + 9), 1);
      for (let t = 0.3; t < 0.95; t += 0.155) {
        for (const signo of [-1, 1]) {
          const p = [dir[0] * t * L, origen[1] + dir[1] * t * L + caida * t * t * L, dir[2] * t * L];
          const abre = angulo + signo * entre(0.75, 1.0);
          const l = L * 0.42 * (1.12 - t * 0.72);
          vestir(p, [Math.cos(abre), pendiente * 0.6 + 0.06, Math.sin(abre)], [-Math.sin(abre), 0, Math.cos(abre)], l, 0.12, h, Math.round(54 * l + 4), 0.86);
        }
      }
      if (k > 0 && k < PISOS - 5) puntas.push({ p: [dir[0] * L * 0.94, origen[1] + (pendiente + caida * 0.94) * L * 0.94 - 0.075, dir[2] * L * 0.94], h });
    }
  }

  // Guirnalda de luces en espiral, a distancias iguales.
  const luces = [];
  for (let h = 0.015, a = 0, i = 0; h < 0.965; i++) {
    const r = contorno(h) * 1.0;
    luces.push({ p: [Math.cos(a) * r, mezclar(BASE, CIMA, h) - 0.07 * (1 - h), Math.sin(a) * r], h, i, tono: [0, 0, 0, 1, 0, 0, 2, 0][i % 8] });
    const paso = 0.125 / r;
    a += paso;
    h += (paso / VUELTA) * 0.13;
  }

  const esferas = [];
  for (const punta of puntas.sort(() => azar() - 0.5)) {
    if (esferas.length > 33 || esferas.some(({ p }) => Math.hypot(p[0] - punta.p[0], p[1] - punta.p[1], p[2] - punta.p[2]) < 0.29)) continue;
    esferas.push({ ...punta, radio: entre(0.043, 0.062) * mezclar(1.1, 0.75, punta.h), tono: esferas.length % 4, azar: azar() });
  }

  const franjas = new Map();
  for (const luz of luces) {
    const n = Math.floor(luz.p[1] / 0.2);
    for (const k of [n - 1, n, n + 1]) franjas.set(k, [...(franjas.get(k) ?? []), luz]);
  }
  for (const aguja of agujas) {
    let cerca = 0.04;
    for (const luz of franjas.get(Math.floor(aguja.a[1] / 0.2)) ?? []) {
      const [x, y, z] = [aguja.a[0] - luz.p[0], aguja.a[1] - luz.p[1], aguja.a[2] - luz.p[2]];
      const d = x * x + y * y + z * z;
      if (d < cerca) [cerca, aguja.luz] = [d, luz];
    }
    aguja.brillo = aguja.luz ? (1 - Math.sqrt(cerca) / 0.2) ** 1.6 : 0;
  }
  // Ordenadas por su número al azar, cualquier porción del principio es un árbol completo con menos hojas: sirve para
  // aligerar en equipos lentos, y las que vuelan en la entrada quedan primero.
  agujas.sort((a, b) => a.azar - b.azar);
  return { agujas, luces, esferas, azar };
};

const COMUN = `
precision highp float;
uniform float uT, uOla, uFuerza, uDifumina;
float borde(float y) { return 1. - uDifumina * smoothstep(.55, .97, y); }
vec3 tono(float i) {
  if (i < .5) return vec3(1., .69, .2);
  if (i < 1.5) return vec3(1., .96, .88);
  if (i < 2.5) return vec3(.21, .92, .71);
  return vec3(.68, .62, 1.);
}
float prendida(float fase, float altura, float orden) {
  float on = smoothstep(1.55 + altura * 1.1, 1.7 + altura * 1.1, uT);
  float titila = .66 + .34 * sin(uT * 2.1 + fase * 6.283);
  float carrera = pow(1. - fract(orden * .021 - uT * .16), 7.);
  return on * (titila + carrera * .8) + onda(altura) * 1.5;
}`;
const ONDA = `
uniform float uOlaV, uFuerzaV;
float onda(float altura) { return uFuerzaV * exp(-pow((altura - uOlaV) * 6.5, 2.)); }`;
const cabeza = (extra = "") => COMUN.replace("vec3 tono", ONDA + "\nvec3 tono") + extra;

const AGUJAS = [
  cabeza(`
attribute vec3 aBase, aPunta, aNormal, aFoco;
attribute vec4 aDatos;
attribute float aLado;
uniform mat4 uCamara;
uniform mat3 uGiro;
uniform vec2 uRueda;
uniform float uAspecto, uGrosor, uTexto, uLluvia;
varying vec4 vColor;
vec3 rodar(vec3 p) { return vec3(uRueda.x * p.x + uRueda.y * p.z, p.y, uRueda.x * p.z - uRueda.y * p.x); }
// Remolino de la entrada. \`e\` es lo que falta para llegar: casi todas las hojas salen de cerca y unas pocas, de los bordes de la pantalla.
vec3 vuelo(vec3 fin, vec3 r, float e) {
  float gira = e * (1.5 + r.x * 2.3);
  float radio = length(fin.xz) + e * (.75 + 5.4 * r.y * r.y * r.y);
  vec2 d = normalize(fin.xz + .0001);
  d = vec2(d.x * cos(gira) - d.y * sin(gira), d.x * sin(gira) + d.y * cos(gira));
  return vec3(d.x * radio, fin.y + e * (r.z * 3. - 1.05 + sin(gira * 2. + r.z * 6.3) * .3), d.y * radio * (1. - .55 * smoothstep(0., .7, e)));
}
void main() {
  float azar = aDatos.z, altura = aDatos.w, o = onda(altura);
  vec3 r = fract(azar * vec3(${(1 / VUELAN).toFixed(3)}, 57.31, 211.7));
  bool vuela = azar < ${VUELAN.toFixed(3)};
  float u = vuela ? clamp((uT - .05 - altura * .85 - r.x * .55) / 1.75, 0., 1.) : 1.;
  float e = pow(1. - u, 2.4);
  // Las que no vuelan brotan de la rama cuando las primeras ya están llegando.
  float brota = vuela ? 1. : smoothstep(0., 1., clamp((uT - .95 - altura * .85 - r.z * .5) / .7, 0., 1.));
  float suelta = smoothstep(.015, .3, e);
  // Lejos del árbol la hoja va en el lienzo de la lluvia; al acercarse pasa al del árbol.
  float pasa = smoothstep(.1, .3, e);
  float capa = mix(1. - pasa, pasa, uLluvia);
  vec3 fin = aBase;
  fin.xz *= 1. + o * .06;
  fin.x += sin(uT * 1.1 + altura * 5. + azar) * .0035;
  fin = rodar(fin);
  vec3 base = fin, cola = vec3(0.);
  if (e > 0.) {
    base = vuelo(fin, r, e);
    cola = vuelo(fin, r, pow(1. - max(u - .036, 0.), 2.4)) - base;
    cola *= min(1., .5 / (length(cola) + .001));
  }
  vec3 punta = base + rodar(aPunta - aBase) * (1. + o * .45) * (1. - .7 * suelta) * brota + cola * suelta;
  vec4 A = uCamara * vec4(base, 1.), B = uCamara * vec4(punta, 1.);
  vec2 d = (B.xy / B.w - A.xy / A.w) * vec2(uAspecto, 1.);
  vec2 perp = normalize(vec2(-d.y, d.x) + 1e-6) / vec2(uAspecto, 1.);
  A.xy += perp * aLado * uGrosor * (1. + suelta * .75);
  gl_Position = aLado == 0. ? B : A;

  float ao = aDatos.x;
  vec3 n = normalize(uGiro * aNormal);
  float luz = max(dot(n, normalize(vec3(-.5, .72, .62))), 0.);
  float filo = max(dot(n, normalize(vec3(.85, .15, -.35))), 0.);
  float tip = aLado == 0. ? 1. : .4;
  vec3 c = mix(vec3(.008, .03, .12), vec3(.015, .27, .29), ao);
  c = mix(c, vec3(.2, .92, .7), ao * tip * (.2 + .8 * luz));
  c *= .46 + .84 * luz;
  c += vec3(.35, .48, 1.) * filo * ao * tip * .34;
  c = mix(c, vec3(.82, .92, 1.) * (.42 + .62 * luz), aDatos.y * (.55 + .4 * tip));
  c += tono(aFoco.y) * aFoco.x * prendida(aFoco.z, altura, aFoco.z * 47.) * .62;
  c += vec3(.55, 1., .86) * o * (.3 + .5 * ao);
  c = mix(c, vec3(.012, .035, .17), smoothstep(${(LEJOS - 0.35).toFixed(2)}, ${(LEJOS + 0.95).toFixed(2)}, A.w) * .72);
  vec3 chispa = r.y < .6 ? vec3(.21, .92, .71) : r.y < .9 ? vec3(.82, .9, 1.) : vec3(1., .78, .36);
  c = mix(c, chispa * (.7 + .5 * r.z), suelta);
  float a = smoothstep(0., .14, u) * borde(gl_Position.y / gl_Position.w) * (aLado == 0. ? 1. - .75 * suelta : 1.);
  // Detrás de los textos pasan atenuadas, para que se puedan leer desde el primer momento.
  a *= 1. - .66 * suelta * (1. - smoothstep(uTexto - .85, uTexto + .3, gl_Position.x / gl_Position.w));
  vColor = vec4(c, 1.) * a * capa;
  if (u <= 0. || brota <= 0. || capa <= .003) gl_Position = vec4(2., 2., 2., 1.);
}`),
  `precision highp float; varying vec4 vColor; void main() { gl_FragColor = vColor; }`,
];

const LUCES = [
  cabeza(`
attribute vec3 aPos;
attribute vec4 aDatos;
uniform mat4 uVista;
uniform float uEscala;
varying vec3 vColor;
varying float vFuerza;
void main() {
  vFuerza = prendida(aDatos.x, aDatos.z, aDatos.w);
  vec3 p = aPos;
  p.xz *= 1. + onda(aDatos.z) * .06;
  gl_Position = uVista * vec4(p, 1.);
  gl_PointSize = uEscala * (.17 + .08 * vFuerza) / gl_Position.w;
  gl_Position.z -= .09;
  vColor = tono(aDatos.y);
  vFuerza *= 1. - .55 * smoothstep(${(LEJOS - 0.1).toFixed(2)}, ${(LEJOS + 0.8).toFixed(2)}, gl_Position.w);
}`),
  `precision highp float;
varying vec3 vColor;
varying float vFuerza;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  float nucleo = (1. - smoothstep(.1, .24, d));
  float halo = pow(max(1. - d, 0.), 2.5) * .58;
  vec3 c = mix(vColor, vec3(1.), .5) * nucleo * min(vFuerza, 1.) + vColor * halo * min(vFuerza, 1.8);
  gl_FragColor = vec4(c, max(nucleo * min(vFuerza, 1.), halo * .5 * min(vFuerza, 1.)));
}`,
];

const ESFERAS = [
  cabeza(`
attribute vec3 aPos;
attribute vec4 aDatos;
uniform mat4 uVista;
uniform float uEscala;
varying vec3 vColor;
varying float vGiro;
void main() {
  float p = clamp((uT - 1.8 - aDatos.z * .85 - aDatos.w * .3) / .6, 0., 1.);
  float salta = p <= 0. ? 0. : 1. + pow(2., -9. * p) * sin((p * 9. - .75) * 2.094);
  vec3 q = aPos;
  float o = onda(aDatos.z);
  q.x += sin(uT * 1.7 + aDatos.w * 40.) * .006 + sin(uT * 16. + aDatos.w * 9.) * o * .02;
  q.y += o * .035;
  gl_Position = uVista * vec4(q, 1.);
  gl_PointSize = max(1., uEscala * aDatos.x * 2. * salta / gl_Position.w);
  vColor = aDatos.y < .5 ? vec3(.93, .1, .2) : aDatos.y < 1.5 ? vec3(1., .66, .16) : aDatos.y < 2.5 ? vec3(.9, .94, 1.) : vec3(.16, .3, 1.);
  vColor *= 1. - .5 * smoothstep(${(LEJOS - 0.1).toFixed(2)}, ${(LEJOS + 0.8).toFixed(2)}, gl_Position.w);
  vGiro = aDatos.w;
  if (salta <= .01) gl_Position = vec4(2., 2., 2., 1.);
}`),
  `precision highp float;
varying vec3 vColor;
varying float vGiro;
void main() {
  vec2 q = (gl_PointCoord - .5) * 2.;
  float r = dot(q, q);
  if (r > 1.) discard;
  vec3 n = vec3(q.x, -q.y, sqrt(1. - r));
  float luz = max(dot(n, normalize(vec3(-.5, .72, .62))), 0.);
  vec3 ref = reflect(vec3(0., 0., -1.), n);
  vec3 cielo = mix(vec3(.02, .04, .2), vec3(.36, .5, 1.), smoothstep(-.35, .75, ref.y));
  float brillo = pow(max(dot(ref, normalize(vec3(-.5, .72, .62))), 0.), 34.);
  float ventana = smoothstep(.93, .97, dot(ref, normalize(vec3(.6, .25, .7))));
  float borde = pow(1. - n.z, 2.6);
  vec3 c = vColor * (.24 + .86 * luz) + cielo * (.14 + .75 * borde) + vec3(1.) * brillo * .95 + vec3(.8, .9, 1.) * ventana * .22;
  gl_FragColor = vec4(c, 1.) * (1. - smoothstep(.9, 1., r));
}`,
];

const SOLIDOS = [
  cabeza(`
attribute vec3 aPos, aNormal, aColor;
attribute vec3 aTela;
uniform mat4 uVista, uPieza;
uniform mat3 uGiro;
uniform float uSube;
varying vec3 vColor, vNormal, vTela;
varying float vZ;
void main() {
  vec4 p = uPieza * vec4(aPos, 1.);
  gl_Position = uVista * p;
  vNormal = uGiro * mat3(uPieza[0].xyz, uPieza[1].xyz, uPieza[2].xyz) * aNormal;
  vColor = aColor;
  vTela = aTela;
  vZ = gl_Position.w;
}`),
  `precision highp float;
uniform sampler2D uPlaca, uChip;
uniform float uT, uFuerza, uPrende;
varying vec3 vColor, vNormal, vTela;
varying float vZ;
void main() {
  vec3 n = normalize(vNormal);
  float luz = max(dot(n, normalize(vec3(-.5, .72, .62))), 0.);
  float brillo = pow(max(dot(reflect(vec3(0., 0., -1.), n), normalize(vec3(-.5, .72, .62))), 0.), 22.);
  vec3 c = vColor * (.3 + .9 * luz);
  if (vTela.z > 1.5) {
    vec4 t = texture2D(uChip, vTela.xy);
    c = mix(vec3(.02, .035, .13) * (.7 + luz), mix(vec3(1.), vec3(.21, .9, .7), 1. - t.g), t.r) + vec3(.3, .4, .9) * brillo * .3;
  } else if (vTela.z > .5) {
    vec4 t = texture2D(uPlaca, vTela.xy);
    float d = t.g / max(t.r, .01);
    float pulso = pow(1. - fract(d * 1.15 - uT * .34), 9.) + uFuerza * exp(-pow((d - uFuerza * .2) * 3., 2.)) * .6;
    c = vec3(.012, .024, .1) + vec3(.21, .9, .7) * t.r * (.3 + pulso * 1.5) * uPrende + vec3(.86, .92, 1.) * t.b * .95;
    c += vec3(.12, .2, .7) * pow(1. - abs(n.z), 3.) * .2;
  } else c += vec3(1., .93, .75) * brillo * .8 + vColor * step(.9, vColor.r) * .28;
  c = mix(c, c * .5, smoothstep(${LEJOS.toFixed(2)}, ${(LEJOS + 1.1).toFixed(2)}, vZ) * .6);
  gl_FragColor = vec4(c, 1.);
}`,
];

const AIRE = [
  cabeza(`
attribute vec4 aCopo;
attribute vec2 aDatos;
uniform mat4 uCamara;
uniform float uEscala;
varying float vAlfa;
void main() {
  vec3 p = aCopo.xyz;
  p.y = mod(p.y - uT * aDatos.x, 3.4) - 1.6;
  p.x += sin(uT * .7 + aCopo.w * 40.) * .12;
  p.z += cos(uT * .6 + aCopo.w * 23.) * .1;
  gl_Position = uCamara * vec4(p, 1.);
  gl_PointSize = uEscala * aDatos.y / gl_Position.w;
  vec2 orilla = abs(gl_Position.xy / gl_Position.w);
  vAlfa = (1. - smoothstep(.6, 1., orilla.x)) * (1. - smoothstep(.7, 1., orilla.y)) * smoothstep(-1.6, -1.1, p.y);
  vAlfa *= smoothstep(.2, 1.6, uT) * (.35 + .6 * aCopo.w);
}`),
  `precision highp float;
varying float vAlfa;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  float a = (1. - smoothstep(.25, 1., d)) * vAlfa;
  gl_FragColor = vec4(a);
}`,
];

const DESTELLOS = [
  cabeza(`
attribute vec2 aEsquina;
uniform mat4 uCamara;
uniform vec3 uCentro;
uniform vec2 uTam;
uniform float uAspecto, uFoco;
varying vec2 vUv;
varying float vY;
void main() {
  vUv = aEsquina;
  gl_Position = uCamara * vec4(uCentro, 1.);
  gl_Position.xy += aEsquina * uTam * vec2(1. / uAspecto, 1.) * uFoco;
  vY = gl_Position.y / gl_Position.w;
}`),
  `precision highp float;
uniform vec3 uColor;
uniform float uForma, uAlfa, uGira, uDifumina;
varying vec2 vUv;
varying float vY;
void main() {
  float d = length(vUv);
  float a;
  if (uForma < .5) a = pow(max(1. - d, 0.), 2.4);
  else if (uForma < 1.5) {
    vec2 q = mat2(cos(uGira), sin(uGira), -sin(uGira), cos(uGira)) * vUv;
    float cruz = max(0., 1. - abs(q.x) * 26.) * pow(max(1. - abs(q.y), 0.), 3.) + max(0., 1. - abs(q.y) * 26.) * pow(max(1. - abs(q.x), 0.), 3.);
    vec2 s = mat2(.7071, .7071, -.7071, .7071) * q;
    float menor = max(0., 1. - abs(s.x) * 34.) * pow(max(1. - abs(s.y) * 1.7, 0.), 3.) + max(0., 1. - abs(s.y) * 34.) * pow(max(1. - abs(s.x) * 1.7, 0.), 3.);
    a = cruz + menor * .6;
  } else a = (1. - smoothstep(.0, .06, abs(d - .9))) * (1. - smoothstep(.9, 1., d));
  a *= uAlfa * (1. - uDifumina * smoothstep(.55, .97, vY));
  gl_FragColor = vec4(uColor * a, a * .35);
}`,
];

const cuerpo = () => {
  const v = [];
  const punto = (p, n, c, t = [0, 0, 0]) => v.push(...p, ...n, ...c, ...t);
  const cara = (a, b, c, d, n, color, telas) => {
    const t = telas ?? [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
    [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]].forEach(([p, i]) => punto(p, n, color, t[i]));
  };
  const caja = (cx, cy, cz, w, h, d, color, tela) => {
    const [x0, x1, y0, y1, z0, z1] = [cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2, cz - d / 2, cz + d / 2];
    const uv = tela ? [[0, 1, 2], [1, 1, 2], [1, 0, 2], [0, 0, 2]] : null;
    cara([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], color, uv);
    cara([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], color, uv);
    cara([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], color, uv);
    cara([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], color, uv);
    cara([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], color, null);
  };
  const aro = (r0, y0, r1, y1, c0, c1, partes = 28) => {
    for (let i = 0; i < partes; i++) {
      const [a, b] = [(i / partes) * VUELTA, ((i + 1) / partes) * VUELTA];
      const P = (g, r, y) => [Math.cos(g) * r, y, Math.sin(g) * r];
      const N = (g) => unitario([Math.cos(g), (r0 - r1) / Math.max(0.001, y1 - y0) || 0, Math.sin(g)]);
      punto(P(a, r0, y0), N(a), c0);
      punto(P(b, r0, y0), N(b), c0);
      punto(P(b, r1, y1), N(b), c1);
      punto(P(a, r0, y0), N(a), c0);
      punto(P(b, r1, y1), N(b), c1);
      punto(P(a, r1, y1), N(a), c1);
    }
  };
  // Interior oscuro del árbol: tapa las luces de atrás y le da cuerpo.
  for (let i = 0; i < 8; i++) {
    const [h0, h1] = [i / 8, (i + 1) / 8];
    aro(contorno(h0) * 0.36, mezclar(BASE - 0.03, CIMA, h0), contorno(h1) * 0.36, mezclar(BASE - 0.03, CIMA, h1), [0.006, 0.07, 0.12], [0.008, 0.11, 0.15]);
  }
  const interior = v.length / 12;
  aro(0.075, SUELO + 0.2, 0.06, BASE + 0.15, [0.2, 0.1, 0.06], [0.12, 0.06, 0.05], 14);
  caja(0, SUELO + 0.165, 0, 0.5, 0.25, 0.5, [0.02, 0.035, 0.13], true);
  for (let lado = 0; lado < 4; lado++) {
    for (let i = 0; i < 6; i++) {
      const u = -0.19 + i * 0.076;
      const [x, z] = [[u, 0.285], [u, -0.285], [0.285, u], [-0.285, u]][lado];
      caja(x, SUELO + 0.045, z, lado < 2 ? 0.03 : 0.07, 0.05, lado < 2 ? 0.07 : 0.03, [0.75, 0.82, 1]);
    }
  }
  const RADIO = 1.06;
  for (let i = 0; i < 72; i++) {
    const [a, b] = [(i / 72) * VUELTA, ((i + 1) / 72) * VUELTA];
    const P = (g, r) => [Math.cos(g) * r, SUELO + 0.018, Math.sin(g) * r];
    const T = (g, r) => [0.5 + Math.cos(g) * r * 0.5, 0.5 + Math.sin(g) * r * 0.5, 1];
    punto([0, SUELO + 0.018, 0], [0, 1, 0], [0, 0, 0], T(0, 0));
    punto(P(b, RADIO), [0, 1, 0], [0, 0, 0], T(b, 1));
    punto(P(a, RADIO), [0, 1, 0], [0, 0, 0], T(a, 1));
  }
  aro(RADIO, SUELO - 0.03, RADIO, SUELO + 0.018, [0.1, 0.5, 0.42], [0.21, 0.9, 0.7], 72);
  const base = v.length / 12 - interior;

  // Estrella facetada, centrada en el origen.
  const oro = [1, 0.7, 0.2];
  for (const z of [1, -1]) {
    for (let i = 0; i < 10; i++) {
      const E = (k) => {
        const r = k % 2 ? 0.092 : 0.21;
        const g = (k / 10) * VUELTA + Math.PI / 2;
        return [Math.cos(g) * r, Math.sin(g) * r, 0];
      };
      const [a, b, c] = [E(i), E(i + 1), [0, 0, 0.07 * z]];
      const [u, w] = [b.map((x, k) => x - a[k]), c.map((x, k) => x - a[k])];
      const n = unitario([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]).map((x) => x * z);
      [a, b, c].forEach((p) => punto(p, n, oro));
    }
  }
  return { datos: new Float32Array(v), interior, base, estrella: v.length / 12 - interior - base };
};

const multiplicar = (a, b) => {
  const r = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) for (let k = 0; k < 4; k++) r[c * 4 + f] += a[k * 4 + f] * b[c * 4 + k];
  return r;
};
const giroY = (a, y = 0) => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, y, 0, 1]);
};
const giroX = (a, y, z) => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, y, z, 1]);
};

// Herramientas de WebGL que usan los dos lienzos.
const taller = (gl) => {
  const programa = ([vertice, fragmento]) => {
    const p = gl.createProgram();
    for (const [tipo, texto] of [[gl.VERTEX_SHADER, vertice], [gl.FRAGMENT_SHADER, fragmento]]) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, texto);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    const a = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const { name } = gl.getActiveUniform(p, i);
      u[name] = gl.getUniformLocation(p, name);
    }
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES) - 1; i >= 0; i--) {
      const { name } = gl.getActiveAttrib(p, i);
      a[name] = gl.getAttribLocation(p, name);
    }
    return { p, u, a };
  };
  const malla = (datos, campos) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, datos instanceof Float32Array ? datos : new Float32Array(datos), gl.STATIC_DRAW);
    const ancho = campos.reduce((suma, [, n]) => suma + n, 0);
    return { b, campos, ancho, cuantos: datos.length / ancho };
  };
  const usar = ({ p, u, a }, { b, campos, ancho }, uniformes) => {
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    let desde = 0;
    for (let i = 0; i < 6; i++) gl.disableVertexAttribArray(i);
    for (const [campo, n] of campos) {
      if (a[campo] >= 0) {
        gl.enableVertexAttribArray(a[campo]);
        gl.vertexAttribPointer(a[campo], n, gl.FLOAT, false, ancho * 4, desde * 4);
      }
      desde += n;
    }
    for (const [clave, valor] of Object.entries(uniformes)) {
      if (!u[clave]) continue;
      if (valor.length === 16) gl.uniformMatrix4fv(u[clave], false, valor);
      else if (valor.length === 9) gl.uniformMatrix3fv(u[clave], false, valor);
      else if (valor.length === 3) gl.uniform3fv(u[clave], valor);
      else if (valor.length === 2) gl.uniform2fv(u[clave], valor);
      else gl.uniform1f(u[clave], valor);
    }
    return u;
  };
  return { programa, malla, usar };
};

// Las mismas hojas para el árbol y para la lluvia: crecen una sola vez.
const CAMPOS = [["aBase", 3], ["aPunta", 3], ["aNormal", 3], ["aFoco", 3], ["aDatos", 4], ["aLado", 1]];
const ESQUINAS = [-1, -1, 1, -1, -1, 1, 1, 1];
const PUNTA = [0, CIMA + 0.19, 0];
const GIRO = 0.5;
const RITMO = 0.42;
const bosques = new Map();
const bosque = (detalle) => {
  if (bosques.has(detalle)) return bosques.get(detalle);
  const nuevo = crecer(detalle);
  const { agujas } = nuevo;
  const filas = new Float32Array(agujas.length * 3 * 17);
  let n = 0;
  for (const g of agujas) {
    const fase = ((g.luz?.i ?? 0) * 0.6180339) % 1;
    for (const lado of [-1, 1, 0]) {
      for (const trio of [g.a, g.b, g.n]) for (const x of trio) filas[n++] = x;
      for (const x of [g.brillo, g.luz?.tono ?? 0, fase, g.ao, g.nieve, g.azar, g.h, lado]) filas[n++] = x;
    }
  }
  bosques.set(detalle, { ...nuevo, filas });
  return bosques.get(detalle);
};

// La cámara deja el árbol centrado en su caja, sea cual sea el tamaño del lienzo.
const enfocar = (medidas, { tiempo, giro, mira = [0, 0], ola = 9, fuerza = 0, densa, calidad = 1 }) => {
  const { ancho, alto, arbol: lugar } = medidas;
  const inclina = INCLINA + mira[1] * 0.12;
  const foco = (FOCO * lugar.talla) / alto;
  const camara = multiplicar(
    new Float32Array([(FOCO * lugar.talla) / ancho, 0, 0, 0, 0, foco, 0, 0, 1 - (2 * lugar.x) / ancho, (2 * lugar.y) / alto - 1, -1.4, -1, 0, 0, -6, 0]),
    giroX(inclina, 0, -LEJOS)
  );
  const rueda = giroY(giro + mira[0] * 0.3);
  const vista = multiplicar(camara, rueda);
  const total = multiplicar(giroX(inclina, 0, 0), rueda);
  const giro3 = new Float32Array([total[0], total[1], total[2], total[4], total[5], total[6], total[8], total[9], total[10]]);
  return { uT: tiempo, uOlaV: ola, uFuerzaV: fuerza, uFuerza: fuerza, uOla: ola, uVista: vista, uCamara: camara, uGiro: giro3, uRueda: [rueda[0], rueda[8]], uAspecto: ancho / alto, uFoco: foco, uDifumina: medidas.difumina ? 1 : 0, uTexto: (2 * (medidas.texto ?? -ancho)) / ancho - 1, uLluvia: medidas.lluvia ? 1 : 0, uEscala: lugar.talla * densa * FOCO * 0.5, uGrosor: (0.0044 * foco) / Math.sqrt(calidad) };
};

export const arbol = (lienzo, { detalle = 1, quieto = false }, alPintar, avisar = () => {}) => {
  const gl = lienzo.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl) throw new Error("Sin WebGL");

  const { programa, malla, usar: aplicar } = taller(gl);
  const { agujas, luces, esferas, azar, filas } = bosque(detalle);
  const pieza = cuerpo();
  const copos = Array.from({ length: Math.round(170 * detalle) }, () => [azar() * 3.6 - 1.8, azar() * 3.4, azar() * 2.6 - 1.2, azar(), 0.1 + azar() * 0.2, 0.018 + azar() ** 3 * 0.05]).flat();
  const tela = (unidad, imagen) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unidad);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (imagen) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const ext = gl.getExtension("EXT_texture_filter_anisotropic");
      if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  };

  let p;
  let m;
  let telas = [null, null];
  const armar = () => {
    p = { agujas: programa(AGUJAS), luces: programa(LUCES), esferas: programa(ESFERAS), solidos: programa(SOLIDOS), aire: programa(AIRE), destellos: programa(DESTELLOS) };
    m = {
      agujas: malla(filas, CAMPOS),
      luces: malla(luces.flatMap(({ p: q, h, i, tono }) => [...q, (i * 0.6180339) % 1, tono, h, i]), [["aPos", 3], ["aDatos", 4]]),
      esferas: malla(esferas.flatMap(({ p: q, radio, tono, h, azar: z }) => [...q, radio, tono, h, z]), [["aPos", 3], ["aDatos", 4]]),
      solidos: malla(pieza.datos, [["aPos", 3], ["aNormal", 3], ["aColor", 3], ["aTela", 3]]),
      aire: malla(copos, [["aCopo", 4], ["aDatos", 2]]),
      destellos: malla(ESQUINAS, [["aEsquina", 2]]),
    };
    telas.forEach((imagen, unidad) => tela(unidad, imagen));
  };
  armar();

  let densa = 1;
  let brillo = false;
  let tiempo = quieto ? 60 : 0;
  let giro = GIRO;
  let vel = RITMO;
  let mira = [0, 0];
  let miraMeta = [0, 0];
  let ola = 9;
  let fuerza = 0;
  let empuje = 0;
  let calidad = 1;
  let medidas = null;
  let cuadros = 0;
  let sumados = 0;

  const usar = (nombre, uniformes) => aplicar(p[nombre], m[nombre], uniformes);

  const pintar = () => {
    if (!medidas || gl.isContextLost()) return;
    const comunes = enfocar(medidas, { tiempo, giro, mira, ola, fuerza, densa, calidad });

    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // Antes de armarse no se ve nada: las hojas están sueltas arriba, esperando.
    if (tiempo <= 0) return;
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);

    // La placa crece desde el centro del suelo.
    const crece = 1 - (1 - limitar(tiempo / 1.1)) ** 4;
    const planta = new Float32Array([crece, 0, 0, 0, 0, crece, 0, 0, 0, 0, crece, 0, 0, SUELO * (1 - crece), 0, 1]);
    const u = usar("solidos", { ...comunes, uPieza: planta, uPrende: limitar((tiempo - 0.3) / 0.9) });
    gl.uniform1i(u.uPlaca, 0);
    gl.uniform1i(u.uChip, 1);
    const cuerpoListo = limitar((tiempo - 1.45) / 0.8);
    if (cuerpoListo > 0) {
      const s = cuerpoListo ** 0.5;
      gl.uniformMatrix4fv(u.uPieza, false, new Float32Array([s, 0, 0, 0, 0, 1, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]));
      gl.drawArrays(gl.TRIANGLES, 0, pieza.interior);
      gl.uniformMatrix4fv(u.uPieza, false, planta);
    }
    gl.drawArrays(gl.TRIANGLES, pieza.interior, pieza.base);
    const nace = limitar((tiempo - CAE) / 0.8);
    const cae = nace <= 0 ? 0 : 1 + 2 ** (-9 * nace) * Math.sin((nace * 9 - 0.75) * 2.094);
    if (cae > 0) {
      const e = giroY(Math.sin(tiempo * 0.9) * 0.75 + (1 - nace) * 9, CIMA + 0.19);
      for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[i] *= cae;
      gl.uniformMatrix4fv(u.uPieza, false, e);
      gl.drawArrays(gl.TRIANGLES, pieza.interior + pieza.base, pieza.estrella);
    }

    usar("agujas", comunes);
    gl.drawArrays(gl.TRIANGLES, 0, Math.round(agujas.length * calidad) * 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    usar("esferas", comunes);
    gl.drawArrays(gl.POINTS, 0, m.esferas.cuantos);

    gl.depthMask(false);
    usar("luces", comunes);
    gl.drawArrays(gl.POINTS, 0, m.luces.cuantos);
    usar("aire", comunes);
    gl.drawArrays(gl.POINTS, 0, m.aire.cuantos);

    gl.disable(gl.DEPTH_TEST);
    const destello = (forma, tam, color, alfa, gira = 0) => {
      if (alfa < 0.01) return;
      usar("destellos", { ...comunes, uCentro: PUNTA, uTam: [tam, tam], uColor: color, uForma: forma, uAlfa: alfa, uGira: gira });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const brilla = limitar((tiempo - CAE) / 0.25) * (0.82 + 0.18 * Math.sin(tiempo * 2.3));
    const golpe = tiempo > CAE ? Math.exp(-(tiempo - CAE) * 2.4) : 0;
    destello(0, 0.8 + golpe * 0.8, [1, 0.74, 0.32], (0.5 + golpe * 0.6 + fuerza * 0.3) * brilla);
    destello(1, 0.7 + golpe * 0.9, [1, 0.93, 0.72], (0.85 + golpe) * brilla, tiempo * 0.12);
  };

  const ajustar = () => {
    const { densidad, ancho, alto } = medidas;
    densa = Math.max(Math.min(1, densidad), densidad * Math.sqrt(calidad));
    lienzo.width = Math.round(ancho * densa);
    lienzo.height = Math.round(alto * densa);
    gl.viewport(0, 0, lienzo.width, lienzo.height);
  };

  const avanzar = (dt) => {
    tiempo += dt;
    if (!brillo && tiempo > CAE) {
      brillo = true;
      avisar("estrella");
    }
    sumados += dt;
    if (++cuadros === 50) {
      // Por debajo de 45 cuadros por segundo, menos hojas y menos resolución.
      if (sumados / cuadros > 0.0222 && calidad > 0.35) {
        calidad *= 0.72;
        ajustar();
      }
      cuadros = sumados = 0;
    }
    empuje *= Math.exp(-dt * 2.4);
    vel += (RITMO + empuje - vel) * (1 - Math.exp(-dt * 2.4));
    giro += vel * dt;
    const k = 1 - Math.exp(-dt * 7);
    mira = mira.map((x, i) => x + (miraMeta[i] - x) * k);
    if (ola < 3) ola += dt * 1.25;
    fuerza *= Math.exp(-dt * (ola > 1.1 ? 5 : 0.35));
    pintar();
  };

  lienzo.addEventListener("webglcontextlost", (e) => e.preventDefault());
  lienzo.addEventListener("webglcontextrestored", () => {
    armar();
    pintar();
  });
  if (!quieto) alPintar(avanzar);
  return {
    medir(nuevas) {
      medidas = nuevas;
      ajustar();
      pintar();
    },
    telas({ placa, chip }) {
      telas = [placa, chip];
      telas.forEach((imagen, unidad) => tela(unidad, imagen));
      pintar();
    },
    tocar() {
      ola = -0.18;
      fuerza = 1;
      empuje += 2.6;
    },
    impulsar(v) {
      empuje = limitar(empuje + v, -5, 5);
    },
    mirar(x, y) {
      miraMeta = [x, y];
    },
  };
};

// Lluvia de hojas de la entrada, en un lienzo tan grande como la portada. Al terminar se retira y deja de costar.
export const lluvia = (lienzo, { detalle = 1 }, alPintar, avisar) => {
  const gl = lienzo.getContext("webgl", { antialias: false, alpha: true, depth: false, premultipliedAlpha: true });
  if (!gl) throw new Error("Sin WebGL");
  const { programa, malla, usar } = taller(gl);
  const { agujas, filas } = bosque(detalle);
  const vuelan = agujas.findIndex(({ azar }) => azar >= VUELAN);
  const hojas = [programa(AGUJAS), malla(filas.subarray(0, vuelan * 51), CAMPOS)];
  const luz = [programa(DESTELLOS), malla(ESQUINAS, [["aEsquina", 2]])];
  let medidas = null;
  let tiempo = 0;
  let giro = GIRO;
  let acabo = false;
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  alPintar((dt) => {
    if (!medidas || acabo) return;
    tiempo += dt;
    giro += RITMO * dt;
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (tiempo > CAE + 2.2 || gl.isContextLost()) {
      acabo = true;
      return avisar("fin");
    }
    const { arbol: lugar, densidad } = medidas;
    const comunes = enfocar(medidas, { tiempo, giro, densa: densidad });
    if (tiempo < 3.3) {
      usar(...hojas, comunes);
      gl.drawArrays(gl.TRIANGLES, 0, vuelan * 3);
    }
    const destello = (forma, tam, color, alfa, gira = 0, centro = PUNTA) => {
      if (alfa < 0.01) return;
      usar(...luz, { ...comunes, uCentro: centro, uTam: [tam, tam], uColor: color, uForma: forma, uAlfa: alfa, uGira: gira });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    // La estrella cruza el cielo desde el borde de la pantalla y deja una estela.
    const orilla = Math.min(4.6, (lugar.x / lugar.talla) * 2 * (LEJOS / FOCO) + 0.25);
    const ruta = (t) => {
      const v = limitar((t - CAE + VIAJE) / VIAJE) ** 1.5;
      const [a, b, d] = [(1 - v) ** 2, 2 * (1 - v) * v, v * v];
      return [-orilla * (a + b * 0.42), 1.75 * a + 2.5 * b + PUNTA[1] * d, 0.5 * a + 0.9 * b];
    };
    if (tiempo > CAE - VIAJE && tiempo < CAE + 0.35) {
      const queda = limitar((CAE + 0.35 - tiempo) / 0.35);
      for (let k = 38; k > 0; k--) {
        const u = 1 - k / 39;
        destello(0, 0.1 + 0.12 * u, [mezclar(0.21, 1, u), mezclar(0.92, 0.85, u), mezclar(0.71, 0.5, u)], u ** 1.6 * 0.4 * queda, 0, ruta(tiempo - k * 0.0075));
      }
      if (tiempo < CAE) {
        destello(0, 0.42, [1, 0.8, 0.42], 0.9, 0, ruta(tiempo));
        destello(1, 0.5, [1, 0.96, 0.82], 1, tiempo * 5, ruta(tiempo));
      }
    }
    const golpe = tiempo > CAE ? Math.exp(-(tiempo - CAE) * 2.4) : 0;
    if (golpe < 0.006) return;
    destello(0, 3.4, [1, 0.74, 0.32], golpe * 0.9);
    destello(2, (1 - golpe) * 4.2 + 0.1, [1, 0.9, 0.6], golpe * 0.7);
  });
  return {
    medir(nuevas) {
      medidas = nuevas;
      lienzo.width = Math.round(nuevas.ancho * nuevas.densidad);
      lienzo.height = Math.round(nuevas.alto * nuevas.densidad);
      gl.viewport(0, 0, lienzo.width, lienzo.height);
    },
    quitar() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
};
