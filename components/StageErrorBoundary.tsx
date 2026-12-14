"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

export interface StageErrorBoundaryProps {
  name: string;
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, info: ErrorInfo) => void;
}

interface StageErrorBoundaryState {
  hasError: boolean;
}

/**
 * Isolated error boundary for WebGL/Canvas2D/cinematic layers so a renderer
 * or decorative particle crash never produces a blank page.
 */
export class StageErrorBoundary extends Component<
  StageErrorBoundaryProps,
  StageErrorBoundaryState
> {
  state: StageErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): StageErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.warn(`[StageErrorBoundary:${this.props.name}]`, error);
    this.props.onError?.(error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}
