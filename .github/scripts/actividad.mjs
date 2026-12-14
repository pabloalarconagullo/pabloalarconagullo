// Genera assets/actividad.svg con la actividad de los últimos 12 meses (calendario de contribuciones).
// Sin dependencias ni servicios externos: solo la API GraphQL de GitHub y Node 20.
// Uso: GITHUB_TOKEN=... node .github/scripts/actividad.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const USUARIO = process.env.USUARIO || 'pabloalarconagullo';
const TOKEN = process.env.GITHUB_TOKEN;
if (!TOKEN) throw new Error('Falta GITHUB_TOKEN');

const FUENTE = "'Segoe UI', -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif";
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
// Animación que arranca en 0 s con un retraso interno: si el visor no anima, se ve el estado final
const anim = (attr, desde, hasta, retraso, dur) => {
  const total = retraso + dur, k = (retraso / total).toFixed(3);
  return `<animate attributeName="${attr}" values="${desde};${desde};${hasta}" keyTimes="0;${k};1" dur="${total.toFixed(2)}s" fill="freeze"/>`;
};
const miles = (n) => n.toLocaleString('es-ES').replace(/\s/g, '.').replace(/^(\d)(\d{3})$/, '$1.$2');

const consulta = `query($login: String!) { user(login: $login) { contributionsCollection {
  contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } } } }`;
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'perfil-actividad' },
  body: JSON.stringify({ query: consulta, variables: { login: USUARIO } }),
});
if (!res.ok) throw new Error(`GraphQL ${res.status}`);
const json = await res.json();
if (json.errors) throw new Error(JSON.stringify(json.errors));
const cal = json.data.user.contributionsCollection.contributionCalendar;
const dias = cal.weeks.flatMap((w) => w.contributionDays);
if (dias.length < 300) throw new Error(`Calendario incompleto: ${dias.length} días`);

// Cifras
const total = cal.totalContributions;
const activos = dias.filter((d) => d.contributionCount > 0).length;
const media = Math.round(total / Math.max(1, activos));

// Contribuciones por mes (los 12 meses que terminan en el mes actual)
const ultimo = new Date(dias.at(-1).date + 'T00:00:00Z');
const meses = [];
for (let k = 11; k >= 0; k--) {
  const f = new Date(Date.UTC(ultimo.getUTCFullYear(), ultimo.getUTCMonth() - k, 1));
  const clave = f.toISOString().slice(0, 7);
  meses.push({ clave, nombre: MESES[f.getUTCMonth()], n: dias.filter((d) => d.date.startsWith(clave)).reduce((a, d) => a + d.contributionCount, 0) });
}
// Se omiten los meses vacíos del principio (antes de empezar a publicar)
while (meses.length > 6 && meses[0].n === 0) meses.shift();
const max = Math.max(1, ...meses.map((m) => m.n));
const top = meses.reduce((a, m) => (m.n > a.n ? m : a));
const NOMBRES = { ene: 'enero', feb: 'febrero', mar: 'marzo', abr: 'abril', may: 'mayo', jun: 'junio', jul: 'julio', ago: 'agosto', sep: 'septiembre', oct: 'octubre', nov: 'noviembre', dic: 'diciembre' };

// SVG
const cifras = [
  [miles(total), 'contribuciones en 12 meses', '#60a5fa'],
  [`${activos}`, 'días con código publicado', '#818cf8'],
  [miles(top.n), `en ${NOMBRES[top.nombre]}, el mes más activo`, '#c084fc'],
  [`${media}`, 'contribuciones por día activo', '#f472b6'],
];
const tarjetas = cifras.map(([num, txt, color], i) => {
  const y = 20 + i * 62, b = 0.2 + i * 0.2;
  return `<g>${anim('opacity', 0, 1, b, 0.6)}
    <rect x="20" y="${y}" width="300" height="52" rx="12" fill="#0d1a33" stroke="${color}" stroke-opacity=".45"/>
    <text x="40" y="${y + 35}" font-family="${FUENTE}" font-size="26" font-weight="800" fill="${color}">${num}</text>
    <text x="${40 + num.length * 16 + 12}" y="${y + 33}" font-family="${FUENTE}" font-size="14" fill="#cbd5e1">${txt}</text>
  </g>`;
}).join('\n  ');

const X0 = 360, ANCHO = 620, ALTO = 180, BASE = 222, paso = ANCHO / meses.length, barra = paso - 14;
const barras = meses.map((m, i) => {
  const h = Math.max(2, Math.round((m.n / max) * ALTO)), x = X0 + i * paso + 7, b = 0.4 + i * 0.06;
  const color = i === meses.length - 1 ? '#c084fc' : '#4f46e5';
  return `<rect x="${x}" y="${BASE - h}" width="${barra}" height="${h}" rx="5" fill="${color}">
      ${anim('height', 0, h, b, 0.8)}
      ${anim('y', BASE, BASE - h, b, 0.8)}
      <title>${m.nombre} ${m.clave.slice(0, 4)}: ${m.n} contribuciones</title>
    </rect>
    <text x="${x + barra / 2}" y="${BASE - h - 6}" font-family="${FUENTE}" font-size="11" fill="#94a3b8" text-anchor="middle">${m.n}${anim('opacity', 0, 1, b + 0.7, 0.4)}</text>
    <text x="${x + barra / 2}" y="${BASE + 18}" font-family="${FUENTE}" font-size="12" fill="#94a3b8" text-anchor="middle">${m.nombre}</text>`;
}).join('\n    ');

const hoy = new Date();
const fecha = `${hoy.getUTCDate()} ${MESES[hoy.getUTCMonth()]} ${hoy.getUTCFullYear()}`;
const etiqueta = `${cifras.map((c) => c[0] + ' ' + c[1]).join(', ')}. Contribuciones por mes: ${meses.map((m) => `${m.nombre} ${m.n}`).join(', ')}`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="270" viewBox="0 0 1000 270" role="img" aria-label="${etiqueta}">
<defs><linearGradient id="fondo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1220"/><stop offset="1" stop-color="#12284d"/></linearGradient></defs>
<rect width="1000" height="270" rx="20" fill="url(#fondo)"/>
  ${tarjetas}
  <g>
    ${barras}
  </g>
  <text x="980" y="262" font-family="${FUENTE}" font-size="11" fill="#64748b" text-anchor="end">Incluye repos privados · actualizado el ${fecha}</text>
</svg>`;

mkdirSync('assets', { recursive: true });
writeFileSync('assets/actividad.svg', svg);
console.log(`actividad.svg: ${total} contribuciones, ${activos} días activos, mejor mes ${top.clave}`);
