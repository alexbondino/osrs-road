/* eslint-disable @next/next/no-img-element */

export default function VerifiedIcon() {
  return (
    <img
      src="/osrs-verified.png"
      alt="Verified OSRS account"
      title="Verified OSRS account"
      // Inline: el preflight de Tailwind pone los img en bloque
      style={{
        display: 'inline-block',
        width: 18,
        height: 18,
        marginRight: 5,
        // Centra el ícono de 18px con las mayúsculas del texto de 12px
        verticalAlign: -5,
        // Tiñe de café las piedras grises y les da un brillo
        filter:
          'sepia(1) saturate(2.2) hue-rotate(-20deg) brightness(0.72) contrast(1.15) drop-shadow(0 0 3px rgba(139, 90, 43, 0.8))',
      }}
    />
  );
}
