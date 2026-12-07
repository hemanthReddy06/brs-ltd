import { Route, Routes } from 'react-router';
import { AccountPage } from './pages/account.tsx';
import { BookPage } from './pages/book.tsx';
import { BookingsPage } from './pages/bookings.tsx';
import { HomePage } from './pages/home.tsx';
import { ConfirmationPage, PayPage } from './pages/pay.tsx';
import { ServiceDetailPage, ServicesPage } from './pages/services.tsx';
import { CustomerShell } from './shell.tsx';

export function App() {
  return (
    <Routes>
      <Route element={<CustomerShell />}>
        <Route index element={<HomePage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="services/:slug" element={<ServiceDetailPage />} />
        <Route path="bookings" element={<BookingsPage />} />
        <Route path="account" element={<AccountPage />} />
      </Route>
      <Route path="book" element={<BookPage />} />
      <Route path="book/pay/:reference" element={<PayPage />} />
      <Route
        path="book/confirmation/:reference"
        element={<ConfirmationPage />}
      />
      <Route
        path="*"
        element={<p className="p-6 text-sm">That page is not available.</p>}
      />
    </Routes>
  );
}
