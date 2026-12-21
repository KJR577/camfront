import { Component } from 'react';
import { AlertTriangle, Copy, RefreshCw } from 'lucide-react';

// Catches a crash inside ONE page so the menu stays usable and the real error is shown instead of a blank white screen.
export default class ErrorBoundary extends Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err, info) { console.error('[page crashed]', err, info && info.componentStack); }
  render() {
    const { err } = this.state; if (!err) return this.props.children;
    const text = `${err && err.message ? err.message : String(err)}\n${(err && err.stack ? err.stack : '').split('\n').slice(1, 6).join('\n')}`;
    return (
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-6 shadow-sm ring-1 ring-red-200" role="alert">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-red-50 text-red-600"><AlertTriangle className="h-5 w-5" /></span><div><h1 className="text-lg font-bold text-slate-900">This page could not be shown</h1><p className="text-sm text-slate-500">Something went wrong while drawing it. The rest of the app still works.</p></div></div>
        <pre className="mt-4 max-h-48 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs text-red-700">{text}</pre>
        <div className="mt-4 flex flex-wrap gap-2"><button className="btn-primary" onClick={() => window.location.reload()}><RefreshCw className="h-4 w-4" />Reload page</button><button className="btn-secondary" onClick={() => navigator.clipboard && navigator.clipboard.writeText(text)}><Copy className="h-4 w-4" />Copy error</button></div>
      </div>
    );
  }
}
