import { ReactNode } from "react";

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="container px-4 py-4">
        </div>
      </header>
      <main className="w-full px-4 py-6">
        {children}
      </main>
    </div>
  );
}