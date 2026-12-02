import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../utils/api.js';
import { getSession } from '../utils/auth.js';
import { imagenes } from '../assets/images/index.js';
import { formatPrice } from '../utils/format.js';

export default function PaginaVehiculoDetalle() {
  const { id } = useParams();
  const [vehiculo, setVehiculo] = useState(null);
  const [error, setError] = useState('');
  const [foto, setFoto] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [confirmacion, setConfirmacion] = useState('');
  const usuario = getSession();

  useEffect(() => {
    let activo = true;
    api(`/vehiculos/${encodeURIComponent(id)}`).then(v => { if (activo) setVehiculo(v); })
      .catch(e => { if (activo) setError(e.message); });
    return () => { activo = false; };
  }, [id]);

  if (error) return <div className="container my-5 alert alert-danger">{error}</div>;
  if (!vehiculo) return <div className="container my-5">Cargando detalles del vehículo...</div>;

  const fotos = vehiculo.imagenes?.length ? vehiculo.imagenes : [imagenes[vehiculo.imagen] || imagenes.auto1];
  const disponible = !vehiculo.estadoInventario || vehiculo.estadoInventario === 'DISPONIBLE';

  async function reservar() {
    if (!usuario || !disponible || guardando) return;
    setGuardando(true); setError('');
    try {
      const reserva = await api('/mis-reservas', { method: 'POST', body: JSON.stringify({ vehiculoId: vehiculo.id }) });
      setConfirmacion(`Reserva confirmada. Vence el ${new Date(reserva.venceEn).toLocaleString('es-CL')}.`);
      setVehiculo(prev => ({ ...prev, estadoInventario: 'RESERVADO' }));
    } catch (e) { setError(e.message); }
    finally { setGuardando(false); }
  }

  return (
    <main className="container my-5">
      <Link to="/catalogo" className="btn btn-link ps-0 mb-3">← Volver al catálogo</Link>
      <div className="row g-4">
        <div className="col-lg-7">
          <img src={fotos[Math.min(foto, fotos.length - 1)]} alt={`${vehiculo.marca} ${vehiculo.modelo}`} className="w-100 rounded shadow-sm" style={{ height: 390, objectFit: 'cover' }} />
          {fotos.length > 1 && <div className="d-flex flex-wrap gap-2 mt-3">{fotos.map((src, i) => (
            <button key={src} type="button" onClick={() => setFoto(i)} className={`btn p-1 ${foto === i ? 'border-primary' : 'border-light'} border`} aria-label={`Ver fotografía ${i + 1}`}>
              <img src={src} alt={`Vista ${i + 1}`} style={{ width: 90, height: 65, objectFit: 'cover' }} />
            </button>
          ))}</div>}
        </div>
        <div className="col-lg-5">
          <h1 className="h2 fw-bold">{vehiculo.marca} {vehiculo.modelo} {vehiculo.anio}</h1>
          <h2 className="text-primary mt-3">{formatPrice(vehiculo.precio)}</h2>
          <span className={`badge ${disponible ? 'bg-success' : 'bg-secondary'} mb-4`}>{vehiculo.estadoInventario || 'DISPONIBLE'}</span>
          <h3 className="h5">Características</h3>
          <dl className="row">{[
            ['Año', vehiculo.anio], ['Condición', vehiculo.estado], ['Transmisión', vehiculo.transmision],
            ['Kilometraje', `${Number(vehiculo.km || 0).toLocaleString('es-CL')} km`],
            ['Combustible', vehiculo.combustible], ['Color', vehiculo.color || 'No especificado'],
            ['Tipo', vehiculo.tipoVehiculo || 'No especificado'],
            ['VIN', vehiculo.vin || 'No especificado'],
            ['Sucursal', vehiculo.idSucursal || 'Por consultar']
          ].map(([titulo, valor]) => <div className="col-6 mb-3" key={titulo}><dt className="text-muted small">{titulo}</dt><dd>{valor}</dd></div>)}</dl>
          {confirmacion && <div className="alert alert-success">{confirmacion}</div>}
          {!usuario && disponible && <Link to="/login" className="btn btn-primary w-100">Inicia sesión para reservar</Link>}
          {usuario && disponible && <button type="button" disabled={guardando} onClick={reservar} className="btn btn-primary w-100">{guardando ? 'Confirmando...' : 'Reservar vehículo por 3 días'}</button>}
          {!disponible && <p className="alert alert-secondary">Este vehículo no está disponible para reserva.</p>}
          {error && <div className="alert alert-danger mt-3">{error}</div>}
        </div>
      </div>
    </main>
  );
}
