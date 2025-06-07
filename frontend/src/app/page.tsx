import Image from "next/image";

export default function Home() {
  return (
    <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20 font-[family-name:var(--font-geist-sans)]">
         <div>
            <ul className="flex justify-evenly  bg-slate-600 w-full  absolute top-0 p-5 left-0 items-start" >
              <li className="hover:text-red-200 cursor-pointer">Home</li>
              <li className="hover:text-red-200 cursor-pointer">DashBird</li>
              <li className="hover:text-red-200 hover:cursor-pointer">profile</li>
            </ul>
        </div>
      
      <h1 className="text-4xl font-bold">this is tech-aero website</h1>
  
      
    </div>
  );
}
