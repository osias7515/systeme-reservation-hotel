import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import { SmoothScroll } from './components/SmoothScroll';
import { Preloader } from './components/Preloader';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SiteLayout } from './components/SiteLayout';
import { AdminLayout } from './components/AdminLayout';
import { Home } from './pages/Home';
import { Rooms } from './pages/Rooms';
import { RoomDetail } from './pages/RoomDetail';
import { BookingPage } from './pages/BookingPage';
import { Confirmation } from './pages/Confirmation';
import { Login } from './pages/Login';
import { Dashboard } from './pages/admin/Dashboard';
import { Planning } from './pages/admin/Planning';
import { AdminBookings } from './pages/admin/AdminBookings';
import { AvailabilityPage } from './pages/admin/AvailabilityPage';
import { AdminRooms } from './pages/admin/AdminRooms';
import { AdminClients } from './pages/admin/AdminClients';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <SmoothScroll />
          <Preloader />
          <Routes>
            <Route element={<SiteLayout />}>
              <Route index element={<Home />} />
              <Route path="chambres" element={<Rooms />} />
              <Route path="chambres/:id" element={<RoomDetail />} />
              <Route path="reserver" element={<BookingPage />} />
              <Route path="confirmation" element={<Confirmation />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="hotel" element={<Login />} />
            <Route element={<ProtectedRoute />}>
              <Route path="hotel/admin" element={<AdminLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="planning" element={<Planning />} />
                <Route path="reservations" element={<AdminBookings />} />
                <Route path="disponibilites" element={<AvailabilityPage />} />
                <Route path="chambres" element={<AdminRooms />} />
                <Route path="clients" element={<AdminClients />} />
              </Route>
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

function NotFound() {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-6 pt-20 text-center">
      <p className="label mb-4">Erreur 404</p>
      <h1 className="font-display text-[clamp(3rem,8vw,6rem)] leading-none">Page introuvable</h1>
      <p className="mt-4 max-w-md text-sm text-ash">
        Cette page a peut-être pris la mer. Revenez à la maison, la porte reste ouverte.
      </p>
      <Link to="/" className="btn btn-dark mt-8">
        Retour à la maison
      </Link>
    </div>
  );
}
