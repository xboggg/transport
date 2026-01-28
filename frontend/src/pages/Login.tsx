import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { authApi } from "../lib/api";
import { Eye, EyeOff, LogIn, Car } from "lucide-react";
import toast from "react-hot-toast";

// Adinkra Symbol Components - Traditional Ghanaian Symbols

// Gye Nyame - "Except for God" - Supremacy of God
const GyeNyame = ({ className = "w-16 h-16", color = "currentColor" }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 100 100" className={className} fill={color}>
    <path d="M50 5C25.2 5 5 25.2 5 50s20.2 45 45 45 45-20.2 45-45S74.8 5 50 5zm0 80c-19.3 0-35-15.7-35-35s15.7-35 35-35 35 15.7 35 35-15.7 35-35 35z"/>
    <path d="M50 20c-16.6 0-30 13.4-30 30s13.4 30 30 30 30-13.4 30-30-13.4-30-30-30zm0 50c-11 0-20-9-20-20s9-20 20-20 20 9 20 20-9 20-20 20z"/>
    <path d="M65 40c0 8.3-6.7 15-15 15s-15-6.7-15-15h-5c0 11 9 20 20 20s20-9 20-20h-5z"/>
    <circle cx="50" cy="35" r="8"/>
    <path d="M35 55h30v5H35z"/>
    <path d="M40 62h20v5H40z"/>
  </svg>
);

// Nyansapo - "Wisdom Knot" - Wisdom, Ingenuity, Intelligence
const Nyansapo = ({ className = "w-12 h-12", color = "currentColor" }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 100 100" className={className} fill="none" stroke={color} strokeWidth="4">
    <path d="M20 50 Q20 20 50 20 Q80 20 80 50 Q80 80 50 80 Q20 80 20 50"/>
    <path d="M35 50 Q35 35 50 35 Q65 35 65 50 Q65 65 50 65 Q35 65 35 50"/>
    <circle cx="50" cy="50" r="8" fill={color}/>
  </svg>
);

// Sankofa - "Go back and get it" - Learning from the past
const Sankofa = ({ className = "w-10 h-10", color = "currentColor" }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 100 100" className={className} fill={color}>
    <path d="M75 30c-5-10-15-15-25-15-20 0-35 15-35 35s15 35 35 35c10 0 20-5 25-15l-10-5c-3 7-10 12-15 12-15 0-25-10-25-27s10-27 25-27c5 0 12 5 15 12l10-5z"/>
    <circle cx="70" cy="35" r="8"/>
    <path d="M50 45l15 10-15 10V45z"/>
  </svg>
);

// Dwennimmen - "Ram's Horns" - Strength with Humility
const Dwennimmen = ({ className = "w-8 h-8", color = "currentColor" }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 100 100" className={className} fill={color}>
    <path d="M25 75 Q5 75 5 50 Q5 25 25 25 Q35 25 40 35 L50 50 L60 35 Q65 25 75 25 Q95 25 95 50 Q95 75 75 75 Q65 75 60 65 L50 50 L40 65 Q35 75 25 75z"/>
    <circle cx="25" cy="50" r="10"/>
    <circle cx="75" cy="50" r="10"/>
  </svg>
);

// Adinkra Pattern Background Component
const AdinkraPattern = () => (
  <div className="absolute inset-0 overflow-hidden opacity-5 pointer-events-none">
    <svg width="100%" height="100%" className="text-primary-900">
      <defs>
        <pattern id="adinkra-pattern" x="0" y="0" width="120" height="120" patternUnits="userSpaceOnUse">
          <circle cx="30" cy="30" r="12" fill="currentColor"/>
          <circle cx="30" cy="30" r="8" fill="none" stroke="currentColor" strokeWidth="2"/>
          <rect x="75" y="15" width="30" height="30" rx="5" fill="none" stroke="currentColor" strokeWidth="2"/>
          <path d="M90 25 L90 35 M85 30 L95 30" stroke="currentColor" strokeWidth="2"/>
          <path d="M15 75 Q15 90 30 90 Q45 90 45 75 Q45 60 30 60 Q15 60 15 75" fill="none" stroke="currentColor" strokeWidth="2"/>
          <path d="M75 75 L90 60 L105 75 L90 90 Z" fill="none" stroke="currentColor" strokeWidth="2"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#adinkra-pattern)"/>
    </svg>
  </div>
);

export default function Login() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await authApi.login(email, password);
      const { access, refresh, user } = response.data;
      setAuth(user, access, refresh);
      toast.success(`Welcome back, ${user.first_name}!`);
      navigate("/");
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      const message = err.response?.data?.detail || "Invalid credentials";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Background with Ghana colors gradient and Adinkra pattern */}
      <div className="absolute inset-0 bg-gradient-to-br from-ghana-red via-ghana-yellow to-ghana-green opacity-10" />
      <AdinkraPattern />

      {/* Ghana Colors Top Bar */}
      <div className="flex h-2 relative z-10">
        <div className="flex-1 bg-ghana-red"></div>
        <div className="flex-1 bg-ghana-yellow"></div>
        <div className="flex-1 bg-ghana-green"></div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center px-4 py-8 relative z-10">
        <div className="w-full max-w-lg">
          {/* Header with Adinkra decoration */}
          <div className="text-center mb-8">
            {/* Decorative Adinkra symbols */}
            <div className="flex justify-center items-center gap-4 mb-4">
              <Nyansapo className="w-8 h-8 text-ghana-green opacity-60" color="#006B3F" />
              <div className="relative">
                {/* Logo area with transport icon */}
                <div className="w-24 h-24 rounded-full bg-white shadow-lg flex items-center justify-center border-4 border-ghana-yellow">
                  <div className="flex flex-col items-center">
                    <Car className="w-10 h-10 text-primary-600" />
                    <span className="text-xs font-bold text-primary-600 mt-1">TMS</span>
                  </div>
                </div>
              </div>
              <Nyansapo className="w-8 h-8 text-ghana-green opacity-60 transform scale-x-[-1]" color="#006B3F" />
            </div>

            <h1 className="text-3xl font-bold text-primary-700">CAGD Transport Management System</h1>
            <p className="text-gray-600 mt-1 font-medium">Controller & Accountant General's Department</p>
            <p className="text-sm text-gray-500 mt-1">Ministry of Finance, Ghana</p>
          </div>

          {/* Login Card */}
          <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* Card Header with Adinkra decoration */}
            <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-8 py-6 relative overflow-hidden">
              {/* Subtle Adinkra pattern in header */}
              <div className="absolute inset-0 opacity-10">
                <div className="flex flex-wrap gap-8 p-4">
                  {[...Array(6)].map((_, i) => (
                    <Dwennimmen key={i} className="w-6 h-6 text-white" color="white" />
                  ))}
                </div>
              </div>
              <div className="relative z-10 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-white">Welcome Back</h2>
                  <p className="text-primary-100 text-sm mt-1">Sign in to manage transport requests</p>
                </div>
                <Sankofa className="w-12 h-12 text-white opacity-80" color="white" />
              </div>
            </div>

            {/* Form */}
            <div className="p-8">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                    placeholder="your.email@cagd.gov.gh"
                    required
                    autoComplete="email"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                      Password
                    </label>
                    <Link to="/forgot-password" className="text-sm text-primary-600 hover:text-primary-700 hover:underline">
                      Forgot Password?
                    </Link>
                  </div>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors pr-12"
                      placeholder="Enter your password"
                      required
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 p-1"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50"
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <LogIn className="w-5 h-5" />
                      Sign In
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 text-center">
                <p className="text-sm text-gray-600">
                  Don't have an account?{" "}
                  <Link to="/register" className="text-primary-600 hover:text-primary-700 font-semibold hover:underline">
                    Sign Up
                  </Link>
                </p>
              </div>
            </div>
          </div>

          {/* Help Section with Adinkra symbol */}
          <div className="mt-6 text-center">
            <div className="inline-flex items-center gap-2 text-sm text-gray-600 bg-white/80 backdrop-blur px-4 py-2 rounded-full shadow">
              <Nyansapo className="w-5 h-5 text-ghana-green" color="#006B3F" />
              <span>Need help? Contact ICT Support</span>
            </div>
          </div>

          {/* Adinkra Symbol Legend */}
          <div className="mt-8 bg-white/60 backdrop-blur rounded-xl p-4 border border-gray-200">
            <p className="text-xs text-gray-500 text-center mb-3 font-medium">Adinkra Symbols - Ghanaian Cultural Heritage</p>
            <div className="flex justify-center gap-6 text-xs text-gray-600">
              <div className="flex flex-col items-center gap-1">
                <Nyansapo className="w-6 h-6 text-gray-700" color="#374151" />
                <span className="font-medium">Nyansapo</span>
                <span className="text-gray-400">Wisdom</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <GyeNyame className="w-6 h-6 text-gray-700" color="#374151" />
                <span className="font-medium">Gye Nyame</span>
                <span className="text-gray-400">Faith</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Sankofa className="w-6 h-6 text-gray-700" color="#374151" />
                <span className="font-medium">Sankofa</span>
                <span className="text-gray-400">Learn</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Dwennimmen className="w-6 h-6 text-gray-700" color="#374151" />
                <span className="font-medium">Dwennimmen</span>
                <span className="text-gray-400">Strength</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer with Ghana colors */}
      <footer className="relative z-10 py-4 bg-white/80 backdrop-blur border-t border-gray-200">
        <div className="text-center">
          <p className="text-sm text-gray-600 font-medium">
            &copy; {new Date().getFullYear()} Controller & Accountant General's Department
          </p>
          <p className="text-xs text-gray-500 mt-1">Republic of Ghana</p>
          <p className="text-xs text-gray-400 mt-2">Designed by: CAGD Datacentre Team</p>
        </div>
      </footer>

      {/* Bottom Ghana Colors Bar */}
      <div className="flex h-1 relative z-10">
        <div className="flex-1 bg-ghana-green"></div>
        <div className="flex-1 bg-ghana-yellow"></div>
        <div className="flex-1 bg-ghana-red"></div>
      </div>
    </div>
  );
}

