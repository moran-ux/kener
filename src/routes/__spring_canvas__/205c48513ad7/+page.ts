// Spring ad-hoc data seam — rev 205c48513ad7. Stubs load() so no real backend is hit.
export const prerender = false;
export const ssr = true;

export function load() {
  return { state: 'populated', items: [{ id: 1, title: 'Item 1' }, { id: 2, title: 'Item 2' }], count: 2 };
}
