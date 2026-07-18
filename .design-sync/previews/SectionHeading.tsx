import { SectionHeading } from 'mcdev-store';

const Frame = ({ children }) => (
  <div style={{ background: '#101010', padding: 32 }}>{children}</div>
);

export const WithAction = () => (
  <Frame>
    <SectionHeading
      title="Fresh on the marketplace"
      description="New plugins, mods, and models from verified creators — updated daily."
      action={{ label: 'Browse all', href: '#' }}
    />
  </Frame>
);

export const TitleOnly = () => (
  <Frame>
    <SectionHeading title="Work by Jackoboy" />
  </Frame>
);
