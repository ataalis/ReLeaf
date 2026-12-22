import React from 'react';

// Şifre sıfırlama ve e-posta doğrulama sayfalarının ortak düzeni: başlık ve tek kart
const AuthCard = ({ title, subtitle, children }) => (
  <div className="px-4 py-12 sm:px-6">
    <div className="mx-auto w-full max-w-md">
      <h1 className="text-center text-title-lg text-ink">{title}</h1>
      {subtitle && <p className="mt-2 text-center text-body text-ink-muted">{subtitle}</p>}
      <div className="card mt-8 py-8 px-5 sm:px-10">{children}</div>
    </div>
  </div>
);

export default AuthCard;
