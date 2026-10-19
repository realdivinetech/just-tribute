import { Navigate, Route, Routes } from "react-router-dom";
import HomePage from "./pages/HomePage";
import SubmitTributePage from "./pages/SubmitTributePage";
import AdminLoginPage from "./pages/admin/AdminLoginPage";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminTributesPage from "./pages/admin/AdminTributesPage";
import AdminTributeDetailPage from "./pages/admin/AdminTributeDetailPage";
import AdminProgrammePage from "./pages/admin/AdminProgrammePage";
import AdminSettingsPage from "./pages/admin/AdminSettingsPage";
import RequireAdmin from "./pages/admin/RequireAdmin";
import ConfirmationPage from "./pages/ConfirmationPage";
import NotFoundPage from "./pages/NotFoundPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/submit" element={<SubmitTributePage />} />
      <Route path="/confirmation" element={<ConfirmationPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />

      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      >
        <Route index element={<Navigate to="/admin/tributes" replace />} />
        <Route path="tributes" element={<AdminTributesPage />} />
        <Route path="tributes/:id" element={<AdminTributeDetailPage />} />
        <Route path="programme" element={<AdminProgrammePage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
