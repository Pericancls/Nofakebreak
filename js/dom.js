// Atajos para el DOM.
export const $ = (id) => document.getElementById(id);

// el('li', { className: 'x', dataset: { id } }, hijo1, hijo2)
export function el(tag, props = {}, ...hijos) {
  const nodo = document.createElement(tag);
  const { dataset, ...resto } = props;
  Object.assign(nodo, resto);
  if (dataset) Object.assign(nodo.dataset, dataset);
  nodo.append(...hijos);
  return nodo;
}

let tiempoToast = 0;

export function toast(texto, ms = 3000) {
  const t = $('toast');
  t.textContent = texto;
  t.classList.add('visible');
  clearTimeout(tiempoToast);
  tiempoToast = setTimeout(() => t.classList.remove('visible'), ms);
}
