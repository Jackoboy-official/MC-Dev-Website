import { Badge } from 'mcdev-store';

const Frame = ({ children }) => (
  <div style={{ background: '#101010', padding: 28, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
    {children}
  </div>
);

export const Default = () => (
  <Frame><Badge>New</Badge></Frame>
);

export const Tags = () => (
  <Frame>
    <Badge>Paper 1.20</Badge>
    <Badge>Folia</Badge>
    <Badge>Open source</Badge>
    <Badge>MIT</Badge>
  </Frame>
);
