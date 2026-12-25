interface Props {
  className?: string
}

// Logo en lima, dibujado inline para poder usar var(--lima). El tamaño lo da el CSS de cada pantalla.
export default function LogoRevita({ className }: Props): React.JSX.Element {
  return (
    <svg className={className} viewBox="20 18 80 80" aria-hidden="true">
      {/* Líneas: hoja y flecha */}
      <g
        style={{
          fill: 'none',
          stroke: 'var(--lima)',
          strokeWidth: 3,
          strokeLinecap: 'round',
          strokeLinejoin: 'round'
        }}
      >
        <path d="M92 22 C58 22 28 40 28 76 C28 84 31 90 35 94 C70 94 92 70 92 22 Z" />
        <path d="M36 92 C50 72 64 58 80 40" />
        <path d="M69 39 L81 39 L81 51" />
      </g>
      {/* Puntos */}
      <g style={{ fill: 'var(--lima)' }}>
        <circle cx="50" cy="56" r="8" />
        <circle cx="64" cy="76" r="5" />
      </g>
    </svg>
  )
}
