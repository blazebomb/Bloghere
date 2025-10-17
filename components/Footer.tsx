// components/Footer.tsx
// Lightweight footer shown on every page.

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 py-6 text-center text-sm text-slate-600 sm:flex-row sm:justify-between sm:px-6">
        <p className="font-medium text-slate-800">BlogHere</p>
        <p>&copy; {year} BlogHere. All rights reserved.</p>
      </div>
    </footer>
  );
}
