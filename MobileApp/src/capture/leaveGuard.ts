/**
 * Çekim ekranından ayrılırken gönderilmemiş fotoğraf için onay sorulmasını sağlar.
 * Fotoğraf verisi burada tutulmaz; yalnızca odaktaki Çekim ekranının kaydettiği kontrol fonksiyonu tutulur.
 * Fonksiyon, ayrılmayı kendisi ele aldıysa (onay penceresi açtıysa) true döner.
 */
type LeaveGuard = (proceed: () => void) => boolean;

let activeGuard: LeaveGuard | null = null;

export function registerCaptureLeaveGuard(guard: LeaveGuard): () => void {
  activeGuard = guard;
  return () => {
    if (activeGuard === guard) {
      activeGuard = null;
    }
  };
}

export function confirmLeaveCapture(proceed: () => void): boolean {
  return activeGuard ? activeGuard(proceed) : false;
}
