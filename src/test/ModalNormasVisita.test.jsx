import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { vi } from 'vitest';
import ModalNormasVisita from '../components/inicio/ModalNormasVisita';

const normas = {
  titulo: 'Normas de visita',
  intro: 'Cuida el humedal.',
  secciones: [{ titulo: 'Durante el recorrido', items: ['Camina por los senderos.'] }],
  cierre: 'Gracias.',
};

function Prueba() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)}>Normas de Visita</button>
      <ModalNormasVisita abierto={abierto} alCerrar={() => setAbierto(false)} normas={normas} />
    </>
  );
}

const abrir = () => {
  const boton = screen.getByRole('button', { name: 'Normas de Visita' });
  boton.focus(); // en el navegador el clic enfoca el botón; jsdom no lo hace
  fireEvent.click(boton);
};
const esperarSalida = () => act(() => vi.advanceTimersByTime(400));

describe('Pop-up Normas de visita', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('se abre con el texto del JSON y pone el foco en la X', () => {
    render(<Prueba />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    abrir();
    const dialogo = screen.getByRole('dialog', { name: 'Normas de visita' });
    expect(dialogo).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Camina por los senderos.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cerrar/ })).toHaveFocus();
  });

  it('se cierra con la X y devuelve el foco al botón', () => {
    render(<Prueba />);
    abrir();
    fireEvent.click(screen.getByRole('button', { name: /Cerrar/ }));
    esperarSalida();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Normas de Visita' })).toHaveFocus();
  });

  it('se cierra con Escape', () => {
    render(<Prueba />);
    abrir();
    fireEvent.keyDown(document, { key: 'Escape' });
    esperarSalida();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('se cierra con un clic fuera del panel, pero no con un clic dentro', () => {
    render(<Prueba />);
    abrir();
    fireEvent.mouseDown(screen.getByText('Cuida el humedal.'));
    esperarSalida();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole('dialog').parentElement);
    esperarSalida();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
