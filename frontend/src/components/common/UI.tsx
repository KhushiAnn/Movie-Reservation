import type { ButtonHTMLAttributes, ReactNode } from "react";

export function PrimaryButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      className={`px-6 py-3 rounded-lg bg-primary-container text-on-primary-container font-semibold text-sm hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      className={`px-6 py-3 rounded-lg border border-hairline-strong text-on-surface font-semibold text-sm hover:bg-fill-subtle transition-all disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <div
      className={`inline-block h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent text-primary ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="glass-panel border-error/30 bg-error-container/20 text-error rounded-lg px-4 py-3 text-sm">
      {message}
    </div>
  );
}

export function GlassCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`glass-panel rounded-2xl ${className}`}>{children}</div>;
}
