/**
 * ErrorBoundary.jsx
 *
 * Catches any JavaScript error thrown by a page component and shows a
 * recoverable error card instead of a blank screen. The boundary resets
 * whenever the route changes (key={location.pathname} in AppShell).
 */
import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // In a real app, send to an error reporting service here
    console.error('[ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            padding: '48px 32px',
            maxWidth: 520,
            margin: '0 auto',
          }}
        >
          <div
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--brick-soft)',
              borderRadius: 'var(--radius)',
              padding: '28px 32px',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div
              style={{
                fontSize: '0.68rem',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                fontWeight: 700,
                color: 'var(--brick)',
                marginBottom: 10,
              }}
            >
              Something went wrong
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.3rem',
                margin: '0 0 10px',
                letterSpacing: '-0.02em',
              }}
            >
              This page ran into an error
            </h2>
            <p
              style={{
                fontSize: '0.84rem',
                color: 'var(--text-muted)',
                marginBottom: 20,
                lineHeight: 1.55,
              }}
            >
              {this.state.error?.message || 'An unexpected error occurred.'}
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  this.setState({ error: null });
                  window.location.href = '/app';
                }}
              >
                Back to dashboard
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => this.setState({ error: null })}
              >
                Try again
              </button>
            </div>
            {process.env.NODE_ENV !== 'production' && (
              <pre
                style={{
                  marginTop: 18,
                  fontSize: '0.7rem',
                  color: 'var(--text-muted)',
                  fontFamily: 'var(--font-mono)',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                  background: 'var(--surface-2)',
                  border: '1px solid var(--line)',
                  borderRadius: 8,
                  padding: '10px 12px',
                  maxHeight: 180,
                  overflow: 'auto',
                }}
              >
                {this.state.error?.stack}
              </pre>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
