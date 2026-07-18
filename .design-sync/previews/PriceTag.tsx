import { PriceTag } from 'mcdev-store';

const Frame = ({ children }) => (
  <div style={{ background: '#101010', padding: 28, display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'baseline' }}>
    {children}
  </div>
);

export const Prices = () => (
  <Frame>
    <PriceTag price={0} />
    <PriceTag price={9} />
    <PriceTag price={24.99} />
  </Frame>
);

export const Sizes = () => (
  <Frame>
    <PriceTag price={19} size="sm" />
    <PriceTag price={19} size="md" />
    <PriceTag price={19} size="lg" />
  </Frame>
);
