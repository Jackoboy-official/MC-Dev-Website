import { EmptyState } from 'mcdev-store';

// Lucide-style icon (size/strokeWidth API) so no icon dependency is needed.
const BoxIcon = ({ size = 24, strokeWidth = 1.75 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
    <path d="m3.3 7 8.7 5 8.7-5" />
    <path d="M12 22V12" />
  </svg>
);

const Frame = ({ children }) => (
  <div style={{ background: '#101010', padding: 28 }}>{children}</div>
);

export const NoListings = () => (
  <Frame>
    <EmptyState
      icon={BoxIcon}
      title="No listings yet"
      body="This creator hasn't published anything yet. Follow along — new work will show up right here."
      action={{ label: 'Explore the marketplace', href: '#' }}
    />
  </Frame>
);
