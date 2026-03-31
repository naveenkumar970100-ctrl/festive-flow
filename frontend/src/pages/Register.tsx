import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth, UserRole } from "@/contexts/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Layout from "@/components/Layout";
import { toast } from "sonner";
import { Mail, Lock, User, ArrowRight } from "lucide-react";
import { dashboardPaths, roleLabels } from "@/lib/auth";
import { apiRegister } from "@/lib/api";
import { Link } from "react-router-dom";
import { setSessionActive } from "@/lib/session";

const Register = () => {
  const { role, setRole, setIsLoggedIn, setToken, setUser, isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const redirectParam = searchParams.get("redirect");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Redirect if already logged in
  useEffect(() => {
    console.log('📋 Register page - checking auth state:', { isLoggedIn, role });
    if (isLoggedIn && role) {
      if (!redirectParam) {
        localStorage.removeItem("authReturnTo");
      }
      if (redirectParam) {
        navigate(redirectParam, { replace: true });
      } else {
        console.log('✅ Already registered/logged in, redirecting to dashboard:', dashboardPaths[role]);
        navigate(dashboardPaths[role], { replace: true });
      }
    }
  }, [isLoggedIn, role, navigate, redirectParam]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payloadRole = role;
      const res = await apiRegister({ name, email, password, role: payloadRole });
      const userRole = res?.user?.role === "user" ? "customer" : res?.user?.role;
      
      // Update localStorage immediately
      localStorage.setItem("token", res?.token || "");
      localStorage.setItem("user", JSON.stringify(res?.user ? {
        id: res.user.id,
        name: res.user.name,
        email: res.user.email,
        role: userRole,
      } : {}));
      localStorage.setItem("role", userRole);

      // Update state
      setToken(res?.token || null);
      setUser(res?.user ? { id: res.user.id, name: res.user.name, email: res.user.email, role: userRole } : null);
      setRole(userRole);
      setIsLoggedIn(true);
      setSessionActive();
      
      toast.success(`${roleLabels[userRole]} account created successfully!`);
      const target = redirectParam || dashboardPaths[userRole];
      if (!redirectParam) {
        localStorage.removeItem("authReturnTo");
      }
      navigate(target, { replace: true });
    } catch (err: any) {
      toast.error(err?.message || "Something went wrong");
    }
  };

  return (
    <Layout>
      <section className="flex min-h-[80vh] items-center justify-center py-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-2xl rounded-2xl border border-border bg-card p-8"
        >
          <div className="mb-8 text-center">
            <h1 className="font-display text-3xl font-bold">Create Your Account</h1>
            <p className="mt-2 text-sm text-muted-foreground">Sign up to get started with TilluEvents</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label className="text-sm text-muted-foreground">Full Name</Label>
              <div className="relative mt-1">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input placeholder="John Doe" className="border-border bg-secondary pl-10" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Email</Label>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input type="email" placeholder="hello@example.com" className="border-border bg-secondary pl-10" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Password</Label>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input type="password" placeholder="••••••••" className="border-border bg-secondary pl-10" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            </div>

            <Button type="submit" className="w-full bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90" size="lg">
              Sign Up
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link 
              to={`/login${redirectParam ? `?redirect=${encodeURIComponent(redirectParam)}` : ""}`} 
              className="font-medium text-primary hover:underline"
            >
              Sign In
            </Link>
          </p>
        </motion.div>
      </section>
    </Layout>
  );
};

export default Register;
