import { Suspense, lazy } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Layout from './components/Layout';
import { Protected } from './auth';
import { Container, Skeleton } from './components/ui';
import Home from './pages/home';

// Everything except the home page is code-split.
const L = <T extends Record<string, any>>(f: () => Promise<T>, k: keyof T) => lazy(() => f().then(m => ({ default: m[k] as React.ComponentType })));
const D = () => import('./pages/discover'), C = () => import('./pages/community'), S = () => import('./pages/static'), T = () => import('./pages/tourist'), B = () => import('./pages/business'), A = () => import('./pages/admin');
const Explore = L(D, 'Explore'), DestinationDetail = L(D, 'DestinationDetail'), Homestays = L(D, 'Homestays'), HomestayDetail = L(D, 'HomestayDetail'), Guides = L(D, 'Guides'), GuideDetail = L(D, 'GuideDetail'), Experiences = L(D, 'Experiences'), ExperienceDetail = L(D, 'ExperienceDetail'), Businesses = L(D, 'Businesses'), BusinessDetail = L(D, 'BusinessDetail');
const HiddenGems = L(C, 'HiddenGems'), Planner = L(C, 'Planner'), Login = L(C, 'Login'), Register = L(C, 'Register'), Forgot = L(C, 'Forgot');
const About = L(S, 'About'), Community = L(S, 'Community'), Contact = L(S, 'Contact'), Terms = L(S, 'Terms'), Privacy = L(S, 'Privacy'), NotFound = L(S, 'NotFound');
const TouristShell = L(T, 'TouristShell'), Overview = L(T, 'Overview'), MyBookings = L(T, 'MyBookings'), BookingDetail = L(T, 'BookingDetail'), Wishlist = L(T, 'Wishlist'), MyReviews = L(T, 'MyReviews'), Trips = L(T, 'Trips'), MySubmissions = L(T, 'MySubmissions'), Notifications = L(T, 'Notifications'), Profile = L(T, 'Profile');
const BusinessShell = L(B, 'BusinessShell'), BizOverview = L(B, 'BizOverview'), Listings = L(B, 'Listings'), ListingForm = L(B, 'ListingForm'), Requests = L(B, 'Requests'), Calendar = L(B, 'Calendar'), BizReviews = L(B, 'BizReviews'), Analytics = L(B, 'Analytics'), BizProfile = L(B, 'BizProfile'), Verification = L(B, 'Verification');
const AdminShell = L(A, 'AdminShell'), AdminOverview = L(A, 'AdminOverview'), AdminUsers = L(A, 'AdminUsers'), AdminVerification = L(A, 'AdminVerification'), AdminDestinations = L(A, 'AdminDestinations'), AdminHomestays = L(A, 'AdminHomestays'), AdminGuides = L(A, 'AdminGuides'), AdminExperiences = L(A, 'AdminExperiences'), AdminBusinesses = L(A, 'AdminBusinesses'), AdminSubmissions = L(A, 'AdminSubmissions'), AdminBookings = L(A, 'AdminBookings'), AdminReviews = L(A, 'AdminReviews'), AdminReports = L(A, 'AdminReports');

const Fallback = <Container className="py-10"><Skeleton className="h-64" /></Container>;

export default function App() {
  const loc = useLocation();
  return (
    <Suspense fallback={Fallback}>
      <motion.div key={loc.pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
        <Routes location={loc}>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="explore" element={<Explore />} /><Route path="explore/:slug" element={<DestinationDetail />} />
            <Route path="homestays" element={<Homestays />} /><Route path="homestays/:id" element={<HomestayDetail />} />
            <Route path="guides" element={<Guides />} /><Route path="guides/:id" element={<GuideDetail />} />
            <Route path="experiences" element={<Experiences />} /><Route path="experiences/:id" element={<ExperienceDetail />} />
            <Route path="businesses" element={<Businesses />} /><Route path="businesses/:id" element={<BusinessDetail />} />
            <Route path="hidden-gems" element={<HiddenGems />} /><Route path="planner" element={<Planner />} />
            <Route path="about" element={<About />} /><Route path="community" element={<Community />} /><Route path="contact" element={<Contact />} />
            <Route path="login" element={<Login />} /><Route path="register" element={<Register />} /><Route path="forgot-password" element={<Forgot />} />
            <Route path="terms" element={<Terms />} /><Route path="privacy" element={<Privacy />} />

            <Route path="dashboard" element={<Protected roles={['tourist', 'business_owner', 'admin']}><TouristShell /></Protected>}>
              <Route index element={<Overview />} /><Route path="bookings" element={<MyBookings />} /><Route path="bookings/:id" element={<BookingDetail />} />
              <Route path="wishlist" element={<Wishlist />} /><Route path="trips" element={<Trips />} /><Route path="reviews" element={<MyReviews />} />
              <Route path="submissions" element={<MySubmissions />} /><Route path="notifications" element={<Notifications />} /><Route path="profile" element={<Profile />} />
            </Route>
            <Route path="business" element={<Protected roles={['business_owner', 'admin']}><BusinessShell /></Protected>}>
              <Route index element={<BizOverview />} /><Route path="listings" element={<Listings />} /><Route path="listings/new" element={<ListingForm />} /><Route path="listings/:kind/:id" element={<ListingForm />} />
              <Route path="profile" element={<BizProfile />} /><Route path="requests" element={<Requests />} /><Route path="calendar" element={<Calendar />} />
              <Route path="reviews" element={<BizReviews />} /><Route path="analytics" element={<Analytics />} /><Route path="verification" element={<Verification />} />
            </Route>
            <Route path="admin" element={<Protected roles={['admin']}><AdminShell /></Protected>}>
              <Route index element={<AdminOverview />} /><Route path="users" element={<AdminUsers />} /><Route path="verification" element={<AdminVerification />} /><Route path="destinations" element={<AdminDestinations />} />
              <Route path="homestays" element={<AdminHomestays />} /><Route path="guides" element={<AdminGuides />} /><Route path="experiences" element={<AdminExperiences />} /><Route path="businesses" element={<AdminBusinesses />} />
              <Route path="submissions" element={<AdminSubmissions />} /><Route path="bookings" element={<AdminBookings />} /><Route path="reviews" element={<AdminReviews />} /><Route path="reports" element={<AdminReports />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </motion.div>
    </Suspense>
  );
}
