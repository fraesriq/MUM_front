import { screen } from '@testing-library/react';
import { vi } from 'vitest';
import { datosActuales, fijarDatos } from './datosDePrueba';
import { renderEn } from './utils';

vi.mock('../context/DatosContext', () => ({ useDatos: () => datosActuales() }));
import Galeria from '../pages/Galeria';

describe('Galería (RF05, RF12, RNF08)', () => {
  it('sin fotos muestra un aviso controlado', () => {
    fijarDatos({ galeria: { fotos: [], video: null } });
    renderEn('/galeria', <Galeria />);
    expect(screen.getByText('Aún no hay fotos publicadas.')).toBeInTheDocument();
  });

  it('las fotos pendientes quedan marcadas y con autor pendiente', () => {
    fijarDatos({ galeria: { fotos: [{ id: 'f1', categoria: 'fauna', url: null, alt: 'Foto de ejemplo', credito: null, estado: 'pendiente' }], video: null } });
    renderEn('/galeria', <Galeria />);
    expect(screen.getByText('Autor: pendiente')).toBeInTheDocument();
    expect(screen.getByText('Sin autorización')).toBeInTheDocument();
  });
});
