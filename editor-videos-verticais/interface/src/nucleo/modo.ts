// O mesmo editor roda de duas formas: com o programa do computador (servidor) ou inteiro no navegador do iPhone.
export const NAVEGADOR = import.meta.env.VITE_MODO === 'navegador';
/** Caminho base do site: “/” no computador e “./” quando publicado em outro endereço (ex.: GitHub Pages). */
export const BASE: string = import.meta.env.BASE_URL;
export const recurso = (caminho: string) => `${BASE}recursos/${caminho}`;
