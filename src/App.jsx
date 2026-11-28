import { Component, Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { BusProvider } from './context/BusContext';
import Layout from './components/Layout';
import ScrollToTop from './components/ScrollToTop';
import Home from './pages/Home';
import Passenger from './pages/Passenger';
import Driver from './pages/Driver';
import About from './pages/About';
import NotFound from './pages/NotFound';

const Tracking = lazy(() => import('./pages/Tracking'));

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6 text-center text-[#0F172A]">
          <div className="card-surface max-w-md p-8">
            <h1 className="text-xl font-extrabold">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#64748B]">
              An unexpected error occurred. Reload the page to continue using GoBus LK.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary mt-5"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <BusProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Suspense
            fallback={
              <div className="flex min-h-[60vh] items-center justify-center text-sm font-semibold text-[#64748B]">
                Loading page...
              </div>
            }
          >
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<Home />} />
                <Route path="/find-bus" element={<Passenger />} />
                <Route path="/track-bus" element={<Tracking />} />
                <Route path="/driver" element={<Driver />} />
                <Route path="/about" element={<About />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </BusProvider>
    </AppErrorBoundary>
  );
}
