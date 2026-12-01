import { screen } from '@testing-library/react';
import { vi } from 'vitest';
import { datosActuales, fijarDatos } from './datosDePrueba';
import { renderEn } from './utils';

vi.mock('../context/DatosContext', () => ({ useDatos: () => datosActuales() }));
import Aplicacion from '../pages/Aplicacion';

describe('Aplicación móvil (RF07, RN06)', () => {
  it('sin enlaces oficiales muestra "próximamente disponible" y ningún enlace falso', () => {
    fijarDatos({ app: { android: null, ios: null } });
    renderEn('/aplicacion', <Aplicacion />);
    expect(screen.getAllByText(/próximamente disponible/i)).toHaveLength(2);
    expect(screen.queryByRole('link', { name: /Descargar/ })).not.toBeInTheDocument();
  });

  it('con enlace oficial de Android lo muestra, e iOS sigue pendiente', () => {
    fijarDatos({ app: { android: 'https://tienda.ejemplo/android', ios: null } });
    renderEn('/aplicacion', <Aplicacion />);
    expect(screen.getByRole('link', { name: /Android/ })).toHaveAttribute('href', 'https://tienda.ejemplo/android');
    expect(screen.getAllByText(/próximamente disponible/i)).toHaveLength(1);
  });
});
