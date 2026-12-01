import { fireEvent, render, screen } from '@testing-library/react';
import ImagenFicha from '../components/ui/ImagenFicha';

describe('ImagenFicha (RN02, RN05, RNF08)', () => {
  it('sin foto muestra la ilustración de reserva y no una imagen rota', () => {
    const { container } = render(<ImagenFicha categoria="aves" alt="Ave de ejemplo" />);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('img', { name: /Imagen pendiente: Ave de ejemplo/ })).toBeInTheDocument();
  });

  it('con foto muestra el texto alternativo y el crédito', () => {
    render(<ImagenFicha foto={{ url: '/foto.jpg', alt: 'Un ave en la laguna', credito: 'Ana Pérez' }} categoria="aves" mostrarCredito />);
    expect(screen.getByAltText('Un ave en la laguna')).toBeInTheDocument();
    expect(screen.getByText(/Ana Pérez/)).toBeInTheDocument();
  });

  it('si la foto no trae crédito, lo marca como pendiente', () => {
    render(<ImagenFicha foto={{ url: '/foto.jpg', alt: 'x' }} categoria="flora" mostrarCredito />);
    expect(screen.getByText(/crédito pendiente/)).toBeInTheDocument();
  });

  it('si la imagen falla al cargar, vuelve a la ilustración sin romper', () => {
    const { container } = render(<ImagenFicha foto={{ url: '/no-existe.jpg', alt: 'x' }} categoria="fauna" alt="Rana" />);
    fireEvent.error(container.querySelector('img'));
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('img', { name: /Imagen pendiente: Rana/ })).toBeInTheDocument();
  });

  it('pasa srcSet y tamaños al navegador, y carga primero la imagen principal (RNF04)', () => {
    const { container } = render(<ImagenFicha foto={{ url: '/a-960.webp', srcSet: '/a-480.webp 480w, /a-960.webp 960w', ancho: 960, alto: 640, alt: 'Laguna' }} categoria="flora" prioridad />);
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('srcset', '/a-480.webp 480w, /a-960.webp 960w');
    expect(img).toHaveAttribute('loading', 'eager');
    expect(img).toHaveAttribute('width', '960');
  });
});
