// Reaching into the page. Every page module gets its elements through these.

// The element with this id. Every id asked for is in the page or was just written into it, so the result is not
// checked for null.
export const $ = (id: string) => document.getElementById(id) as HTMLElement;

// The same for elements whose kind matters, because only that kind has `value`, `disabled`, `getContext` or `src`.
export const $input = (id: string) => $(id) as HTMLInputElement;
export const $select = (id: string) => $(id) as HTMLSelectElement;
export const $button = (id: string) => $(id) as HTMLButtonElement;
export const $canvas = (id: string) => $(id) as HTMLCanvasElement;
export const $image = (id: string) => $(id) as HTMLImageElement;

// querySelectorAll and querySelector for the page's own markup: what they find is HTML, so `dataset`, `onclick` and
// `focus` are known.
export const $all = (root: ParentNode, selector: string) => root.querySelectorAll<HTMLElement>(selector);
export const $one = (root: ParentNode, selector: string) => root.querySelector<HTMLElement>(selector);
