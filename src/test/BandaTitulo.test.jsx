import { fireEvent, render, screen } from '@testing-library/react';
import BandaTitulo from '../components/ui/BandaTitulo';

describe('BandaTitulo con foto (RN05, RNF08)', () => {
  it('muestra la foto de fondo como decorativa y su crédito', () => {
    const { container } = render(<BandaTitulo titulo="Aves" foto={{ url: '/a.webp', credito: 'Ana Pérez' }} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Aves' })).toBeInTheDocument();
    expect(container.querySelector('img')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Foto: Ana Pérez')).toBeInTheDocument();
  });

  it('si la foto falla, el título sigue visible y desaparece el crédito', () => {
    const { container } = render(<BandaTitulo titulo="Flora" foto={{ url: '/no-existe.webp', credito: 'x' }} />);
    fireEvent.error(container.querySelector('img'));
    expect(screen.getByRole('heading', { name: 'Flora' })).toBeInTheDocument();
    expect(screen.queryByText(/Foto:/)).not.toBeInTheDocument();
  });

  it('sin foto no agrega nada extra', () => {
    const { container } = render(<BandaTitulo titulo="Lugares" />);
    expect(container.querySelector('img')).toBeNull();
  });
});
