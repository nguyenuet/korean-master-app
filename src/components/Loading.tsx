import { LoaderCircle } from 'lucide-react';

export function Loading({ failed, what }: { failed: boolean; what: string }) {
  return (
    <div className="grid min-h-[60vh] place-items-center text-sm text-ink-mute" role="status">
      {failed ? (
        <div className="space-y-4 text-center">
          <p>Không tải được {what}. Kiểm tra mạng rồi thử lại nhé.</p>
          <button onClick={() => window.location.reload()} className="btn-quiet">
            Thử lại
          </button>
        </div>
      ) : (
        <LoaderCircle className="h-6 w-6 animate-spin" aria-label={`Đang tải ${what}`} />
      )}
    </div>
  );
}
