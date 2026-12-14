import { screen } from '@testing-library/react';
import { vi } from 'vitest';
import { datosActuales, fijarDatos } from './datosDePrueba';
import { renderEn } from './utils';

vi.mock('../context/DatosContext', () => ({ useDatos: () => datosActuales() }));
import Especie from '../pages/Especie';

const ficha = { id: 'ave-01', categoria: 'aves', nombreComun: 'Ave de ejemplo', nombreCientifico: null, descripcion: null, atributos: [], fuente: null, foto: null, estado: 'pendiente', lugares: [] };
const ruta = (id) => `/biodiversidad/aves/${id}`;
const patron = '/biodiversidad/:categoria/:id';

describe('Página de ficha de especie (RF03, RN02, RF12, RNF08)', () => {
  it('oculta los campos que faltan y no inventa datos científicos', () => {
    fijarDatos({ especies: [ficha] });
    renderEn(ruta('ave-01'), <Especie />, patron);
    expect(screen.getByRole('heading', { level: 1, name: 'Ave de ejemplo' })).toBeInTheDocument();
    expect(screen.queryByText('Nombre científico')).not.toBeInTheDocument();
    expect(screen.queryByText(/Hábitat/)).not.toBeInTheDocument();
  });

  it('muestra el código estable y no muestra la fila de fuente ni el crédito de la foto', () => {
    fijarDatos({ especies: [ficha] });
    renderEn(ruta('ave-01'), <Especie />, patron);
    expect(screen.getByText('Código de ficha')).toBeInTheDocument();
    expect(screen.getByText('ave-01')).toBeInTheDocument();
    expect(screen.queryByText('Fuente')).not.toBeInTheDocument();
    expect(screen.queryByText(/Foto:/)).not.toBeInTheDocument();
  });

  it('un identificador inexistente muestra el aviso de página no encontrada', () => {
    fijarDatos({ especies: [ficha] });
    renderEn(ruta('no-existe'), <Especie />, patron);
    expect(screen.getByText('No encontramos esa página')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toBeInTheDocument();
  });
});
