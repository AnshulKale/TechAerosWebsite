"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

const HomePage = () => {
  const [userName, setUserName] = useState<string | null>(null);
  const searchParams = useSearchParams();

  useEffect(() => {
    const tokenFromUrl = searchParams.get("token");
    const nameFromUrl = searchParams.get("name");

    if (tokenFromUrl) {
      localStorage.setItem("token", tokenFromUrl);
      if (nameFromUrl) localStorage.setItem("name", nameFromUrl);
    }

    const savedName = localStorage.getItem("name");
    if (savedName) {
      setUserName(savedName);
    }
  }, [searchParams]);

  return (
    <div className="p-10">
      <h2 className="text-2xl font-bold mb-4">Welcome to Home Page</h2>
      {userName ? <p>Logged in as: {userName}</p> : <p>Loading...</p>}
    </div>
  );
};

export default HomePage;
