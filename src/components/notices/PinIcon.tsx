export function PinIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M15.5 2.5a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4l-1.2 1.2a1 1 0 0 1-1.1.2l-.7-.3-3.6 3.6.4 3.4a1 1 0 0 1-.3.8l-1.4 1.4a1 1 0 0 1-1.4 0L8.5 15.1l-4.8 4.8a1 1 0 0 1-1.4-1.4l4.8-4.8-3.7-3.7a1 1 0 0 1 0-1.4L4.8 7.2a1 1 0 0 1 .8-.3l3.4.4L12.6 3.7l-.3-.7a1 1 0 0 1 .2-1.1l1.2-1.2Z" />
    </svg>
  );
}
