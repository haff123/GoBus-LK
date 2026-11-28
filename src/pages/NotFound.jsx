import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="animate-fade-in mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
      <div className="card-surface p-8 sm:p-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-[#EF4444]">
          <AlertCircle className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-bold tracking-wider text-[#EF4444] uppercase">
          404 • Route Not Found
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-[#0F172A]">
          Looks like you took a wrong turn
        </h1>
        <p className="mt-2 text-sm text-[#64748B]">
          The page you are looking for does not exist in GoBus LK. Return to the home
          page or head to the Passenger Dashboard.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-primary">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <Link to="/find-bus" className="btn-secondary">
            Find Bus
          </Link>
        </div>
      </div>
    </div>
  );
}

