import { Component } from 'react'
import type { ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="error-box">
          <h2>Что-то пошло не так</h2>
          <p>{this.state.error.message}</p>
          <button onClick={() => this.setState({ error: null })}>Попробовать снова</button>
        </div>
      )
    }
    return this.props.children
  }
}
