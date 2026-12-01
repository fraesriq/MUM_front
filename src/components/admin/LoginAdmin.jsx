import { useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/adminApi';

/** Inicio de sesión del administrador con un usuario de la tabla `usuario`. */
export default function LoginAdmin({ onIngreso, aviso }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const { usuario } = await adminApi.auth.login(email.trim(), password);
      setPassword('');
      onIngreso(usuario);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="mum-admin__login mx-auto rounded-5 p-4 p-md-5">
        <h1 className="h3 mb-1">Administrador del museo</h1>
        <p className="text-muted mb-4">Ingresa con tu usuario para gestionar las imágenes.</p>
        {aviso && <div className="alert alert-warning py-2" role="status">{aviso}</div>}
        {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
        <form onSubmit={enviar} className="d-grid gap-3">
          <div>
            <label className="form-label" htmlFor="login-email">Correo</label>
            <input id="login-email" type="email" className="form-control" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={enviando} />
          </div>
          <div>
            <label className="form-label" htmlFor="login-clave">Contraseña</label>
            <input id="login-clave" type="password" className="form-control" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} disabled={enviando} />
          </div>
          <button type="submit" className="btn btn-primary rounded-pill" disabled={enviando}>
            {enviando ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>
        <p className="small text-muted mt-4 mb-0">
          ¿No tienes usuario o olvidaste la contraseña? Pídeselo a un administrador del proyecto.
        </p>
        <Link to="/" className="small d-inline-block mt-2">← Volver al sitio</Link>
      </div>
    </div>
  );
}
