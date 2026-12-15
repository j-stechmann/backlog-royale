import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Modal } from './Modal';

const renderModal = (open = true, onClose = vi.fn()) =>
  render(
    <Modal open={open} title="Test dialog" onClose={onClose}>
      <p>Body</p>
    </Modal>
  );

describe('Modal', () => {
  it('renders nothing while closed', () => {
    renderModal(false);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders a labelled dialog when open', () => {
    renderModal();
    expect(screen.getByRole('dialog', { name: 'Test dialog' })).toBeDefined();
    expect(screen.getByText('Body')).toBeDefined();
  });

  it('closes on Escape', () => {
    const onClose = vi.fn();
    renderModal(true, onClose);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on a backdrop click but not on a panel click', () => {
    const onClose = vi.fn();
    const { container } = renderModal(true, onClose);
    fireEvent.click(screen.getByRole('dialog'));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(container.firstElementChild as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes via the close button', () => {
    const onClose = vi.fn();
    renderModal(true, onClose);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('moves focus into the dialog and back to the opener', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();

    const { rerender } = render(
      <Modal open={false} title="Test dialog" onClose={vi.fn()}>
        <p>Body</p>
      </Modal>
    );
    rerender(
      <Modal open title="Test dialog" onClose={vi.fn()}>
        <p>Body</p>
      </Modal>
    );
    expect(document.activeElement).toBe(screen.getByRole('dialog'));

    rerender(
      <Modal open={false} title="Test dialog" onClose={vi.fn()}>
        <p>Body</p>
      </Modal>
    );
    expect(document.activeElement).toBe(opener);

    opener.remove();
  });
});
