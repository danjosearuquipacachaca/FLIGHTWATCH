import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./hooks/useAuth";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import { AdminRoute } from "./routes/AdminRoute";
import { Layout } from "./components/layout/Layout";

import { Login } from "./pages/auth/Login";
import { FlightWatch } from "./pages/FlightWatch";
import { FlightDetail } from "./pages/FlightDetail";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { AircraftAdmin } from "./pages/admin/AircraftAdmin";
import { FlightsAdmin } from "./pages/admin/FlightsAdmin";
import { UsersAdmin } from "./pages/admin/UsersAdmin";
import { OperationTypesAdmin } from "./pages/admin/OperationTypesAdmin";
import { CrewAdmin } from "./pages/admin/CrewAdmin";
import { CrewRotationsAdmin } from "./pages/admin/CrewRotationsAdmin";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/" element={<Navigate to="/flight-watch" replace />} />
              <Route path="/flight-watch" element={<FlightWatch />} />
              <Route path="/flights/:id" element={<FlightDetail />} />

              <Route element={<AdminRoute />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/aircraft" element={<AircraftAdmin />} />
                <Route path="/admin/flights" element={<FlightsAdmin />} />
                <Route path="/admin/users" element={<UsersAdmin />} />
                <Route
                  path="/admin/operation-types"
                  element={<OperationTypesAdmin />}
                />
                <Route path="/admin/crew" element={<CrewAdmin />} />
                <Route
                  path="/admin/crew-rotations"
                  element={<CrewRotationsAdmin />}
                />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
