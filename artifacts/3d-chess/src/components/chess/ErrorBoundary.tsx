import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class CanvasErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error) {
    console.warn('Canvas error caught by boundary:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="fixed inset-0 bg-[#06030f] flex items-center justify-center">
          <div className="text-center max-w-md p-8">
            <div className="text-6xl mb-4">♟</div>
            <h2 className="text-xl font-bold text-red-400 mb-2">3D Rendering Error</h2>
            <p className="text-gray-500 text-sm mb-4">
              WebGL is not available in this environment. Please open the app in a browser that supports WebGL.
            </p>
            <button
              onClick={() => this.setState({ hasError: false })}
              className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-2 rounded-xl text-sm"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
