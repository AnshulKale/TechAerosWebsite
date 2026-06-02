'use client';

export default function Error({
  error,
  reset
}) {
  return (
    <div className="p-8">
      <h2>Something went wrong.</h2>

      <button
        onClick={() => reset()}
      >
        Try Again
      </button>
    </div>
  );
}