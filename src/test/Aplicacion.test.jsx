import { screen } from '@testing-library/react';
import { vi } from 'vitest';
import { datosActuales, fijarDatos } from './datosDePrueba';
import { renderEn } from './utils';

vi.mock('../context/DatosContext', () => ({ useDatos: () => datosActuales() }));
import Aplicacion from '../pages/Aplicacion';

describe('Aplicación móvil (RF07, RN06)', () => {
  it('muestra el aviso de app en desarrollo, sin botones de tienda ni tarjetas', () => {
    fijarDatos({ app: { descripcion: 'La app está en desarrollo.', android: null, ios: null, beneficios: [] } });
    renderEn('/aplicacion', <Aplicacion />);
    expect(screen.getByText('La app está en desarrollo.')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Descargar|Android|iOS/ })).not.toBeInTheDocument();
  });
});
