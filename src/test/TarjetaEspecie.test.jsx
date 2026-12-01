import { screen } from '@testing-library/react';
import TarjetaEspecie from '../components/catalogo/TarjetaEspecie';
import { renderEn } from './utils';

const base = { id: 'ave-01', categoria: 'aves', nombreComun: 'Ave de ejemplo', nombreCientifico: null, foto: null, estado: 'aprobado' };

describe('TarjetaEspecie (RN02, RNF08)', () => {
  it('sin nombre científico ni foto se muestra completa y sin campos vacíos', () => {
    const { container } = renderEn('/', <TarjetaEspecie especie={base} />);
    expect(screen.getByText('Ave de ejemplo')).toBeInTheDocument();
    expect(container.querySelector('em')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });

  it('con nombre científico lo muestra en cursiva', () => {
    const { container } = renderEn('/', <TarjetaEspecie especie={{ ...base, nombreCientifico: 'Dato de prueba' }} />);
    expect(container.querySelector('em')).toHaveTextContent('Dato de prueba');
  });

  it('el contenido pendiente lleva su insignia (RN01)', () => {
    renderEn('/', <TarjetaEspecie especie={{ ...base, estado: 'pendiente' }} />);
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
  });

  it('enlaza a la ficha con su identificador estable', () => {
    renderEn('/', <TarjetaEspecie especie={base} />);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/biodiversidad/aves/ave-01');
  });
});
