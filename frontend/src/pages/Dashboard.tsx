import { useQuery } from "@tanstack/react-query";
import { useAuthStore, useIsTransportOfficer, useIsSupervisor, useIsDriver } from "../store/authStore";
import { dashboardApi, requestsApi, tripsApi } from "../lib/api";
import {
  Car, Users, FileText, Route, Clock, CheckCircle,
  AlertCircle, TrendingUp, Calendar, MapPin
} from "lucide-react";
import { Link } from "react-router-dom";

interface StatCardProps {
  title: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
  link?: string;
}

function StatCard({ title, value, icon: Icon, color, link }: StatCardProps) {
  const content = (
    <div className={`card p-6 hover:shadow-md transition-shadow ${link ? "cursor-pointer" : ""}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{title}</p>
          <p className={`text-3xl font-bold ${color}`}>{value}</p>
        </div>
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${color.replace("text-", "bg-").replace("600", "100")}`}>
          <Icon className={`w-6 h-6 ${color}`} />
        </div>
      </div>
    </div>
  );

  return link ? <Link to={link}>{content}</Link> : content;
}

export default function Dashboard() {
  const { user } = useAuthStore();
  const isTransportOfficer = useIsTransportOfficer();
  const isSupervisor = useIsSupervisor();
  const isDriver = useIsDriver();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["dashboardStats"],
    queryFn: async () => {
      const response = await dashboardApi.getStats();
      return response.data;
    },
  });

  const { data: recentRequests } = useQuery({
    queryKey: ["recentRequests"],
    queryFn: async () => {
      const response = isDriver
        ? await tripsApi.getMyTrips()
        : await requestsApi.getMyRequests();
      const data = response.data.results || response.data || [];
      return data.slice(0, 5);
    },
  });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
      case "completed":
        return "bg-green-100 text-green-800";
      case "pending_supervisor":
      case "pending_transport":
      case "scheduled":
        return "bg-yellow-100 text-yellow-800";
      case "rejected":
      case "cancelled":
        return "bg-red-100 text-red-800";
      case "in_progress":
      case "started":
        return "bg-blue-100 text-blue-800";
      case "assigned":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatStatus = (status: string) => {
    return status.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {getGreeting()}, {user?.first_name}!
        </h1>
        <p className="text-gray-500">
          {isTransportOfficer
            ? "Here's an overview of the transport operations"
            : isDriver
            ? "Here are your assigned trips"
            : "Here's the status of your transport requests"}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {isTransportOfficer ? (
          <>
            <StatCard
              title="Total Vehicles"
              value={stats?.total_vehicles || 0}
              icon={Car}
              color="text-blue-600"
              link="/vehicles"
            />
            <StatCard
              title="Available Vehicles"
              value={stats?.available_vehicles || 0}
              icon={Car}
              color="text-green-600"
              link="/vehicles"
            />
            <StatCard
              title="Available Drivers"
              value={stats?.available_drivers || 0}
              icon={Users}
              color="text-purple-600"
              link="/drivers"
            />
            <StatCard
              title="Pending Requests"
              value={stats?.pending_requests || 0}
              icon={Clock}
              color="text-yellow-600"
              link="/approvals"
            />
            <StatCard
              title="Today's Trips"
              value={stats?.todays_trips || 0}
              icon={Calendar}
              color="text-indigo-600"
              link="/trips"
            />
            <StatCard
              title="Active Trips"
              value={stats?.active_trips || 0}
              icon={Route}
              color="text-orange-600"
              link="/gps-tracking"
            />
          </>
        ) : isSupervisor && !isTransportOfficer ? (
          <>
            <StatCard
              title="Pending Approvals"
              value={stats?.pending_approvals || 0}
              icon={Clock}
              color="text-yellow-600"
              link="/approvals"
            />
            <StatCard
              title="Team Requests"
              value={stats?.team_requests || 0}
              icon={Users}
              color="text-blue-600"
            />
            <StatCard
              title="My Requests"
              value={stats?.my_requests || 0}
              icon={FileText}
              color="text-purple-600"
              link="/my-requests"
            />
          </>
        ) : isDriver ? (
          <>
            <StatCard
              title="Assigned Trips"
              value={stats?.assigned_trips || 0}
              icon={Route}
              color="text-blue-600"
              link="/my-trips"
            />
            <StatCard
              title="Active Trip"
              value={stats?.active_trip ? "Yes" : "No"}
              icon={MapPin}
              color={stats?.active_trip ? "text-green-600" : "text-gray-600"}
              link="/my-trips"
            />
            <StatCard
              title="Completed Trips"
              value={stats?.completed_trips || 0}
              icon={CheckCircle}
              color="text-green-600"
            />
          </>
        ) : (
          <>
            <StatCard
              title="My Requests"
              value={stats?.my_requests || 0}
              icon={FileText}
              color="text-blue-600"
              link="/my-requests"
            />
            <StatCard
              title="Pending"
              value={stats?.pending_requests || 0}
              icon={Clock}
              color="text-yellow-600"
              link="/my-requests"
            />
            <StatCard
              title="Approved"
              value={stats?.approved_requests || 0}
              icon={CheckCircle}
              color="text-green-600"
              link="/my-requests"
            />
          </>
        )}
      </div>

      {/* Quick Actions */}
      {!isDriver && !isTransportOfficer && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/new-request"
              className="btn-primary flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              New Transport Request
            </Link>
            <Link
              to="/my-requests"
              className="btn-secondary flex items-center gap-2"
            >
              <Clock className="w-4 h-4" />
              View My Requests
            </Link>
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="card">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            {isDriver ? "My Assigned Trips" : "Recent Requests"}
          </h2>
        </div>
        <div className="divide-y divide-gray-100">
          {recentRequests && recentRequests.length > 0 ? (
            recentRequests.map((item: any) => (
              <div key={item.id} className="p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                      {isDriver ? (
                        <Route className="w-5 h-5 text-primary-600" />
                      ) : (
                        <FileText className="w-5 h-5 text-primary-600" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {isDriver ? item.trip_number : item.request_number}
                      </p>
                      <p className="text-sm text-gray-500">
                        {isDriver
                          ? item.request?.destination
                          : item.destination}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(item.status)}`}>
                      {formatStatus(item.status)}
                    </span>
                    <p className="text-xs text-gray-400 mt-1">
                      {isDriver
                        ? item.request?.travel_date
                        : item.travel_date}
                    </p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-gray-500">
              <AlertCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No recent activity</p>
            </div>
          )}
        </div>
        {recentRequests && recentRequests.length > 0 && (
          <div className="p-4 border-t border-gray-200">
            <Link
              to={isDriver ? "/my-trips" : "/my-requests"}
              className="text-sm text-primary-600 hover:text-primary-700 font-medium"
            >
              View all ???
            </Link>
          </div>
        )}
      </div>

      {/* Transport Officer - Alerts Section */}
      {isTransportOfficer && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pending Approvals */}
          <div className="card">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Pending Assignments</h2>
              <Link to="/approvals" className="text-sm text-primary-600 hover:underline">
                View all
              </Link>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-4 p-4 bg-yellow-50 rounded-lg">
                <AlertCircle className="w-8 h-8 text-yellow-600" />
                <div>
                  <p className="font-medium text-gray-900">
                    {stats?.pending_requests || 0} requests awaiting assignment
                  </p>
                  <p className="text-sm text-gray-500">
                    Assign vehicles and drivers to approved requests
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Active Trips */}
          <div className="card">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Active Trips</h2>
              <Link to="/gps-tracking" className="text-sm text-primary-600 hover:underline">
                Track on map
              </Link>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-lg">
                <MapPin className="w-8 h-8 text-blue-600" />
                <div>
                  <p className="font-medium text-gray-900">
                    {stats?.active_trips || 0} trips currently in progress
                  </p>
                  <p className="text-sm text-gray-500">
                    Monitor vehicle locations in real-time
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

