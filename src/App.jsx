import { Component, Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { BusProvider } from './context/BusContext';
import { LanguageProvider } from './context/LanguageContext';
import Layout from './components/Layout';
import ScrollToTop from './components/ScrollToTop';
import ProtectedDriverRoute from './components/ProtectedDriverRoute';
import ProtectedOperatorRoute from './components/ProtectedOperatorRoute';
import Home from './pages/Home';
import Passenger from './pages/Passenger';
import Driver from './pages/Driver';
import DriverLogin from './pages/DriverLogin';
import About from './pages/About';
import NotFound from './pages/NotFound';

const Tracking = lazy(() => import('./pages/Tracking'));
const JourneyGuardian = lazy(() => import('./pages/JourneyGuardian'));
const JourneyPlanner = lazy(() => import('./pages/JourneyPlanner'));
const StopDetail = lazy(() => import('./pages/StopDetail'));
const QRStops = lazy(() => import('./pages/QRStops'));
const ServiceAlerts = lazy(() => import('./pages/ServiceAlerts'));
const Community = lazy(() => import('./pages/Community'));
const OperatorDashboard = lazy(() => import('./pages/OperatorDashboard'));
const Booking = lazy(() => import('./pages/Booking'));
const PaymentPage = lazy(() => import('./pages/PaymentPage'));
const PaymentSuccess = lazy(() => import('./pages/PaymentSuccess'));
const BookBus = lazy(() => import('./pages/BookBus'));
const BusDetails = lazy(() => import('./pages/BusDetails'));
const MyBookings = lazy(() => import('./pages/MyBookings'));
const DigitalTicket = lazy(() => import('./pages/DigitalTicket'));
const PassengerLogin = lazy(() => import('./pages/PassengerLogin'));
const PassengerRegister = lazy(() => import('./pages/PassengerRegister'));
const DriverTicketScanner = lazy(() => import('./pages/DriverTicketScanner'));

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
      <LanguageProvider>
        <AuthProvider>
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
                    <Route path="/journey-planner" element={<JourneyPlanner />} />
                    <Route path="/journey-guardian" element={<JourneyGuardian />} />
                    <Route path="/track-bus" element={<Tracking />} />
                    <Route path="/stop/:stopId" element={<StopDetail />} />
                    <Route path="/qr-stops" element={<QRStops />} />
                    <Route path="/service-alerts" element={<ServiceAlerts />} />
                    <Route path="/community" element={<Community />} />
                    <Route path="/login" element={<PassengerLogin />} />
                    <Route path="/register" element={<PassengerRegister />} />
                    <Route path="/book-bus" element={<BookBus />} />
                    <Route path="/bus/:tripId" element={<BusDetails />} />
                    <Route path="/booking/:tripId" element={<Booking />} />
                    <Route path="/booking/:tripId/payment" element={<PaymentPage />} />
                    <Route path="/booking-success/:bookingId" element={<PaymentSuccess />} />
                    <Route path="/my-bookings" element={<MyBookings />} />
                    <Route path="/ticket/:ticketId" element={<DigitalTicket />} />
                    <Route path="/driver/login" element={<DriverLogin />} />
                    <Route
                      path="/driver/scan-ticket"
                      element={
                        <ProtectedDriverRoute>
                          <DriverTicketScanner />
                        </ProtectedDriverRoute>
                      }
                    />
                    <Route
                      path="/driver"
                      element={
                        <ProtectedDriverRoute>
                          <Driver />
                        </ProtectedDriverRoute>
                      }
                    />
                    <Route
                      path="/operator"
                      element={
                        <ProtectedOperatorRoute>
                          <OperatorDashboard />
                        </ProtectedOperatorRoute>
                      }
                    />
                    <Route path="/about" element={<About />} />
                    <Route path="*" element={<NotFound />} />
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </BusProvider>
        </AuthProvider>
      </LanguageProvider>
    </AppErrorBoundary>
  );
}
