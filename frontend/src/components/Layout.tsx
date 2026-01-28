import { useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuthStore, useIsAdmin, useIsTransportOfficer, useIsSupervisor, useIsDriver } from "../store/authStore";
import {
  Home, FileText, CheckSquare, Car, Users, MapPin, Building2,
  Wrench, BarChart3, Menu, X, LogOut, Bell, ChevronDown,
  Plus, User, Settings, Route
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { notificationsApi } from "../lib/api";

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const isAdmin = useIsAdmin();
  const isTransportOfficer = useIsTransportOfficer();
  const isSupervisor = useIsSupervisor();
  const isDriver = useIsDriver();

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const response = await notificationsApi.getAll();
      return response.data.results || response.data || [];
    },
  });

  const unreadCount = notifications.filter((n: { is_read: boolean }) => !n.is_read).length;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
    { to: "/", icon: Home, label: "Dashboard", show: true },
    { to: "/my-requests", icon: FileText, label: "My Requests", show: !isDriver },
    { to: "/new-request", icon: Plus, label: "New Request", show: !isDriver && !isTransportOfficer },
    { to: "/approvals", icon: CheckSquare, label: "Approvals", show: isSupervisor },
    { to: "/trips", icon: Route, label: "All Trips", show: isTransportOfficer },
    { to: "/my-trips", icon: Route, label: "My Trips", show: isDriver },
    { to: "/vehicles", icon: Car, label: "Vehicles", show: isTransportOfficer },
    { to: "/drivers", icon: Users, label: "Drivers", show: isTransportOfficer },
    { to: "/gps-tracking", icon: MapPin, label: "GPS Tracking", show: isTransportOfficer },
    { to: "/maintenance", icon: Wrench, label: "Maintenance", show: isTransportOfficer },
    { to: "/users", icon: Users, label: "Users", show: isAdmin },
    { to: "/departments", icon: Building2, label: "Departments", show: isAdmin },
    { to: "/reports", icon: BarChart3, label: "Reports", show: isTransportOfficer },
  ].filter(item => item.show);

  return (
    <div className="min-h-screen bg-gray-50">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`fixed inset-y-0 left-0 w-64 bg-white shadow-lg transform transition-transform z-50 lg:translate-x-0 ${
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      }`}>
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
              <Car className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-primary-700">CAGD TMS</h1>
              <p className="text-xs text-gray-500">Transport System</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-gray-500 hover:text-gray-700"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="p-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                  isActive
                    ? "bg-primary-50 text-primary-700 font-medium"
                    : "text-gray-600 hover:bg-gray-100"
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 flex h-1">
          <div className="flex-1 bg-ghana-red"></div>
          <div className="flex-1 bg-ghana-yellow"></div>
          <div className="flex-1 bg-ghana-green"></div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 bg-white shadow-sm z-30">
          <div className="flex items-center justify-between h-16 px-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-gray-500 hover:text-gray-700"
            >
              <Menu className="w-6 h-6" />
            </button>

            <div className="flex-1" />

            <div className="flex items-center gap-4">
              <button className="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-2 hover:bg-gray-100 rounded-lg"
                >
                  <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                    <User className="w-4 h-4 text-primary-600" />
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-sm font-medium text-gray-700">{user?.full_name}</p>
                    <p className="text-xs text-gray-500 capitalize">{user?.role?.replace("_", " ")}</p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1">
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigate("/profile");
                      }}
                      className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <User className="w-4 h-4" />
                      Profile
                    </button>
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigate("/settings");
                      }}
                      className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <Settings className="w-4 h-4" />
                      Settings
                    </button>
                    <hr className="my-1" />
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

