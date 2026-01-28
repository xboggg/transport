import { Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "./store/authStore";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Layout from "./components/Layout";
import MyRequests from "./pages/MyRequests";
import NewRequest from "./pages/NewRequest";
import Approvals from "./pages/Approvals";
import Vehicles from "./pages/Vehicles";
import Drivers from "./pages/Drivers";
import Trips from "./pages/Trips";
import MyTrips from "./pages/MyTrips";
import GPSTracking from "./pages/GPSTracking";
import Maintenance from "./pages/Maintenance";
import Users from "./pages/Users";
import Reports from "./pages/Reports";
import Departments from "./pages/Departments";

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/" element={
        <PrivateRoute>
          <Layout />
        </PrivateRoute>
      }>
        <Route index element={<Dashboard />} />
        <Route path="my-requests" element={<MyRequests />} />
        <Route path="new-request" element={<NewRequest />} />
        <Route path="approvals" element={<Approvals />} />
        <Route path="vehicles" element={<Vehicles />} />
        <Route path="drivers" element={<Drivers />} />
        <Route path="trips" element={<Trips />} />
        <Route path="my-trips" element={<MyTrips />} />
        <Route path="gps-tracking" element={<GPSTracking />} />
        <Route path="maintenance" element={<Maintenance />} />
        <Route path="users" element={<Users />} />
        <Route path="reports" element={<Reports />} />
        <Route path="departments" element={<Departments />} />
      </Route>
    </Routes>
  );
}

export default App;
