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

    <div className="flex flex-col ">
      <div>
        <ul className="flex justify-evenly  bg-slate-600 w-full  absolute top-0 p-5 left-0 items-start" >
          <li className="hover:text-red-200 cursor-pointer">Home</li>
          <li className="hover:text-red-200 cursor-pointer">DashBird</li>
          <li className="hover:text-red-200 hover:cursor-pointer">profile</li>
        </ul>
      </div>
      <h2 className="text-2xl text-center font-bold  py-20">Welcome to Home Page</h2>
      {userName ? <p className=" absolute top-4 right-10">Logged in as: {userName}</p> : <p>Loading...</p>}
    </div>
  );
};

export default HomePage;
