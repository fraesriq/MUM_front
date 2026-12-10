import { act, fireEvent, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { fijarDatos, datosActuales } from './datosDePrueba';
import { renderEn } from './utils';

vi.mock('../context/DatosContext', () => ({ useDatos: () => datosActuales() }));
import BuscadorGlobal from '../components/busqueda/BuscadorGlobal';

const abrir = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Abrir búsqueda' }));
  return screen.getByRole('combobox', { hidden: true });
};

describe('BuscadorGlobal en línea', () => {
  beforeEach(() => {
    fijarDatos({
      lugares: [{ id: 'aviario', nombre: 'Aviario Playa Golondrinas' }],
      especies: [
        { id: 'aves-01', categoria: 'aves', nombreComun: 'Garza cuca', nombreCientifico: 'Ardea cocoi' },
        { id: 'aves-02', categoria: 'aves', nombreComun: 'Golondrina chilena', nombreCientifico: null },
      ],
    });
  });

  it('no abre ninguna ventana superpuesta; el botón expande la barra', () => {
    const { container } = renderEn('/', <BuscadorGlobal />);
    expect(container.querySelector('dialog')).toBeNull();
    abrir();
    expect(container.querySelector('.mum-busca')).toHaveClass('is-abierto');
    expect(screen.getByRole('button', { name: 'Cerrar búsqueda' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('sin texto no muestra sugerencias; al escribir sugiere según los caracteres, sin tildes', () => {
    renderEn('/', <BuscadorGlobal />);
    const campo = abrir();
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.change(campo, { target: { value: 'golon' } });
    const opciones = screen.getAllByRole('option');
    expect(opciones).toHaveLength(2);
    expect(opciones[0]).toHaveTextContent('Golondrina chilena');
    fireEvent.change(campo, { target: { value: 'ÁRDEA' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('option')).toHaveTextContent('Garza cuca');
  });

  it('avisa cuando no hay coincidencias y Escape cierra la barra', () => {
    const { container } = renderEn('/', <BuscadorGlobal />);
    const campo = abrir();
    fireEvent.change(campo, { target: { value: 'zzz' } });
    expect(screen.getByText(/Sin coincidencias/)).toBeInTheDocument();
    act(() => {
      fireEvent.keyDown(campo, { key: 'Escape' });
    });
    expect(container.querySelector('.mum-busca')).not.toHaveClass('is-abierto');
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
