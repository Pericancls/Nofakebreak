// Reglas de repetición 🔁 (lógica pura, sin pantalla ni Firebase).
// Formas de `regla`:
//   { tipo: 'semana', dias: [1, 3, 5] }   días de la semana (0 = dom)
//   { tipo: 'mes', dia: 15 }               día del mes (31 → último)
//   { tipo: 'nesimo', n: 1, dia: 1 }       1er lunes; n = -1 → último
import { aFecha, diasDelMes, DIAS, DIAS_LARGOS } from '../util/fechas.js?v=18';

export function cumple(regla, t) {
  if (!regla) return false;
  const d = aFecha(t);
  const dia = d.getDate();
  const ultimo = diasDelMes(d.getFullYear(), d.getMonth());
  if (regla.tipo === 'semana') return (regla.dias || []).includes(d.getDay());
  if (regla.tipo === 'mes') return dia === Math.min(regla.dia, ultimo);
  if (regla.tipo === 'nesimo') {
    if (d.getDay() !== regla.dia) return false;
    if (regla.n === -1) return dia + 7 > ultimo;
    return Math.ceil(dia / 7) === regla.n;
  }
  return false;
}

const ORDINAL = { 1: '1er', 2: '2º', 3: '3er', 4: '4º', '-1': 'último' };

// Texto corto: "lun, mié, vie", "cada mes el 15", "1er lunes del mes".
export function describir(regla) {
  if (!regla) return '';
  if (regla.tipo === 'semana') {
    const dias = [...(regla.dias || [])].sort((a, b) => a - b);
    if (dias.length === 7) return 'todos los días';
    if (dias.join() === '1,2,3,4,5') return 'lun a vie';
    if (dias.join() === '1,2,3,4,5,6') return 'lun a sáb';
    const lunPrimero = [...dias.filter((x) => x > 0), ...dias.filter((x) => !x)];
    return lunPrimero.map((x) => DIAS[x]).join(', ');
  }
  if (regla.tipo === 'mes') return `cada mes el ${regla.dia}`;
  if (regla.tipo === 'nesimo') {
    return `${ORDINAL[regla.n]} ${DIAS_LARGOS[regla.dia]} del mes`;
  }
  return '';
}

// Valores por defecto a partir de una fecha (para el editor).
export function reglaDesde(tipo, t) {
  const d = aFecha(t);
  if (tipo === 'semana') return { tipo, dias: [d.getDay()] };
  if (tipo === 'mes') return { tipo, dia: d.getDate() };
  if (tipo === 'nesimo') {
    const ultimo = diasDelMes(d.getFullYear(), d.getMonth());
    const n = d.getDate() + 7 > ultimo ? -1 : Math.ceil(d.getDate() / 7);
    return { tipo, n, dia: d.getDay() };
  }
  return null;
}
