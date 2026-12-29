import { useState, useEffect } from 'react';
import { FaArrowLeft, FaMoneyBillWave, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosClient';
import '../styles/SolicitarRetiro.css';

export default function SolicitarRetiro() {
  const navigate = useNavigate();
  const [monto, setMonto] = useState('');
  const [cbu, setCbu] = useState('');
  const [saldoDisponible, setSaldoDisponible] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [userCuit, setUserCuit] = useState(null);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      // Obtener CUIT y saldo del usuario autenticado
      const userStr = localStorage.getItem('user');
      if (!userStr) {
        navigate('/login');
        return;
      }

      const user = JSON.parse(userStr);
      setUserCuit(user.cuit);

      // Obtener saldo actual
      const { data } = await api.get(`/retiros/saldo/${user.cuit}`);
      setSaldoDisponible(data.saldo || 0);

      // Obtener CBU del usuario
      setCbu(user.cbu || '');
    } catch (err) {
      console.error('Error:', err);
      setError('Error al cargar los datos');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validaciones
    if (!monto || isNaN(monto) || parseFloat(monto) <= 0) {
      setError('Ingrese un monto válido');
      return;
    }

    if (parseFloat(monto) > saldoDisponible) {
      setError(`Saldo insuficiente. Disponible: $${saldoDisponible.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`);
      return;
    }

    if (!cbu || cbu.length < 5) {
      setError('CBU no válido');
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/retiros/solicitar', {
        cuit: userCuit,
        monto: parseFloat(monto),
        cbu: cbu
      });

      if (response.data.ok) {
        setSuccess(`✅ Solicitud de retiro por $${parseFloat(monto).toLocaleString('es-AR', { minimumFractionDigits: 2 })} enviada correctamente. En espera de aprobación.`);
        setMonto('');
        
        // Recargar saldo después de 2 segundos
        setTimeout(() => {
          cargarDatos();
        }, 2000);
      }
    } catch (err) {
      setError(err.response?.data?.msg || 'Error al procesar la solicitud');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatearMoneda = (valor) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS'
    }).format(valor);
  };

  if (loading && saldoDisponible === 0) {
    return (
      <div className="cargando">
        <div className="spinner"></div>
        <p>Cargando información de su cuenta...</p>
      </div>
    );
  }

  return (
    <div className="contenedor-solicitud-retiro">
      <div className="encabezado">
        <button className="btn-volver" onClick={() => navigate('/wallet')}>
          <FaArrowLeft /> Volver al Wallet
        </button>
        <h1>Solicitar Retiro</h1>
      </div>

      <div className="resumen-saldo">
        <div className="tarjeta-saldo">
          <div className="etiqueta">Saldo Disponible</div>
          <div className="monto">{formatearMoneda(saldoDisponible)}</div>
          <div className="nota">* El retiro será procesado una vez aprobado por administrador</div>
        </div>
      </div>

      {error && (
        <div className="alerta error">
          <FaExclamationTriangle /> {error}
        </div>
      )}

      {success && (
        <div className="alerta exito">
          <FaCheckCircle /> {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="formulario-retiro">
        <div className="campo-formulario">
          <label htmlFor="monto">Monto a retirar</label>
          <div className="input-con-prefijo">
            <span className="prefijo">$</span>
            <input
              type="number"
              id="monto"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              placeholder="0,00"
              step="0.01"
              min="0"
              disabled={loading}
            />
          </div>
          <div className="monto-minimo">Disponible: {formatearMoneda(saldoDisponible)}</div>
        </div>

        <div className="campo-formulario">
          <label htmlFor="cbu">CBU para transferencia</label>
          <input
            type="text"
            id="cbu"
            value={cbu}
            onChange={(e) => setCbu(e.target.value)}
            placeholder="Ej: 0140001904023139001903"
            maxLength="22"
            disabled={loading}
          />
          <div className="nota-campo">Debe tener 22 dígitos numéricos</div>
        </div>

        <div className="resumen-retiro">
          <div className="fila-resumen">
            <span>Monto solicitado:</span>
            <span>{monto ? formatearMoneda(parseFloat(monto)) : '$0,00'}</span>
          </div>
        </div>

        <div className="acciones-formulario">
          <button 
            type="submit" 
            className="btn-solicitar"
            disabled={loading}
          >
            {loading ? 'Procesando...' : 'Enviar Solicitud de Retiro'}
          </button>
        </div>
      </form>
    </div>
  );
}
