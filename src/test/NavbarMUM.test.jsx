import { fireEvent, screen } from '@testing-library/react';
import NavbarMUM from '../components/layout/NavbarMUM';
import { renderEn } from './utils';

const territorio = { nombre: 'Museo de prueba', logo: { src: '/logo.png', alt: 'Logo de prueba' } };
const enlaces = [
  { label: 'Inicio', to: '/', end: true },
  { label: 'Lugares', to: '/lugares' },
  { label: 'Incompleto' },
];

describe('NavbarMUM (RF02, RNF08)', () => {
  it('sin enlaces muestra solo la marca y no se rompe', () => {
    renderEn('/', <NavbarMUM territorio={territorio} enlaces={[]} />);
    expect(screen.getByRole('link', { name: /ir al inicio/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Abrir menú/ })).not.toBeInTheDocument();
  });

  it('descarta ítems incompletos y marca la página actual', () => {
    renderEn('/lugares', <NavbarMUM territorio={territorio} enlaces={enlaces} />);
    expect(screen.queryByText('Incompleto')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Lugares' })).toHaveAttribute('aria-current', 'page');
  });

  it('si el logo falla, muestra el nombre en texto', () => {
    renderEn('/', <NavbarMUM territorio={territorio} enlaces={enlaces} />);
    fireEvent.error(screen.getByAltText('Logo de prueba'));
    expect(screen.getByText('Museo de prueba')).toBeInTheDocument();
  });

  it('muestra el botón destacado (cta)', () => {
    const cta = { label: 'Visita', to: '/visita' };
    renderEn('/', <NavbarMUM territorio={territorio} enlaces={enlaces} cta={cta} />);
    expect(screen.getByRole('link', { name: 'Visita' })).toBeInTheDocument();
  });

  it('con oculto: true no muestra el botón destacado', () => {
    const cta = { label: 'Visita', to: '/visita' };
    renderEn('/', <NavbarMUM territorio={territorio} enlaces={enlaces} cta={{ ...cta, oculto: true }} />);
    expect(screen.queryByRole('link', { name: 'Visita' })).not.toBeInTheDocument();
  });

  it('el botón de menú abre y cierra el panel', () => {
    renderEn('/', <NavbarMUM territorio={territorio} enlaces={enlaces} />);
    const boton = screen.getByRole('button', { name: 'Abrir menú' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(boton);
    expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute('aria-expanded', 'true');
  });
});
