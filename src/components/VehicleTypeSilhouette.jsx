/**
 * Siluetas laterales SVG diferenciadas y proporcionales para cada tipo de vehículo
 * del selector "Compramos tu Vehículo" (Auto, SUV, Camioneta, Furgón / Van, Camión).
 */
export default function VehicleTypeSilhouette({ type = 'auto', className = 'w-14 h-8' }) {
  const commonProps = {
    viewBox: '0 0 80 38',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    className,
    'aria-hidden': true,
  };

  if (type === 'suv') {
    // SUV / Crossover: techo alto extendido, barras de techo, despeje mayor
    return (
      <svg {...commonProps}>
        {/* Barras de techo */}
        <path d="M22 8.5H57" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        {/* Carrocería SUV */}
        <path
          d="M9 28H6.5C5.7 28 5 27.3 5 26.5V22.5C5 20.6 6.2 19.1 8 18.6L16 16.5L23.5 10.5C24.5 9.7 25.8 9.3 27.1 9.3H57.5C59.4 9.3 61.1 10.3 62 11.9L66.8 19.5L72.5 21.2C73.9 21.6 74.8 22.9 74.8 24.3V26.5C74.8 27.3 74.1 28 73.3 28H70"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Base entre ruedas */}
        <path d="M23.5 28H54.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        {/* Ventanas SUV */}
        <path
          d="M21 17.3L26.2 12.2H38.5V17.3H21Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M41.5 12.2H52.5V17.3H41.5V12.2Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M55.5 12.2H58.8L62.2 17.3H55.5V12.2Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Ruedas grandes SUV */}
        <circle cx="16.5" cy="28" r="6.2" stroke="currentColor" strokeWidth="2.1" />
        <circle cx="16.5" cy="28" r="2.2" fill="currentColor" />
        <circle cx="62" cy="28" r="6.2" stroke="currentColor" strokeWidth="2.1" />
        <circle cx="62" cy="28" r="2.2" fill="currentColor" />
      </svg>
    );
  }

  if (type === 'camioneta') {
    // Camioneta Pickup Doble Cabina: trompa marcada + cabina + pick-up / caja abierta atrás
    return (
      <svg {...commonProps}>
        {/* Carrocería pickup con pick-up trasero abierto */}
        <path
          d="M9.5 28H6C5.2 28 4.5 27.3 4.5 26.5V22C4.5 20.5 5.5 19.2 7 18.8L17.5 17L24 10.6C24.8 9.8 25.9 9.4 27 9.4H41.5C42.6 9.4 43.5 10.3 43.5 11.4V18.6H73C74.1 18.6 75 19.5 75 20.6V26.5C75 27.3 74.3 28 73.5 28H69.5"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Barra antivuelco / borde pick-up */}
        <path d="M43.5 18.6V16.8L46.5 18.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        {/* Base entre ruedas */}
        <path d="M23.5 28H55.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        {/* Ventanas doble cabina */}
        <path
          d="M21 17.3L25.8 12.1H32.5V17.3H21Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M35.2 12.1H40.8V17.3H35.2V12.1Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Ruedas pickup */}
        <circle cx="16.5" cy="28" r="6" stroke="currentColor" strokeWidth="2.1" />
        <circle cx="16.5" cy="28" r="2.1" fill="currentColor" />
        <circle cx="62.5" cy="28" r="6" stroke="currentColor" strokeWidth="2.1" />
        <circle cx="62.5" cy="28" r="2.1" fill="currentColor" />
      </svg>
    );
  }

  if (type === 'furgon') {
    // Furgón / Van comercial: cuerpo continuo tipo Sprinter / Boxer / Partner
    return (
      <svg {...commonProps}>
        {/* Carrocería continua de furgón */}
        <path
          d="M11 28H7.5C6.7 28 6 27.3 6 26.5V22.2C6 20.6 7.1 19.2 8.7 18.8L13.5 17.6L19.8 9.2C20.5 8.3 21.6 7.8 22.8 7.8H70C72.2 7.8 74 9.6 74 11.8V26.5C74 27.3 73.3 28 72.5 28H69"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Base entre ruedas */}
        <path d="M23.5 28H56.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        {/* Ventana delantera cabina */}
        <path
          d="M16.5 17.3L21.6 10.6H31.5V17.3H16.5Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Línea de puerta corredera trasera */}
        <path d="M35 8V26" stroke="currentColor" strokeWidth="1.3" strokeOpacity="0.65" />
        <path d="M51 8V26" stroke="currentColor" strokeWidth="1.3" strokeOpacity="0.55" />
        {/* Riel puerta corredera */}
        <path d="M53 19.5H68" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeOpacity="0.55" />
        {/* Ruedas furgón */}
        <circle cx="17.5" cy="28" r="5.6" stroke="currentColor" strokeWidth="2.1" />
        <circle cx="17.5" cy="28" r="2" fill="currentColor" />
        <circle cx="62.5" cy="28" r="5.6" stroke="currentColor" strokeWidth="2.1" />
        <circle cx="62.5" cy="28" r="2" fill="currentColor" />
      </svg>
    );
  }

  if (type === 'camion') {
    // Camión frontal (Cab-over): cabina vertical delantera + caja de carga separada alta
    return (
      <svg {...commonProps}>
        {/* Caja / carrocería de carga trasera */}
        <rect
          x="29"
          y="5.5"
          width="46"
          height="19.5"
          rx="1.5"
          fill="currentColor"
          fillOpacity="0.08"
          stroke="currentColor"
          strokeWidth="2.1"
        />
        {/* Cabina frontal vertical separada */}
        <path
          d="M11 28H6.5C5.7 28 5 27.3 5 26.5V15.5C5 13.7 6.2 12.1 7.9 11.7L9.5 11.3H24C25.1 11.3 26 12.2 26 13.3V28"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Ventana cabina camión */}
        <path
          d="M8.5 18.2V14.2C8.5 13.8 8.8 13.5 9.2 13.5H20.5V18.2H8.5Z"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Chasis inferior y unión cabina-caja */}
        <path d="M22.5 28H53.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M66.5 28H73.5C74.3 28 75 27.3 75 26.5V25" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        {/* Ruedas camión */}
        <circle cx="16.5" cy="28" r="5.8" stroke="currentColor" strokeWidth="2.1" />
        <circle cx="16.5" cy="28" r="2.1" fill="currentColor" />
        <circle cx="60" cy="28" r="5.8" stroke="currentColor" strokeWidth="2.1" />
        <circle cx="60" cy="28" r="2.1" fill="currentColor" />
      </svg>
    );
  }

  // Default: Auto (Sedán) — perfil bajo, capó y maletero bien definidos
  return (
    <svg {...commonProps}>
      <path
        d="M11 28H7C6.2 28 5.5 27.3 5.5 26.5V23.2C5.5 21.5 6.7 20.1 8.4 19.8L18.5 18L26.5 12.2C27.5 11.4 28.8 11 30.1 11H49.2C50.7 11 52.1 11.5 53.2 12.5L60.5 18.5L71.2 19.9C73 20.1 74.3 21.6 74.3 23.4V26.5C74.3 27.3 73.6 28 72.8 28H68.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Base entre ruedas */}
      <path d="M23.5 28H56.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      {/* Ventanas sedán */}
      <path
        d="M23.5 18L29.2 13.5H39.5V18H23.5Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M42.3 13.5H49.5L55.2 18H42.3V13.5Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Ruedas sedán */}
      <circle cx="17.2" cy="28" r="5.5" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="17.2" cy="28" r="1.9" fill="currentColor" />
      <circle cx="62.2" cy="28" r="5.5" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="62.2" cy="28" r="1.9" fill="currentColor" />
    </svg>
  );
}
