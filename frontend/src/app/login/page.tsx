"use client";

import { useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";

const LoginPage = () => {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      const res = await axios.post("http://localhost:5000/api/auth/login", {
        email,
        password,
      });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("name", res.data.name);
      

      router.push("/home");
    } catch (err: any) {
      alert(err.response?.data?.message || "Login failed");
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = "http://localhost:5000/api/auth/google";
  };

  const openRegisterWindow = () => {
    window.open("/register", "_blank", "width=500,height=600");
  };

  return (
    <div className="p-10">
      <h2 className="text-2xl font-semibold mb-4">Login</h2>
      <form onSubmit={handleLogin} className="flex flex-col space-y-4">
        <input
          type="email"
          placeholder="Email"
          className="border p-2 text-black"
          value={email}

          required
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          placeholder="Password"
          className="border p-2 text-black"
          value={password}
          required
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit" className="bg-blue-600 text-white py-2 px-4 rounded">
          Login
        </button>
      </form>

      <hr className="my-4" />

      <button onClick={handleGoogleLogin} className="bg-red-600 text-white py-2 px-4 rounded">
        Login with Google
      </button>

      <p className="mt-4">
        Don't have an account?{" "}
        <button onClick={openRegisterWindow} className="text-blue-500 underline">
          Register here
        </button>
      </p>
    </div>
  );
};

export default LoginPage;
