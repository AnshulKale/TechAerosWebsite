"use client";

import { useEffect, useState } from "react";
import { jwtDecode } from "jwt-decode";
import { useRouter } from "next/navigation";

interface DecodedToken {
  email: string;
  name?: string;
  _id: string;
  iat: number;
  exp: number;
}

const HomePage = () => {
  const [user, setUser] = useState<DecodedToken | null>(null);
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    if (token) {
      localStorage.setItem("token", token);
      window.history.replaceState(null, "", "/home");
    }

    const saved = localStorage.getItem("token");
    if (!saved) {
      router.push("/login");
      return;
    }

    try {
      const decoded = jwtDecode<DecodedToken>(saved);
      setUser(decoded);
    } catch (err) {
      localStorage.removeItem("token");
      router.push("/login");
    }
  }, [router]);

  return (
    <div className="p-10">
      <h1 className="text-3xl font-bold">Welcome to TechAeros</h1>
      {user && <p className="mt-4 text-lg">Logged in as: {user.email}</p>}
    </div>
  );
};

export default HomePage;
