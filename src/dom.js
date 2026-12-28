// Reaching into the page. Every page module gets its elements through these.

/**
 * The element with this id. Every id asked for is in the page or was just written into it, so the result is not
 * checked for null.
 * @param {string} id
 */
export const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

// The same for elements whose kind matters, because only that kind has `value`, `disabled`, `getContext` or `src`.
/** @param {string} id */
export const $input = (id) => /** @type {HTMLInputElement} */ ($(id));
/** @param {string} id */
export const $select = (id) => /** @type {HTMLSelectElement} */ ($(id));
/** @param {string} id */
export const $button = (id) => /** @type {HTMLButtonElement} */ ($(id));
/** @param {string} id */
export const $canvas = (id) => /** @type {HTMLCanvasElement} */ ($(id));
/** @param {string} id */
export const $image = (id) => /** @type {HTMLImageElement} */ ($(id));

// querySelectorAll and querySelector for the page's own markup: what they find is HTML, so `dataset`, `onclick` and
// `focus` are known.
/**
 * @param {ParentNode} root
 * @param {string} selector
 */
export const $all = (root, selector) => /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll(selector));
/**
 * @param {ParentNode} root
 * @param {string} selector
 */
export const $one = (root, selector) => /** @type {HTMLElement | null} */ (root.querySelector(selector));
