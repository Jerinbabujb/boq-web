import React, { useState } from "react";
import { User, UserRole } from "../types";
import { Shield, Hammer, Eye, FileText, Lock, ArrowRight, UserCheck } from "lucide-react";

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Quick select profiles for easy assessment of roles
  const SIMULATED_USERS = [
    {
      name: "Jerin Babu",
      email: "jerinbabujb007@gmail.com",
      role: "admin" as UserRole,
      password: "password123",
      icon: Shield,
      color: "from-amber-600 to-amber-400",
      bgLight: "bg-amber-500/10 border-amber-500/20 text-amber-400",
      description: "Full configuration, assign roles, edit rates, configure rules, delete items & export."
    },
    {
      name: "John Estimator",
      email: "estimator@company.com",
      role: "estimator" as UserRole,
      password: "password123",
      icon: Hammer,
      color: "from-blue-600 to-blue-400",
      bgLight: "bg-blue-500/10 border-blue-500/20 text-blue-400",
      description: "Upload PDFs/images, edit quantities & rates, run automatic Rate Applier, export sheet."
    },
    {
      name: "Sarah Viewer",
      email: "viewer@company.com",
      role: "viewer" as UserRole,
      password: "password123",
      icon: Eye,
      color: "from-emerald-600 to-emerald-400",
      bgLight: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
      description: "Read-only access, inspect BOQ details, check calculations, view reports, export files."
    }
  ];

  const handleSimulatedLogin = (u: typeof SIMULATED_USERS[0]) => {
    setIsSubmitting(true);
    setTimeout(() => {
      onLoginSuccess({
        id: u.role === "admin" ? "1" : u.role === "estimator" ? "2" : "3",
        name: u.name,
        email: u.email,
        role: u.role,
        status: "active"
      });
      setIsSubmitting(false);
    }, 400);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError("Please declare your email address");
      return;
    }
    if (!password) {
      setError("Please declare your secure password");
      return;
    }
    setError("");
    setIsSubmitting(true);

    setTimeout(() => {
      // Find matching simulated user or create fallback
      const matched = SIMULATED_USERS.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (matched) {
        if (password !== matched.password) {
          setError("Invalid security credentials. Please verify your work password and try again.");
          setIsSubmitting(false);
          return;
        }
        onLoginSuccess({
          id: matched.role === "admin" ? "1" : matched.role === "estimator" ? "2" : "3",
          name: matched.name,
          email: matched.email,
          role: matched.role,
          status: "active"
        });
      } else {
        // Fallback custom login requires minimum password length
        if (password.length < 6) {
          setError("Enterprise passwords must have a length of at least 6 characters.");
          setIsSubmitting(false);
          return;
        }
        onLoginSuccess({
          id: "custom-" + Date.now(),
          name: email.split("@")[0].toUpperCase(),
          email: email,
          role: "viewer", // defaults new users to viewer
          status: "active"
        });
      }
      setIsSubmitting(false);
    }, 800);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="absolute top-4 left-4 flex items-center gap-2">
        <div className="h-9 w-9 bg-amber-500 flex items-center justify-center rounded-xl text-black font-bold">
          <FileText className="h-5 w-5" />
        </div>
        <span className="font-bold text-slate-900 tracking-tight text-lg uppercase">BuildEstimate Pro</span>
      </div>

      <div className="sm:mx-auto w-full max-w-md">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-800 border border-amber-500/20 mb-4">
            <Lock className="w-3.5 h-3.5" /> Construction Portal Secure Login
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 uppercase">
            Intelligent BOQ Estimator
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Automating quantity surveying, rate matching, and site bid calculations.
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl border border-slate-100 rounded-2xl sm:px-10">
          
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-650">
                Work Email Address
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@construction.com"
                  className="block w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/50 bg-slate-50 text-slate-900 placeholder-slate-400 text-sm transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-650">
                Security Password
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/50 bg-slate-50 text-slate-900 placeholder-slate-400 text-sm transition-all"
                />
              </div>
            </div>

            {error && (
              <div className="text-red-700 text-xs font-semibold bg-red-50 p-2.5 rounded-lg border border-red-200/50">
                {error}
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex justify-center items-center gap-2 py-3 px-4 rounded-xl shadow-md text-sm font-bold text-black bg-amber-500 hover:bg-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-50 transition-all cursor-pointer"
              >
                {isSubmitting ? "Accessing Workspace..." : "Access Corporate Workspace"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

        </div>
      </div>
      <div className="mt-8 text-center text-xs text-slate-400">
        BuildEstimate Enterprise Edition • Secure Sandboxed Local Database active
      </div>
    </div>
  );
}
