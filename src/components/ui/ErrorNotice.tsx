import Button from "./Button";

export default function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-red-700">
      <p role="alert">{message}</p>
      {onRetry && <Button onClick={onRetry} variant="secondary" size="sm">Try again</Button>}
    </div>
  );
}
