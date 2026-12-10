import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDatos } from '../../context/DatosContext';
import { CATEGORIAS, rutaEspecie, rutaLugar } from '../../utils/categorias';
import { normalizar } from '../../utils/texto';
import '../../styles/BuscadorGlobal.css';


const MAX_SUGERENCIAS = 8;

const IconoLupa = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

const IconoCerrar = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
);

/** Resalta la parte del nombre que coincide con lo escrito (sin importar tildes). */
function Resaltado({ texto, consulta }) {
  const q = normalizar(consulta).trim();
  const i = q ? normalizar(texto).indexOf(q) : -1;
  if (i < 0) return texto;
  return (
    <>
      {texto.slice(0, i)}
      <mark className="mum-busca__marca">{texto.slice(i, i + q.length)}</mark>
      {texto.slice(i + q.length)}
    </>
  );
}

/**
 * Buscador global expandible (adaptado de "expandable search bar", versión que se abre a la derecha).
 * Cerrado es un botón redondo con lupa; al pulsarlo (o con Ctrl/Cmd + K) se ensancha hacia la derecha
 * y, al escribir, muestra sugerencias de lugares y especies bajo la barra. Busca sin importar tildes.
 * Es solo lectura: no guarda historial ni datos de quien busca.
 */
export default function BuscadorGlobal() {
  const { especies, lugares } = useDatos();
  const navigate = useNavigate();
  const raiz = useRef(null);
  const campo = useRef(null);
  const listaId = useId();
  const campoId = useId();
  const [abierto, setAbierto] = useState(false);
  const [consulta, setConsulta] = useState('');
  const [activo, setActivo] = useState(-1);

  const indice = useMemo(
    () => [
      ...lugares.map((l) => ({ clave: `l-${l.id}`, nombre: l.nombre, tipo: 'Lugar', to: rutaLugar(l), texto: normalizar(l.nombre) })),
      ...especies.map((e) => ({
        clave: `e-${e.id}`,
        nombre: e.nombreComun,
        tipo: CATEGORIAS[e.categoria]?.nombre ?? 'Especie',
        to: rutaEspecie(e),
        texto: normalizar(`${e.nombreComun} ${e.nombreCientifico ?? ''}`),
      })),
    ],
    [especies, lugares],
  );

  const q = normalizar(consulta).trim();

  // Primero lo que empieza con lo escrito, luego lo que empieza una palabra con eso, luego el resto.
  const sugerencias = useMemo(() => {
    if (!q) return [];
    const puntaje = (r) => (r.texto.startsWith(q) ? 0 : r.texto.includes(` ${q}`) ? 1 : 2);
    return indice
      .filter((r) => r.texto.includes(q))
      .sort((a, b) => puntaje(a) - puntaje(b))
      .slice(0, MAX_SUGERENCIAS);
  }, [q, indice]);

  const [listaVisible, setListaVisible] = useState(true);
  const mostrarLista = abierto && listaVisible && q.length > 0;

  const cerrar = () => {
    setAbierto(false);
    setConsulta('');
    setActivo(-1);
  };

  const ir = (r) => {
    cerrar();
    navigate(r.to);
  };

  // Al abrir, el foco pasa al campo cuando la barra ya empezó a crecer.
  useEffect(() => {
    if (!abierto) return undefined;
    const t = setTimeout(() => campo.current?.focus(), 120);
    return () => clearTimeout(t);
  }, [abierto]);

  // Ctrl/Cmd + K abre la barra.
  useEffect(() => {
    const atajo = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setAbierto(true);
        campo.current?.focus();
      }
    };
    document.addEventListener('keydown', atajo);
    return () => document.removeEventListener('keydown', atajo);
  }, []);

  // Clic fuera: si no hay texto se cierra la barra; si hay texto solo se ocultan las sugerencias.
  useEffect(() => {
    const fuera = (e) => {
      if (!raiz.current || raiz.current.contains(e.target)) return;
      if (consulta.trim() === '') cerrar();
      else setListaVisible(false);
    };
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, [consulta]);

  const alEnviar = (e) => {
    e.preventDefault();
    const elegido = sugerencias[activo] ?? sugerencias[0];
    if (elegido) ir(elegido);
  };

  const alTeclear = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setListaVisible(true);
      setActivo((i) => Math.min(i + 1, sugerencias.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActivo((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      cerrar();
    }
  };

  return (
    <div ref={raiz} className={`mum-busca${abierto ? ' is-abierto' : ''}`} role="search">
      {/* Botón redondo: siempre visible a la izquierda; abre o cierra la barra */}
      <button
        type="button"
        className="mum-busca__boton"
        aria-label={abierto ? 'Cerrar búsqueda' : 'Abrir búsqueda'}
        aria-expanded={abierto}
        aria-controls={campoId}
        onClick={() => (abierto ? cerrar() : setAbierto(true))}
      >
        {abierto ? <IconoCerrar /> : <IconoLupa />}
      </button>

      <form className="mum-busca__barra" onSubmit={alEnviar} aria-hidden={!abierto}>
        <input
          ref={campo}
          id={campoId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={mostrarLista}
          aria-controls={listaId}
          aria-activedescendant={mostrarLista && sugerencias[activo] ? `${listaId}-${activo}` : undefined}
          aria-label="Buscar especies o lugares"
          className="mum-busca__campo"
          placeholder="Busca especies o lugares…"
          autoComplete="off"
          spellCheck="false"
          tabIndex={abierto ? 0 : -1}
          value={consulta}
          onFocus={() => setListaVisible(true)}
          onChange={(e) => {
            setConsulta(e.target.value);
            setListaVisible(true);
            setActivo(-1);
          }}
          onKeyDown={alTeclear}
        />
        <button type="submit" className="mum-busca__ir" aria-label="Buscar" tabIndex={abierto ? 0 : -1}>
          <IconoLupa />
        </button>
      </form>

      {mostrarLista && (
        <ul id={listaId} role="listbox" aria-label="Sugerencias" className="mum-busca__lista list-unstyled m-0 shadow">
          {sugerencias.length === 0 && <li className="mum-busca__vacio">Sin coincidencias para “{consulta.trim()}”.</li>}
          {sugerencias.map((r, i) => (
            <li
              key={r.clave}
              id={`${listaId}-${i}`}
              role="option"
              aria-selected={i === activo}
              className="mum-busca__opcion"
              // mousedown (no click) para que el campo no pierda el foco antes de navegar
              onMouseDown={(e) => {
                e.preventDefault();
                ir(r);
              }}
              onMouseEnter={() => setActivo(i)}
            >
              <span className="mum-busca__nombre">
                <Resaltado texto={r.nombre} consulta={consulta} />
              </span>
              <small className="mum-busca__tipo">{r.tipo}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
