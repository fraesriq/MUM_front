import { fireEvent, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { datosActuales, fijarDatos } from './datosDePrueba';
import { renderEn } from './utils';

vi.mock('../context/DatosContext', () => ({ useDatos: () => datosActuales() }));
import GrillaEspecies from '../components/catalogo/GrillaEspecies';

const ficha = (id, nombreComun) => ({ id, categoria: 'aves', nombreComun, nombreCientifico: null, descripcion: null, atributos: [], fuente: null, foto: null, estado: 'aprobado', lugares: [] });
const especies = [ficha('ave-01', 'Ave uno'), ficha('ave-02', 'Ave dos')];

describe('GrillaEspecies expandible', () => {
  beforeEach(() => fijarDatos({ especies }));

  it('al pulsar una tarjeta muestra la ficha en la misma página, sin enlaces de navegación', () => {
    renderEn('/aves', <GrillaEspecies especies={especies} expandible />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ave uno' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Ave uno' })).toBeInTheDocument();
    expect(screen.getByText('Código de ficha')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ave dos' })).toBeInTheDocument();
  });

  it('se cierra con el botón y con Escape', () => {
    renderEn('/aves', <GrillaEspecies especies={especies} expandible />);
    fireEvent.click(screen.getByRole('button', { name: 'Ave uno' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar ficha de Ave uno' }));
    expect(screen.queryByText('Código de ficha')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ave dos' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('Código de ficha')).not.toBeInTheDocument();
  });

  it('abrir otra tarjeta cierra la anterior', () => {
    renderEn('/aves', <GrillaEspecies especies={especies} expandible />);
    fireEvent.click(screen.getByRole('button', { name: 'Ave uno' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ave dos' }));
    expect(screen.getAllByText('Código de ficha')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 2, name: 'Ave dos' })).toBeInTheDocument();
  });
});
