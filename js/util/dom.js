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
