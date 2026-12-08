import { useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { useDatos } from '../context/DatosContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { CATEGORIAS } from '../utils/categorias';
import BandaTitulo from '../components/ui/BandaTitulo';
import GrillaEspecies from '../components/catalogo/GrillaEspecies';

/** Listado de una categoría: /aves, /fauna, /flora (RF03). */
export default function Categoria({ categoria }) {
  const { especies, territorio } = useDatos();
  const info = CATEGORIAS[categoria];
  useDocumentTitle(info?.nombre);

  const delaCategoria = useMemo(() => especies.filter((e) => e.categoria === categoria), [especies, categoria]);

  return (
    <div className="container pb-5">
      <BandaTitulo titulo={info.nombre} texto={`${info.texto} ${delaCategoria.length} fichas.`} color={info.banda} foto={territorio.imagenes?.bandas?.[categoria]} sinCredito />
      <nav className="d-flex flex-wrap gap-2 mb-4" aria-label="Categorías">
        {Object.values(CATEGORIAS).map((c) => (
          <NavLink key={c.clave} to={`/${c.clave}`} className={({ isActive }) => `mum-chip btn rounded-pill${isActive ? ' active' : ''}`}>
            {c.nombre}
          </NavLink>
        ))}
      </nav>
      <GrillaEspecies especies={delaCategoria} expandible porPagina={8} textoVacio="Aún no hay fichas en esta categoría." />
    </div>
  );
}
