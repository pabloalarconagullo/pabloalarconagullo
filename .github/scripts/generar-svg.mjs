// Genera la cabecera y las cifras del perfil (assets/*.svg). Sin dependencias ni servicios externos.
// Uso: node .github/scripts/generar-svg.mjs
// Todo se lee desde el primer instante: lo único que se mueve es la balanza.
import { mkdirSync, writeFileSync } from 'node:fs';

const FUENTE = "'Segoe UI', -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, 'Cascadia Code', Consolas, Menlo, monospace";
mkdirSync('assets', { recursive: true });

// ---------- 1. Cabecera ----------
const cabecera = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="270" viewBox="0 0 1000 270" role="img" aria-label="Pablo Alarcón Agulló, Graduado Social y desarrollador">
<rect width="1000" height="270" rx="16" fill="#0f1f3d"/>
<g font-family="${FUENTE}">
  <text x="56" y="112" font-size="56" font-weight="700" fill="#ffffff">Pablo Alarcón Agulló</text>
  <text x="58" y="162" font-size="30" font-weight="600" fill="#93c5fd">Graduado Social y desarrollador</text>
  <text x="58" y="212" font-size="23" fill="#cbd5e1">Herramientas digitales para el derecho laboral</text>
</g>
<g transform="translate(850 138)" fill="none" stroke="#93c5fd" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
  <path d="M0 -70 V76 M-38 76 H38"/>
  <circle cx="0" cy="-77" r="5" fill="#93c5fd" stroke="none"/>
  <g>
    <animateTransform attributeName="transform" type="rotate" values="0 0 -64;3 0 -64;0 0 -64;-3 0 -64;0 0 -64" dur="9s" repeatCount="indefinite"/>
    <path d="M-72 -64 H72"/>
    <path d="M-72 -64 L-98 -6 M-72 -64 L-46 -6 M-102 -6 Q-72 26 -42 -6 Z" fill="#93c5fd" fill-opacity=".14"/>
    <path d="M72 -64 L46 -6 M72 -64 L98 -6 M42 -6 Q72 26 102 -6 Z" fill="#93c5fd" fill-opacity=".14"/>
    <text x="-72" y="-14" font-family="${MONO}" font-size="19" fill="#ffffff" stroke="none" text-anchor="middle">§</text>
    <text x="72" y="-14" font-family="${MONO}" font-size="16" fill="#ffffff" stroke="none" text-anchor="middle">&lt;/&gt;</text>
  </g>
</g>
</svg>`;

// ---------- 2. Cifras (las que publica la portada de graduadosocialred.es) ----------
const cifras = [
  ['+1.000', 'sentencias comentadas'],
  ['+370', 'convenios colectivos'],
  ['+20', 'calculadoras laborales'],
];
const columnas = cifras.map(([num, txt], i) => {
  const x = 56 + i * 320;
  const separador = i ? `<path d="M${x - 32} 34 V116" stroke="#34507f"/>` : '';
  return `${separador}
  <text x="${x}" y="78" font-size="46" font-weight="700" fill="#ffffff">${num}</text>
  <text x="${x}" y="112" font-size="22" fill="#cbd5e1">${txt}</text>`;
}).join('\n  ');
const cifrasSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="150" viewBox="0 0 1000 150" role="img" aria-label="${cifras.map((c) => c.join(' ')).join(', ')}">
<rect width="1000" height="150" rx="16" fill="#0f1f3d"/>
<g font-family="${FUENTE}">
  ${columnas}
</g>
</svg>`;

writeFileSync('assets/cabecera.svg', cabecera);
writeFileSync('assets/cifras.svg', cifrasSvg);
console.log('SVG generados en assets/');
