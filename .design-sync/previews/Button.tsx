import { Button } from 'mcdev-store';

const Frame = ({ children }) => (
  <div style={{ background: '#101010', padding: 28, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
    {children}
  </div>
);

export const Variants = () => (
  <Frame>
    <Button variant="primary">Get plugin</Button>
    <Button variant="outline">Preview</Button>
    <Button variant="ghost">Cancel</Button>
    <Button variant="white">Start selling</Button>
  </Frame>
);

export const Sizes = () => (
  <Frame>
    <Button size="sm">Small</Button>
    <Button size="md">Medium</Button>
    <Button size="lg">Large</Button>
  </Frame>
);
