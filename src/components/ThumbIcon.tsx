const THUMB_PATH =
  'M7 10v11H3V10h4zm2 11V10l4-8c1.700 0 2.500 1.200 2.200 2.800L14.500 9H19c1.400 0 2.300 1.200 2 2.500l-2 8c-.2.900-1 1.500-2 1.500H9z';

export default function ThumbIcon({ down = false }: { down?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      className={`w-4 h-4 ${down ? 'rotate-180' : ''}`}
    >
      <path d={THUMB_PATH} />
    </svg>
  );
}
