import type { Config } from 'tailwindcss';

// Tokens definidos en web/DISENO.md §2.3 y §2.4.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fondo: '#F1F3EF',
        superficie: '#FFFFFF',
        'superficie-receso': '#E7EAE4',
        tinta: '#17201A',
        'tinta-suave': '#4A564D',
        'tinta-tenue': '#5E6A61',
        acento: '#9CDB32',
        'acento-fuerte': '#7FB81E',
        borde: '#DCE1DA',
        'borde-control': '#7E887F',
        error: { DEFAULT: '#A32B21', suave: '#F7E7E5', fuerte: '#8F241C' },
        exito: { DEFAULT: '#3F6B12', suave: '#EAF3DE' },
        alerta: { DEFAULT: '#8A5A00', suave: '#F6EEDC' },
        info: { DEFAULT: '#1E5E62', suave: '#E4EEEE' },
        anillo: '#17201A',
        'anillo-oscuro': '#9CDB32',
      },
      borderRadius: { xs: '2px', sm: '4px', DEFAULT: '6px' },
      boxShadow: {
        sm: '0 1px 2px rgba(23, 32, 26, 0.06)',
        none: 'none',
      },
      fontFamily: {
        titular: ['"Fraunces Variable"', 'Georgia', 'serif'],
        cuerpo: ['"Inter Variable"', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
      },
      fontSize: {
        display: ['2.25rem', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '900' }],
        h1: ['1.75rem', { lineHeight: '1.15', letterSpacing: '-0.015em', fontWeight: '800' }],
        h2: ['1.375rem', { lineHeight: '1.25', letterSpacing: '-0.01em', fontWeight: '700' }],
        h3: ['1.125rem', { lineHeight: '1.35', letterSpacing: '-0.005em', fontWeight: '700' }],
        cuerpo: ['1rem', { lineHeight: '1.6', fontWeight: '400' }],
        'cuerpo-sm': ['0.875rem', { lineHeight: '1.55', fontWeight: '400' }],
        etiqueta: ['0.75rem', { lineHeight: '1.4', letterSpacing: '0.08em', fontWeight: '600' }],
        boton: ['0.9375rem', { lineHeight: '1.2', fontWeight: '600' }],
        cifra: ['2.5rem', { lineHeight: '1', letterSpacing: '-0.02em', fontWeight: '900' }],
      },
      spacing: { 18: '4.5rem', 22: '5.5rem' },
      maxWidth: { contenedor: '72rem' },
      transitionDuration: { corta: '150ms', media: '200ms' },
      // Pulso de skeletons (DISENO.md §5.6): opacidad 0.6→1, 1200 ms, ease-in-out.
      keyframes: {
        'pulso-carga': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
      animation: {
        'pulso-carga': 'pulso-carga 1200ms ease-in-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
