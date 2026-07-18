import { Container } from 'mcdev-store';

export const Layout = () => (
  <div style={{ background: '#101010', paddingTop: 24, paddingBottom: 24 }}>
    <Container>
      <div style={{ border: '1px dashed rgba(255,255,255,0.14)', borderRadius: 14, padding: 24 }}>
        <p style={{ fontFamily: "'Hanken Grotesk', sans-serif", color: '#edede7', margin: 0, fontSize: 15 }}>
          Centered content column — max-width 1120px with the brand gutter. Everything on a
          marketplace page sits inside this.
        </p>
      </div>
    </Container>
  </div>
);
