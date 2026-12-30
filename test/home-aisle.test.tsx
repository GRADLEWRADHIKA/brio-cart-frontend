import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { catalogApi } from '@/api/endpoints';
import { AisleSwitch } from '@/components/home/Premium';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function open() {
  const products = vi.spyOn(catalogApi, 'products').mockResolvedValue({ items: [] } as never);
  vi.spyOn(catalogApi, 'categories').mockResolvedValue([]);
  vi.spyOn(catalogApi, 'store').mockRejectedValue(new Error('offline'));
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <AisleSwitch />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return () => products.mock.calls.map(([f]) => f.category);
}

describe('home section switch', () => {
  it('opens on Handmade and does not load Fresh products', async () => {
    const asked = open();
    await waitFor(() => expect(asked()).toContain('handmade'));
    expect(asked()).not.toContain('fresh');
    expect(screen.queryByTestId('aisle-fresh')).toBeNull();
    expect(screen.getByRole('button', { name: /^Fresh/ }).getAttribute('aria-pressed')).toBe('false');
  });

  it('shows Fresh only after it is pressed', async () => {
    const asked = open();
    fireEvent.click(screen.getByRole('button', { name: /^Fresh/ }));
    await waitFor(() => expect(asked()).toContain('fresh'));
    expect(screen.getByTestId('aisle-fresh')).toBeTruthy();
    expect(screen.queryByTestId('aisle-handmade')).toBeNull();
  });
});
