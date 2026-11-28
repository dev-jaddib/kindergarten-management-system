export default function LoadingSpinner({ text = 'جاري التحميل...', fullScreen = false }) {
  const wrapperClass = fullScreen
    ? 'flex min-h-screen flex-col items-center justify-center bg-slate-50 gap-3'
    : 'flex flex-col items-center justify-center py-14 gap-3';

  return (
    <div className={wrapperClass}>
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-200 border-t-teal-600" />
      {text && <p className="text-sm font-medium text-slate-500">{text}</p>}
    </div>
  );
}
