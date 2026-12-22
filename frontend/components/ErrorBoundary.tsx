import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('UtsavKart UI Error:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading this section.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) friendly = `Data error: ${parsed.error}`;
      } catch {
        if (this.state.message && this.state.message.length < 180) {
          friendly = this.state.message;
        }
      }

      return (
        <div className="min-h-[60vh] flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full bg-white border border-[#E5E2DC] rounded-xl p-8 text-center">
            <h2 className="font-display text-xl font-bold text-[#18181B]">
              Unable to display view
            </h2>
            <p className="mt-2 text-sm text-[#52525B] leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="mt-6 px-5 py-2.5 bg-[#E66A00] hover:bg-[#C85A00] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
