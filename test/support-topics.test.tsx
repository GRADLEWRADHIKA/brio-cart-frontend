import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { SupportTopics } from '@/components/support/SupportTopics';

vi.mock('@/hooks/useStoreInfo', () => ({
  useContact: () => ({ whatsapp: '9000000000', phoneDisplay: '+91 90000 00000', email: null }),
  useStoreInfo: () => ({ data: { areas: [{ id: '1', name: 'Aliganj' }], settings: { paymentMethods: { COD: true, UPI_ON_DELIVERY: true, ONLINE: false }, deliverySlots: ['Morning, 6:00 – 8:00 AM'], returnWindowHours: 48 } } }),
}));

describe('SupportTopics', () => {
  it('opens a topic when it is pressed and closes it again', () => {
    render(<MemoryRouter><SupportTopics /></MemoryRouter>);
    const pay = screen.getByRole('button', { name: /Payment & billing/ });
    expect(pay.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(pay);
    expect(pay.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/Pay by cash or UPI when your order arrives/)).toBeTruthy();
    fireEvent.click(pay);
    expect(pay.getAttribute('aria-expanded')).toBe('false');
  });

  it('only mentions ways to pay that are switched on', () => {
    render(<MemoryRouter><SupportTopics /></MemoryRouter>);
    expect(screen.queryByText(/pay online at checkout/)).toBeNull();
  });
});
