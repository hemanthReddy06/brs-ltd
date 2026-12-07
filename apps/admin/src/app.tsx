import { Skeleton } from '@brs/ui';
import { Route, Routes } from 'react-router';
import { BookingDetailPage } from './pages/booking-detail.tsx';
import { BookingsPage } from './pages/bookings.tsx';
import { CalendarPage } from './pages/calendar.tsx';
import { CustomerDetailPage, CustomersPage } from './pages/customers.tsx';
import { DashboardPage } from './pages/dashboard.tsx';
import { MorePage } from './pages/more.tsx';
import { NewBookingPage } from './pages/new-booking.tsx';
import { ServicesPage } from './pages/services.tsx';
import { SignInPage } from './pages/sign-in.tsx';
import { WorkshopPage } from './pages/workshop.tsx';
import { useSession } from './session.tsx';
import { AdminShell } from './shell.tsx';

export function App() {
  const { user, ready } = useSession();
  if (!ready)
    return (
      <div className="p-6">
        <Skeleton className="h-28" />
      </div>
    );
  if (!user || user.role !== 'administrator') return <SignInPage />;
  return (
    <Routes>
      <Route element={<AdminShell />}>
        <Route index element={<DashboardPage />} />
        <Route path="bookings" element={<BookingsPage />} />
        <Route path="bookings/new" element={<NewBookingPage />} />
        <Route path="bookings/:id" element={<BookingDetailPage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="customers/:id" element={<CustomerDetailPage />} />
        <Route path="workshop" element={<WorkshopPage />} />
        <Route path="more" element={<MorePage />} />
      </Route>
    </Routes>
  );
}
