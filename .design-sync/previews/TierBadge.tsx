import { TierBadge } from 'mcdev-store';

const Frame = ({ children }) => (
  <div style={{ background: '#101010', padding: 28, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
    {children}
  </div>
);

export const Tiers = () => (
  <Frame>
    <TierBadge tier="trusted" />
    <TierBadge tier="proven" />
    <TierBadge tier="expert" />
  </Frame>
);
