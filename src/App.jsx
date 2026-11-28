import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { TransitProvider } from './context/TransitContext';
import Layout from './components/Layout';
import ScrollToTop from './components/ScrollToTop';
import Home from './pages/Home';
import Passenger from './pages/Passenger';
import Tracking from './pages/Tracking';
import Driver from './pages/Driver';
import About from './pages/About';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <TransitProvider>
      <BrowserRouter>
        <ScrollToTop />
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
      </BrowserRouter>
    </TransitProvider>
  );
}
