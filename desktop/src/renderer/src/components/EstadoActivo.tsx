// Etiqueta Activo o Inactivo de las tablas
export function EtiquetaEstado({ activo }: { activo: boolean }): React.JSX.Element {
  return (
    <span className={activo ? 'tabla-estado activo' : 'tabla-estado'}>
      {activo ? 'Activo' : 'Inactivo'}
    </span>
  )
}

interface PropsFiltro {
  activo?: boolean // sin valor = Todos
  onCambio: (activo?: boolean) => void
}

// Filtro de estado: Todos, Activo o Inactivo
export function FiltroEstado({ activo, onCambio }: PropsFiltro): React.JSX.Element {
  return (
    <label>
      Estado
      <select
        value={activo === undefined ? '' : String(activo)}
        onChange={(e) => onCambio(e.target.value ? e.target.value === 'true' : undefined)}
      >
        <option value="">Todos</option>
        <option value="true">Activo</option>
        <option value="false">Inactivo</option>
      </select>
    </label>
  )
}
