import { fireEvent, render, screen } from '@testing-library/react';
import VideoPlayer from '../components/media/VideoPlayer';

const video = { src: '/video/prueba.mp4', titulo: 'Video de prueba' };

describe('VideoPlayer (RF06, RNF08)', () => {
  it('sin video no muestra nada', () => {
    const { container } = render(<VideoPlayer video={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('arranca silenciado y en bucle (sin sonido automático)', () => {
    const { container } = render(<VideoPlayer video={video} />);
    const el = container.querySelector('video');
    expect(el.muted).toBe(true);
    expect(el.loop).toBe(true);
  });

  it('si el archivo falla, muestra un aviso y la foto de respaldo con su crédito', () => {
    const { container } = render(<VideoPlayer video={video} poster={{ url: '/p.webp', credito: 'Ana Pérez' }} />);
    fireEvent.error(container.querySelector('video'));
    expect(screen.getByText('El video no está disponible por ahora.')).toBeInTheDocument();
    expect(screen.getByText(/Foto: Ana Pérez/)).toBeInTheDocument();
    expect(container.querySelector('video')).toBeNull();
  });
});
