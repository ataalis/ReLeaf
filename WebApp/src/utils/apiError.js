// Backend hata mesajlarını seçili dile çevirir.
// Backend şimdilik Türkçe metin döndürüyor. Bilinen mesajlar burada çeviri anahtarına
// eşlenir; bilinmeyen bir mesaj Türkçe arayüzde olduğu gibi, diğer dillerde ise
// ekrandaki işleme uygun genel hata metniyle gösterilir.
// İleride backend { code: "EVENT_NOT_FOUND" } gibi kodlar döndürdüğünde
// apiErrors.<code> anahtarı doğrudan kullanılır.
import i18n from '../i18n';

const KNOWN_MESSAGES = {
  'Bir hata oluştu. Lütfen daha sonra tekrar deneyin.': 'generic',
  'Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın.': 'sessionExpired',
  'Geçersiz e-posta veya şifre.': 'invalidCredentials',
  'E-posta ve şifre gereklidir.': 'credentialsRequired',
  'Bu e-posta adresi zaten kullanılıyor.': 'emailInUse',
  'Şifre en az 8 karakter uzunluğunda olmalıdır.': 'passwordTooShort',
  'Tüm alanların doldurulması zorunludur.': 'allFieldsRequired',
  'Mevcut şifre yanlış.': 'wrongCurrentPassword',
  'Etkinlik bulunamadı.': 'eventNotFound',
  'Etkinlik tarihi geçmişte olamaz.': 'eventDateInPast',
  'Bu etkinliğe zaten katıldınız.': 'alreadyJoined',
  'Bu etkinliğe katılmadınız.': 'notJoined',
  'Tamamlanmış bir etkinliğe katılamazsınız.': 'eventCompleted',
  'Etkinlik henüz başlamadığı için tamamlanamaz.': 'eventNotStarted',
  'Etkinlik başka bir kullanıcı tarafından değiştirilmiş olabilir. Lütfen sayfayı yenileyip tekrar deneyin.': 'concurrency',
  'Dosya boyutu 5 MB\'ı aşamaz.': 'fileTooLarge',
  'Dosya geçerli bir resim değil.': 'notAnImage',
  'Dosya yüklenemedi.': 'uploadFailed',
  'Geçersiz etkinlik türü.': 'invalidEventType',
  'Konum koordinatları geçersiz.': 'invalidCoordinates',
  'Kullanıcı bulunamadı.': 'userNotFound',
  'Etkinlik tarihi ve saati geçmişte olamaz.': 'eventDateInPast',
  'Etkinlik en fazla 3 yıl sonrasına oluşturulabilir.': 'eventTooFar',
  'Tamamlanmış bir etkinlik düzenlenemez.': 'completedNotEditable',
  'Tamamlanmış bir etkinlik silinemez, katılımcıların puanları da silinirdi.': 'completedNotDeletable',
  'Etkinliğin başlama saati geçtiği için katılım kapandı.': 'joinClosed',
  'Etkinliğin başlama saati geçtiği için ayrılamazsınız.': 'leaveClosed',
};

/**
 * @param {unknown} err axios hatası
 * @param {string} fallbackKey mesaj yoksa ya da çevrilemiyorsa kullanılacak çeviri anahtarı
 */
export const apiErrorMessage = (err, fallbackKey) => {
  const data = err?.response?.data;
  const code = data?.code;
  if (code && i18n.exists(`apiErrors.${code}`)) return i18n.t(`apiErrors.${code}`);

  const message = typeof data === 'string' ? data : data?.message;
  const known = message && KNOWN_MESSAGES[message];
  if (known) return i18n.t(`apiErrors.${known}`);

  if (i18n.resolvedLanguage === 'tr') {
    // Doğrulama hataları: { message, errors: [{ errors: [...] }] }
    const details = Array.isArray(data?.errors) ? data.errors.flatMap((e) => e.errors || []).join(' ') : '';
    const text = `${message || ''} ${details}`.trim();
    if (text) return text;
  }
  return i18n.t(fallbackKey);
};

export default apiErrorMessage;
