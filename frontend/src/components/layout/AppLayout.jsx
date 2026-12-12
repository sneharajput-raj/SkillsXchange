import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';

export function AppLayout() {
  return (
    <div className="min-h-screen bg-[#DFD6AE] flex flex-col">
      <Navbar />

      <main className="flex-1 min-w-0">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default AppLayout;
