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

describe('GrillaEspecies con paginación', () => {
  const muchas = Array.from({ length: 19 }, (_, i) => ficha(`ave-${String(i + 1).padStart(2, '0')}`, `Ave ${i + 1}`));
  beforeEach(() => fijarDatos({ especies: muchas }));

  it('muestra 8 fichas por página y permite avanzar', () => {
    renderEn('/aves', <GrillaEspecies especies={muchas} expandible porPagina={8} />);
    expect(screen.getAllByRole('button', { name: /^Ave \d+$/ })).toHaveLength(8);
    expect(screen.getByRole('button', { name: 'Página 1' })).toHaveAttribute('aria-current', 'page');
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/ }));
    expect(screen.getByRole('button', { name: 'Ave 9' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ave 1' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Página 3' }));
    expect(screen.getAllByRole('button', { name: /^Ave \d+$/ })).toHaveLength(3);
    expect(screen.getByRole('button', { name: /Siguiente/ })).toBeDisabled();
  });

  it('respeta la página indicada en la URL', () => {
    renderEn('/aves?pagina=2', <GrillaEspecies especies={muchas} expandible porPagina={8} />);
    expect(screen.getByRole('button', { name: 'Ave 9' })).toBeInTheDocument();
  });

  it('con 8 fichas o menos no muestra paginación', () => {
    renderEn('/aves', <GrillaEspecies especies={muchas.slice(0, 8)} expandible porPagina={8} />);
    expect(screen.queryByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument();
  });
});
