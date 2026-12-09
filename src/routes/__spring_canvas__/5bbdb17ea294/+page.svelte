<script lang="ts">
  // Spring ad-hoc page fork — rev 5bbdb17ea294. Providers come from the app +layout.svelte chain.
  export let data: {
    state?: string;
    items?: unknown[];
    count?: number;
    note?: string;
    pending?: Promise<never>;
  };
</script>

<div data-adhoc-rev="5bbdb17ea294" data-spring-canvas>
  {#if data.pending}
    {#await data.pending}
      <p data-adhoc-state="loading">Loading…</p>
    {/await}
  {:else if data.state === 'empty'}
    <p data-adhoc-state="empty">Nothing here yet.</p>
  {:else}
    <p data-adhoc-state={data.state ?? 'populated'}>Rendered {data.count ?? (data.items?.length ?? 0)} item(s).</p>
    <ul>
      {#each data.items ?? [] as item}
        <li>{JSON.stringify(item)}</li>
      {/each}
    </ul>
    {#if data.note}<p data-adhoc-note>{data.note}</p>{/if}
  {/if}
</div>
