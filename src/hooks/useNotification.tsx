import { useState, useCallback } from 'react';
import { CheckCircle, XCircle, X } from 'lucide-react';

type NotifType = 'success' | 'error';
interface Notif { msg: string; type: NotifType; id: number }

let _id = 0;

export function useNotification() {
  const [notif, setNotif] = useState<Notif | null>(null);

  const show = useCallback((msg: string, type: NotifType) => {
    const id = ++_id;
    setNotif({ msg, type, id });
    setTimeout(() => setNotif(n => n?.id === id ? null : n), 4000);
  }, []);

  const notify = {
    success: (msg: string) => show(msg, 'success'),
    error: (msg: string) => show(msg, 'error'),
  };

  const NotificationBanner = notif ? (
    <div className={`fixed top-4 right-4 z-[9999] flex items-start gap-3 px-4 py-3 rounded-lg shadow-lg max-w-sm w-full border ${
      notif.type === 'success'
        ? 'bg-green-50 border-green-200 text-green-800'
        : 'bg-red-50 border-red-200 text-red-800'
    }`}>
      {notif.type === 'success'
        ? <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
        : <XCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />}
      <p className="text-sm flex-1">{notif.msg}</p>
      <button onClick={() => setNotif(null)} className="flex-shrink-0 opacity-60 hover:opacity-100">
        <X className="w-4 h-4" />
      </button>
    </div>
  ) : null;

  return { notify, NotificationBanner };
}
