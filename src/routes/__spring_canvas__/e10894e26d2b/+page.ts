// Spring ad-hoc data seam — rev e10894e26d2b. Stubs load() so no real backend is hit.
export const prerender = false;
export const ssr = true;

export function load() {
  return { state: 'populated', items: [{ id: 1, title: 'Item 1' }, { id: 2, title: 'Item 2' }], count: 2 };
}
