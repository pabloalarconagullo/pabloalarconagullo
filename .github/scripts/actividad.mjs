// Genera assets/actividad.svg con la actividad de los últimos 12 meses (calendario de contribuciones).
// Sin dependencias ni servicios externos: solo la API GraphQL de GitHub y Node 20.
// Uso: GITHUB_TOKEN=... node .github/scripts/actividad.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const USUARIO = process.env.USUARIO || 'pabloalarconagullo';
const TOKEN = process.env.GITHUB_TOKEN;
if (!TOKEN) throw new Error('Falta GITHUB_TOKEN');

const FUENTE = "'Segoe UI', -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif";
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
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

// Contribuciones por mes (los 12 meses que terminan en el mes actual)
const ultimo = new Date(dias.at(-1).date + 'T00:00:00Z');
const meses = [];
for (let k = 11; k >= 0; k--) {
  const f = new Date(Date.UTC(ultimo.getUTCFullYear(), ultimo.getUTCMonth() - k, 1));
  const clave = f.toISOString().slice(0, 7);
  meses.push({ clave, nombre: MESES[f.getUTCMonth()], n: dias.filter((d) => d.date.startsWith(clave)).reduce((a, d) => a + d.contributionCount, 0) });
}
// El gráfico empieza después del último mes vacío (sin contar el mes en curso, que puede acabar de empezar)
const vacio = meses.slice(0, -1).findLastIndex((m) => m.n === 0);
if (vacio >= 0 && vacio < meses.length - 2) meses.splice(0, vacio + 1);
const max = Math.max(1, ...meses.map((m) => m.n));
const top = meses.reduce((a, m) => (m.n > a.n ? m : a));
const NOMBRES = { ene: 'enero', feb: 'febrero', mar: 'marzo', abr: 'abril', may: 'mayo', jun: 'junio', jul: 'julio', ago: 'agosto', sep: 'septiembre', oct: 'octubre', nov: 'noviembre', dic: 'diciembre' };

// SVG
const cifras = [
  [miles(total), 'contribuciones en 12 meses'],
  [`${activos}`, 'días con actividad'],
  [miles(top.n), `en ${NOMBRES[top.nombre]}, el mejor mes`],
];
const datos = cifras.map(([num, txt], i) => {
  const x = 56 + i * 320;
  return `<text x="${x}" y="74" font-size="42" font-weight="700" fill="#ffffff">${num}</text>
  <text x="${x}" y="106" font-size="21" fill="#cbd5e1">${txt}</text>`;
}).join('\n  ');

const X0 = 56, ANCHO = 888, ALTO = 130, BASE = 306, paso = ANCHO / meses.length, barra = paso - 16;
const barras = meses.map((m, i) => {
  const h = Math.max(2, Math.round((m.n / max) * ALTO)), x = X0 + i * paso + 8, centro = x + barra / 2;
  return `<rect x="${x}" y="${BASE - h}" width="${barra}" height="${h}" rx="4" fill="${m === top ? '#93c5fd' : '#3b6fc4'}"><title>${m.nombre} ${m.clave.slice(0, 4)}: ${m.n} contribuciones</title></rect>
  <text x="${centro}" y="${BASE - h - 9}" font-size="17" fill="#cbd5e1" text-anchor="middle">${m.n}</text>
  <text x="${centro}" y="${BASE + 26}" font-size="18" fill="#cbd5e1" text-anchor="middle">${m.nombre}</text>`;
}).join('\n  ');

const hoy = new Date();
const fecha = `${hoy.getUTCDate()} ${MESES[hoy.getUTCMonth()]} ${hoy.getUTCFullYear()}`;
const etiqueta = `${cifras.map((c) => c.join(' ')).join(', ')}. Contribuciones por mes: ${meses.map((m) => `${m.nombre} ${m.n}`).join(', ')}`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="375" viewBox="0 0 1000 375" role="img" aria-label="${etiqueta}">
<rect width="1000" height="375" rx="16" fill="#0f1f3d"/>
<g font-family="${FUENTE}">
  ${datos}
  ${barras}
  <text x="944" y="361" font-size="14" fill="#94a3b8" text-anchor="end">Incluye repositorios privados · ${fecha}</text>
</g>
</svg>`;

mkdirSync('assets', { recursive: true });
writeFileSync('assets/actividad.svg', svg);
console.log(`actividad.svg: ${total} contribuciones, ${activos} días activos, mejor mes ${top.clave}`);
